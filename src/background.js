// Background: an AI-governance pipeline drawn as water (Canvas 2D, no WebGL).
//
//   AI-generated content pours in as a waterfall → intake pool
//   → splits into detector streams (copyright · IP · likeness · fairness)
//   → merges into risk scoring
//   → splits by confidence (auto-clear · human review · enforce)
//     (+ a "policy context · RAG" tributary feeding human review)
//   → merges into a governance decision → flows out to the audit log.
//
// Stream width = how much flows through it. Drops move faster mid-stream
// than near the banks, pools ripple, and the waterfall mists and splashes.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Normalised layout: x 0..1 across, y 0..1 down (values outside = off-screen).
const NODES = {
  intake:    { x: 0.5,  y: 0.115, label: 'AI-generated content', short: 'AI content', sub: 'intake' },
  copyright: { x: 0.13, y: 0.31,  label: 'copyright detection', short: 'copyright' },
  ip:        { x: 0.375, y: 0.31, label: 'IP infringement', short: 'IP' },
  likeness:  { x: 0.625, y: 0.31, label: 'likeness analysis', short: 'likeness' },
  fairness:  { x: 0.87, y: 0.31,  label: 'fairness eval', short: 'fairness', sub: 'text-to-image · demographic' },
  risk:      { x: 0.5,  y: 0.495, label: 'risk scoring', short: 'risk score', sub: 'unified score' },
  clear:     { x: 0.15, y: 0.675, label: 'auto-clear', short: 'auto-clear', sub: 'low risk' },
  review:    { x: 0.5,  y: 0.675, label: 'human review', short: 'review', sub: 'uncertain cases' },
  enforce:   { x: 0.85, y: 0.675, label: 'enforce', short: 'enforce', sub: 'high risk' },
  policy:    { x: 1.08, y: 0.575, source: true },
  decision:  { x: 0.5,  y: 0.86,  label: 'governance decision', short: 'decision' },
  out:       { x: 0.5,  y: 1.1,   sink: true },
};

// [from, to, width (px at 1440 wide), options]
const EDGES = [
  ['intake', 'copyright', 15], ['intake', 'ip', 12], ['intake', 'likeness', 12], ['intake', 'fairness', 15],
  ['copyright', 'risk', 15], ['ip', 'risk', 12], ['likeness', 'risk', 12], ['fairness', 'risk', 15],
  ['risk', 'clear', 24], ['risk', 'review', 10], ['risk', 'enforce', 14],
  ['policy', 'review', 6, { side: true, label: 'policy context · RAG', short: 'policy · RAG' }],
  ['clear', 'decision', 20], ['review', 'decision', 13], ['enforce', 'decision', 14],
  ['decision', 'out', 30, { label: 'audit log · governance evidence', short: 'audit log' }],
];

const SAMPLES = 48;

export function createBackgroundFlow() {
  const canvas = document.createElement('canvas');
  canvas.className = 'bg-flow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, S = 1, dpr = 1, compact = false;
  let xray = false;
  let obstacles = [];
  const OBSTACLE_SEL = '.topbar, .eyebrow, h1, .summary, .stats, .exp, .flow-card, .foot';
  function measureObstacles() {
    obstacles = [...document.querySelectorAll(OBSTACLE_SEL)]
      .filter((el) => el.offsetParent)
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height);
  }
  const blocked = (l, t, w, h) => obstacles.some((r) => l < r.right + 6 && l + w > r.left - 6 && t < r.bottom + 6 && t + h > r.top - 6);
  let C = { a: '#14b8a6', b: '#2563eb', ink: '#0f1720', bg: '#f6f7f9', dark: false };

  const edges = EDGES.map(([a, b, w, o = {}]) => ({ a, b, w0: w, ...o }));
  const outOf = {};
  edges.forEach((e, i) => (outOf[e.a] ||= []).push(i));
  const nodeIds = Object.keys(NODES);
  const pools = nodeIds.filter((id) => NODES[id].label).map((id) => ({ id, phase: Math.random() }));

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, f) => cs.getPropertyValue(n).trim() || f;
    C = { a: v('--flow-a', C.a), b: v('--flow-b', C.b), ink: v('--ink', C.ink), bg: v('--bg', C.bg), dark: cs.colorScheme.includes('dark') };
  }

  const P = (id) => ({ x: NODES[id].x * W, y: NODES[id].y * H });

  // ---- geometry -------------------------------------------------------------
  function buildEdge(e) {
    const p0 = P(e.a), p3 = P(e.b);
    let p1, p2;
    if (e.side) {
      const dx = p3.x - p0.x;
      p1 = { x: p0.x + dx * 0.55, y: p0.y };
      p2 = { x: p3.x + 40 * S, y: p3.y - 30 * S };
    } else {
      const dy = p3.y - p0.y;
      p1 = { x: p0.x, y: p0.y + dy * 0.55 };
      p2 = { x: p3.x, y: p3.y - dy * 0.55 };
    }
    e.w = Math.max(3, e.w0 * S);
    e.pts = [];
    e.cum = [0];
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i / SAMPLES, u = 1 - t;
      const x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
      const y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
      e.pts.push({ x, y });
      if (i) e.cum.push(e.cum[i - 1] + Math.hypot(x - e.pts[i - 1].x, y - e.pts[i - 1].y));
    }
    for (let i = 0; i <= SAMPLES; i++) {
      const a = e.pts[Math.max(0, i - 1)], b = e.pts[Math.min(SAMPLES, i + 1)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      e.pts[i].tx = (b.x - a.x) / l;
      e.pts[i].ty = (b.y - a.y) / l;
    }
    e.len = e.cum[SAMPLES];
    const path = new Path2D();
    e.pts.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)));
    e.path = path;
  }

  function at(e, d) {
    let lo = 0, hi = SAMPLES;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e.cum[m] < d) lo = m; else hi = m; }
    const d0 = e.cum[lo], d1 = e.cum[hi];
    const t = d1 > d0 ? (d - d0) / (d1 - d0) : 0;
    const a = e.pts[lo], b = e.pts[hi];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx: a.tx + (b.tx - a.tx) * t, ty: a.ty + (b.ty - a.ty) * t };
  }

  const poolR = (id) => {
    let m = 0;
    for (const e of edges) if (e.a === id || e.b === id) m = Math.max(m, e.w);
    return m * 0.9 + 8 * S;
  };

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth;
    H = window.innerHeight;
    compact = W < 760;
    S = Math.max(0.55, Math.min(1.35, Math.min(W / 1440, H / 900) * (compact ? 1.2 : 1)));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    edges.forEach(buildEdge);
    for (const p of pools) p.r = poolR(p.id);
  }

  // ---- particles --------------------------------------------------------------
  const weighted = (list) => {
    const total = list.reduce((s, i) => s + edges[i].w0, 0);
    let r = Math.random() * total;
    for (const i of list) { r -= edges[i].w0; if (r <= 0) return i; }
    return list[list.length - 1];
  };
  function startDrop(p) {
    p.edge = Math.random() < 0.08 ? outOf.policy[0] : weighted(outOf.intake);
    p.d = 0;
    p.lane = (Math.random() + Math.random() - 1) * 0.95; // denser mid-stream
    p.v = 0.8 + Math.random() * 0.5;
    return p;
  }
  let drops = [], falls = [], splashes = [];
  function seed() {
    const n = compact ? 130 : 300;
    drops = Array.from({ length: n }, () => {
      const p = startDrop({});
      p.edge = Math.floor(Math.random() * edges.length);
      p.d = Math.random() * (edges[p.edge].len || 1);
      return p;
    });
    falls = Array.from({ length: compact ? 40 : 90 }, () => ({ u: Math.random() * 2 - 1, y: Math.random(), v: 0 }));
    splashes = [];
  }

  // ---- drawing ------------------------------------------------------------------
  const rgba = (hex, a) => {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };

  function waterGradient(alpha) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgba(C.a, alpha));
    g.addColorStop(1, rgba(C.b, alpha));
    return g;
  }

  function drawStreams(t) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const k = (C.dark ? 1.25 : 1) * (xray ? 1.5 : 1);
    // body, inner current and a bright centre line
    const body = waterGradient(0.11 * k), inner = waterGradient(0.12 * k), core = waterGradient(0.35 * k);
    for (const e of edges) {
      ctx.strokeStyle = body; ctx.lineWidth = e.w + 6 * S; ctx.stroke(e.path);
      ctx.strokeStyle = inner; ctx.lineWidth = e.w * 0.55; ctx.stroke(e.path);
    }
    // moving shimmer: dashed strokes sliding downstream at two speeds
    for (const e of edges) {
      ctx.setLineDash([e.w * 0.9, e.w * 2.2]);
      ctx.lineDashOffset = -t * 38 * S;
      ctx.strokeStyle = rgba(C.dark ? '#d8f3ff' : C.b, C.dark ? 0.07 : 0.06);
      ctx.lineWidth = e.w * 0.7;
      ctx.stroke(e.path);
      ctx.setLineDash([2, e.w * 1.3]);
      ctx.lineDashOffset = -t * 64 * S;
      ctx.lineWidth = Math.max(1, e.w * 0.25);
      ctx.stroke(e.path);
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = core;
    for (const e of edges) { ctx.lineWidth = 1; ctx.stroke(e.path); }
  }

  function drawPools(t) {
    for (const p of pools) {
      const n = NODES[p.id];
      const x = n.x * W, y = n.y * H, r = p.r;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
      g.addColorStop(0, rgba(C.b, C.dark ? 0.26 : 0.18));
      g.addColorStop(0.55, rgba(C.a, C.dark ? 0.1 : 0.07));
      g.addColorStop(1, rgba(C.a, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.6, r * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      // ripples
      for (let k = 0; k < 2; k++) {
        const ph = (t * 0.32 + p.phase + k * 0.5) % 1;
        ctx.strokeStyle = rgba(C.dark ? '#cdefff' : C.b, (1 - ph) * (C.dark ? 0.28 : 0.22));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, r * (0.6 + ph * 1.2), r * (0.36 + ph * 0.72), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawWaterfall(t, dt) {
    const pool = P('intake');
    const top = -4, bottom = pool.y;
    const half = (yy) => (34 - 10 * (yy / bottom)) * S;
    // curtain
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, rgba(C.a, C.dark ? 0.2 : 0.14));
    g.addColorStop(1, rgba(C.b, C.dark ? 0.26 : 0.18));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(pool.x - half(top), top);
    ctx.quadraticCurveTo(pool.x - half(bottom) * 1.15, bottom * 0.6, pool.x - half(bottom), bottom);
    ctx.lineTo(pool.x + half(bottom), bottom);
    ctx.quadraticCurveTo(pool.x + half(bottom) * 1.15, bottom * 0.6, pool.x + half(top), top);
    ctx.closePath();
    ctx.fill();
    // falling streaks (accelerating)
    ctx.strokeStyle = rgba(C.dark ? '#e3f7ff' : C.b, C.dark ? 0.5 : 0.4);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const f of falls) {
      if (dt) {
        f.v += 900 * S * dt;
        f.y += (f.v * dt) / bottom;
        if (f.y >= 1) {
          if (splashes.length < (compact ? 30 : 70)) {
            for (let i = 0; i < 2; i++) splashes.push({ x: pool.x + f.u * half(bottom), y: bottom, vx: (Math.random() - 0.5) * 120 * S, vy: -(60 + Math.random() * 120) * S, life: 0.5 + Math.random() * 0.4 });
          }
          f.y = Math.random() * -0.25; f.v = 0; f.u = Math.random() * 2 - 1;
        }
      }
      const yy = Math.max(0, f.y) * bottom;
      const x = pool.x + f.u * half(yy) * 0.9;
      const len = 6 + f.v * 0.035;
      ctx.moveTo(x, yy - len);
      ctx.lineTo(x, yy);
    }
    ctx.stroke();
    // mist + splash
    const mist = ctx.createRadialGradient(pool.x, bottom, 0, pool.x, bottom, 70 * S);
    mist.addColorStop(0, rgba(C.dark ? '#dff6ff' : C.a, (C.dark ? 0.16 : 0.12) * (0.8 + 0.2 * Math.sin(t * 3))));
    mist.addColorStop(1, rgba(C.a, 0));
    ctx.fillStyle = mist;
    ctx.beginPath(); ctx.ellipse(pool.x, bottom - 8 * S, 70 * S, 34 * S, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgba(C.dark ? '#e3f7ff' : C.b, C.dark ? 0.6 : 0.45);
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      if (dt) { s.vy += 520 * S * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
      if (s.life <= 0 || s.y > bottom + 6) { splashes.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(s.x, s.y, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawDrops(dt) {
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of drops) {
      let e = edges[p.edge];
      const laneSpeed = 1 - 0.55 * p.lane * p.lane; // faster mid-stream
      if (dt) {
        const here = at(e, p.d);
        const steep = 0.75 + 0.5 * Math.abs(here.ty);
        p.d += 70 * S * p.v * laneSpeed * steep * dt;
        while (p.d >= e.len) {
          p.d -= e.len;
          const nexts = outOf[e.b];
          if (!nexts) { startDrop(p); break; }
          p.edge = weighted(nexts);
          p.lane = Math.max(-0.95, Math.min(0.95, p.lane + (Math.random() - 0.5) * 0.3));
          e = edges[p.edge];
        }
        e = edges[p.edge];
      }
      const pt = at(e, p.d);
      const off = p.lane * e.w * 0.45;
      const x = pt.x - pt.ty * off, y = pt.y + pt.tx * off;
      const len = (4 + 9 * laneSpeed) * S;
      ctx.moveTo(x - pt.tx * len, y - pt.ty * len);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(C.dark ? '#dff6ff' : C.b, C.dark ? 0.55 : 0.42);
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  function chip(x, y, label, sub, alignRight) {
    ctx.font = `500 ${10.5}px "JetBrains Mono", ui-monospace, monospace`;
    const w1 = ctx.measureText(label).width;
    ctx.font = `400 ${9.5}px "JetBrains Mono", ui-monospace, monospace`;
    const w2 = sub ? ctx.measureText(sub).width : 0;
    const w = Math.max(w1, w2) + 14, h = sub ? 32 : 20;
    let left = alignRight === 'center' ? x - w / 2 : alignRight ? x - w : x;
    if (xray) left = Math.max(6, Math.min(W - w - 6, left)); // keep chips on screen
    // in the normal view, only show labels that sit in clear space
    if (!xray && (blocked(left, y - h / 2, w, h) || left < 4 || left + w > W - 4)) return;
    ctx.fillStyle = rgba(C.bg, C.dark ? 0.62 : 0.7);
    ctx.strokeStyle = rgba(C.b, 0.22);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(left, y - h / 2, w, h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(C.ink, C.dark ? 0.72 : 0.68);
    ctx.font = `500 10.5px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillText(label, left + 7, sub ? y - 7 : y);
    if (sub) {
      ctx.fillStyle = rgba(C.ink, 0.45);
      ctx.font = `400 9.5px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(sub, left + 7, y + 7);
    }
  }

  function drawLabels() {
    if (compact && !xray) return;
    if (compact) {
      // phones: short names centred under each pool, staggered on the busy detector row
      pools.forEach((p) => {
        const n = NODES[p.id];
        const x = n.x * W, y = n.y * H;
        if (p.id === 'decision') { chip(x - p.r - 10, y, n.short, null, true); return; }
        const stagger = ['ip', 'fairness'].includes(p.id) ? -1 : 1;
        chip(x, y + stagger * (p.r + 16), n.short || n.label, null, 'center');
      });
      for (const e of edges) {
        if (!e.label) continue;
        const m = e.side ? at(e, e.len * 0.3) : at(e, Math.min(e.len * 0.5, H * 0.045));
        if (e.side) chip(m.x, m.y - 16, e.short || e.label, null, 'center');
        else chip(m.x + e.w * 0.6 + 10, m.y, e.short || e.label, null, false);
      }
      return;
    }
    for (const p of pools) {
      const n = NODES[p.id];
      const x = n.x * W, y = n.y * H;
      const right = n.x > 0.6;
      chip(right ? x - p.r * 1.3 - 6 : x + p.r * 1.3 + 6, y, n.label, n.sub, right);
    }
    for (const e of edges) {
      if (!e.label) continue;
      const m = e.side ? at(e, e.len * 0.35) : at(e, Math.min(e.len * 0.5, H * 0.045));
      chip(m.x + (e.side ? -10 : e.w + 10), m.y - (e.side ? 22 * S : 0), e.label, null, e.side);
    }
  }

  // ---- loop --------------------------------------------------------------------
  let last = performance.now(), raf = 0;
  function render(now, dt) {
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    drawStreams(t);
    drawPools(t);
    drawWaterfall(t, dt);
    drawDrops(dt);
    drawLabels();
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    render(now, dt);
    raf = requestAnimationFrame(frame);
  }

  readColors();
  layout();
  seed();
  measureObstacles();
  setInterval(measureObstacles, 1200);

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const was = compact;
      layout();
      measureObstacles();
      if (was !== compact) seed();
      if (reduceMotion) render(performance.now(), 0);
    }, 80);
  });
  const restyle = () => { readColors(); if (reduceMotion) render(performance.now(), 0); };
  new MutationObserver(restyle).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', restyle);
  document.fonts?.ready.then(() => { if (reduceMotion) render(performance.now(), 0); });

  const api = {
    setXray(on) {
      xray = on;
      if (reduceMotion) render(performance.now(), 0);
    },
  };

  if (reduceMotion) { render(performance.now(), 0); return api; }
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  return api;
}
