import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { PROFILE, stops } from "./content.js";
import { HomePage, ExperiencePage, PageHeader, StopPage } from "./Pages.jsx";
import { readSetting, storeSetting } from "./settings.js";

const themeKey = "ethan.theme";
const themeOptions = [
  { value: "dark", label: "Dark theme", icon: <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill="currentColor" /> },
  { value: "light", label: "Light theme", icon: <><circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></> },
  { value: "contrast", label: "High contrast theme", icon: <><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 4a8 8 0 010 16z" fill="currentColor" /></> },
];
const themeColors = { dark: "#0c1f3d", light: "#f3efe6", contrast: "#000000" };
// The header nav runs along a route line, like the chart: Experience, then every waypoint.
const navItems = [{ id: "experience", nav: "Experience" }, ...stops.filter((s) => s.nav)];

function subscribeToHash(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

// EW monogram: the E's top bar runs straight into the W, one continuous stroke.
export function Monogram() {
  return (
    <svg className="monogram" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M19.5 24H12.5M21 35H12.5V13H25.5L29.6 35L33.8 20.5L38 35L42.2 13" fill="none"
        stroke="currentColor" strokeWidth="4.4" strokeLinecap="square" strokeLinejoin="miter" strokeMiterlimit="4" />
    </svg>
  );
}

function Brand() {
  return (
    <a className="brand" href="#home">
      <span className="brand-symbol" aria-hidden="true"><Monogram /></span>
      {PROFILE.name}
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

function Header({ route, theme, onThemeChange }) {
  const [open, setOpen] = useState(false);
  const current = route === "home" ? null : route;
  useEffect(() => setOpen(false), [route]);
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation"><RouteNav current={current} /></nav>
        <div className="header-actions">
          <div className="themes" role="group" aria-label="Color theme">
            {themeOptions.map(({ value, label, icon }) => (
              <button key={value} type="button" aria-label={label} title={label} aria-pressed={theme === value}
                onClick={() => onThemeChange(value)}><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg></button>
            ))}
          </div>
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
  const [theme, setTheme] = useState(() => {
    const saved = readSetting(themeKey);
    return themeOptions.some(({ value }) => value === saved) ? saved : "dark";
  });
  const mainRef = useRef(null);
  const lastRoute = useRef(route);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = themeColors[theme];
  }, [theme]);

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

  function changeTheme(value) {
    storeSetting(themeKey, value);
    setTheme(value);
  }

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
      <Header route={route} theme={theme} onThemeChange={changeTheme} />
      <main key={route} id="main" ref={mainRef} tabIndex={-1}>{page}</main>
      <Footer />
    </>
  );
}
