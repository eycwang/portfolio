import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { stops } from "../content.js";
import { AtlasAnimation } from "./animation.js";

const stopIndices = new Map(stops.map(({ id }, index) => [id, index]));
const motionKey = "ethan.chart-motion";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const tourStart = { index: 0, direction: 1 };

function subscribeToMotion(callback) {
  reducedMotion.addEventListener("change", callback);
  return () => reducedMotion.removeEventListener("change", callback);
}

function savedMotion() {
  try {
    const saved = sessionStorage.getItem(motionKey);
    if (saved === "play") return true;
    if (saved === "pause") return false;
  } catch {}
  return null;
}

function advanceTour({ index, direction }) {
  if (index === 0) direction = 1;
  if (index === stops.length - 1) direction = -1;
  return { index: index + direction, direction };
}

function stopAt(target) {
  return stopIndices.get(target.closest("[data-stop]")?.dataset.stop) ?? null;
}

export function Atlas() {
  const surfaceRef = useRef(null);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const pointerSelection = useRef(false);
  const [mode, setMode] = useState("tour");
  const [tour, setTour] = useState(tourStart);
  const [tracking, setTracking] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [available, setAvailable] = useState(true);
  const [motionOverride, setMotionOverride] = useState(savedMotion);
  const reduced = useSyncExternalStore(subscribeToMotion, () => reducedMotion.matches);
  const playing = available && (motionOverride ?? !reduced);
  const inspected = selected ?? hovered ?? (tracking ? null : focused);
  const touring = mode === "tour" && !tracking && inspected === null;
  const active = inspected ?? (touring ? tour.index : null);
  const stop = stops[active];

  useLayoutEffect(() => {
    const markers = [...surfaceRef.current.querySelectorAll(".waypoint")];
    const animation = new AtlasAnimation(canvasRef.current, markers, () => setTour(advanceTour));
    animationRef.current = animation;
    setAvailable(Boolean(animation.ink && animation.backdrop));
    return () => {
      animation.destroy();
      animationRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    animationRef.current.setScene({
      index: active,
      selected: selected !== null,
      direct: inspected !== null,
      touring,
      headingBack: tour.direction === -1,
    });
  }, [active, selected, inspected, touring, tour.direction]);

  useLayoutEffect(() => {
    animationRef.current.setPlaying(playing);
  }, [playing]);

  function toggleMotion() {
    const next = !playing;
    setMotionOverride(next);
    try { sessionStorage.setItem(motionKey, next ? "play" : "pause"); } catch {}
  }

  function resumeAt(index) {
    if (mode === "tour" && index !== null) setTour({ index, direction: 1 });
  }

  function movePointer(event) {
    if (event.pointerType === "touch") return;
    const animation = animationRef.current;
    const point = animation.toLocalPoint(event.clientX, event.clientY);
    const hoveredStop = stopAt(event.target);
    animation.setPointer(point);
    if (!tracking) setTracking(true);
    if (hoveredStop !== hovered) {
      if (hoveredStop === null) resumeAt(hovered);
      setHovered(hoveredStop);
    }
    if (pointerSelection.current && selected !== null && hoveredStop !== selected) {
      const origin = animation.locations[selected];
      if (hoveredStop !== null || (origin && Math.hypot(origin.x - point.x, origin.y - point.y) > 49)) {
        resumeAt(selected);
        pointerSelection.current = false;
        setSelected(null);
      }
    }
  }

  function leaveChart() {
    resumeAt(hovered);
    animationRef.current.setPointer(null);
    setHovered(null);
    setTracking(false);
  }

  function inspectWithKeyboard(event, index) {
    if (!event.currentTarget.matches(":focus-visible")) return;
    animationRef.current.setPointer(null);
    setHovered(null);
    setTracking(false);
    setFocused(index);
    setNotice(`${stops[index].label}. ${stops[index].text}`);
  }

  function selectStop(event) {
    const index = stopAt(event.target);
    const next = index === selected ? null : index;
    pointerSelection.current = next !== null && event.detail > 0 && event.nativeEvent.pointerType !== "touch";
    setSelected(next);
    if (next === null) resumeAt(selected);
    else setNotice(`${stops[next].label}. ${stops[next].text}`);
  }

  function clearSelection(event) {
    if (event.key !== "Escape" || selected === null) return;
    resumeAt(selected);
    pointerSelection.current = false;
    setSelected(null);
  }

  function changeMode(next) {
    if (mode !== next && next === "tour") setTour(tourStart);
    pointerSelection.current = false;
    setSelected(null);
    setMode(next);
  }

  return (
    <section className="atlas" aria-labelledby="chart-heading" onKeyDown={clearSelection}>
      <div className="atlas-top">
        <h2 id="chart-heading">Career route</h2>
        <div className="chart-tools" role="group" aria-label="Chart motion">
          <button type="button" aria-pressed={mode === "tour"} onClick={() => changeMode("tour")}>Tour</button>
          <button type="button" aria-pressed={mode === "roam"} onClick={() => changeMode("roam")}>Free roam</button>
          <button type="button" data-chart-motion aria-label={playing ? "Pause chart animation" : "Play chart animation"}
            disabled={!available} onClick={toggleMotion}>{playing ? "Pause" : "Play"}</button>
        </div>
      </div>
      <div className="chart-surface" ref={surfaceRef} onPointerMove={movePointer} onPointerLeave={leaveChart} onClick={selectStop}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <div className="waypoints" role="group" aria-label="Map destinations">
          {stops.map(({ id, label, x, y }, index) => {
            const row = Math.floor(index / 3);
            const column = row % 2 ? 2 - index % 3 : index % 3;
            return (
              <button key={id} type="button" className="waypoint" data-stop={id} aria-pressed={selected === index}
                data-active={index === active ? "" : undefined}
                style={{ "--x": `${x}%`, "--y": `${y}%`, "--mx": `${16 + column * 34}%`, "--my": `${14 + row * 22}%` }}
                onFocus={(event) => inspectWithKeyboard(event, index)} onBlur={() => setFocused(null)}>
                <span className="waypoint-marker" aria-hidden="true" /><span className="waypoint-label">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="atlas-readout">
        <div>
          <strong data-chart-title>{stop?.label ?? (mode === "tour" ? "Following the pointer" : "Free roam")}</strong>
          <p>{stop?.text ?? "Move across the chart to guide the dots. Select a waypoint to form its label."}</p>
        </div>
        {stop && (
          <a className="text-link" href={stop.id === "home" ? "#waypoints" : `#${stop.id}`}>
            {stop.id === "home" ? "Browse all stops" : `Open ${stop.label}`}
          </a>
        )}
        <span className="sr-only" role="status">{notice}</span>
      </div>
    </section>
  );
}
