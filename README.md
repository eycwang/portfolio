# Ethan Wang · Portfolio

Personal portfolio for Ethan Wang, Senior Software Engineer on AI Governance at TikTok. It's built with React and Vite on the "Field Notes" portfolio template.

The homepage pairs the headline with Ethan's portrait, followed by a full-width animated **career route map**. A particle swarm tours the waypoints (UC Davis → BugSwarm → Amazon internships → Music for Artists → Amazon Care → TikTok, then the rest of the site) and spells each waypoint's code when you select it.

## Pages

| Route | Page |
| --- | --- |
| `#home` | Hero, career route map, selected work, key numbers, AI governance pipeline band, every stop |
| `#experience` | All career stages, filterable by UC Davis / Amazon / TikTok |
| `#davis` `#research` `#intern` `#music` `#care` `#tiktok` | One page per career stage: role, what was built, stack |
| `#pipeline` | The AI governance pipeline, step by step (illustrative) |
| `#expertise` | Four areas with the full toolkit, plus principles |
| `#beyond` | Photography, favorite walks, reading, film & games |
| `#about` | Summary, key numbers, principles, LinkedIn |
| `#contact` | LinkedIn |

Dark, Light and Auto themes are in the header. Links like `#tiktok` open a page directly, with no server routing rules needed.

## Run locally

Use Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev      # http://127.0.0.1:5173
npm run build    # static site in dist/ (base './', works on GitHub Pages)
npm run preview  # http://127.0.0.1:4175
```

## Edit the site

- `src/content.js`: all content (profile, career stages, expertise, principles, pipeline, beyond work) and the route-map waypoints.
- `src/Pages.jsx`: the pages. `src/App.jsx`: header, navigation, theme, routing.
- `src/atlas/`: the route map. `Atlas.jsx` handles controls and the tour; `swarm.js` holds the swarm, waypoint shapes and the letter glyphs used for waypoint codes.
- `src/Art.jsx`: generated SVG illustrations (one per career stage, pipeline step, expertise area and beyond-work topic). They use the theme's CSS variables, so they follow Dark / Light automatically.
- Photos: `public/ethan-portrait.webp` (hero) and `public/ethan-avatar.webp` (hero on small screens, About page).
- `src/styles.css`: the template's themes and responsive layouts, followed by a short section of portfolio-specific additions built from the same tokens.

Role details and the "est." figures come from Ethan's résumé, which labels them as estimates. The "Beyond work" details come from the persona notes' scenario section; confirm them with Ethan before publishing.

Fonts (Geist, IBM Plex Mono, Instrument Serif) are self-hosted in `public/assets/` with their SIL Open Font License files.
