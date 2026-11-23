import { clamp } from "./swarm.js";

export class AtlasRoute {
  constructor() {
    this.stops = [];
    this.length = 0;
    this.span = 0;
    this.travel = 0;
  }

  resize(locations, width) {
    const narrow = width < 440;
    const previousSpan = this.span;
    this.length = 0;
    this.stops = locations.map((point, index) => {
      if (index) {
        const previous = locations[index - 1];
        this.length += Math.hypot(point.x - previous.x, point.y - previous.y);
      }
      return { ...point, distance: this.length };
    });
    this.speed = narrow ? 166 : 225;
    this.tail = narrow ? 86 : 145;
    this.count = narrow ? 2 : 3;
    this.span = this.length + this.tail + this.speed * .45;
    this.travel = previousSpan ? this.travel * this.span / previousSpan : this.speed * .23;
  }

  segmentAt(distance) {
    const index = this.stops.findIndex((stop) => stop.distance > distance);
    return index === -1 ? this.stops.length - 1 : Math.max(1, index);
  }

  pointAt(distance, index = this.segmentAt(distance)) {
    const start = this.stops[index - 1];
    const end = this.stops[index];
    const length = end.distance - start.distance;
    const t = length ? (distance - start.distance) / length : 0;
    return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
  }

  trace(ink, from, to) {
    let index = this.segmentAt(from);
    const start = this.pointAt(from, index);
    ink.moveTo(start.x, start.y);
    while (this.stops[index].distance < to) {
      const corner = this.stops[index];
      ink.lineTo(corner.x, corner.y);
      index += 1;
    }
    const end = this.pointAt(to, index);
    ink.lineTo(end.x, end.y);
  }

  drawTrack(ink, color, light, highlight, reveal, furthestStop) {
    if (!this.length || reveal <= 0) return;
    const end = this.length * reveal;
    ink.save();
    ink.lineCap = "round";
    ink.lineJoin = "round";
    ink.strokeStyle = color;
    ink.beginPath();
    this.trace(ink, 0, end);
    ink.lineWidth = 6;
    ink.globalAlpha = .09;
    ink.stroke();
    ink.lineWidth = 1.4;
    ink.globalAlpha = .55;
    ink.stroke();

    const visited = Math.min(end, this.stops[furthestStop].distance);
    if (visited > 0) {
      ink.beginPath();
      this.trace(ink, 0, visited);
      ink.lineWidth = 2.1;
      ink.globalAlpha = .65;
      ink.stroke();
    }
    if (reveal < 1) drawLight(ink, this.pointAt(end), light, highlight);
    ink.restore();
  }

  advance(elapsed) {
    this.travel = (this.travel + this.speed * elapsed / 1000) % this.span;
  }

  draw(ink, color, highlight) {
    if (!this.length) return;
    ink.save();
    ink.strokeStyle = color;
    ink.lineCap = "round";
    ink.lineJoin = "round";
    for (let index = 0; index < this.count; index += 1) {
      const head = (this.travel + index * this.span / this.count) % this.span;
      const start = Math.max(0, head - this.tail);
      const end = Math.min(head, this.length);
      if (end <= start) continue;

      ink.beginPath();
      this.trace(ink, start, end);
      ink.globalAlpha = .16;
      ink.lineWidth = 10;
      ink.stroke();

      const slices = 14;
      for (let part = 0; part < slices; part += 1) {
        const from = Math.max(start, head - this.tail * (1 - part / slices));
        const to = Math.min(end, head - this.tail * (1 - (part + 1) / slices));
        if (to <= from) continue;
        const strength = (part + 1) / slices;
        ink.beginPath();
        this.trace(ink, from, to);
        ink.globalAlpha = .87 * strength ** 1.6;
        ink.lineWidth = 1.6 + 2.4 * strength;
        ink.stroke();
      }

      if (head <= this.length) {
        drawLight(ink, this.pointAt(head), color, highlight);
      }

      for (const stop of this.stops) {
        const since = (head - stop.distance) / this.speed;
        if (since < 0 || since >= .37) continue;
        const fade = 1 - since / .37;
        ink.globalAlpha = fade * .85;
        ink.lineWidth = 2;
        ink.beginPath();
        ink.arc(stop.x, stop.y, 11 + 13 * (1 - fade), 0, Math.PI * 2);
        ink.stroke();
      }
    }
    ink.restore();
  }
}

function drawLight(ink, { x, y }, color, highlight) {
  const glow = ink.createRadialGradient(x, y, 1, x, y, 16);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "transparent");
  ink.globalAlpha = .67;
  ink.fillStyle = glow;
  ink.fillRect(x - 16, y - 16, 32, 32);
  ink.globalAlpha = 1;
  ink.fillStyle = highlight;
  ink.beginPath();
  ink.arc(x, y, 3, 0, Math.PI * 2);
  ink.fill();
}

export function drawApproach(ink, swarm, color, highlight) {
  if (!swarm.direct || !swarm.station) return;
  const { guide, center, station } = swarm;
  const strength = clamp((Math.hypot(station.x - guide.x, station.y - guide.y) - 18) / 34, 0, 1);
  const length = Math.hypot(station.x - center.x, station.y - center.y);
  if (!strength || length < 23) return;
  const dx = (station.x - center.x) / length;
  const dy = (station.y - center.y) / length;

  ink.save();
  ink.fillStyle = color;
  ink.globalAlpha = strength * .83;
  ink.beginPath();
  for (let distance = 8; distance < length - 10; distance += 7) {
    const x = center.x + dx * distance;
    const y = center.y + dy * distance;
    ink.moveTo(x + 1.25, y);
    ink.arc(x, y, 1.25, 0, Math.PI * 2);
  }
  ink.fill();

  ink.fillStyle = highlight;
  ink.globalAlpha = strength;
  ink.beginPath();
  for (let distance = 8 + (swarm.clock * 165) % 32; distance < length - 9; distance += 32) {
    const x = center.x + dx * distance;
    const y = center.y + dy * distance;
    ink.moveTo(x + 1.8, y);
    ink.arc(x, y, 1.8, 0, Math.PI * 2);
  }
  ink.fill();
  ink.restore();
}
