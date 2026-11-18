# Ethan Wang · Portfolio

A one-screen professional portfolio. It's built around a **career workflow**: the career drawn as a pipeline run. Each step is a node card with a step type and a status ("succeeded", "running" or "queued"). Animated pipes connect the cards, and the graph splits after UC Davis (BugSwarm research + Amazon internships) and merges again at Amazon.

- **Intro:** positioning headline, short summary and key facts.
- **Expertise:** four areas (data pipelines, distributed services, AI evaluation, platform). Each opens the full skill list.
- **Career workflow:** six steps plus a queued "Next". Water drops run through the pipes, and hovering a step highlights its connections. Click a step for role, impact and stack.
- **Footer:** engineering principles, a "Beyond work" panel (photography, walks, reading) and local Pacific time.
- **Background: AI governance pipeline as water** (2D canvas). AI-generated content pours in as a waterfall, then splits into copyright detection, IP infringement, likeness analysis and fairness eval. These merge into risk scoring, which splits by confidence into auto-clear, human review (fed by a "policy context · RAG" side stream) and enforce. Everything merges into a governance decision and flows out to the audit log. Stream width shows volume; drops move faster mid-stream, pools ripple, and the waterfall mists and splashes. Labels appear only in clear space.
- **Pipeline view** (top-bar button): fades the page so the whole pipeline is readable with every label, plus a caption marking it as an illustrative view. Esc returns to the page.
- Light/dark theme (follows the system setting and remembers the visitor's choice).

## Responsive behavior

| Width | Workflow layout |
| --- | --- |
| 1280px and up | 6 columns, left to right |
| 761 – 1279px | 3 columns, snaking |
| 760px and below | 2 columns, snaking |

The pipes are measured from the rendered cards, so they stay attached in any layout, and each card adapts to its own width with container queries.
A **fit guard** in `main.js` keeps the page on one screen whenever it fits. If it doesn't fit, it switches to a tighter layout with a short summary and compact cards. If that still doesn't fit (landscape phones, tiny windows), the page scrolls instead of clipping anything.
Checked with no overflow, clipping or overlap at 2560×1440, 1920×1080, 1440×900, 1366×768, 1280×720, 1180×820, 1024×768, 820×1180, 768×1024, 430×932, 390×844, 375×667, 360×740, 320×568, 844×390 and 667×375.

Plain HTML, CSS and JavaScript with Vite. No frameworks and no WebGL.

## Run

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # static site in dist/ (base './', works on GitHub Pages)
```

## Edit the content

Everything lives in [`src/data/life.js`](src/data/life.js): profile, `STAGES` and `FLOW_EDGES` (the workflow graph), `EXPERTISE`, `PRINCIPLES` and `BEYOND`.

- Role details and the "est." figures come from the résumé, which labels them as estimates.
- **Résumé button:** put the PDF in `public/` and set `PROFILE.resume`.
- The "Beyond work" details come from the persona notes' *scenario* section. Confirm them with Ethan before publishing.

## Files

```
index.html          shell + saved-theme bootstrap
src/data/life.js    all content
src/main.js         page layout, detail panel, theme, clock, fit guard
src/workflow.js     career workflow graph (node cards + measured SVG pipes)
src/background.js   AI governance pipeline drawn as flowing water (Canvas 2D)
src/style.css       tokens (light/dark), layout, responsive rules
```
