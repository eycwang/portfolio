import { useState } from "react";
import { Art } from "./Art.jsx";
import { ChartHero } from "./chart/ChartHero.jsx";
import { BEYOND, EXPERTISE, LICENSES, NEXT, PIPELINE, PRINCIPLES, PROFILE, STAGES, stops } from "./content.js";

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

function StageCard({ stage }) {
  const href = `#${stage.id}`;
  return (
    <article className="article-card has-art">
      <a className="card-art" href={href} tabIndex={-1} aria-hidden="true"><Art name={stage.id} /></a>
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
          <FlowArt />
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

function FlowArt() {
  return (
    <div className="flow-art" aria-hidden="true">
      <ol>
        {PIPELINE.steps.map((step, index) => (
          <li key={step.id}><i /><span className="flow-index">{String(index + 1).padStart(2, "0")}</span>{step.title}</li>
        ))}
      </ol>
    </div>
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
      <figure className="stage-art"><Art name={stage.id} label={`Illustration for ${stage.org}: ${stage.flow}`} /></figure>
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
            <div className="topic-art has-art"><Art name={step.id} /></div>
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
            <div className="topic-art has-art"><Art name={area.id} /></div>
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

/** One or more photos in a card's banner, each with a small credit on it. */
function Photos({ items }) {
  return (
    <div className={`topic-art topic-photos${items.length > 1 ? " is-pair" : ""}`}>
      {items.map(({ src, alt, position, credit }) => (
        <figure key={src}>
          <img src={photo(src)} alt={alt} loading="lazy" decoding="async" style={position ? { objectPosition: position } : undefined} />
          <figcaption><a href={credit.href} target="_blank" rel="noopener">{credit.by}</a> · {credit.license}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function BeyondPage() {
  const { skyline, photography, walks, reading, games } = BEYOND.photos;
  const credits = [...skyline.credits, ...[photography, walks, reading, games].flat().map(({ credit }) => credit)];
  return (
    <>
      <div className="beyond-hero">
        <div className="beyond-sky" role="img" aria-label={skyline.alt}>
          <img className="sky-dusk" src={photo(skyline.dusk)} alt="" decoding="async" />
          <img className="sky-day" src={photo(skyline.day)} alt="" loading="lazy" decoding="async" />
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
      <section className="photo-credits" aria-labelledby="photo-credits-title">
        <h2 id="photo-credits-title">Photo credits</h2>
        <ul>
          {credits.map(({ what, by, license, href }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener">{what}</a> by {by},{" "}
              <a href={LICENSES[license]} target="_blank" rel="noopener">{license}</a>, via Wikimedia Commons
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function AboutPage() {
  return (
    <>
      <PageHeader section="About" title={`${PROFILE.name}.`} intro={PROFILE.summary} />
      <div className="about-grid">
        <section className="panel">
          <figure className="about-portrait">
            <img src={photo("ethan-portrait.webp")} width="640" height="800" alt="Ethan Wang speaking into a microphone on a panel" loading="lazy" decoding="async" />
          </figure>
          <h2>At a glance</h2>
          <dl>
            {PROFILE.stats.map(({ value, label }) => <div key={value}><dt>{value}</dt><dd>{label}</dd></div>)}
          </dl>
        </section>
        <section className="panel">
          <h2>Principles</h2>
          <ol className="principles">{PRINCIPLES.map((principle) => <li key={principle}>{principle}</li>)}</ol>
          <div className="actions">
            <a className="button primary" href={PROFILE.linkedin} target="_blank" rel="noopener">LinkedIn</a>
            <a className="button secondary" href="#experience">View experience</a>
            <button type="button" className="button secondary" onClick={() => window.print()}>Print overview</button>
          </div>
        </section>
      </div>
    </>
  );
}

function ContactPage() {
  return (
    <>
      <PageHeader section="Contact" title="Say hi." intro="Say hi on LinkedIn." />
      <section className="panel contact-panel">
        <p className="eyebrow">LinkedIn</p>
        <a className="contact-handle" href={PROFILE.linkedin} target="_blank" rel="noopener">
          {PROFILE.linkedin.replace(/^https?:\/\/(www\.)?/, "")}
        </a>
        <div className="actions">
          <a className="button primary" href={PROFILE.linkedin} target="_blank" rel="noopener">Say hi on LinkedIn</a>
          {PROFILE.resume && <a className="button secondary" href={PROFILE.resume} target="_blank" rel="noopener">Résumé</a>}
        </div>
      </section>
    </>
  );
}

const stopPages = {
  pipeline: PipelinePage,
  expertise: ExpertisePage,
  beyond: BeyondPage,
  about: AboutPage,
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
