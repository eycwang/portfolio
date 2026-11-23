import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { HERO_PHRASES, PROFILE, stops } from "../content.js";
import { ChartEngine } from "./engine.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribeMotion = (cb) => { reducedMotion.addEventListener("change", cb); return () => reducedMotion.removeEventListener("change", cb); };
const photo = (file) => `${import.meta.env.BASE_URL}${file}`;

// ---- map symbols for the waypoints -------------------------------------------------
function WaypointIcon({ type }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
  const icons = {
    field: <><circle cx="16" cy="16" r="11" fill="currentColor" stroke="none" /><path d="M10.5 21.5l11-11" stroke="var(--map)" strokeWidth="3.2" strokeLinecap="round" /></>,
    beacon: <><circle cx="16" cy="16" r="9.5" fill="currentColor" stroke="none" /><circle cx="16" cy="16" r="14" {...s} strokeDasharray="1.5 3" /><path d="M12 13.5l1.6 1.6M15 16.6l1.6 1.6M18 19.6l1.6 1.6" stroke="var(--map)" strokeWidth="2.6" strokeLinecap="round" /></>,
    doc: <><circle cx="16" cy="16" r="10" {...s} /><path d="M11.5 13h9M11.5 16.5h9M11.5 20h6" {...s} /></>,
    dotring: <><circle cx="16" cy="16" r="10.5" {...s} strokeDasharray="1.5 3.2" /><circle cx="16" cy="16" r="3.4" fill="currentColor" /></>,
    dotcircle: <><circle cx="16" cy="16" r="10.5" {...s} strokeDasharray="2.5 2.5" /><circle cx="16" cy="16" r="2.4" fill="currentColor" /></>,
    cross: <><circle cx="16" cy="16" r="10.5" {...s} /><path d="M16 10.5v11M10.5 16h11" {...s} strokeWidth="2.4" /></>,
    hex: <><circle cx="16" cy="16" r="12" fill="var(--terrain)" stroke="none" /><path d="M16 9.5l5.6 3.25v6.5L16 22.5l-5.6-3.25v-6.5z" {...s} /><circle cx="16" cy="16" r="2" fill="currentColor" /></>,
    target: <><circle cx="16" cy="16" r="9" {...s} /><circle cx="16" cy="16" r="3.2" fill="currentColor" /></>,
    letter: <><circle cx="16" cy="16" r="10.5" {...s} /><path d="M19.5 11.5h-6.5v9h6.5M13 16h5" {...s} /></>,
    star: <path d="M16 5.5c.9 6.1 2.9 8.6 10.5 10.5-7.6 1.9-9.6 4.4-10.5 10.5-.9-6.1-2.9-8.6-10.5-10.5 7.6-1.9 9.6-4.4 10.5-10.5z" {...s} />,
    card: <><rect x="7" y="9.5" width="18" height="13" rx="1.5" {...s} /><path d="M10.5 13.5h11M10.5 17h11M10.5 20h7" {...s} /></>,
    tower: <><path d="M16 12.5L11 26M16 12.5L21 26M12.6 21.5h6.8" {...s} /><circle cx="16" cy="11" r="1.8" fill="currentColor" /><path d="M11 7.5a7 7 0 000 7M21 7.5a7 7 0 010 7M8 5a11 11 0 000 12M24 5a11 11 0 010 12" {...s} strokeWidth="1.5" /></>,
  };
  return <svg viewBox="0 0 32 32" aria-hidden="true">{icons[type] ?? icons.target}</svg>;
}

// ---- headline: letters assemble out of a blur, then scatter for the next phrase ----------
function seededRandom(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

function Phrase({ text, leaving }) {
  const rand = seededRandom(text + (leaving ? "-out" : "-in"));
  let index = 0;
  return (
    <span className={`phrase ${leaving ? "leaving" : "arriving"}`}>
      {text.split(" ").map((word, w) => (
        <span className="word" key={w}>
          {[...word].map((ch) => {
            index += 1;
            const style = {
              "--dx": `${((rand() - .5) * 90).toFixed(0)}px`,
              "--dy": `${((rand() - .5) * 70).toFixed(0)}px`,
              "--delay": `${(rand() * (leaving ? .7 : 1.5)).toFixed(2)}s`,
            };
            return <span className="char" key={index} style={style}>{ch}</span>;
          })}
        </span>
      ))}
    </span>
  );
}

function ScatterHeadline({ phrases, still }) {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState(null);
  useEffect(() => {
    if (still) return undefined;
    const timer = setInterval(() => {
      setCurrent((index) => { setPrevious(index); return (index + 1) % phrases.length; });
    }, 7000);
    return () => clearInterval(timer);
  }, [phrases.length, still]);
  useEffect(() => {
    if (previous === null) return undefined;
    const clear = setTimeout(() => setPrevious(null), 2200);
    return () => clearTimeout(clear);
  }, [previous]);
  return (
    <p className={`hero-headline${still ? " still" : ""}`} aria-hidden="true">
      {previous !== null && <Phrase key={`out-${previous}`} text={phrases[previous]} leaving />}
      <Phrase key={`in-${current}`} text={phrases[current]} />
    </p>
  );
}

// ---- the hero -------------------------------------------------------------------------------
export function ChartHero() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const pointerRef = useRef(null);
  const pointerLabelRef = useRef(null);
  const statsRef = useRef(null);
  const engineRef = useRef(null);
  const reduced = useSyncExternalStore(subscribeMotion, () => reducedMotion.matches);
  const [playing, setPlaying] = useState(!reduced);
  const [mode, setMode] = useState("route");
  const [active, setActive] = useState(null);

  useLayoutEffect(() => {
    const markers = [...stageRef.current.querySelectorAll("[data-marker]")];
    const engine = new ChartEngine({
      canvas: canvasRef.current, stage: stageRef.current, markers,
      pointerEl: pointerRef.current, pointerLabelEl: pointerLabelRef.current, statsEl: statsRef.current, onActive: setActive,
    });
    engineRef.current = engine;
    if (import.meta.env.DEV) window.__chart = engine; // dev-only: lets tests step the simulation
    return () => engine.destroy();
  }, []);

  useLayoutEffect(() => { engineRef.current.setPlaying(playing); }, [playing]);
  useLayoutEffect(() => { engineRef.current.setMode(mode); }, [mode]);

  const stop = active !== null ? stops[active] : null;
  const caption = stop
    ? { title: stop.label, text: stop.text }
    : mode === "route"
      ? { title: "Flying the route", text: "The swarm follows the light along the career route and combines into a new shape at each stop." }
      : { title: "Free flight", text: "The swarm follows your pointer. Hover a waypoint to make it combine into that stop's shape." };

  function followRoute() {
    setPlaying(true);
    if (mode === "route") engineRef.current.restartRoute();
    else setMode("route");
  }

  return (
    <section className="chart-hero" aria-labelledby="hero-title"
      onPointerMove={(e) => engineRef.current?.setPointer(e.clientX, e.clientY)}
      onPointerLeave={() => engineRef.current?.setPointer(null)}>
      <div className="chart-stage" ref={stageRef}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <p className="chart-pointer" aria-hidden="true"><span ref={pointerLabelRef}>Swarm</span> <b ref={pointerRef}>—</b></p>
        <ol className="chart-waypoints" aria-label="Career route">
          {stops.map((s, index) => {
            const row = Math.floor(index / 3), col = row % 2 ? 2 - (index % 3) : index % 3;
            return (
              <li key={s.id} style={{ "--x": `${s.x}%`, "--y": `${s.y}%`, "--mx": `${14 + col * 36}%`, "--my": `${11 + row * 26}%` }}
                data-side={s.x > 84 ? "left" : "right"}>
                <a className="waypoint" href={s.id === "home" ? "#experience" : `#${s.id}`} data-active={active === index ? "" : undefined}
                  onPointerEnter={() => engineRef.current?.setHover(index)} onPointerLeave={() => engineRef.current?.setHover(null)}
                  onFocus={() => engineRef.current?.setHover(index)} onBlur={() => engineRef.current?.setHover(null)}>
                  <span className="waypoint-icon" data-marker><WaypointIcon type={s.icon} /></span>
                  <span className="waypoint-text"><strong>{s.title}</strong><small>{s.sub}</small></span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="hero-copy">
        <h1 id="hero-title" className="sr-only">{PROFILE.name}: {PROFILE.headline}</h1>
        <ScatterHeadline phrases={HERO_PHRASES} still={reduced || !playing} />
        <div className="hero-intro">
          <img className="hero-avatar" src={photo("ethan-avatar.webp")} width="480" height="480" alt="Portrait of Ethan Wang" />
          <div>
            <p><strong>I’m {PROFILE.name}.</strong> {PROFILE.summary}</p>
            <div className="hero-actions">
              <a className="pill primary" href="#experience">View experience</a>
              <button type="button" className="pill plain" onClick={followRoute}>Follow the route</button>
            </div>
          </div>
        </div>
      </div>

      <div className="chart-controls">
        <div className="segmented" role="group" aria-label="Swarm controls">
          <button type="button" aria-pressed={!playing} onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</button>
          <button type="button" aria-pressed={mode === "route"} onClick={() => { setMode("route"); setPlaying(true); }}>Fly the route</button>
          <button type="button" aria-pressed={mode === "free"} onClick={() => { setMode("free"); setPlaying(true); }}>Free flight</button>
        </div>
        <p className="chart-caption" aria-live="polite"><strong>{caption.title}.</strong> {caption.text}</p>
        <p className="chart-stats" ref={statsRef} aria-hidden="true">— agents</p>
      </div>
    </section>
  );
}
