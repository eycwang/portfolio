// Career as a workflow run: node cards (like steps in a pipeline/agent run)
// connected by pipes. Layout is pure CSS grid (different per breakpoint);
// the pipes are measured from the rendered cards, so they follow any layout.

const NS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

const STATUS = {
  done: { text: 'succeeded', cls: 'ok' },
  running: { text: 'running', cls: 'run' },
  queued: { text: 'queued', cls: 'wait' },
};

export function createWorkflow(root, stages, next, edgesSpec, { onOpen, esc }) {
  const all = [...stages, next];
  const status = (s) => (s.id === next.id ? STATUS.queued : s.current ? STATUS.running : STATUS.done);

  root.innerHTML = `
    <svg class="wf-pipes" aria-hidden="true">
      <defs>
        <linearGradient id="wfGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--flow-a)"/><stop offset="1" stop-color="var(--flow-b)"/>
        </linearGradient>
      </defs>
      <g class="beds"></g><g class="cores"></g><g class="flows"></g><g class="ports"></g><g class="drops"></g>
    </svg>
    ${all.map((s, i) => {
      const st = status(s);
      const tag = s.id === next.id ? 'div' : 'button';
      return `
      <${tag} class="wf-node ${st.cls}" data-node="${s.id}" ${tag === 'button' ? `data-stage="${s.id}"` : ''} style="grid-area:${s.id};--d:${i * 60}ms"
        ${tag === 'button' ? `aria-label="${esc(s.org)}, ${esc(s.when)}. Open details"` : ''}>
        <span class="wf-head">
          <span class="wf-type">${String(i + 1).padStart(2, '0')} · ${esc(s.type)}</span>
          <span class="wf-status" title="${st.text}"><i></i><em>${st.text}</em></span>
        </span>
        <strong class="wf-title">${esc(s.org)}</strong>
        <span class="wf-sub">${esc(s.flow)}</span>
        ${s.when ? `<span class="wf-when">${esc(s.when)}</span>` : ''}
      </${tag}>`;
    }).join('')}`;

  const svg = root.querySelector('.wf-pipes');
  const g = {
    beds: svg.querySelector('.beds'), cores: svg.querySelector('.cores'), flows: svg.querySelector('.flows'),
    ports: svg.querySelector('.ports'), drops: svg.querySelector('.drops'),
  };
  const nodeEl = Object.fromEntries([...root.querySelectorAll('.wf-node')].map((n) => [n.dataset.node, n]));
  root.querySelectorAll('button.wf-node').forEach((n) => n.addEventListener('click', () => onOpen(n.dataset.stage)));

  const edges = edgesSpec.map(([a, b]) => ({ a, b, queued: b === next.id }));
  const outOf = {};
  edges.forEach((e, i) => (outOf[e.a] ||= []).push(i));

  // ---- geometry ------------------------------------------------------------
  function rectOf(id, base) {
    const r = nodeEl[id].getBoundingClientRect();
    return { l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top, cx: (r.left + r.right) / 2 - base.left, cy: (r.top + r.bottom) / 2 - base.top };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function route(A, B) {
    // vertical if B sits below A, otherwise horizontal (left or right)
    if (B.t >= A.b - 2) {
      const x0 = clamp(B.cx, A.l + 22, A.r - 22);
      const x1 = clamp(x0, B.l + 22, B.r - 22);
      const p0 = { x: x0, y: A.b }, p1 = { x: x1, y: B.t };
      const k = (p1.y - p0.y) * 0.55;
      return { p0, p1, d: `M ${p0.x} ${p0.y} C ${p0.x} ${p0.y + k}, ${p1.x} ${p1.y - k}, ${p1.x} ${p1.y}` };
    }
    const right = B.cx >= A.cx;
    const p0 = { x: right ? A.r : A.l, y: clamp(B.cy, A.t + 18, A.b - 18) };
    const p1 = { x: right ? B.l : B.r, y: clamp(p0.y, B.t + 18, B.b - 18) };
    const k = (p1.x - p0.x) * 0.5;
    return { p0, p1, d: `M ${p0.x} ${p0.y} C ${p0.x + k} ${p0.y}, ${p1.x - k} ${p1.y}, ${p1.x} ${p1.y}` };
  }

  function layout() {
    const base = root.getBoundingClientRect();
    if (!base.width) return;
    svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
    for (const k of ['beds', 'cores', 'flows', 'ports']) g[k].replaceChildren();
    const rects = Object.fromEntries(all.map((s) => [s.id, rectOf(s.id, base)]));
    for (const e of edges) {
      const { p0, p1, d } = route(rects[e.a], rects[e.b]);
      e.bed = svgEl('path', { d, class: 'bed' });
      e.core = svgEl('path', { d, class: e.queued ? 'core queued' : 'core' });
      e.flow = svgEl('path', { d, class: 'flow' });
      g.beds.append(e.bed);
      g.cores.append(e.core);
      if (!e.queued) g.flows.append(e.flow);
      for (const p of [p0, p1]) g.ports.append(svgEl('circle', { cx: p.x, cy: p.y, r: 3.2, class: e.queued ? 'port queued' : 'port' }));
      e.len = e.core.getTotalLength();
    }
  }

  // ---- hover: light up the path through a node ------------------------------
  root.addEventListener('pointerover', (ev) => {
    const n = ev.target.closest('.wf-node');
    const id = n?.dataset.node;
    root.classList.toggle('focusing', !!id);
    for (const e of edges) {
      const lit = id && (e.a === id || e.b === id);
      e.core?.classList.toggle('lit', !!lit);
      e.bed?.classList.toggle('lit', !!lit);
    }
    Object.values(nodeEl).forEach((el) => el.classList.toggle('dim', !!id && el !== n && !edges.some((e) => (e.a === id && e.b === el.dataset.node) || (e.b === id && e.a === el.dataset.node))));
  });
  root.addEventListener('pointerleave', () => {
    root.classList.remove('focusing');
    edges.forEach((e) => { e.core?.classList.remove('lit'); e.bed?.classList.remove('lit'); });
    Object.values(nodeEl).forEach((el) => el.classList.remove('dim'));
  });

  // ---- water through the pipes --------------------------------------------------
  const flowing = edges.map((e, i) => i).filter((i) => !edges[i].queued);
  const drops = [];
  const COUNT = 26;
  function respawn(p) {
    p.edge = outOf.davis[Math.floor(Math.random() * outOf.davis.length)];
    p.d = 0;
    p.v = 60 + Math.random() * 40;
    p.wait = Math.random() * 2;
    return p;
  }
  for (let i = 0; i < COUNT; i++) {
    const c = svgEl('circle', { r: 2 });
    g.drops.append(c);
    const p = respawn({ c });
    p.edge = flowing[Math.floor(Math.random() * flowing.length)];
    p.d = Math.random() * 120;
    p.wait = 0;
    drops.push(p);
  }

  let last = performance.now(), raf = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const p of drops) {
      if (p.wait > 0) { p.wait -= dt; p.c.setAttribute('opacity', 0); continue; }
      let e = edges[p.edge];
      if (!e.len) continue;
      p.d += p.v * dt;
      if (p.d >= e.len) {
        const nexts = (outOf[e.b] || []).filter((i) => !edges[i].queued);
        if (!nexts.length) { respawn(p); continue; }
        p.edge = nexts[Math.floor(Math.random() * nexts.length)];
        p.d = 0;
        e = edges[p.edge];
      }
      const pt = e.core.getPointAtLength(p.d);
      const fade = Math.min(1, p.d / 12, (e.len - p.d) / 12);
      p.c.setAttribute('cx', pt.x.toFixed(1));
      p.c.setAttribute('cy', pt.y.toFixed(1));
      p.c.setAttribute('opacity', (0.9 * fade).toFixed(2));
    }
    raf = requestAnimationFrame(frame);
  }

  const ro = new ResizeObserver(() => layout());
  ro.observe(root);
  Object.values(nodeEl).forEach((n) => ro.observe(n));
  layout();
  if (document.fonts?.ready) document.fonts.ready.then(layout);
  // entrance animations move the cards slightly; re-measure once they settle
  setTimeout(layout, 1300);
  window.addEventListener('resize', layout);

  if (reduceMotion) { drops.forEach((p) => p.c.setAttribute('opacity', 0)); return; }
  raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
}
