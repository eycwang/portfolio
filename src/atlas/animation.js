import { stops } from "../content.js";
import { AtlasRoute, drawApproach } from "./route.js";
import { AtlasSwarm } from "./swarm.js";

const introDuration = 1850;
const stopDuration = 2100;

export class AtlasAnimation {
  constructor(canvas, markers, onAdvance) {
    this.canvas = canvas;
    this.markers = markers;
    this.onAdvance = onAdvance;
    this.ink = canvas.getContext("2d");
    this.background = document.createElement("canvas");
    this.backdrop = this.background.getContext("2d");
    this.visible = true;
    this.playing = this.hasPlayed = false;
    this.frame = this.lastFrame = this.intro = this.furthestStop = 0;
    this.dwell = stopDuration;
    this.pointer = null;
    this.scene = { index: 0, selected: false, direct: false, touring: true, headingBack: false };
    this.swarm = new AtlasSwarm();
    this.route = new AtlasRoute();
    this.locations = [];
    if (!this.ink || !this.backdrop) return;

    this.fit = this.fit.bind(this);
    this.schedule = this.schedule.bind(this);
    this.tick = this.tick.bind(this);
    this.redrawTheme = this.redrawTheme.bind(this);
    this.sizeObserver = new ResizeObserver(this.fit);
    this.sizeObserver.observe(canvas);
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.schedule();
    });
    this.visibilityObserver.observe(canvas);
    this.themeObserver = new MutationObserver(this.redrawTheme);
    this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("visibilitychange", this.schedule);
    this.fit();
  }

  toLocalPoint(clientX, clientY) {
    const bounds = this.canvas.getBoundingClientRect();
    return { x: clientX - bounds.left, y: clientY - bounds.top };
  }

  setPointer(point) {
    this.pointer = point;
    if (!this.playing) this.paint(true);
  }

  setScene(scene) {
    const { index, selected, direct, touring } = this.scene;
    if (scene.index !== index || scene.touring !== touring) {
      this.dwell = scene.headingBack ? 1150 : stopDuration;
    }
    this.scene = scene;
    if (scene.index !== index || scene.selected !== selected || scene.direct !== direct) this.syncSwarm();
    if (!this.playing) this.paint(true);
  }

  setPlaying(playing) {
    if (this.playing === playing) return;
    this.playing = playing;
    if (playing) this.hasPlayed = true;
    this.schedule();
  }

  schedule() {
    cancelAnimationFrame(this.frame);
    this.frame = this.lastFrame = 0;
    if (!this.width) return;
    if (this.playing && this.visible && !document.hidden) this.frame = requestAnimationFrame(this.tick);
    else if (!this.playing) this.paint(true);
  }

  tick(now) {
    const elapsed = this.lastFrame ? Math.min(now - this.lastFrame, 45) : 16;
    this.lastFrame = now;
    this.intro = Math.min(this.intro + elapsed, introDuration);
    if (this.intro === introDuration) this.route.advance(elapsed);
    this.paint(false, elapsed);
    if (this.scene.touring && this.intro === introDuration && this.swarm.hasArrived()) {
      this.furthestStop = Math.max(this.furthestStop, this.scene.index);
      this.dwell -= elapsed;
      if (this.dwell <= 0) {
        this.dwell = this.scene.headingBack ? 1150 : stopDuration;
        this.onAdvance();
      }
    }
    this.frame = requestAnimationFrame(this.tick);
  }

  fit() {
    const bounds = this.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const fresh = !this.width;
    this.width = bounds.width;
    this.height = bounds.height;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.background.width = Math.round(this.width * scale);
    this.canvas.height = this.background.height = Math.round(this.height * scale);
    this.ink.setTransform(scale, 0, 0, scale, 0, 0);
    this.backdrop.setTransform(scale, 0, 0, scale, 0, 0);
    this.locations = this.markers.map((marker) => {
      const rect = marker.getBoundingClientRect();
      return { x: rect.left - bounds.left + rect.width / 2, y: rect.top - bounds.top + rect.height / 2 };
    });
    this.route.resize(this.locations, this.width);
    this.swarm.resize(this.width, this.height);
    this.syncSwarm();
    this.redrawTheme();
    if (fresh) {
      this.paint(true);
      this.schedule();
    }
  }

  syncSwarm() {
    const { index, selected, direct } = this.scene;
    this.swarm.setWaypoint(this.locations[index], stops[index], selected, direct);
  }

  redrawTheme() {
    if (!this.width) return;
    const colors = getComputedStyle(this.canvas);
    this.signal = colors.getPropertyValue("--signal").trim();
    this.bright = colors.getPropertyValue("--particle").trim();
    this.routeLight = colors.getPropertyValue("--route-light").trim();
    const ink = this.backdrop;
    const { width, height } = this;
    ink.clearRect(0, 0, width, height);
    ink.strokeStyle = colors.getPropertyValue("--contour").trim();
    ink.lineWidth = 1;
    for (const [cx, cy, stretch, phase] of [[.27, .7, .25, 2], [.79, .24, .28, 4], [.64, .92, .23, 1]]) {
      for (let ring = 2; ring <= 8; ring += 1) {
        ink.beginPath();
        for (let index = 0; index <= 56; index += 1) {
          const angle = index / 56 * Math.PI * 2;
          const warp = 1 + .17 * Math.cos(3 * angle + phase) + .1 * Math.sin(angle * 5);
          const rx = width * stretch * ring / 8 * warp;
          const ry = height * .33 * ring / 8 * warp;
          const x = cx * width + rx * Math.cos(angle);
          const y = cy * height + ry * Math.sin(angle);
          if (index === 0) ink.moveTo(x, y);
          else ink.lineTo(x, y);
        }
        ink.closePath();
        ink.stroke();
      }
    }
    this.paint(!this.playing);
  }

  paint(snap, elapsed = 0) {
    if (!this.width) return;
    const ink = this.ink;
    const reveal = this.hasPlayed ? this.intro / introDuration : 1;
    this.swarm.step(elapsed, this.pointer, snap);
    ink.clearRect(0, 0, this.width, this.height);
    ink.drawImage(this.background, 0, 0, this.width, this.height);
    this.route.drawTrack(ink, this.signal, this.routeLight, this.bright, reveal, this.furthestStop);
    if (this.intro === introDuration) this.route.draw(ink, this.routeLight, this.bright);
    if (!snap) drawApproach(ink, this.swarm, this.signal, this.bright);
    this.swarm.draw(ink, this.signal, this.bright, !snap);
  }

  destroy() {
    this.sizeObserver?.disconnect();
    this.visibilityObserver?.disconnect();
    this.themeObserver?.disconnect();
    if (this.ink && this.backdrop) document.removeEventListener("visibilitychange", this.schedule);
    cancelAnimationFrame(this.frame);
  }
}
