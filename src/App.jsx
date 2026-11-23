import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { PROFILE, stops } from "./content.js";
import { HomePage, ExperiencePage, PageHeader, StopPage } from "./Pages.jsx";

// The header nav runs along a route line, like the chart: Experience, then every waypoint.
const navItems = [{ id: "experience", nav: "Experience" }, ...stops.filter((s) => s.nav)];

function subscribeToHash(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

// The mark: three chevrons flying in formation, the same glyph the swarm flies. The lead
// chevron is in the accent; two wingmen trail it. No letters, no name.
export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path className="brand-lead" d="M14.5 23L24 12.5L33.5 23" strokeWidth="4.4" />
        <path d="M7.5 34.5L14 27.5L20.5 34.5M27.5 34.5L34 27.5L40.5 34.5" stroke="currentColor" strokeWidth="3.6" />
      </g>
    </svg>
  );
}

function Brand() {
  return (
    <a className="brand" href="#home" aria-label="Home">
      <span className="brand-symbol"><BrandMark /></span>
    </a>
  );
}

const StarMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.4 3.4 1.6 4.8 6 6.5-4.4 1.7-5.6 3.1-6 6.5-.4-3.4-1.6-4.8-6-6.5 4.4-1.7 5.6-3.1 6-6.5z" fill="currentColor" /></svg>
);
const SwarmMark = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    {[[10, 4, 2.1], [4.5, 9, 1.6], [15.5, 9, 1.6], [7.5, 15, 1.4], [12.5, 15, 1.4], [10, 10.4, 1.7]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="currentColor" />)}
  </svg>
);

function RouteNav({ current, onNavigate }) {
  return (
    <ol className="route-nav">
      {navItems.map(({ id, nav }) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={current === id ? "page" : undefined} onClick={onNavigate}>
            <span className="route-mark">{current === id ? <SwarmMark /> : <StarMark />}</span>{nav}
          </a>
        </li>
      ))}
    </ol>
  );
}

function Header({ route }) {
  const [open, setOpen] = useState(false);
  const current = route === "home" ? null : route;
  useEffect(() => setOpen(false), [route]);
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation"><RouteNav current={current} /></nav>
        <div className="header-actions">
          <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="menu-panel" onClick={() => setOpen((o) => !o)}>
            <span aria-hidden="true" />{open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav id="menu-panel" className="menu-panel" aria-label="Menu" hidden={!open}>
        <RouteNav current={current} onNavigate={() => setOpen(false)} />
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div><Brand /><p>{PROFILE.eyebrow}</p></div>
        <nav aria-label="All site pages">
          <a href="#experience">Experience</a>
          {stops.slice(1).map(({ id, label }) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </div>
    </footer>
  );
}

export function App() {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash.slice(1));
  const route = !hash || ["top", "waypoints", "route"].includes(hash) ? "home" : hash;
  const stop = stops.find(({ id }) => id === route);
  const mainRef = useRef(null);
  const lastRoute = useRef(route);

  useEffect(() => {
    const title = route === "home" ? PROFILE.role : route === "experience" ? "Experience" : stop?.label ?? "Page unavailable";
    document.title = `${title} · ${PROFILE.name}`;
  }, [route, stop]);

  useLayoutEffect(() => {
    if (lastRoute.current !== route) mainRef.current.focus({ preventScroll: true });
    lastRoute.current = route;
    const frame = requestAnimationFrame(() => {
      if (hash === "waypoints") document.getElementById("route-index")?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, route]);

  let page;
  if (route === "home") page = <HomePage />;
  else if (route === "experience") page = <ExperiencePage />;
  else if (stop) page = <StopPage stop={stop} />;
  else page = <div className="shell page"><PageHeader section={PROFILE.name} title="Page unavailable."
    intro="Browse the overview to find the rest of the portfolio." /></div>;

  return (
    <>
      <a className="skip" href="#main" onClick={(event) => {
        event.preventDefault();
        mainRef.current.focus();
      }}>Skip to content</a>
      <Header route={route} />
      <main key={route} id="main" ref={mainRef} tabIndex={-1}>{page}</main>
      <Footer />
    </>
  );
}
