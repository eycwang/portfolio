import { CHART_GEO, stops } from "../content.js";
import { Flock } from "./flock.js";

// The chart: aeronautical-chart backdrop, the glowing career route, light pulses running
// along it, and the flock. The simulation runs in fixed 1/60 s steps, so motion is the
// same on 60 Hz and 120 Hz screens.
//
// "Fly the route": a leader flies the route leg by leg (about 246 px/s; back to the start
// at 2.8x). The flock follows it on a soft spring, so it streams out behind. At each stop
// the leader waits until the flock has caught up, then the nearest agents form the stop's
// shape (fading in over ~0.75 s); when it locks, the stop flashes and a ring bursts. The
// shape holds in place for a few seconds, breathing (or playing its own motion) while the
// rest of the flock circles it, then releases.
// "Free flight": the flock wanders, harried by a roaming predator (or the pointer);
// hovering a stop forms its shape.
// Pulses run the route on their own and flash each stop they pass.

const HOLD_STEPS = 312; // about 5.2 s a locked shape holds
const STEP = 1 / 60;
const TAU = Math.PI * 2;
const SAMPLES_PER_LEG = 22;

export class ChartEngine {
  constructor({ canvas, stage, markers, onActive }) {
    Object.assign(this, { canvas, stage, markers, onActive });
    this.ink = canvas.getContext("2d");
    this.backdrop = document.createElement("canvas");
    this.bink = this.backdrop.getContext("2d");
    this.flock = new Flock();
    this.mode = "free"; // the page opens in free flight; "Fly the route" switches over
    this.playing = false;
    this.visible = true;
    this.pointer = null;
    this.hover = null;
    this.active = null;
    this.t = 0; // simulation steps
    this.clock = 0; // seconds
    this.acc = 0;
    this.lead = { s: 0, next: 0, state: "fly", arr: 0, clock: 0 };
    this.predator = { x: 0, y: 0, on: false };
    this.pulses = null; // distances along the route, set once the route is known
    this.rings = [];
    this.formClock = 0; // steps since the current shape formed
    this.frame = 0;

    this.tick = this.tick.bind(this);
    this.fit = this.fit.bind(this);
    this.schedule = this.schedule.bind(this);
    this.sizeObserver = new ResizeObserver(this.fit);
    this.sizeObserver.observe(stage);
    this.viewObserver = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.schedule(); });
    this.viewObserver.observe(stage);
    document.addEventListener("visibilitychange", this.schedule);
    this.readColors();
    this.fit();
    document.fonts?.ready.then(() => this.fit());
  }

  // ---- public controls -------------------------------------------------------
  setPlaying(playing) { this.playing = playing; this.schedule(); }

  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.flock.clearFormation();
    this.setActive(null);
    if (mode === "route") this.restartRoute();
    if (!this.playing) this.paint();
  }

  restartRoute() {
    // pick the route up at the stop nearest the flock, with the leader beside it, so the
    // flock doesn't have to chase a leader on the far side of the chart
    this.flock.clearFormation();
    this.setActive(null);
    const c = this.flock.centroid();
    let next = 0;
    if (this.points?.length) {
      let best = Infinity;
      this.points.forEach((p, i) => {
        const d = Math.hypot(p.x - c.x, p.y - c.y);
        if (d < best) { best = d; next = i; }
      });
    }
    this.lead = { s: this.route ? this.nearestDistance(c) : 0, next, state: "fly", arr: 0, clock: 0 };
  }

  /** Distance along the route of the route point nearest to `p`. */
  nearestDistance(p) {
    let best = Infinity, at = 0;
    for (const q of this.route) {
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < best) { best = d; at = q.d; }
    }
    return at;
  }

  setPointer(clientX, clientY) {
    if (clientX === null) { this.pointer = null; return; }
    const r = this.canvas.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    this.pointer = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
  }

  setHover(index) {
    this.hover = index;
    if (this.mode !== "free") return;
    if (index === null) { this.flock.clearFormation(); this.setActive(null); }
    else this.formAt(index);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.sizeObserver.disconnect();
    this.viewObserver.disconnect();
    document.removeEventListener("visibilitychange", this.schedule);
  }

  // ---- layout ------------------------------------------------------------------
  fit() {
    const box = this.canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.width = box.width;
    this.height = box.height;
    this.narrow = this.width < 640;
    this.scale = Math.max(.62, Math.min(1.25, Math.min(this.width / 1400, this.height / 820) * 1.08));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [this.canvas, this.backdrop]) { c.width = Math.round(this.width * dpr); c.height = Math.round(this.height * dpr); }
    this.ink.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.bink.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.points = this.markers.map((m) => {
      const r = m.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    });
    this.buildRoute();
    this.measureObstacles(box);
    this.holds = this.points.map((p, i) => this.holdFor(p, i));
    // as many agents as the chart has room for: 270-720 (420 on phones)
    const count = Math.round(Math.max(270, Math.min(this.narrow ? 420 : 720, this.width * this.height / 1650)));
    this.flock.resize(this.width, this.height, count, this.holds[0]);
    if (!this.pulses || this.pulses.length !== (this.narrow ? 2 : 3)) {
      const np = this.narrow ? 2 : 3, span = this.routeLength + (this.narrow ? 160 : 260);
      this.pulses = Array.from({ length: np }, (_, k) => span * k / np);
    }
    this.drawBackdrop();
    this.paint();
    this.schedule();
  }

  buildRoute() {
    // centripetal Catmull–Rom through the waypoints, sampled into a polyline
    const p = this.points;
    const path = [];
    this.waypointDistance = [0];
    let length = 0;
    for (let i = 0; i < p.length - 1; i += 1) {
      const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p[i + 1];
      for (let k = i ? 1 : 0; k <= SAMPLES_PER_LEG; k += 1) {
        const t = k / SAMPLES_PER_LEG, t2 = t * t, t3 = t2 * t;
        const pt = {
          x: .5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: .5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        };
        if (path.length) length += Math.hypot(pt.x - path[path.length - 1].x, pt.y - path[path.length - 1].y);
        pt.d = length;
        path.push(pt);
      }
      this.waypointDistance.push(length);
    }
    this.route = path;
    this.routeLength = length;
  }

  pointAt(d) {
    const r = this.route;
    d = Math.max(0, Math.min(this.routeLength, d));
    let lo = 0, hi = r.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r[m].d < d) lo = m; else hi = m; }
    const a = r[lo], b = r[hi];
    const span = b.d - a.d || 1;
    const t = (d - a.d) / span;
    const tx = (b.x - a.x) / span, ty = (b.y - a.y) / span;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx, ty };
  }

  /** Rectangles the formed shapes must stay clear of: waypoint labels, headline block, controls. */
  measureObstacles(box) {
    const rel = (r, pad = 6) => ({ l: r.left - box.left - pad, t: r.top - box.top - pad, r: r.right - box.left + pad, b: r.bottom - box.top + pad });
    this.obstacles = this.markers.flatMap((m) => [rel(m.getBoundingClientRect()), rel(m.nextElementSibling?.getBoundingClientRect() ?? m.getBoundingClientRect())]);
    const hero = this.stage.parentElement;
    this.avoid = null;
    this.floor = box.height - 24;
    for (const selector of [".hero-copy", ".chart-controls"]) {
      const el = hero?.querySelector(selector);
      if (!el || getComputedStyle(el).position !== "absolute") continue;
      const r = rel(el.getBoundingClientRect(), 14);
      this.obstacles.push(r);
      // the flock keeps out of the headline block and above the controls
      if (selector === ".hero-copy") this.avoid = { x1: r.r, y0: r.t };
      else this.floor = Math.min(this.floor, r.t - 6);
    }
  }

  // phones get figures sized to the screen, so the icon stays legible
  shapeSize() { return this.narrow ? Math.max(34, Math.min(46, this.width * .1)) : 66 * this.scale; }

  /**
   * Where the swarm holds for waypoint `index`: an open spot close beside it. The figure (and
   * its caption) never sits on its own waypoint, the headline or the controls; it would rather
   * cover another waypoint (dimUnder fades that one while it holds) than form far away, so on
   * a crowded chart it still reads as that stop's figure.
   */
  holdFor(p, index) {
    const W = this.width, H = this.height, S = this.scale;
    const size = this.shapeSize();
    const need = size * 1.25 + 14;
    // the shape and its caption must sit fully on the chart
    const fits = (x, y) => x - Math.max(size * 1.3, 100 * S) > 0 && W - x - Math.max(size * 1.3, 100 * S) > 0
      && y - size * 1.2 - 30 * S > 0 && H - y - size - 44 * S > 0;
    const clearance = (x, y) => {
      let best = Infinity;
      for (const o of this.obstacles) {
        const dx = Math.max(o.l - x, 0, x - o.r), dy = Math.max(o.t - y, 0, y - o.b);
        best = Math.min(best, Math.hypot(dx, dy));
      }
      for (let i = 0; i < this.route.length; i += 3) {
        const q = this.route[i];
        best = Math.min(best, Math.hypot(q.x - x, q.y - y) + 8);
      }
      return best;
    };
    // obstacles 2i and 2i+1 are waypoint i's icon and label; the headline and controls come last
    const own = (j) => j === index * 2 || j === index * 2 + 1 || j >= this.markers.length * 2;
    let pick = null, score = -Infinity;
    for (const reach of [1.05, 1.25, 1.45, 1.7, 2, 2.4, 2.9, 3.6, 4.4]) {
      for (let k = 0; k < 16; k += 1) {
        const a = k / 16 * TAU + .2;
        const x = p.x + Math.cos(a) * need * reach * 1.25, y = p.y + Math.sin(a) * need * reach;
        if (!fits(x, y)) continue;
        // what the figure's box (caption included) would sit on
        const l = x - size * 1.08, r = x + size * 1.08, t = y - size * 1.08, b = y + size + 36 * S;
        let blocked = 0, covered = 0;
        this.obstacles.forEach((o, j) => {
          if (o.l < r && l < o.r && o.t < b && t < o.b) { if (own(j)) blocked += 1; else covered += 1; }
        });
        // open space counts, up to a point; then stay close, and cover as little as possible
        const c = Math.min(clearance(x, y), need) - reach * need * .25 - covered * need * .6
          - (reach > 2 ? need * 3 : 0) - blocked * need * 10;
        if (c > score) { score = c; pick = { x, y }; }
      }
    }
    return pick ?? { x: Math.min(Math.max(p.x, size * 1.4), W - size * 1.4), y: Math.min(Math.max(p.y + need, size * 1.3), H - size * 1.4) };
  }

  // ---- colours -------------------------------------------------------------------
  readColors() {
    const cs = getComputedStyle(this.stage);
    const fallback = { "--map": "#0d2345", "--terrain": "#173a6c", "--contour": "rgba(122,162,224,.28)", "--ice": "#6e9ee6", "--grid": "rgba(190,210,240,.16)",
      "--muted": "#a9b7ce", "--signal": "#f6ad3c", "--route-light": "#ffd27a", "--particle": "#eef3fb" };
    const v = (name) => cs.getPropertyValue(name).trim() || fallback[name];
    this.colors = {
      map: v("--map"), terrain: v("--terrain"), contour: v("--contour"), ice: v("--ice"), grid: v("--grid"),
      muted: v("--muted"), signal: v("--signal"), light: v("--route-light"), particle: v("--particle"),
      glow: true,
      shade: "rgba(0, 4, 16, .36)",
    };
  }

  // ---- backdrop: chart paper, terrain, grid, airspace -------------------------------
  drawBackdrop() {
    if (!this.width) return;
    const b = this.bink, W = this.width, H = this.height, c = this.colors, S = this.scale;
    b.clearRect(0, 0, W, H);
    b.fillStyle = c.map;
    b.fillRect(0, 0, W, H);

    const blob = (cx, cy, rx, ry, seed) => {
      for (let ring = 0; ring < 5; ring += 1) {
        const k = 1 - ring * .19;
        b.beginPath();
        for (let i = 0; i <= 60; i += 1) {
          const a = i / 60 * TAU;
          const warp = 1 + .16 * Math.cos(3 * a + seed) + .09 * Math.sin(5 * a + seed * 2) + .05 * Math.cos(7 * a);
          const x = cx + Math.cos(a) * rx * k * warp, y = cy + Math.sin(a) * ry * k * warp;
          i ? b.lineTo(x, y) : b.moveTo(x, y);
        }
        b.closePath();
        if (ring === 0) { b.fillStyle = c.terrain; b.fill(); }
        b.strokeStyle = c.contour;
        b.lineWidth = 1;
        b.stroke();
      }
    };
    const pt = (id) => this.points[stops.findIndex((s) => s.id === id)];
    if (!this.narrow) {
      blob(W * .04, H * .27, 175 * S, 130 * S, 1.3);
      const by = pt("beyond");
      if (by) blob(by.x - 20 * S, by.y + 10 * S, 190 * S, 160 * S, 4.1);
    }

    // a winding airway / river line
    b.save();
    b.strokeStyle = c.ice;
    b.globalAlpha = .55;
    b.lineWidth = 1.4;
    b.setLineDash([7, 5]);
    b.beginPath();
    for (let i = 0; i <= 80; i += 1) {
      const t = i / 80;
      const x = W * (.6 + .05 * Math.sin(t * 5.2) + .04 * Math.sin(t * 11 + 1)) + t * W * .05;
      const y = t * H;
      i ? b.lineTo(x, y) : b.moveTo(x, y);
    }
    b.stroke();
    b.setLineDash([]);
    b.globalAlpha = .25;
    b.beginPath();
    b.arc(W * .52, H * 1.18, H * .6, Math.PI * 1.1, Math.PI * 1.75);
    b.stroke();
    b.restore();

    // lat/long grid with tick marks
    b.save();
    b.strokeStyle = c.grid;
    b.lineWidth = 1;
    const lonX = (lon) => (lon - CHART_GEO.west) / (CHART_GEO.east - CHART_GEO.west) * W;
    const latY = (lat) => (CHART_GEO.north - lat) / (CHART_GEO.north - CHART_GEO.south) * H;
    for (const lon of [-122.5, -122]) {
      const x = lonX(lon);
      b.beginPath(); b.moveTo(x, 0); b.lineTo(x, H); b.stroke();
      for (let y = 12; y < H; y += 22) { b.beginPath(); b.moveTo(x - 3, y); b.lineTo(x + 3, y); b.stroke(); }
    }
    const y = latY(47.5);
    b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke();
    for (let x = 10; x < W; x += 22) { b.beginPath(); b.moveTo(x, y - 3); b.lineTo(x, y + 3); b.stroke(); }
    b.restore();

    // airspace decorations around special waypoints
    b.save();
    b.strokeStyle = c.ice;
    b.lineWidth = 1.4;
    stops.forEach((s, i) => {
      const p = this.points[i];
      if (!p || !s.area) return;
      if (s.area === "range") {
        b.globalAlpha = .35;
        b.beginPath(); b.arc(p.x, p.y, 86 * S, 0, TAU); b.stroke();
      }
      if (s.area === "compass") {
        const r = 58 * S;
        b.globalAlpha = .9;
        b.beginPath(); b.arc(p.x, p.y, r, 0, TAU); b.stroke();
        for (let k = 0; k < 72; k += 1) {
          const a = k / 72 * TAU, len = k % 6 === 0 ? 9 : 4;
          b.beginPath();
          b.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
          b.lineTo(p.x + Math.cos(a) * (r - len * S), p.y + Math.sin(a) * (r - len * S));
          b.stroke();
        }
        b.fillStyle = c.ice;
        b.beginPath();
        b.moveTo(p.x + r * .6, p.y - r * .92); b.lineTo(p.x + r * .82, p.y - r * .7); b.lineTo(p.x + r * .52, p.y - r * .68);
        b.closePath(); b.fill();
      }
      if (s.area === "controlled") {
        const poly = [[-28, -34], [92, -46], [78, 34], [26, 52], [-30, 40]].map(([dx, dy]) => [p.x + dx * S, p.y + dy * S]);
        b.globalAlpha = .9;
        b.beginPath(); poly.forEach(([x, y], k) => (k ? b.lineTo(x, y) : b.moveTo(x, y))); b.closePath(); b.stroke();
        // hatch ticks on the inside of each edge
        b.lineWidth = 1;
        for (let k = 0; k < poly.length; k += 1) {
          const [x1, y1] = poly[k], [x2, y2] = poly[(k + 1) % poly.length];
          const len = Math.hypot(x2 - x1, y2 - y1), nx = (y2 - y1) / len, ny = -(x2 - x1) / len;
          for (let t = 6; t < len; t += 7) {
            const x = x1 + (x2 - x1) * t / len, y = y1 + (y2 - y1) * t / len;
            b.beginPath(); b.moveTo(x, y); b.lineTo(x - nx * 6 * S, y - ny * 6 * S); b.stroke();
          }
        }
      }
      if (s.area === "protected") {
        const poly = [[-110, -70], [70, -58], [86, 40], [10, 92], [-96, 70]].map(([dx, dy]) => [p.x + dx * S, p.y + dy * S]);
        b.globalAlpha = .9;
        b.fillStyle = c.ice;
        for (let k = 0; k < poly.length; k += 1) {
          const [x1, y1] = poly[k], [x2, y2] = poly[(k + 1) % poly.length];
          const len = Math.hypot(x2 - x1, y2 - y1);
          for (let t = 0; t < len; t += 7) {
            b.beginPath(); b.arc(x1 + (x2 - x1) * t / len, y1 + (y2 - y1) * t / len, 1.3, 0, TAU); b.fill();
          }
        }
      }
    });
    b.restore();
  }

  // ---- simulation -------------------------------------------------------------------
  setActive(index) {
    if (index === this.active) return;
    this.active = index;
    this.dimUnder(index);
    this.onActive?.(index);
  }

  /** While a figure is held, fade the other waypoint labels it sits on, so it reads whole. */
  dimUnder(index) {
    const hold = index === null ? null : this.holds[index];
    const size = this.shapeSize(), box = this.canvas.getBoundingClientRect();
    const l = hold && hold.x - size * 1.12, r = hold && hold.x + size * 1.12, t = hold && hold.y - size * 1.12, b = hold && hold.y + size + 38 * this.scale;
    this.markers.forEach((marker, k) => {
      const el = marker.closest(".waypoint");
      if (!el) return;
      let covered = false;
      if (hold && k !== index) {
        const w = el.getBoundingClientRect(), wl = w.left - box.left, wt = w.top - box.top;
        covered = wl < r && l < wl + w.width && wt < b && t < wt + w.height;
      }
      el.toggleAttribute("data-dim", covered);
    });
  }

  formAt(index) {
    const hold = this.holds[index];
    this.setActive(index);
    this.formClock = 0;
    this.flock.setFormation(stops[index].shape, hold.x, hold.y, this.shapeSize());
  }

  flash(index) {
    const el = this.markers[index]?.closest(".waypoint");
    if (!el) return;
    el.removeAttribute("data-flash");
    void el.offsetWidth; // restart the CSS animation
    el.setAttribute("data-flash", "");
    clearTimeout(el._flash);
    el._flash = setTimeout(() => el.removeAttribute("data-flash"), 1000);
  }

  /** One fixed 1/60 s step of the whole chart. */
  stepFrame() {
    const t = (this.t += 1);
    this.clock += STEP;
    const W = this.width, top = 30, floor = this.floor;
    const fl = Math.min(floor, this.avoid ? this.avoid.y0 : floor), mid = (top + fl) / 2;
    const flock = this.flock, L = this.lead;
    let lead, travel = false;
    const free = this.mode === "free";

    if (!free) {
      const speed = this.narrow ? 2.9 : 4.1;
      if (L.state === "fly") {
        // fly the route leg by leg; running back to the start goes 2.8x faster
        const target = this.waypointDistance[L.next], ds = target - L.s;
        const step = speed * (ds < 0 ? 2.8 : 1);
        L.s = Math.abs(ds) > step ? L.s + Math.sign(ds) * step : target;
        if (L.s === target) { L.state = "arrive"; L.arr = 0; }
        lead = this.pointAt(L.s);
        travel = true;
      } else if (L.state === "arrive") {
        // wait for the flock to catch up before forming (or stop waiting after ~3 s)
        L.arr += 1;
        const hold = this.holds[L.next], c = flock.centroid();
        lead = hold;
        travel = true;
        if ((L.arr > 10 && Math.hypot(c.x - hold.x, c.y - hold.y) < this.shapeSize() * 2.4) || L.arr > 170) {
          this.formAt(L.next);
          L.state = "form";
        }
      } else if (L.state === "form") {
        lead = this.holds[L.next];
        if (flock.locked) { L.state = "hold"; L.clock = HOLD_STEPS; }
      } else {
        lead = this.holds[L.next];
        L.clock -= 1;
        if (L.clock <= 0) {
          flock.clearFormation();
          this.setActive(null);
          L.next = (L.next + 1) % this.points.length;
          L.state = "fly";
        }
      }
    } else {
      // free flight: the flock wanders slowly about the open chart
      lead = { x: W * (.5 + .38 * Math.sin(t * .0041)), y: mid + (fl - top) * .3 * Math.sin(t * .0097 + 1.3) };
    }

    // the predator follows the pointer; in free flight it also roams by itself. A pointer
    // resting on a waypoint (or a waypoint in keyboard focus) is asking for that stop's
    // figure, not chasing the swarm: on smaller charts the figure sits within the predator's
    // reach of its waypoint, and would never form
    const P = this.predator;
    if (this.pointer && this.hover === null) { P.x += (this.pointer.x - P.x) * .4; P.y += (this.pointer.y - P.y) * .4; P.on = true; }
    else if (free && this.hover === null) {
      P.x += (W * (.5 + .56 * Math.sin(t * .0057 + 2.1)) - P.x) * .06;
      P.y += (mid + (fl - top) * .5 * Math.sin(t * .0139 + .4) - P.y) * .06;
      P.on = true;
    } else P.on = false;

    // a formed shape stays in its hold, breathing or playing its own motion
    if (flock.form && this.active !== null) {
      this.formClock += 1;
      const hold = this.holds[this.active];
      flock.placeFormation(hold.x, hold.y, this.formClock);
    }

    flock.step({ lead, travel, free, predator: P, avoid: this.avoid, floor });

    // the shape just locked in: its stop flashes and a ring of light bursts from it
    if (flock.justLocked && this.active !== null) {
      this.flash(this.active);
      this.rings.push({ x: this.points[this.active].x, y: this.points[this.active].y, t: 0 });
    }

    // pulses run the route on their own, flashing each stop as they pass it
    const pulseSpeed = this.narrow ? 3.2 : 4.4, span = this.routeLength + (this.narrow ? 160 : 260);
    this.pulses = this.pulses.map((d0) => {
      let d1 = d0 + pulseSpeed;
      // round the end, a pulse starts again from the first stop, which it passes at once
      if (d1 >= span) { d1 -= span; d0 = -1; }
      this.waypointDistance.forEach((wd, i) => { if (wd > d0 && wd <= d1) this.flash(i); });
      return d1;
    });
    this.rings = this.rings.map((r) => ({ ...r, t: r.t + STEP })).filter((r) => r.t < 1.4);
  }

  // ---- drawing --------------------------------------------------------------------------
  stroke(from, to, width, color, alpha) {
    const ink = this.ink;
    ink.beginPath();
    let started = false;
    for (const p of this.route) {
      if (p.d < from) continue;
      if (p.d > to) break;
      started ? ink.lineTo(p.x, p.y) : ink.moveTo(p.x, p.y);
      started = true;
    }
    const end = this.pointAt(to);
    if (started) ink.lineTo(end.x, end.y);
    ink.lineWidth = width;
    ink.strokeStyle = color;
    ink.globalAlpha = alpha;
    ink.stroke();
  }

  paint() {
    if (!this.width || !this.route) return;
    const ink = this.ink, c = this.colors, S = this.scale, L = this.routeLength;
    ink.clearRect(0, 0, this.width, this.height);
    ink.drawImage(this.backdrop, 0, 0, this.width, this.height);
    ink.save();
    ink.lineCap = "round";
    ink.lineJoin = "round";

    // the route: soft glow, solid line, bright core
    this.stroke(0, L, 10 * S, c.signal, .14);
    this.stroke(0, L, 3 * S, c.signal, .95);
    this.stroke(0, L, 1.1, c.light, .8);

    // the route the leader has flown glows brighter
    if (this.mode === "route") {
      const done = this.lead.s;
      this.stroke(0, done, 6 * S, c.light, .32);
      ink.setLineDash([2, 9]);
      ink.lineDashOffset = -this.clock * 40;
      this.stroke(Math.max(0, done - 260 * S), done, 2.4 * S, c.light, .95);
      ink.setLineDash([]);
    }

    // searchlight beams sweep from the active waypoint
    const beamFrom = this.points[this.active ?? 0];
    if (beamFrom && c.glow) {
      ink.globalCompositeOperation = "lighter";
      for (const offset of [0, 2.2]) {
        const a = this.clock * .35 + offset, len = 230 * S, spreadA = .2;
        const g = ink.createRadialGradient(beamFrom.x, beamFrom.y, 4, beamFrom.x, beamFrom.y, len);
        g.addColorStop(0, c.light);
        g.addColorStop(1, "transparent");
        ink.fillStyle = g;
        ink.globalAlpha = .26;
        ink.beginPath();
        ink.moveTo(beamFrom.x, beamFrom.y);
        ink.arc(beamFrom.x, beamFrom.y, len, a - spreadA, a + spreadA);
        ink.closePath();
        ink.fill();
      }
      ink.globalCompositeOperation = "source-over";
    }

    // light pulses: a comet tail along the route and a glowing head
    const comet = (d) => {
      const tail = 120 * S;
      for (let k = 0; k < 10; k += 1) {
        const from = d - tail * (1 - k / 10), to = d - tail * (1 - (k + 1) / 10);
        if (to <= 0) continue;
        this.stroke(Math.max(0, from), to, (1.5 + k * .45) * S, c.light, (k + 1) / 10 * .9);
      }
      const p = this.pointAt(d);
      const g = ink.createRadialGradient(p.x, p.y, 0, p.x, p.y, 18 * S);
      g.addColorStop(0, c.light);
      g.addColorStop(1, "transparent");
      ink.globalAlpha = .9;
      ink.fillStyle = g;
      ink.fillRect(p.x - 18 * S, p.y - 18 * S, 36 * S, 36 * S);
      ink.globalAlpha = 1;
      ink.fillStyle = c.particle;
      ink.beginPath(); ink.arc(p.x, p.y, 2.6 * S, 0, TAU); ink.fill();
    };
    for (const d of this.pulses ?? []) if (d <= L) comet(d);
    if (this.mode === "route" && this.lead.state === "fly") comet(this.lead.s);

    // arrival rings
    for (const r of this.rings) {
      ink.globalAlpha = Math.max(0, 1 - r.t / 1.4) * .9;
      ink.strokeStyle = c.light;
      ink.lineWidth = 2;
      ink.beginPath(); ink.arc(r.x, r.y, (14 + r.t * 60) * S, 0, TAU); ink.stroke();
    }

    // dotted link from the active waypoint to the swarm while it is still gathering
    if (this.active !== null) {
      const from = this.points[this.active], to = this.flock.centroid();
      const d = Math.hypot(to.x - from.x, to.y - from.y);
      if (d > 70 * S) {
        ink.setLineDash([2, 6]);
        ink.globalAlpha = .75;
        ink.strokeStyle = c.light;
        ink.lineWidth = 1.4;
        ink.beginPath(); ink.moveTo(from.x, from.y); ink.lineTo(to.x, to.y); ink.stroke();
        ink.setLineDash([]);
      }
    }
    ink.restore();

    this.flock.draw(ink, c, this.narrow ? .85 : 1);

    // name the shape in the hold
    if (this.flock.form && this.active !== null && this.flock.locked) {
      const f = this.flock.form;
      ink.save();
      ink.font = `700 ${Math.max(10, 11.5 * S)}px "Barlow Condensed", sans-serif`;
      ink.letterSpacing = "1.5px";
      ink.fillStyle = c.signal;
      ink.textAlign = "center";
      const caption = `${stops[this.active].noun} in the hold`.toUpperCase(), cy = f.cy + f.size + 26 * S;
      ink.strokeStyle = c.map;
      ink.lineWidth = 5;
      ink.lineJoin = "round";
      ink.strokeText(caption, f.cx, cy);
      ink.fillText(caption, f.cx, cy);
      ink.restore();
    }
  }

  // ---- loop ---------------------------------------------------------------------------------
  schedule() {
    // built before the stage had a size (a hidden tab, say): fit now if it has one
    if (!this.width) {
      const box = this.canvas.getBoundingClientRect();
      if (box.width && box.height) { this.fit(); return; }
    }
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.last = 0;
    if (this.playing && this.visible && !document.hidden && this.width) this.frame = requestAnimationFrame(this.tick);
    else this.paint();
  }

  tick(now) {
    // fixed 1/60 s steps, however often the screen refreshes
    this.acc += this.last ? Math.min((now - this.last) / 1000, .1) : STEP;
    this.last = now;
    let steps = 0;
    while (this.acc >= STEP && steps < 4) { this.stepFrame(); this.acc -= STEP; steps += 1; }
    if (steps === 4) this.acc = 0;
    this.paint();
    this.frame = requestAnimationFrame(this.tick);
  }
}
