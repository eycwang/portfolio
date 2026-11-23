import { useEffect, useState } from "react";
import { ChartHero } from "./chart/ChartHero.jsx";
import { BEYOND, EXPERTISE, NEXT, PIPELINE, PRINCIPLES, PROFILE, REFERENCE_SHOTS, STAGES, STAGE_SHOTS, stops } from "./content.js";

const allGroups = "All";
const groups = [allGroups, ...new Set(STAGES.map(({ group }) => group))];
const newestFirst = [...STAGES].reverse();
const stageIds = new Set(STAGES.map(({ id }) => id));
const photo = (file) => `${import.meta.env.BASE_URL}${file}`; // files in public/

function Chips({ items, label }) {
  return (
    <ul className="chips" aria-label={label}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

/** A real screenshot of the stage's official page. */
function StageShot({ id, eager = false }) {
  const { src, alt, position } = STAGE_SHOTS[id];
  return <img className="shot" src={photo(src)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" style={{ objectPosition: position }} />;
}

function StageCard({ stage }) {
  const href = `#${stage.id}`;
  return (
    <article className="article-card has-art">
      <a className="card-art" href={href} tabIndex={-1} aria-hidden="true"><StageShot id={stage.id} /></a>
      <div className="card-body">
        <p className="eyebrow">{stage.type} <span aria-hidden="true">·</span> {stage.when}</p>
        <h3><a href={href}>{stage.org}</a></h3>
        <p className="subtitle">{stage.role}</p>
        <p>{stage.summary}</p>
        <a className="text-link" href={href}>View stage<span className="sr-only"> — {stage.org}</span></a>
      </div>
    </article>
  );
}

export function HomePage() {
  const selected = ["tiktok", "care"].map((id) => STAGES.find((stage) => stage.id === id));
  return (
    <>
      <ChartHero />
      <section className="shell section" aria-labelledby="recent-title">
        <div className="section-title">
          <div><p className="eyebrow">Experience</p><h2 id="recent-title">Selected work</h2></div>
          <a className="text-link" href="#experience">All experience</a>
        </div>
        <div className="article-grid">
          {selected.map((stage) => <StageCard stage={stage} key={stage.id} />)}
        </div>
        <dl className="stat-strip">
          {PROFILE.stats.map(({ value, label }) => <div key={value}><dt>{value}</dt><dd>{label}</dd></div>)}
        </dl>
      </section>
      <section className="listening-band" aria-labelledby="pipeline-title">
        <div className="shell listening-inner">
          <div>
            <p className="eyebrow">Domain</p><h2 id="pipeline-title">{PIPELINE.title}</h2>
            <p>{PIPELINE.caption}</p>
            <a className="button primary" href="#pipeline">Explore the pipeline</a>
          </div>
          <PipelineShots />
        </div>
      </section>
      <section className="shell section" id="route-index" aria-labelledby="waypoints-title">
        <div className="section-title">
          <div><p className="eyebrow">Explore</p><h2 id="waypoints-title">Every stop on the route</h2></div>
        </div>
        <div className="directory">
          {stops.slice(1).map(({ id, label, text }) => (
            <a className="directory-link" key={id} href={`#${id}`}>
              <i aria-hidden="true" /><div><strong>{label}</strong><p>{text}</p></div>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

/** The pipeline, step by step, each step with a real screenshot of a public page about it. */
function PipelineShots() {
  return (
    <ol className="pipeline-shots" aria-label={`${PIPELINE.title}, step by step`}>
      {PIPELINE.steps.map((step, index) => (
        <li key={step.id}>
          <img src={photo(REFERENCE_SHOTS[step.id].src)} alt={REFERENCE_SHOTS[step.id].alt} loading="lazy" decoding="async" />
          <span className="flow-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span><strong>{step.title}</strong><small>{step.description}</small></span>
        </li>
      ))}
    </ol>
  );
}

export function PageHeader({ section, title, intro }) {
  return (
    <div className="page-heading">
      <a className="text-link crumb" href="#home">Overview</a>
      <p className="eyebrow"><span className="signal-line" aria-hidden="true" />{section}</p>
      <h1>{title}</h1><p className="intro">{intro}</p>
    </div>
  );
}

function AdjacentStops({ id }) {
  const index = stops.findIndex((stop) => stop.id === id);
  const previous = stops[index - 1];
  const next = stops[index + 1] ?? stops[0];
  return (
    <nav className="neighbors" aria-label="Adjacent stops">
      <a href={`#${previous.id}`}><span>Previous stop</span>{previous.label}</a>
      <a href={`#${next.id}`}><span>Next stop</span>{next.label}</a>
    </nav>
  );
}

export function ExperiencePage() {
  const [group, setGroup] = useState(allGroups);
  const visible = group === allGroups ? newestFirst : newestFirst.filter((stage) => stage.group === group);
  return (
    <div className="shell page">
      <PageHeader section="Experience" title="Experience." intro={PROFILE.summary} />
      <div className="filter-bar" role="group" aria-label="Filter experience">
        {groups.map((choice) => (
          <button key={choice} type="button" aria-pressed={choice === group} onClick={() => setGroup(choice)}>{choice}</button>
        ))}
      </div>
      <p className="result-count" role="status">{visible.length} {visible.length === 1 ? "stage" : "stages"}</p>
      <div className="article-grid">
        {visible.map((stage) => <StageCard stage={stage} key={stage.id} />)}
        {group === allGroups && (
          <article className="article-card queued">
            <p className="eyebrow">{NEXT.label}</p>
            <h3>{NEXT.org}</h3>
            <p>{NEXT.text}.</p>
          </article>
        )}
      </div>
    </div>
  );
}

function StagePage({ id }) {
  const stage = STAGES.find((entry) => entry.id === id);
  return (
    <>
      <PageHeader section={`${stage.type} · ${stage.when}`} title={stage.org} intro={stage.summary} />
      <figure className="stage-art"><StageShot id={stage.id} eager /></figure>
      <div className="stage-layout">
        <div className="prose">
          <p className="eyebrow">{stage.role}</p>
          <ul className="points">{stage.points.map((point) => <li key={point}>{point}</li>)}</ul>
          {stage.current && <p className="aside">{NEXT.label}: {NEXT.text}.</p>}
          <a className="text-link" href="#experience">Back to experience</a>
        </div>
        <aside className="panel stage-facts">
          <dl>
            <dt>When</dt><dd>{stage.when}</dd>
            <dt>Role</dt><dd>{stage.role}</dd>
            <dt>Flow</dt><dd>{stage.flow}</dd>
          </dl>
          <p className="eyebrow">Stack</p>
          <Chips items={stage.stack} label={`${stage.org} stack`} />
        </aside>
      </div>
    </>
  );
}

function PipelinePage() {
  return (
    <>
      <PageHeader section="Domain" title={`${PIPELINE.title}.`} intro={PIPELINE.caption} />
      <div className="topic-grid">
        {PIPELINE.steps.map((step, index) => (
          <article className="topic-card" key={step.id}>
            <Photos items={[REFERENCE_SHOTS[step.id]]} />
            <div className="topic-body">
              <p className="eyebrow">Step {String(index + 1).padStart(2, "0")}</p>
              <h2>{step.title}</h2><p>{step.description}</p>
              <Chips items={step.items} label={`${step.title} stages`} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function ExpertisePage() {
  return (
    <>
      <PageHeader section="Expertise" title="What I work with."
        intro="Data pipelines, distributed services, AI evaluation, platform & product." />
      <div className="topic-grid">
        {EXPERTISE.map((area, index) => (
          <article className="topic-card" key={area.id}>
            <Photos items={[REFERENCE_SHOTS[area.id]]} />
            <div className="topic-body">
              <p className="eyebrow">0{index + 1}</p>
              <h2>{area.title}</h2><p>{area.text}</p>
              <Chips items={area.stack} label={`${area.title} highlights`} />
              <details><summary>Full toolkit</summary><Chips items={area.all} label={`${area.title} toolkit`} /></details>
            </div>
          </article>
        ))}
      </div>
      <section className="panel principles-panel">
        <h2>Principles</h2>
        <ol className="principles">{PRINCIPLES.map((principle) => <li key={principle}>{principle}</li>)}</ol>
      </section>
    </>
  );
}

/** One or more photos in a card's banner. */
function Photos({ items }) {
  return (
    <div className={`topic-art topic-photos${items.length > 1 ? " is-pair" : ""}`}>
      {items.map(({ src, alt, position }) => (
        <figure key={src}>
          <img src={photo(src)} alt={alt} loading="lazy" decoding="async" style={position ? { objectPosition: position } : undefined} />
        </figure>
      ))}
    </div>
  );
}

function BeyondPage() {
  const { skyline, photography, walks, reading, games } = BEYOND.photos;
  return (
    <>
      <div className="beyond-hero">
        <div className="beyond-sky" role="img" aria-label={skyline.alt}>
          <img src={photo(skyline.dusk)} alt="" decoding="async" />
        </div>
        <PageHeader section="Beyond work" title="Off the clock." intro={BEYOND.intro} />
      </div>
      <div className="topic-grid">
        <article className="topic-card">
          <Photos items={photography} />
          <div className="topic-body"><h2>Photography</h2><p>{BEYOND.photography}</p></div>
        </article>
        <article className="topic-card">
          <Photos items={walks} />
          <div className="topic-body">
            <h2>Favorite walks</h2>
            <dl className="rows">{BEYOND.walks.map(([place, city]) => <div key={place}><dt>{place}</dt><dd>{city}</dd></div>)}</dl>
          </div>
        </article>
        <article className="topic-card">
          <Photos items={reading} />
          <div className="topic-body">
            <h2>Reading</h2>
            <dl className="rows">{BEYOND.reading.map(([book, author]) => <div key={book}><dt>{book}</dt><dd>{author}</dd></div>)}</dl>
          </div>
        </article>
        <article className="topic-card">
          <Photos items={games} />
          <div className="topic-body"><h2>Film & games</h2><p>{BEYOND.also}</p></div>
        </article>
      </div>
    </>
  );
}

const SOCIAL = [
  { label: "GitHub", href: PROFILE.github, icon: <path fill="currentColor" d="M12 1.5a10.5 10.5 0 0 0-3.32 20.46c.53.1.72-.22.72-.5v-1.86c-2.92.64-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.08-.64.08-.64 1.05.08 1.6 1.08 1.6 1.08.94 1.6 2.46 1.14 3.06.87.1-.68.37-1.14.66-1.4-2.33-.27-4.78-1.17-4.78-5.18 0-1.15.41-2.08 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10 10 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.57 1.45.21 2.51.11 2.78.67.74 1.08 1.67 1.08 2.82 0 4.02-2.46 4.9-4.8 5.16.38.33.72.97.72 1.96v2.9c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5z" /> },
  { label: "LinkedIn", href: PROFILE.linkedin, icon: <><rect x="2" y="2" width="20" height="20" rx="3.5" fill="currentColor" /><g fill="var(--panel)"><circle cx="7.3" cy="7.4" r="1.6" /><rect x="5.9" y="9.7" width="2.8" height="8.6" rx=".3" /><path d="M10.8 9.7h2.7v1.2c.45-.8 1.45-1.4 2.85-1.4 2.5 0 3.15 1.6 3.15 3.75v5.05h-2.8v-4.5c0-1.15-.3-1.95-1.45-1.95-1.25 0-1.65.9-1.65 2.05v4.4h-2.8z" /></g></> },
];

function ContactPage() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`; // no clipboard access: open the mail app instead
    }
  }

  return (
    <>
      <PageHeader section="Contact" title="Say hi." intro="Email is the quickest way to reach me." />
      <section className="panel contact-panel">
        <p className="eyebrow">Email</p>
        <a className="contact-email" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
        <div className="actions">
          <a className="button primary" href={`mailto:${PROFILE.email}`}>Send an email</a>
          <button type="button" className="button secondary" onClick={copyEmail} aria-live="polite">{copied ? "Copied" : "Copy address"}</button>
          {PROFILE.resume && <a className="button secondary" href={PROFILE.resume} target="_blank" rel="noopener">Résumé</a>}
        </div>
        <ul className="social" aria-label="Elsewhere">
          {SOCIAL.map(({ label, href, icon }) => (
            <li key={label}>
              <a href={href} target="_blank" rel="noopener" aria-label={`${label}: ${href.replace(/^https?:\/\/(www\.)?/, "")}`} title={label}>
                <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const stopPages = {
  pipeline: PipelinePage,
  expertise: ExpertisePage,
  beyond: BeyondPage,
  contact: ContactPage,
};

export function StopPage({ stop }) {
  const Page = stopPages[stop.id];
  return (
    <div className="shell page">
      {stageIds.has(stop.id) ? <StagePage id={stop.id} /> : <Page />}
      <AdjacentStops id={stop.id} />
    </div>
  );
}
