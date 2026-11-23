import { MOTION, breathe, sampleShape, shapeLength } from "./shapes.js";

// A flock of chevron agents, simulated in fixed 1/60 s steps (all rates below are per step).
//
// How agents interact
//  - neighbours within 52px: strong velocity matching (alignment), a very faint pull to
//    their centre (cohesion), and spacing that only acts inside an agent's own depth
//    layer (three layers), each agent keeping its own personal distance (15–29px)
//  - a smooth "wind" field drifts the whole flock instead of per-agent jitter
//  - excitement ripples: an excited agent excites its neighbours (then rests for a while),
//    so waves run through the flock; excited agents swerve and are drawn in the accent
//  - a predator (the pointer, or a roaming one in free flight) scatters agents near it,
//    and dents a formed shape, which closes again behind it
// Speed: every agent has its own cruising speed and eases toward it, between a floor and
// a ceiling. Agents in a formation may sprint to their slot, then point along the shape.
// A formed shape stays where it formed: it breathes, or (equalizer, waves) plays its own
// motion, so its agents don't all drift one way.

// Chevrons seated in a figure are drawn at a size that scales with it, and slots sit just
// over one chevron apart, so an outline reads as a clean chain rather than a braided band.
const figureLen = (size) => Math.min(4.8, Math.max(3, size / 15));
// seated: within 2.2px of its slot, with some slack when the slot itself is moving (equalizer, waves)
const isSeated = (form, s, x, y) => {
  const tol = 2.2 + 2.5 * Math.hypot(form.svx[s], form.svy[s]);
  return Math.abs(x - form.sx[s]) < tol && Math.abs(y - form.sy[s]) < tol;
};

const NEIGHBOR_R = 52;
const NEIGHBOR_R2 = NEIGHBOR_R * NEIGHBOR_R;
const EXCITE_R2 = 39 * 39;
const PREDATOR_R = 140;

export class Flock {
  constructor() {
    this.n = 0;
    this.width = this.height = 0;
    this.form = null;
    this.fw = 0; // formation weight: ramps 0 → 1 as a shape locks in
    this.order = 0; // polarisation: how strongly all headings agree (0..1)
    this.t = 0;
  }

  resize(width, height, count, at) {
    this.width = width;
    this.height = height;
    if (count !== this.n) this.seed(count, at);
    this.cols = Math.ceil(width / NEIGHBOR_R) + 2;
    this.rows = Math.ceil(height / NEIGHBOR_R) + 2;
    this.heads = new Int32Array(this.cols * this.rows);
  }

  seed(count, at = { x: this.width * .1, y: this.height * .4 }) {
    this.n = count;
    const f32 = () => new Float32Array(count);
    Object.assign(this, {
      x: f32(), y: f32(), vx: f32(), vy: f32(), fx: f32(), fy: f32(), hx: f32(), hy: f32(),
      z: f32(), excite: f32(), excite2: f32(), rest: f32(), turn: f32(), pref: f32(),
    });
    this.slot = new Int32Array(count).fill(-1);
    this.next = new Int32Array(count);
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 60;
      this.x[i] = at.x + Math.cos(a) * r;
      this.y[i] = at.y + Math.sin(a) * r;
      this.vx[i] = Math.cos(a) * .4;
      this.vy[i] = Math.sin(a) * .4;
      this.hx[i] = 1;
      this.z[i] = .3 + .2 * (i % 3);
      this.pref[i] = 2.3 + 1.3 * Math.random(); // personal cruising speed, px per step
    }
    if (this.form) this.setFormation(this.form.shape, this.form.cx, this.form.cy, this.form.size);
  }

  // ---- formations ------------------------------------------------------------------------
  setFormation(shape, cx, cy, size) {
    this.slot.fill(-1);
    this.fw = 0;
    this.locked = false;
    this.settled = 0;
    const spacing = figureLen(size) * 1.15;
    const count = Math.max(40, Math.min(Math.round(this.n * .62), Math.round(shapeLength(shape) * size / spacing)));
    const points = sampleShape(shape, count);
    // direction of the outline at each slot, so formed agents point along the shape
    const tangents = points.map((p, k) => {
      const a = points[Math.max(0, k - 1)], b = points[Math.min(count - 1, k + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy);
      return !m || m > .3 ? [1, 0] : [dx / m, dy / m];
    });
    let ex = 0, ey = 0;
    for (const [px, py] of points) { ex = Math.max(ex, Math.abs(px)); ey = Math.max(ey, Math.abs(py)); }
    const f32 = () => new Float32Array(count);
    this.form = { shape, cx, cy, size, ex: ex * size, ey: ey * size, age: 0, dt: 0, points, tangents, sx: f32(), sy: f32(), svx: f32(), svy: f32(), tx: f32(), ty: f32(), placed: false };
    // the agents nearest the shape take its slots, matched by angle so paths don't cross
    const order = Array.from({ length: this.n }, (_, i) => i)
      .sort((a, b) => ((this.x[a] - cx) ** 2 + (this.y[a] - cy) ** 2) - ((this.x[b] - cx) ** 2 + (this.y[b] - cy) ** 2))
      .slice(0, count)
      .sort((a, b) => Math.atan2(this.y[a] - cy, this.x[a] - cx) - Math.atan2(this.y[b] - cy, this.x[b] - cx));
    const slots = points.map((_, k) => k).sort((a, b) => Math.atan2(points[a][1], points[a][0]) - Math.atan2(points[b][1], points[b][0]));
    order.forEach((agent, k) => { this.slot[agent] = slots[k]; });
    this.placeFormation(cx, cy, 0);
  }

  /** Put the shape's slots where they are `dt` steps after it formed. */
  placeFormation(cx, cy, dt = 0) {
    const f = this.form;
    if (!f) return;
    f.cx = cx; f.cy = cy; f.dt = dt;
    const move = MOTION[f.shape], grow = move ? 1 : breathe(dt);
    for (let k = 0; k < f.points.length; k += 1) {
      let px = f.points[k][0], py = f.points[k][1], tx = f.tangents[k][0], ty = f.tangents[k][1];
      if (move) {
        const [mx, my, dir] = move(f.points[k], dt);
        px = mx; py = my;
        if (dir) { tx = dir[0]; ty = dir[1]; }
      }
      const x = cx + px * f.size * grow, y = cy + py * f.size * grow;
      // slot velocity (per step), fed forward so agents ride a moving slot without lag
      f.svx[k] = f.placed ? x - f.sx[k] : 0;
      f.svy[k] = f.placed ? y - f.sy[k] : 0;
      f.sx[k] = x; f.sy[k] = y;
      f.tx[k] = tx; f.ty[k] = ty;
    }
    f.placed = true;
  }

  clearFormation() {
    this.form = null;
    this.fw = 0;
    this.locked = false;
    this.settled = 0;
    this.slot.fill(-1);
  }

  // ---- one simulation step ------------------------------------------------------------------
  /**
   * ctx.lead       {x,y} what the flock follows: the leader on the route, or a wandering point
   * ctx.travel     true while the flock flies a leg of the route
   * ctx.free       true in free flight
   * ctx.predator   {x,y,on} the pointer, or a roaming predator
   * ctx.avoid      {x1,y0} keep out of the box left of x1 and below y0 (the headline)
   * ctx.floor      keep above this y (the controls)
   */
  step(ctx) {
    const t = (this.t += 1);
    const { n, x: X, y: Y, vx: VX, vy: VY, fx: FX, fy: FY, slot: SL, hx: HX, hy: HY, rest: RS } = this;
    const EX = this.excite, EX2 = this.excite2;
    const form = this.form;
    this.justLocked = false;
    // the pull into the slots ramps up over ~0.75 s; the figure only counts as locked (its
    // stop flashes, the caption shows) once most chevrons have actually reached their slot
    if (form && this.fw < 1) this.fw = Math.min(1, this.fw + .022);
    const fw = form ? this.fw : 0;
    const { lead, travel, free, predator: P, avoid, floor } = ctx;

    // agents left out of the shape circle it in a ring band, sized to the room around the
    // hold so it never runs into an edge or the headline (orbiting agents ride ~25px wide)
    let ringIn = 0, ringBand = 0;
    if (form) {
      const S = form.size;
      let room = Math.min(form.cx - 26, this.width - 26 - form.cx, form.cy - 30, floor - form.cy);
      if (avoid) room = Math.min(room, Math.hypot(Math.max(0, form.cx - avoid.x1), Math.max(0, avoid.y0 - form.cy)));
      const ringOut = Math.max(1.6 * S, Math.min(2.43 * S, room - 34));
      ringIn = Math.min(1.48 * S, ringOut - .35 * S);
      ringBand = ringOut - ringIn;
    }

    // spatial grid, one neighbourhood radius per cell
    const { cols, rows, heads, next } = this;
    heads.fill(-1);
    for (let i = 0; i < n; i += 1) {
      const c = Math.min(cols - 1, Math.max(0, (X[i] / NEIGHBOR_R) | 0)), r = Math.min(rows - 1, Math.max(0, (Y[i] / NEIGHBOR_R) | 0));
      next[i] = heads[r * cols + c];
      heads[r * cols + c] = i;
    }
    // in free flight, now and then a random agent gets excited, starting a ripple
    if (free && !form && t % 260 === 40) EX[(Math.random() * n) | 0] = 1;

    for (let i = 0; i < n; i += 1) {
      const s = SL[i], x = X[i], y = Y[i], layer = i % 3;
      const boids = s < 0 ? 1 : 1 - fw;
      let fx = 0, fy = 0, excited = 0, pushX = 0, pushY = 0;
      if (boids > .03) {
        let k = 0, cx = 0, cy = 0, ax = 0, ay = 0, sx = 0, sy = 0;
        const personal = 15 + ((i * 37) % 15), personal2 = personal * personal;
        const gx = (x / NEIGHBOR_R) | 0, gy = (y / NEIGHBOR_R) | 0;
        for (let oy = -1; oy <= 1; oy += 1) {
          const yy = gy + oy;
          if (yy < 0 || yy >= rows) continue;
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = gx + ox;
            if (xx < 0 || xx >= cols) continue;
            for (let j = heads[yy * cols + xx]; j >= 0; j = next[j]) {
              if (j === i) continue;
              const dx = X[j] - x, dy = Y[j] - y, d2 = dx * dx + dy * dy;
              if (d2 >= NEIGHBOR_R2) continue;
              k += 1; cx += X[j]; cy += Y[j]; ax += VX[j]; ay += VY[j];
              if (d2 < EXCITE_R2 && EX[j] > .6 && EX[j] < .82) excited = 1; // a ripple arriving
              if (d2 < personal2 && d2 > .01 && j % 3 === layer) {
                const d = Math.sqrt(d2);
                sx -= dx / d * (personal - d); sy -= dy / d * (personal - d);
              }
            }
          }
        }
        if (k) {
          // faint cohesion, strong alignment, layered separation
          fx = (cx / k - x) * .00028 + (ax / k - VX[i]) * .04 + sx * .05;
          fy = (cy / k - y) * .00028 + (ay / k - VY[i]) * .04 + sy * .05;
        }
        if (travel) {
          fx += (lead.x - x) * .0011; fy += (lead.y - y) * .0011;
        } else if (form) {
          // agents outside the shape circle it in a loose ring
          const dx = x - form.cx, dy = y - form.cy, d = Math.hypot(dx, dy) + .01;
          // the figure keeps a clear zone (an oval round it and the caption under it): the ring
          // always runs just outside it, and anyone inside drifts out, so the figure reads cleanly
          const edge = 1 / Math.hypot(dx / d / (form.ex + 16), dy / d / (dy < 0 ? form.ey + 16 : form.ey + 46));
          const rho = Math.max(ringIn + ringBand * ((i * .6180339) % 1), edge + 12);
          const pull = (rho - d) * .0022;
          fx += dx / d * pull - dy / d * .045; fy += dy / d * pull + dx / d * .045;
          if (fw > .2 && d < edge) { const push = (1 - d / edge) * .6 * fw; fx += dx / d * push; fy += dy / d * push; }
        } else {
          fx += (lead.x - x) * .0002; fy += (lead.y - y) * .0008;
        }
        // the wind: a smooth field that drifts the flock
        fx += .04 * Math.sin(.011 * y + .013 * t + .6 * Math.sin(.007 * x));
        fy += .035 * Math.cos(.009 * x - .017 * t);
        // excited agents swerve
        if (EX[i] > .05) {
          const sv = Math.hypot(VX[i], VY[i]) || 1, side = i & 1 ? 1 : -1;
          fx += -VY[i] / sv * side * EX[i] * .3; fy += VX[i] / sv * side * EX[i] * .3;
        }
      }
      // the predator scatters agents near it, and excites them
      if (P.on) {
        const dx = x - P.x, dy = y - P.y, d2 = dx * dx + dy * dy;
        if (d2 < PREDATOR_R * PREDATOR_R) {
          const d = Math.sqrt(d2) + .01, push = (PREDATOR_R - d) / PREDATOR_R * (s < 0 ? 1.15 : .9);
          pushX = dx / d * push; pushY = dy / d * push;
          if (d < 90) excited = 2;
        }
      }
      // excitement fires once, then the agent rests before it can fire again
      if (RS[i] > 0) RS[i] -= 1;
      if (excited && RS[i] <= 0 && EX[i] < .3) { EX2[i] = 1; RS[i] = excited > 1 ? 36 : 80; }
      else EX2[i] = EX[i] * .955;

      // agents in a formation fly to their slot, with the slot's motion fed forward
      if (s >= 0 && form) {
        let dvx = (form.sx[s] - x) * .09, dvy = (form.sy[s] - y) * .09;
        const dm = Math.hypot(dvx, dvy);
        if (dm > 5) { dvx = dvx / dm * 5; dvy = dvy / dm * 5; }
        const gx2 = (dvx + form.svx[s] - VX[i]) * .15, gy2 = (dvy + form.svy[s] - VY[i]) * .15;
        fx = fx * boids + gx2 * (1 - boids);
        fy = fy * boids + gy2 * (1 - boids);
      }
      // added after the slot blend, so the predator dents even a locked shape
      FX[i] = fx + pushX; FY[i] = fy + pushY;
    }
    this.excite = EX2; this.excite2 = EX;

    // integrate, hold each agent's speed band, ease headings, track how sharply it turns
    const hiFree = travel ? 4.7 : 4.1, loFree = 1.5;
    let ux = 0, uy = 0, sumX = 0, sumY = 0;
    for (let i = 0; i < n; i += 1) {
      const slotted = SL[i] >= 0 && form;
      const ovx = VX[i], ovy = VY[i], osp = Math.hypot(ovx, ovy) || .001;
      let vx = ovx + FX[i], vy = ovy + FY[i];
      if (!slotted || fw < .5) {
        if (Y[i] < 30) vy += (30 - Y[i]) * .05;
        if (Y[i] > floor) vy -= (Y[i] - floor) * .03;
        if (X[i] < 26) vx += (26 - X[i]) * .02;
        if (X[i] > this.width - 26) vx -= (X[i] - (this.width - 26)) * .02;
        if (avoid && X[i] < avoid.x1 && Y[i] > avoid.y0) {
          const up = Y[i] - avoid.y0, right = avoid.x1 - X[i];
          if (up < right) vy -= .2 + up * .03; else vx += .2 + right * .03;
        }
      }
      let sp = Math.hypot(vx, vy) || .001;
      if (!slotted) {
        const ns = sp + (this.pref[i] - sp) * .04; // ease toward its own cruising speed
        vx = vx / sp * ns; vy = vy / sp * ns; sp = ns;
        if (sp > hiFree) { vx = vx / sp * hiFree; vy = vy / sp * hiFree; sp = hiFree; }
        else if (sp < loFree) { vx = vx / sp * loFree; vy = vy / sp * loFree; sp = loFree; }
      } else {
        const lo = 1.5 * (1 - fw);
        if (sp > 6.2) { vx = vx / sp * 6.2; vy = vy / sp * 6.2; sp = 6.2; }
        else if (sp < lo && lo > 0) { vx = vx / sp * lo; vy = vy / sp * lo; sp = lo; }
      }
      const cross = Math.abs(ovx / osp * vy / sp - ovy / osp * vx / sp);
      this.turn[i] += (cross - this.turn[i]) * .25;
      VX[i] = vx; VY[i] = vy; X[i] += vx; Y[i] += vy;
      // headings follow the flight, and turn to the outline as the shape fades in
      const fly = slotted ? 1 - fw : 1;
      if (sp > .55 && fly > 0) { HX[i] += (vx / sp - HX[i]) * .5 * fly; HY[i] += (vy / sp - HY[i]) * .5 * fly; }
      if (slotted) {
        const k = SL[i];
        HX[i] += (form.tx[k] - HX[i]) * .12 * fw; HY[i] += (form.ty[k] - HY[i]) * .12 * fw;
      }
      // depth drifts gently within each agent's layer
      const zt = slotted ? .5 : .3 + .2 * (i % 3) + .14 * Math.sin(.006 * X[i] + .011 * t + i);
      this.z[i] += (zt - this.z[i]) * .035;
      sumX += X[i]; sumY += Y[i]; ux += vx / sp; uy += vy / sp;
    }
    this.cx = sumX / n; this.cy = sumY / n;
    if (form) {
      form.age += 1;
      let seated = 0, slotted = 0;
      for (let i = 0; i < n; i += 1) {
        const s = SL[i];
        if (s < 0) continue;
        slotted += 1;
        if (isSeated(form, s, X[i], Y[i])) seated += 1;
      }
      this.settled = slotted ? seated / slotted : 0;
      // locked once 88% are seated (or after ~4 s, if the pointer keeps scattering them)
      if (!this.locked && this.fw >= 1 && (this.settled >= .88 || form.age > 240)) { this.locked = true; this.justLocked = true; }
    }
    if (t % 15 === 0) {
      const phi = Math.hypot(ux, uy) / n;
      this.order = this.order ? this.order + (phi - this.order) * .5 : phi;
    }
  }

  centroid() { return { x: this.cx ?? this.width / 2, y: this.cy ?? this.height / 2 }; }

  // ---- drawing ------------------------------------------------------------------------------
  draw(g, colors, sizeScale = 1) {
    const { n, x: X, y: Y, hx: HX, hy: HY, z: Z, slot: SL, vx: VX, vy: VY, excite: EX, turn: TR } = this;
    const form = this.form, fw = this.fw;
    const chevron = (i, ox = 0, oy = 0, fixed = 0, spread = .5) => {
      const len = fixed || (2.2 + Z[i] * 6.6) * sizeScale, wid = len * spread;
      let hx = HX[i], hy = HY[i];
      const hl = Math.hypot(hx, hy) || 1;
      hx /= hl; hy /= hl;
      const bx = X[i] + ox, by = Y[i] + oy;
      g.moveTo(bx - hx * len * .5 - hy * wid, by - hy * len * .5 + hx * wid);
      g.lineTo(bx + hx * len * .5, by + hy * len * .5);
      g.lineTo(bx - hx * len * .5 + hy * wid, by - hy * len * .5 - hx * wid);
    };
    const held = form && fw > .6;
    const seatLen = form ? figureLen(form.size) : 0;
    // while a figure is held: chevrons seated in their slot are drawn as its crisp outline
    // (one still flying in looks like any other chevron), and chevrons passing through the
    // figure's clear zone are drawn faint
    const seated = new Uint8Array(n), faint = new Uint8Array(n);
    if (held) {
      for (let i = 0; i < n; i += 1) {
        const s = SL[i];
        if (s >= 0) {
          if (isSeated(form, s, X[i], Y[i])) seated[i] = 1;
          continue;
        }
        const dx = X[i] - form.cx, dy = Y[i] - form.cy;
        if (Math.hypot(dx / (form.ex + 16), dy / (dy < 0 ? form.ey + 16 : form.ey + 46)) < 1.05) faint[i] = 1;
      }
    }
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    // ground shadows, offset by each agent's height above the chart (a seated figure has none)
    g.strokeStyle = colors.shade;
    g.lineWidth = 1.7;
    g.beginPath();
    for (let i = 0; i < n; i += 1) if (!seated[i] && !faint[i]) chevron(i, 1.5 + Z[i] * 9, 2 + Z[i] * 13);
    g.stroke();
    // faint speed streaks behind fast agents
    g.strokeStyle = colors.particle;
    g.lineWidth = 1;
    g.globalAlpha = .2;
    g.beginPath();
    for (let i = 0; i < n; i += 1) {
      if (seated[i] || VX[i] * VX[i] + VY[i] * VY[i] < 9) continue;
      g.moveTo(X[i] - VX[i] * .8, Y[i] - VY[i] * .8);
      g.lineTo(X[i] - VX[i] * 4.2, Y[i] - VY[i] * 4.2);
    }
    g.stroke();
    // three depth layers; excited or sharply turning agents in the accent ink
    // while a figure is held, only real excitement (the pointer scattering them) lights up in
    // the accent, not the tight turns of the ring circling it
    const accent = (i) => EX[i] > .45 || (!held && TR[i] > .075);
    for (let layer = 0; layer < 3; layer += 1) {
      g.lineWidth = 1.05 + layer * .25;
      g.globalAlpha = .56 + layer * .22;
      for (const ink of [0, 1]) {
        g.strokeStyle = ink ? colors.signal : colors.particle;
        g.beginPath();
        for (let i = layer; i < n; i += 3) if (!seated[i] && !faint[i] && (accent(i) ? 1 : 0) === ink) chevron(i);
        g.stroke();
      }
    }
    if (held) {
      g.globalAlpha = .16;
      g.lineWidth = 1;
      g.strokeStyle = colors.particle;
      g.beginPath();
      for (let i = 0; i < n; i += 1) if (faint[i]) chevron(i);
      g.stroke();
      // the figure itself: slim chevrons in one even, bright stroke
      g.globalAlpha = .55 + .45 * fw;
      g.lineWidth = seatLen > 4 ? 1.3 : 1.1;
      g.strokeStyle = colors.particle;
      g.beginPath();
      for (let i = 0; i < n; i += 1) if (seated[i]) chevron(i, 0, 0, seatLen, .34);
      g.stroke();
    }
    g.restore();
  }
}
