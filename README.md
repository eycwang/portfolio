# Ethan Wang · Portfolio

Personal portfolio for Ethan Wang, Senior Software Engineer on AI Governance at TikTok. It's built with React and Vite in an aeronautical-chart style.

The homepage is a full-width **career chart**: navy chart paper with terrain, a grid, airspace markings and the glowing career route (UC Davis → BugSwarm → Amazon internships → Music for Artists → Amazon Care → TikTok, then the rest of the site). A swarm of 270–720 chevron agents (one per ~1,650 px² of chart, at most 420 on phones) flies over it.

## How the swarm moves

The simulation runs in fixed 1/60 s steps, so it moves the same on 60 Hz and 120 Hz screens. Speeds below are in px per step (×60 for px/s).

| Behavior | How it works (`src/chart/flock.js`) |
| --- | --- |
| Neighbors | Each chevron looks at the others within 52 px. It matches their velocity strongly (alignment), drifts very faintly toward their center (cohesion), and keeps its own personal distance of 15–29 px. Spacing only applies within its own depth layer (three layers, drawn at different sizes with offset shadows), so the flock can overlap in depth. |
| Speed | Every chevron has its own cruising speed of 2.3–3.6 (≈140–215 px/s) and eases back toward it, inside a band of 1.5–4.1. While the flock flies a leg of the route the ceiling is 4.7. A chevron flying to its place in a shape may reach 6.2. |
| Wind | A smooth wind field drifts the whole flock, so motion stays organic without random jitter. |
| Ripples | In free flight, every ~4 s a random chevron gets excited. Excitement spreads to neighbors within 39 px, and each one then rests before it can fire again, so waves run through the flock. Excited chevrons swerve and turn amber, as do chevrons turning sharply. |
| Predator | The pointer (or, in free flight, a roaming predator) pushes chevrons within 140 px away and excites those within 90 px. It also dents a formed shape, which closes again behind it. A pointer resting on a waypoint, link or button doesn't count, so hovering a waypoint always lets its shape form. |
| Route | A leader flies the route at 4.1 (2.9 on phones) and runs back to the start 2.8× faster. The flock is pulled toward it by 0.0011 × the distance, so it streams out behind. |
| Combine | At a stop the leader waits until the flock's center is within 2.4× the shape size of the hold (or ~3 s). Then the chevrons nearest the hold take slots spaced just over one chevron apart (~5.5 px on desktop) along the stop's outline (book, bug, shield, waves, …), up to 62% of the flock, matched by angle so paths don't cross. The pull into the slots ramps up over ~0.75 s, and the shape locks once 88% of its chevrons are seated in their slots (about 1–1.5 s, or after ~4 s at most). Only then does the stop flash, a ring of light burst from it, and the caption appear. |
| Hold | The shape holds for ~5 s where it formed. Most shapes breathe (about 2% every ~3 s), the equalizer's bars rise and fall to their own beat, and the pipeline's waves roll to the right. The other chevrons circle it in a ring band sized to the open space around the hold, so the ring never runs into an edge. The shape keeps a clear oval round itself and its caption: the ring runs just outside it, and any chevron passing through is drawn faint. A held shape is drawn as one crisp outline of slim chevrons without shadows (they scale with the shape, so phones get clean icons too). A chevron still flying in is drawn like any other until it is seated, and the turn-highlight accent pauses while the shape holds. |
| Light pulses | Three pulses (two on phones) run the route at 4.4 and flash each stop they pass. They don't push the swarm. |

Modes (controls under the hero):
- **Fly the route:** the leader flies stop to stop, and the swarm forms each stop's shape. Switching back from free flight picks the route up at the stop nearest the swarm.
- **Free flight** (the default when the page opens): the swarm wanders the open chart, harried by a roaming predator or the pointer. Hovering a waypoint forms its shape.
- **Pause / Play.**

The hold spot for each shape is chosen automatically, close beside its own waypoint (within about twice the shape's own clearance), so the shape always reads as that stop's (`holdFor` in `src/chart/engine.js`). It keeps the shape and its caption fully on the chart, never on its own waypoint, the headline or the controls, and prefers open space that covers no other waypoint. On a crowded chart it would rather cover another waypoint than form far away; any waypoint it covers all but fades out until it releases. Only when nothing nearby fits does it look further out.

## Pages

| Route | Page |
| --- | --- |
| `#home` | Career chart hero, selected work, key numbers, AI governance pipeline band, every stop |
| `#experience` | All career stages, filterable by UC Davis / Amazon / TikTok |
| `#davis` `#research` `#intern` `#music` `#care` `#tiktok` | One page per career stage: role, what was built, stack |
| `#pipeline` | The AI governance pipeline, step by step (illustrative) |
| `#expertise` | Four areas with the full toolkit, plus principles |
| `#beyond` | Photography, favorite walks, reading, film & games, over a Seattle skyline |
| `#contact` | Email address (send or copy), plus GitHub and LinkedIn icons |

The header nav runs along a route line, with the current page marked by a swarm icon (a menu button below 1280px). The site has one dark navy theme. Links like `#tiktok` open a page directly, with no server routing rules needed.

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
- `src/chart/`: the career chart. `ChartHero.jsx` holds the waypoints, headline and controls; `engine.js` draws the chart and runs the route and pulses; `flock.js` is the swarm; `shapes.js` holds the outlines the swarm combines into and how the moving ones (equalizer, waves) play while they hold.
- `src/Pages.jsx`: the pages. `src/App.jsx`: header, route-line nav, routing.
- Stage screenshots: `public/work/` holds a real screenshot of each career stage's official page (UC Davis in June 2017 and Amazon Care in 2021 from the Internet Archive, BugSwarm, Amazon internships, Amazon Music for Artists, TikTok's Transparency Center). They're shown on the stage cards and stage pages; `STAGE_SHOTS` in `src/content.js` sets each one's alt text and framing.
- Reference screenshots: `public/reference/` holds real screenshots of public pages for the pipeline steps (C2PA content provenance, the U.S. Copyright Office on AI, NIST's AI Risk Management Framework, the Oversight Board's independent review, the EU DSA Transparency Database) and of a tool from each expertise area (Apache Kafka, gRPC, LangChain, Kubernetes). The pipeline ones also appear, step by step, in the home page's pipeline band. `REFERENCE_SHOTS` in `src/content.js` sets their alt text.
- Photos: `public/beyond/` holds photos from Wikimedia Commons for the Beyond work page: the Seattle skyline at dusk behind the heading, street photography, Discovery Park, a programming bookshelf, and Dota 2 at The International in Seattle. The site shows no credits. Each photo's source and license is recorded in `BEYOND.photos` in `src/content.js`. The CC BY and CC BY-SA ones ask for credit when published. To use Ethan's own shots, replace the files.
- `src/styles.css`: colour tokens, header, chart hero and all page styles.

Role details and the "est." figures come from Ethan's résumé, which labels them as estimates. The "Beyond work" details come from the persona notes' scenario section; confirm them with Ethan before publishing.

Fonts (Jost, Barlow Condensed, Figtree) load from Google Fonts.
