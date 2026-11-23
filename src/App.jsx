import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { PROFILE, STAGES, stops } from "./content.js";
import { HomePage, ExperiencePage, PageHeader, StopPage } from "./Pages.jsx";
import { readSetting, storeSetting } from "./settings.js";

const themeKey = "ethan.theme";
const themeOptions = [
  { value: "dark", label: "Dark theme", text: "Dark" },
  { value: "light", label: "Light theme", text: "Light" },
  { value: "auto", label: "System theme", text: "Auto" },
];
const topLinks = [
  { id: "experience", label: "Experience" },
  { id: "expertise", label: "Expertise" },
  { id: "pipeline", label: "Pipeline" },
  { id: "about", label: "About" },
];
const stageRoutes = new Set(STAGES.map(({ id }) => id));
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

function subscribeToTheme(callback) {
  prefersDark.addEventListener("change", callback);
  return () => prefersDark.removeEventListener("change", callback);
}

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

function Header({ route, theme, onThemeChange }) {
  const current = stageRoutes.has(route) ? "experience" : route;
  return (
    <header className="masthead">
      <div className="shell masthead-inner">
        <Brand />
        <nav className="top-nav" aria-label="Main navigation">
          {topLinks.map(({ id, label }) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? "page" : undefined}>{label}</a>
          ))}
        </nav>
        <div className="header-actions">
          <div className="themes" role="group" aria-label="Color theme">
            {themeOptions.map(({ value, label, text }) => (
              <button key={value} type="button" aria-label={label} aria-pressed={theme === value}
                onClick={() => onThemeChange(value)} title={text}>{text}</button>
            ))}
          </div>
          <a className="header-contact" href="#contact" aria-current={route === "contact" ? "page" : undefined}>Contact</a>
        </div>
      </div>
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
  const homeAnchors = { waypoints: "route-index", route: "route" };
  const route = !hash || hash === "top" || homeAnchors[hash] ? "home" : hash;
  const stop = stops.find(({ id }) => id === route);
  const [theme, setTheme] = useState(() => {
    const saved = readSetting(themeKey);
    return themeOptions.some(({ value }) => value === saved) ? saved : "dark";
  });
  const systemDark = useSyncExternalStore(subscribeToTheme, () => prefersDark.matches);
  const color = theme === "auto" ? (systemDark ? "dark" : "light") : theme;
  const mainRef = useRef(null);
  const lastRoute = useRef(route);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = color;
    document.querySelector('meta[name="theme-color"]').content = color === "dark" ? "#11221f" : "#f3f4ea";
  }, [color]);

  useEffect(() => {
    const title = route === "home" ? PROFILE.role : route === "experience" ? "Experience" : stop?.label ?? "Page unavailable";
    document.title = `${title} · ${PROFILE.name}`;
  }, [route, stop]);

  useLayoutEffect(() => {
    if (lastRoute.current !== route) mainRef.current.focus({ preventScroll: true });
    lastRoute.current = route;
    const frame = requestAnimationFrame(() => {
      if (homeAnchors[hash]) document.getElementById(homeAnchors[hash])?.scrollIntoView();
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
