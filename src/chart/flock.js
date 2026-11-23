import { sampleShape, shapeLength } from "./shapes.js";

// A flock of chevron agents ("^") steered by three classic boid rules plus goals:
//   separation  — steer away from flockmates that are too close
//   alignment   — steer toward the average heading of nearby flockmates
//   cohesion    — steer toward the centre of nearby flockmates
//   goal        — seek the lead pulse / pointer, or *arrive* at a formation slot
// Light pulses travelling the route sweep nearby agents along the route direction.

const TAU = Math.PI * 2;
const NEIGHBOR_CAP = 24; // only the first few neighbours count — keeps 720 agents cheap

export class Flock {
  constructor() {
    this.n = 0;
    this.width = this.height = 0;
    this.scale = 1;
    this.form = null;
    this.aligned = 0;
  }

  resize(width, height, count, scale) {
    const fresh = count !== this.n;
    this.width = width;
    this.height = height;
    this.scale = scale;
    // tuning, in pixels and pixels/second at the current chart scale
    this.perception = 30 * scale;
    this.separation = 11 * scale;
    this.maxSpeed = 136 * scale;
    this.minSpeed = 40 * scale;
    this.maxForce = 340 * scale;
    this.size = Math.max(3.1, 4.4 * scale);
    if (fresh) this.seed(count);
    this.cell = this.perception;
    this.cols = Math.ceil(width / this.cell) + 1;
    this.rows = Math.ceil(height / this.cell) + 1;
    this.heads = new Int32Array(this.cols * this.rows);
    if (this.form) this.setFormation(this.form.shape, this.form.cx, this.form.cy, this.form.size);
  }

  seed(count) {
    this.n = count;
    const make = () => new Float32Array(count);
    this.x = make(); this.y = make(); this.vx = make(); this.vy = make();
    this.heading = make(); this.flash = make(); this.phase = make(); this.reach = make();
    this.slot = new Int32Array(count).fill(-1);
    this.tone = new Uint8Array(count);
    this.next = new Int32Array(count);
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * 140 * this.scale;
      this.x[i] = this.width * .2 + Math.cos(a) * r;
      this.y[i] = this.height * .32 + Math.sin(a) * r * .7;
      this.heading[i] = Math.random() * TAU;
      this.vx[i] = Math.cos(this.heading[i]) * this.minSpeed;
      this.vy[i] = Math.sin(this.heading[i]) * this.minSpeed;
      this.phase[i] = Math.random() * TAU;
      this.reach[i] = Math.sqrt(Math.random());
      // 0 bright, 1 mid, 2 dim (depth) — 3 accent
      const k = Math.random();
      this.tone[i] = k < .14 ? 3 : k < .58 ? 0 : k < .84 ? 1 : 2;
    }
  }

  /** Combine: the agents nearest the target take evenly spaced slots on the shape outline. */
  setFormation(shape, cx, cy, size) {
    this.slot.fill(-1);
    // one slot every ~3.4px of outline: dense enough to read, loose enough to settle
    const count = Math.max(60, Math.min(Math.round(this.n * .62), Math.round(shapeLength(shape) * size / 3.2)));
    const points = sampleShape(shape, count);
    this.form = { shape, cx, cy, size, rot: 0, points, sx: new Float32Array(count), sy: new Float32Array(count), vx: 0, vy: 0 };
    // pick the nearest agents, then match agents to slots by angle so paths don't cross
    const order = Array.from({ length: this.n }, (_, i) => i)
      .sort((a, b) => ((this.x[a] - cx) ** 2 + (this.y[a] - cy) ** 2) - ((this.x[b] - cx) ** 2 + (this.y[b] - cy) ** 2))
      .slice(0, count)
      .sort((a, b) => Math.atan2(this.y[a] - cy, this.x[a] - cx) - Math.atan2(this.y[b] - cy, this.x[b] - cx));
    const slots = points.map((p, k) => k)
      .sort((a, b) => Math.atan2(points[a][1], points[a][0]) - Math.atan2(points[b][1], points[b][0]));
    order.forEach((agent, k) => { this.slot[agent] = slots[k]; });
    this.placeFormation(cx, cy, 0);
  }

  /** Move the formed shape (the holding pattern) without re-assigning slots. */
  placeFormation(cx, cy, rot, dt = 0) {
    const f = this.form;
    if (!f) return;
    // the shape's own velocity, fed forward so agents ride the moving shape without lagging
    if (dt) { f.vx = (cx - f.cx) / dt; f.vy = (cy - f.cy) / dt; }
    f.cx = cx; f.cy = cy; f.rot = rot;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let k = 0; k < f.points.length; k += 1) {
      const [px, py] = f.points[k];
      f.sx[k] = cx + (px * c - py * s) * f.size;
      f.sy[k] = cy + (px * s + py * c) * f.size;
    }
  }

  clearFormation() {
    this.form = null;
    this.slot.fill(-1);
  }

  /**
   * ctx.goal     {x,y} the swarm seeks (lead pulse, pointer, or hold centre)
   * ctx.spread   how wide the free agents spread around the goal
   * ctx.innerSpread  keep free agents at least this far out (a ring around a formed shape)
   * ctx.pointer  {x,y} or null — the pointer pushes agents aside
   * ctx.pulses   [{x,y,tx,ty}] light pulses on the route (tx,ty = route direction)
   */
  step(dt, ctx, clock) {
    const { n, x, y, vx, vy, slot, flash, phase, reach, heading } = this;
    const P = this.perception, P2 = P * P, S2 = this.separation ** 2;
    const maxSpeed = this.maxSpeed, minSpeed = this.minSpeed, maxForce = this.maxForce;
    const form = this.form;

    // spatial grid (linked lists) for neighbour lookups
    const { cols, rows, cell, heads, next } = this;
    heads.fill(-1);
    for (let i = 0; i < n; i += 1) {
      const c = Math.min(cols - 1, Math.max(0, (x[i] / cell) | 0));
      const r = Math.min(rows - 1, Math.max(0, (y[i] / cell) | 0));
      const key = r * cols + c;
      next[i] = heads[key];
      heads[key] = i;
    }

    const goal = ctx.goal;
    const spread = ctx.spread ?? 60;
    const pointer = ctx.pointer;
    const pulses = ctx.pulses ?? [];
    const pulseR = 64 * this.scale;
    const avoidR = 46 * this.scale;
    let meanX = 0, meanY = 0, alignedCount = 0;

    for (let i = 0; i < n; i += 1) {
      const xi = x[i], yi = y[i];
      let ax = 0, ay = 0;
      let count = 0, sumVx = 0, sumVy = 0, sumX = 0, sumY = 0, sepX = 0, sepY = 0;
      const ci = (xi / cell) | 0, ri = (yi / cell) | 0;
      outer: for (let r = ri - 1; r <= ri + 1; r += 1) {
        if (r < 0 || r >= rows) continue;
        for (let c = ci - 1; c <= ci + 1; c += 1) {
          if (c < 0 || c >= cols) continue;
          for (let j = heads[r * cols + c]; j !== -1; j = next[j]) {
            if (j === i) continue;
            const dx = x[j] - xi, dy = y[j] - yi;
            const d2 = dx * dx + dy * dy;
            if (d2 > P2) continue;
            count += 1;
            sumVx += vx[j]; sumVy += vy[j]; sumX += x[j]; sumY += y[j];
            if (d2 < S2) { const inv = 1 / (d2 + .01); sepX -= dx * inv; sepY -= dy * inv; }
            if (count >= NEIGHBOR_CAP) break outer;
          }
        }
      }

      const formed = slot[i] >= 0 && form;
      const wSep = formed ? .12 : 1.8, wAli = formed ? .05 : .9, wCoh = formed ? 0 : .55;
      const steer = (dx, dy, weight, limit = maxForce) => {
        const m = Math.hypot(dx, dy);
        if (m > limit) { dx = dx / m * limit; dy = dy / m * limit; }
        ax += dx * weight; ay += dy * weight;
      };

      if (count) {
        const am = Math.hypot(sumVx, sumVy) || 1;
        steer(sumVx / am * maxSpeed - vx[i], sumVy / am * maxSpeed - vy[i], wAli);
        if (wCoh) {
          const cx = sumX / count - xi, cy = sumY / count - yi;
          const cm = Math.hypot(cx, cy) || 1;
          steer(cx / cm * maxSpeed - vx[i], cy / cm * maxSpeed - vy[i], wCoh);
        }
        const sm = Math.hypot(sepX, sepY);
        if (sm) steer(sepX / sm * maxSpeed - vx[i], sepY / sm * maxSpeed - vy[i], wSep);
      }

      // goal: arrive at a formation slot, or seek the goal with a personal swirl offset
      let distToSlot = Infinity;
      if (formed) {
        const k = slot[i];
        const dx = form.sx[k] - xi, dy = form.sy[k] - yi;
        distToSlot = Math.hypot(dx, dy);
        const slow = 46 * this.scale;
        const speed = distToSlot < slow ? maxSpeed * distToSlot / slow : maxSpeed;
        const inv = distToSlot ? 1 / distToSlot : 0;
        steer(form.vx + dx * inv * speed - vx[i], form.vy + dy * inv * speed - vy[i], 3.2, maxForce * 2);
      } else if (goal) {
        const swirl = phase[i] + clock * (i % 2 ? .55 : -.42);
        const inner = ctx.innerSpread ?? 0;
        const r = inner + reach[i] * (spread - inner);
        const tx = goal.x + Math.cos(swirl) * r, ty = goal.y + Math.sin(swirl) * r * .72;
        const dx = tx - xi, dy = ty - yi;
        const d = Math.hypot(dx, dy) || 1;
        const slow = 90 * this.scale;
        const speed = d < slow ? Math.max(minSpeed, maxSpeed * d / slow) : maxSpeed;
        steer(dx / d * speed - vx[i], dy / d * speed - vy[i], 1);
      }

      // the pointer pushes agents aside
      if (pointer) {
        const dx = xi - pointer.x, dy = yi - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < avoidR && d > .1) steer(dx / d * maxForce, dy / d * maxForce, 2 * (1 - d / avoidR), maxForce * 2);
      }

      // light pulses sweep agents along the route and light them up
      let boosted = false;
      for (const p of pulses) {
        const dx = p.x - xi, dy = p.y - yi;
        const d = Math.hypot(dx, dy);
        if (d < pulseR) {
          const k = 1 - d / pulseR;
          ax += (p.tx * maxForce * 1.5 + dx / (d || 1) * maxForce * .35) * k * (formed ? .25 : 1);
          if (k > .25) { flash[i] = 1; boosted = true; }
        }
      }

      // a little wander keeps the cloud alive
      ax += (Math.random() - .5) * maxForce * .22;
      ay += (Math.random() - .5) * maxForce * .22;

      // stay on the chart
      const m = 18 * this.scale;
      if (xi < m) ax += maxForce; else if (xi > this.width - m) ax -= maxForce;
      if (yi < m) ay += maxForce; else if (yi > this.height - m) ay -= maxForce;

      vx[i] += ax * dt;
      vy[i] += ay * dt;
      let speed = Math.hypot(vx[i], vy[i]);
      const cap = maxSpeed * (boosted || flash[i] > .6 ? 1.7 : 1);
      const floor = formed && distToSlot < 10 * this.scale ? 0 : minSpeed;
      if (speed > cap) { vx[i] *= cap / speed; vy[i] *= cap / speed; speed = cap; }
      else if (speed < floor && speed > 0) { vx[i] *= floor / speed; vy[i] *= floor / speed; speed = floor; }
      if (formed && distToSlot < 4 * this.scale) { vx[i] = form.vx + (vx[i] - form.vx) * .86; vy[i] = form.vy + (vy[i] - form.vy) * .86; }
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
      if (speed > 6) heading[i] = Math.atan2(vy[i], vx[i]);
      flash[i] = Math.max(0, flash[i] - dt * 1.3);

      if (formed && distToSlot < 6 * this.scale) alignedCount += 1;
      else if (speed > 1) { meanX += vx[i] / speed; meanY += vy[i] / speed; }
    }

    // share of agents heading with the flock (or locked into the shape)
    const mm = Math.hypot(meanX, meanY);
    if (mm) {
      const ux = meanX / mm, uy = meanY / mm;
      for (let i = 0; i < n; i += 1) {
        if (slot[i] >= 0 && form && Math.hypot(form.sx[slot[i]] - x[i], form.sy[slot[i]] - y[i]) < 6 * this.scale) continue;
        const s = Math.hypot(vx[i], vy[i]);
        if (s > 1 && (vx[i] * ux + vy[i] * uy) / s > .92) alignedCount += 1;
      }
    }
    this.aligned = Math.round(alignedCount / n * 100);
  }

  centroid() {
    let sx = 0, sy = 0;
    for (let i = 0; i < this.n; i += 1) { sx += this.x[i]; sy += this.y[i]; }
    return { x: sx / this.n, y: sy / this.n };
  }

  draw(ink, colors) {
    const { n, x, y, heading, tone, flash } = this;
    const L = this.size;
    const slot = this.slot;
    const groups = [
      { color: colors.particle, alpha: .98, test: (i) => slot[i] >= 0 || tone[i] === 0 },
      { color: colors.particle, alpha: .55, test: (i) => slot[i] < 0 && tone[i] === 1 },
      { color: colors.particle, alpha: .28, test: (i) => slot[i] < 0 && tone[i] === 2 },
      { color: colors.signal, alpha: .95, test: (i) => slot[i] < 0 && tone[i] === 3 },
    ];
    ink.save();
    ink.lineCap = "round";
    ink.lineJoin = "round";
    ink.lineWidth = Math.max(1.05, 1.3 * this.scale);
    const chevron = (i) => {
      const c = Math.cos(heading[i]), s = Math.sin(heading[i]);
      const bx = x[i] - c * L * .55, by = y[i] - s * L * .55;
      ink.moveTo(bx - s * L * .72, by + c * L * .72);
      ink.lineTo(x[i] + c * L * .7, y[i] + s * L * .7);
      ink.lineTo(bx + s * L * .72, by - c * L * .72);
    };
    for (const g of groups) {
      ink.beginPath();
      for (let i = 0; i < n; i += 1) if (flash[i] < .2 && g.test(i)) chevron(i);
      ink.strokeStyle = g.color;
      ink.globalAlpha = g.alpha;
      ink.stroke();
    }
    // agents a light pulse just swept glow in the route colour
    ink.beginPath();
    for (let i = 0; i < n; i += 1) if (flash[i] >= .2) chevron(i);
    ink.strokeStyle = colors.light;
    ink.globalAlpha = 1;
    ink.stroke();
    ink.restore();
  }
}
