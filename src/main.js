import './style.css';
import { PROFILE, STAGES, NEXT, FLOW_EDGES, EXPERTISE, PRINCIPLES, BEYOND } from './data/life.js';
import { createWorkflow } from './workflow.js';
import { createBackgroundFlow } from './background.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (d) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  arrow: svg('<path d="M7 17 17 7M8 7h9v9"/>'),
  right: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  waves: svg('<path d="M3 8c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 12.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>'),
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11H3zM9.5 9.75h3.8v1.5h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v5.46h-4v-4.84c0-1.16-.02-2.64-1.6-2.64-1.62 0-1.86 1.26-1.86 2.56v4.92h-4z"/></svg>',
};

const LOGO = `
  <svg class="logo" viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="logoTile" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#16202e"/><stop offset="1" stop-color="#070b12"/>
      </linearGradient>
      <linearGradient id="logoInk" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2dd4bf"/><stop offset="0.55" stop-color="#38bdf8"/><stop offset="1" stop-color="#3b82f6"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="46" height="46" rx="12" fill="url(#logoTile)"/>
    <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" fill="none" stroke="url(#logoInk)" stroke-opacity="0.45"/>
    <path d="M19.5 24H12.5M21 35H12.5V13H25.5L29.6 35L33.8 20.5L38 35L42.2 13"
      fill="none" stroke="url(#logoInk)" stroke-width="4.2" stroke-linecap="square" stroke-linejoin="miter" stroke-miterlimit="4"/>
  </svg>`;

// ---- page ----------------------------------------------------------------------
const app = document.getElementById('app');
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="./" aria-label="${esc(PROFILE.name)}, home">
      ${LOGO}
      <span class="brand-text">
        <span class="brand-name">${esc(PROFILE.name)}</span>
        <span class="brand-role">Senior Software Engineer</span>
      </span>
    </a>
    <nav class="nav" aria-label="Sections">
      <button class="nav-link" data-open="expertise">Expertise</button>
      <button class="nav-link" data-open="tiktok">Experience</button>
      <button class="nav-link" data-open="beyond">Beyond work</button>
      ${PROFILE.resume ? `<a class="nav-link" href="${esc(PROFILE.resume)}" target="_blank" rel="noopener">Résumé</a>` : ''}
      <button class="btn xray-btn" aria-pressed="false" title="See the AI governance pipeline behind this page">${ICON.waves}<span>Pipeline view</span></button>
      <a class="btn primary" href="${esc(PROFILE.linkedin)}" target="_blank" rel="noopener">${ICON.linkedin}<span>LinkedIn</span></a>
      <button class="icon-btn theme" aria-label="Switch color theme"></button>
    </nav>
  </header>

  <section class="intro">
    <p class="eyebrow"><span class="live" aria-hidden="true"></span>${esc(PROFILE.eyebrow)}</p>
    <h1>${esc(PROFILE.headline)}</h1>
    <p class="summary"><span class="sum-full">${esc(PROFILE.summary)}</span><span class="sum-short">${esc(PROFILE.summaryShort)}</span></p>
    <dl class="stats">
      ${PROFILE.stats.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}
    </dl>
  </section>

  <section class="expertise" aria-label="Expertise">
    ${EXPERTISE.map((e, i) => `
      <button class="exp" data-open="expertise" data-focus="${e.id}">
        <span class="exp-top"><span class="idx">0${i + 1}</span>${ICON.arrow}</span>
        <strong>${esc(e.title)}</strong>
        <span class="exp-text">${esc(e.text)}</span>
        <span class="tags">${e.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</span>
      </button>`).join('')}
  </section>

  <section class="flow-card" aria-labelledby="flow-title">
    <div class="flow-head">
      <h2 id="flow-title"><span class="run-dot" aria-hidden="true"></span>Career workflow</h2>
      <span class="flow-hint">run 2013 → now · ${STAGES.length} steps · select a step</span>
    </div>
    <div class="workflow"></div>
  </section>

  <footer class="foot">
    <ul class="principles" aria-label="Engineering principles">
      ${PRINCIPLES.map((p) => `<li>${esc(p)}</li>`).join('')}
    </ul>
    <div class="foot-right">
      <button class="beyond-link" data-open="beyond">${esc(BEYOND.line)} ${ICON.right}</button>
      <span class="clock"><span class="clock-time">--:--</span> PT</span>
    </div>
    <div class="foot-mobile">
      <button class="btn" data-open="expertise">Expertise</button>
      <button class="btn" data-open="beyond">Beyond work</button>
    </div>
  </footer>
`;

const bg = createBackgroundFlow();
createWorkflow(app.querySelector('.workflow'), STAGES, NEXT, FLOW_EDGES, { onOpen: (id) => openSheet(id), esc });

// ---- fit guard -----------------------------------------------------------------------
// One screen when it fits; otherwise a tighter layout; otherwise let the page scroll.
// This guarantees nothing is ever clipped, whatever the window size.
const html = document.documentElement;
function fits() {
  if (app.scrollHeight > app.clientHeight + 1) return false;
  const wf = app.querySelector('.workflow').getBoundingClientRect();
  const rs = [...app.querySelectorAll('.wf-node')].map((n) => n.getBoundingClientRect());
  if (rs.some((r) => r.top < wf.top - 1 || r.bottom > wf.bottom + 1 || r.left < wf.left - 1 || r.right > wf.right + 1)) return false;
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const A = rs[i], B = rs[j];
      if (A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1) return false;
    }
  }
  const panels = [...app.querySelectorAll('.exp, .wf-node')].filter((el) => el.offsetParent);
  return !panels.some((el) => el.scrollHeight > el.clientHeight + 2);
}
function fit() {
  html.classList.remove('fit-tight', 'fit-scroll');
  if (fits()) return;
  html.classList.add('fit-tight');
  if (fits()) return;
  html.classList.add('fit-scroll');
}
let fitTimer = 0;
const queueFit = () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(fit, 60);
};
window.addEventListener('resize', queueFit);
document.fonts?.ready.then(queueFit);
queueFit();
setTimeout(queueFit, 1400); // after entrance animations settle

// ---- detail sheet ----------------------------------------------------------------
const sheet = document.getElementById('sheet');
let current = null;

function stageDetail(s) {
  const i = STAGES.indexOf(s);
  const up = STAGES[i - 1], down = STAGES[i + 1];
  return {
    label: `Step ${String(i + 1).padStart(2, '0')} · ${s.type} · ${s.when}`,
    title: s.org,
    body: `
      <p class="role">${esc(s.role)}</p>
      <p class="lead">${esc(s.summary)}</p>
      <ul class="points">${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      <h3>Stack</h3>
      <div class="tags big">${s.stack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      ${s.current ? `<p class="aside">${esc(NEXT.label)}: ${esc(NEXT.text)}.</p>` : ''}`,
    foot: `
      ${up ? `<button class="link" data-open="${up.id}">← ${esc(up.org)}</button>` : '<span></span>'}
      ${down ? `<button class="link" data-open="${down.id}">${esc(down.org)} →</button>` : '<span></span>'}`,
  };
}

function expertiseDetail(focus) {
  return {
    label: 'Expertise',
    title: 'What I work with',
    body: EXPERTISE.map((e, i) => `
      <section class="exp-detail${e.id === focus ? ' focus' : ''}" id="exp-${e.id}">
        <span class="idx">0${i + 1}</span>
        <h3>${esc(e.title)}</h3>
        <p>${esc(e.text)}</p>
        <div class="tags big">${e.all.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      </section>`).join('') +
      `<h3>Principles</h3><ul class="points">${PRINCIPLES.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`,
    foot: `<span></span><button class="link" data-open="${STAGES[STAGES.length - 1].id}">Experience →</button>`,
  };
}

function beyondDetail() {
  return {
    label: 'Beyond work',
    title: 'Off the clock',
    body: `
      <p class="lead">${esc(BEYOND.intro)}</p>
      <h3>Photography</h3>
      <p>${esc(BEYOND.photography)}</p>
      <h3>Favorite walks</h3>
      <ul class="rows">${BEYOND.walks.map(([a, b]) => `<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join('')}</ul>
      <h3>Reading</h3>
      <ul class="rows">${BEYOND.reading.map(([a, b]) => `<li><span>${esc(a)}</span><span>${esc(b)}</span></li>`).join('')}</ul>
      <p class="aside">${esc(BEYOND.also)}</p>`,
    foot: `<button class="link" data-open="expertise">← Expertise</button><span></span>`,
  };
}

function openSheet(id, focus) {
  const stage = STAGES.find((s) => s.id === id);
  const d = stage ? stageDetail(stage) : id === 'expertise' ? expertiseDetail(focus) : id === 'beyond' ? beyondDetail() : null;
  if (!d) return;
  current = id;
  sheet.innerHTML = `
    <div class="sheet-inner">
      <header class="sheet-head">
        <span class="sheet-label">${esc(d.label)}</span>
        <button class="icon-btn" data-close aria-label="Close">${ICON.close}</button>
      </header>
      <div class="sheet-body">
        <h2 id="sheet-title">${esc(d.title)}</h2>
        ${d.body}
      </div>
      <footer class="sheet-foot">${d.foot}</footer>
    </div>`;
  if (!sheet.open) sheet.showModal();
  const body = sheet.querySelector('.sheet-body');
  body.scrollTop = 0;
  if (focus) body.querySelector(`#exp-${focus}`)?.scrollIntoView({ block: 'nearest' });
  sheet.querySelector('[data-close]').focus({ preventScroll: true });
  app.querySelectorAll('.wf-node').forEach((n) => n.classList.toggle('active', n.dataset.stage === id));
}

function closeSheet() {
  if (!sheet.open) return;
  sheet.classList.add('closing');
  setTimeout(() => {
    sheet.classList.remove('closing');
    sheet.close();
    app.querySelectorAll('.wf-node.active').forEach((n) => n.classList.remove('active'));
  }, 180);
}

document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-open]');
  if (opener) { openSheet(opener.dataset.open, opener.dataset.focus); return; }
  if (e.target.closest('[data-close]') || e.target === sheet) closeSheet();
});
sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
sheet.addEventListener('keydown', (e) => {
  const i = STAGES.findIndex((s) => s.id === current);
  if (i < 0) return;
  if (e.key === 'ArrowRight' && STAGES[i + 1]) openSheet(STAGES[i + 1].id);
  if (e.key === 'ArrowLeft' && STAGES[i - 1]) openSheet(STAGES[i - 1].id);
});

// ---- theme ---------------------------------------------------------------------------
const root = document.documentElement;
const themeBtn = app.querySelector('.theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => root.dataset.theme || (prefersDark.matches ? 'dark' : 'light');
function paintThemeButton() {
  const dark = currentTheme() === 'dark';
  themeBtn.innerHTML = dark ? ICON.sun : ICON.moon;
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}
themeBtn.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch { /* storage unavailable */ }
  paintThemeButton();
});
prefersDark.addEventListener('change', paintThemeButton);
paintThemeButton();

// ---- pipeline view: fade the page to reveal the governance pipeline behind it --
const xrayBtn = app.querySelector('.xray-btn');
const xrayCaption = document.createElement('p');
xrayCaption.className = 'xray-caption';
xrayCaption.innerHTML = '<strong>AI governance pipeline</strong><span class="xc-long"> · illustrative view of the domain I work in: content flows through detection, risk scoring, review and audit.</span><span class="xc-short"> · illustrative</span> <button class="link" data-xray-off>Back to page<span class="xc-long"> (Esc)</span></button>';
document.body.append(xrayCaption);
function setXray(on) {
  document.documentElement.classList.toggle('xray', on);
  xrayBtn.setAttribute('aria-pressed', String(on));
  bg.setXray(on);
}
xrayBtn.addEventListener('click', () => setXray(!document.documentElement.classList.contains('xray')));
xrayCaption.addEventListener('click', (e) => { if (e.target.closest('[data-xray-off]')) setXray(false); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.documentElement.classList.contains('xray')) setXray(false); });

// ---- clock ----------------------------------------------------------------------------
const clock = app.querySelector('.clock-time');
const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: PROFILE.timeZone });
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick();
setInterval(tick, 20_000);
