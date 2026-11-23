import { CHART_GEO, stops } from "../content.js";
import { Flock } from "./flock.js";

// The chart: aeronautical-chart backdrop, the glowing career route, light pulses
// travelling along it, and the flock.
//
// "Fly the route": a lead pulse flies waypoint to waypoint. The swarm chases it; the
// pulse waits for the swarm when it falls behind. At each waypoint the pulse dwells,
// the swarm combines into that waypoint's shape and circles it (the hold), then the
// shape releases and the swarm follows the pulse onward.
// "Free flight": the swarm follows the pointer; hovering a waypoint forms its shape.
// In both modes ambient pulses keep running the route and sweep up any agents they pass.

const DWELL = 4.8; // seconds a waypoint holds the swarm
const TAU = Math.PI * 2;
const SAMPLES_PER_LEG = 22;

export class ChartEngine {
  constructor({ canvas, stage, markers, pointerEl, statsEl, onActive }) {
    Object.assign(this, { canvas, stage, markers, pointerEl, statsEl, onActive });
    this.ink = canvas.getContext("2d");
    this.backdrop = document.createElement("canvas");
    this.bink = this.backdrop.getContext("2d");
    this.flock = new Flock();
    this.mode = "route";
    this.playing = false;
    this.visible = true;
    this.pointer = null;
    this.hover = null;
    this.active = null;
    this.clock = 0;
    this.lead = { d: 0, next: 1, state: "fly", timer: 0 };
    this.pulses = [0, .36, .71]; // ambient pulses, as fractions of the route
    this.rings = [];
    this.holdAngle = 0;
    this.lastStats = 0;
    this.frame = 0;

    this.tick = this.tick.bind(this);
    this.fit = this.fit.bind(this);
    this.schedule = this.schedule.bind(this);
    this.restyle = this.restyle.bind(this);
    this.sizeObserver = new ResizeObserver(this.fit);
    this.sizeObserver.observe(stage);
    this.viewObserver = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.schedule(); });
    this.viewObserver.observe(stage);
    this.themeObserver = new MutationObserver(this.restyle);
    this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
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
    this.lead = { d: 0, next: 1, state: "fly", timer: 0 };
    this.flock.clearFormation();
    this.setActive(null);
  }

  setPointer(clientX, clientY) {
    if (clientX === null) { this.pointer = null; return; }
    const r = this.canvas.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    this.pointer = x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
    if (this.pointerEl) this.pointerEl.textContent = this.pointer ? this.coords(this.pointer.x, this.pointer.y) : "—";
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
    this.themeObserver.disconnect();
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
    this.holds = this.points.map((p) => this.holdFor(p));
    const count = Math.round(Math.max(200, Math.min(720, this.width * this.height / 1500)));
    this.flock.resize(this.width, this.height, count, this.scale);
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
    for (const selector of [".hero-copy", ".chart-controls"]) {
      const el = hero?.querySelector(selector);
      if (el && getComputedStyle(el).position === "absolute") this.obstacles.push(rel(el.getBoundingClientRect(), 14));
    }
  }

  shapeSize() { return (this.narrow ? 40 : 66) * this.scale; }

  /** Where the swarm holds for a waypoint: the nearby spot with the most open space around it. */
  holdFor(p) {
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
    let pick = null, score = -Infinity;
    for (const reach of [1.05, 1.4, 1.8, 2.3, 2.9]) {
      for (let k = 0; k < 8; k += 1) {
        const a = k / 8 * TAU + .2;
        const x = p.x + Math.cos(a) * need * reach * 1.25, y = p.y + Math.sin(a) * need * reach;
        if (!fits(x, y)) continue;
        // prefer close spots: a little penalty for reaching further out
        const c = Math.min(clearance(x, y), need * 2.2) - reach * 4;
        if (c > score) { score = c; pick = { x, y }; }
      }
    }
    return pick ?? { x: Math.min(Math.max(p.x, size * 1.4), W - size * 1.4), y: Math.min(Math.max(p.y + need, size * 1.3), H - size * 1.4) };
  }

  coords(x, y) {
    const lon = CHART_GEO.west + (x / this.width) * (CHART_GEO.east - CHART_GEO.west);
    const lat = CHART_GEO.north - (y / this.height) * (CHART_GEO.north - CHART_GEO.south);
    const fmt = (v, pos, neg) => {
      const a = Math.abs(v), deg = Math.floor(a), min = (a - deg) * 60;
      return `${deg}°${min.toFixed(1).padStart(4, "0")}'${v >= 0 ? pos : neg}`;
    };
    return `${fmt(lat, "N", "S")} ${fmt(lon, "E", "W")}`;
  }

  // ---- theme --------------------------------------------------------------------
  readColors() {
    const cs = getComputedStyle(this.stage);
    const fallback = { "--map": "#0d2345", "--terrain": "#173a6c", "--contour": "rgba(122,162,224,.28)", "--ice": "#6e9ee6", "--grid": "rgba(190,210,240,.16)",
      "--muted": "#a9b7ce", "--signal": "#f6ad3c", "--route-light": "#ffd27a", "--particle": "#eef3fb" };
    const v = (name) => cs.getPropertyValue(name).trim() || fallback[name];
    this.colors = {
      map: v("--map"), terrain: v("--terrain"), contour: v("--contour"), ice: v("--ice"), grid: v("--grid"),
      muted: v("--muted"), signal: v("--signal"), light: v("--route-light"), particle: v("--particle"),
      glow: document.documentElement.dataset.theme !== "light",
    };
  }

  restyle() {
    if (!this.stage.isConnected) return;
    this.readColors();
    this.drawBackdrop();
    this.paint();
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

    // lat/long grid with tick marks and labels
    b.save();
    b.strokeStyle = c.grid;
    b.fillStyle = c.muted;
    b.lineWidth = 1;
    b.font = `600 ${Math.max(10, 11 * S)}px "Barlow Condensed", sans-serif`;
    const lonX = (lon) => (lon - CHART_GEO.west) / (CHART_GEO.east - CHART_GEO.west) * W;
    const latY = (lat) => (CHART_GEO.north - lat) / (CHART_GEO.north - CHART_GEO.south) * H;
    for (const [lon, text] of [[-122.5, "122°30'W"], [-122, "122°00'W"]]) {
      const x = lonX(lon);
      b.beginPath(); b.moveTo(x, 0); b.lineTo(x, H); b.stroke();
      for (let y = 12; y < H; y += 22) { b.beginPath(); b.moveTo(x - 3, y); b.lineTo(x + 3, y); b.stroke(); }
      b.fillText(text, x + 6, 16);
    }
    const y = latY(47.5);
    b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke();
    for (let x = 10; x < W; x += 22) { b.beginPath(); b.moveTo(x, y - 3); b.lineTo(x, y + 3); b.stroke(); }
    b.fillText("47°30'N", 6, y - 6);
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
    this.onActive?.(index);
  }

  formAt(index) {
    const hold = this.holds[index];
    this.setActive(index);
    this.holdAngle = 0;
    this.flock.setFormation(stops[index].shape, hold.x, hold.y, this.shapeSize());
    this.rings.push({ x: this.points[index].x, y: this.points[index].y, t: 0 });
  }

  update(dt) {
    this.clock += dt;
    const S = this.scale;
    let goal = null, spread = 64 * S;

    if (this.mode === "route") {
      const lead = this.lead;
      if (lead.state === "fly") {
        const target = this.waypointDistance[lead.next];
        const here = this.pointAt(lead.d);
        const centre = this.flock.centroid();
        const behind = Math.hypot(centre.x - here.x, centre.y - here.y);
        // fly fast on open legs, ease into the waypoint, wait for the swarm if it lags
        let speed = Math.min(200 * S, Math.max(70 * S, (target - lead.d) * 1.6));
        if (behind > 170 * S) speed = 36 * S;
        lead.d = Math.min(target, lead.d + speed * dt);
        if (lead.d >= target - .5) {
          lead.state = "dwell";
          lead.timer = DWELL;
          this.formAt(lead.next);
        }
        goal = this.pointAt(lead.d);
      } else {
        lead.timer -= dt;
        if (lead.timer <= 0) {
          this.flock.clearFormation();
          lead.next += 1;
          lead.state = "fly";
          if (lead.next >= this.points.length) { lead.d = 0; lead.next = 1; }
          this.setActive(null);
        }
        goal = this.holds[this.active ?? 0];
        spread = 92 * S;
      }
    } else if (this.hover !== null) {
      goal = this.holds[this.hover];
      spread = 92 * S;
    } else {
      goal = this.pointer ?? {
        x: this.width * (.5 + .32 * Math.sin(this.clock * .21)),
        y: this.height * (.34 + .16 * Math.sin(this.clock * .33 + 1)),
      };
    }

    // the formed shape circles its hold (a slow holding pattern)
    if (this.flock.form && this.active !== null) {
      this.holdAngle += dt * .5;
      const hold = this.holds[this.active];
      const r = 16 * S;
      this.flock.placeFormation(hold.x + Math.cos(this.holdAngle) * r, hold.y + Math.sin(this.holdAngle) * r * .55,
        Math.sin(this.holdAngle * .5) * .1, dt);
    }

    // ambient pulses run the route continuously
    const pulseSpeed = 300 * S / this.routeLength;
    this.pulses = this.pulses.map((p) => (p + pulseSpeed * dt) % 1.12);
    const heads = this.pulses.filter((p) => p <= 1).map((p) => this.pointAt(p * this.routeLength));
    if (this.mode === "route" && this.lead.state === "fly") heads.push(this.pointAt(this.lead.d));

    const ring = this.flock.form ? this.flock.form.size * 1.75 : 0;
    if (ring) spread = this.flock.form.size * 3.2;
    this.flock.step(dt, { goal, spread, innerSpread: ring, pointer: this.pointer, pulses: heads }, this.clock);
    this.rings = this.rings.map((r) => ({ ...r, t: r.t + dt })).filter((r) => r.t < 1.4);

    if (this.clock - this.lastStats > .25 && this.statsEl) {
      this.lastStats = this.clock;
      this.statsEl.textContent = `${this.flock.n} agents, ${this.flock.aligned}% aligned`;
    }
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

    // the leg the lead pulse has flown glows brighter
    if (this.mode === "route") {
      const done = this.lead.d;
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
    for (const p of this.pulses) if (p <= 1) comet(p * L);
    if (this.mode === "route" && this.lead.state === "fly") comet(this.lead.d);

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

    this.flock.draw(ink, c);

    // name the shape in the hold
    if (this.flock.form && this.active !== null) {
      const f = this.flock.form;
      ink.save();
      ink.font = `700 ${Math.max(10, 11.5 * S)}px "Barlow Condensed", sans-serif`;
      ink.letterSpacing = "1.5px";
      ink.fillStyle = c.signal;
      ink.textAlign = "center";
      ink.fillText(`${stops[this.active].noun} in the hold`.toUpperCase(), f.cx, f.cy + f.size + 26 * S);
      ink.restore();
    }
  }

  // ---- loop ---------------------------------------------------------------------------------
  schedule() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.last = 0;
    if (this.playing && this.visible && !document.hidden && this.width) this.frame = requestAnimationFrame(this.tick);
    else this.paint();
  }

  tick(now) {
    const dt = this.last ? Math.min((now - this.last) / 1000, .05) : 1 / 60;
    this.last = now;
    this.update(dt);
    this.paint();
    this.frame = requestAnimationFrame(this.tick);
  }
}
