# Ethan Wang · Portfolio

Personal portfolio for Ethan Wang, Senior Software Engineer on AI Governance at TikTok. It's built with React and Vite in an aeronautical-chart style.

The homepage is a full-width **career chart**: navy chart paper with terrain, a lat/long grid, airspace markings and the glowing career route (UC Davis → BugSwarm → Amazon internships → Music for Artists → Amazon Care → TikTok, then the rest of the site). A swarm of 200–720 chevron agents flies over it.

## How the swarm moves

| Behavior | How it works (`src/chart/flock.js`) |
| --- | --- |
| Flocking | Each chevron combines *separation* (don't crowd), *alignment* (match neighbors' heading) and *cohesion* (stay with the group), plus a goal. A spatial grid limits each agent to ~24 neighbors. |
| Speed | Capped at 136 px/s (scaled to the chart) with a 40 px/s floor, so the swarm glides rather than jitters. |
| Combine | At a waypoint, the chevrons nearest the hold take slots spaced ~3.4 px along the waypoint's shape outline (book, bug, shield, wave, …), matched by angle so paths don't cross. They *arrive* (slow into their slot) and ride the shape as it circles in a holding pattern. The rest orbit in a ring outside it. |
| Light pulses | Pulses keep running the route. Chevrons a pulse passes are pushed along the route direction, get a higher speed limit and flash amber. |
| Pointer | The pointer pushes nearby chevrons aside. |

Modes (controls under the hero):
- **Fly the route:** a lead pulse flies waypoint to waypoint, waiting if the swarm falls behind. At each stop the swarm combines into that stop's shape for ~5 s.
- **Free flight:** the swarm follows the pointer, and hovering a waypoint forms its shape.
- **Pause / Play.** Live stats show the agent count and the share aligned with the flock or locked into the shape.

The hold spot for each shape is chosen automatically: the nearby position with the most open space around it that keeps the shape fully on the chart and clear of the headline (`holdFor` in `src/chart/engine.js`).

## Pages

| Route | Page |
| --- | --- |
| `#home` | Career chart hero, selected work, key numbers, AI governance pipeline band, every stop |
| `#experience` | All career stages, filterable by UC Davis / Amazon / TikTok |
| `#davis` `#research` `#intern` `#music` `#care` `#tiktok` | One page per career stage: role, what was built, stack |
| `#pipeline` | The AI governance pipeline, step by step (illustrative) |
| `#expertise` | Four areas with the full toolkit, plus principles |
| `#beyond` | Photography, favorite walks, reading, film & games |
| `#about` | Summary, key numbers, principles, LinkedIn |
| `#contact` | LinkedIn |

The header nav runs along a route line, with the current page marked by a swarm icon (a menu button below 1280px). Dark, light and high-contrast themes are in the header. Links like `#tiktok` open a page directly, with no server routing rules needed.

## Run locally

Use Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev      # http://127.0.0.1:5173
npm run build    # static site in dist/ (base './', works on GitHub Pages)
npm run preview  # http://127.0.0.1:4175
```

## Edit the site

- `src/content.js`: all content (profile, career stages, expertise, principles, pipeline, beyond work), the chart waypoints (position, label, map symbol, airspace decoration, swarm shape) and the hero phrases.
- `src/chart/`: the career chart. `ChartHero.jsx` holds the waypoints, headline and controls; `engine.js` draws the chart and runs the route and pulses; `flock.js` is the swarm; `shapes.js` holds the outlines the swarm combines into.
- `src/Pages.jsx`: the pages. `src/App.jsx`: header, route-line nav, themes, routing.
- `src/Art.jsx`: generated SVG illustrations (one per career stage, pipeline step, expertise area and beyond-work topic). They use the theme's CSS variables, so they follow every theme automatically.
- Photos: `public/ethan-avatar.webp` (hero intro, About page). `public/ethan-portrait.webp` is not currently used.
- `src/styles.css`: theme tokens (dark / light / contrast), header, chart hero and all page styles.

Role details and the "est." figures come from Ethan's résumé, which labels them as estimates. The "Beyond work" details come from the persona notes' scenario section; confirm them with Ethan before publishing.

Fonts (Jost, Barlow Condensed, Figtree) load from Google Fonts.
