const DOT_COUNT = 342;
const TAU = Math.PI * 2;

export class AtlasSwarm {
  constructor() {
    this.width = this.height = 0;
    this.clock = 0;
    this.blend = 0;
    this.guide = { x: 0, y: 0, vx: 0, vy: 0, angle: 0 };
    this.center = { x: 0, y: 0 };
    this.direct = false;
    this.station = null;
    this.slots = [];
    this.rippleAt = -1;
    this.dots = Array.from({ length: DOT_COUNT }, (_, index) => ({
      x: 0, y: 0, vx: 0, vy: 0,
      angle: index * 2.399963,
      direction: -Math.PI / 2,
      spread: Math.sqrt((index + .5) / DOT_COUNT),
      stiffness: 46 + index % 17 * 2.45,
      size: .68 + index % 6 * .105,
      light: index % 4 === 0,
    }));
  }

  resize(width, height) {
    if (this.width) {
      const scaleX = width / this.width;
      const scaleY = height / this.height;
      for (const dot of [this.guide, ...this.dots]) {
        dot.x *= scaleX;
        dot.y *= scaleY;
        dot.vx *= scaleX;
        dot.vy *= scaleY;
      }
    }
    this.width = width;
    this.height = height;
  }

  setWaypoint(station, entry, readLabel, direct) {
    const changed = station?.x !== this.station?.x || station?.y !== this.station?.y;
    if (changed) this.blend = 0;
    if (readLabel && (!this.readLabel || changed)) this.rippleAt = this.clock;
    if (!readLabel) this.rippleAt = -1;
    this.station = station ?? null;
    this.direct = direct;
    this.readLabel = readLabel;
    this.slots = station ? waypointSlots(station, entry, readLabel, this.width, this.height) : [];
  }

  step(elapsed, pointer, snap = false) {
    const seconds = elapsed / 1000;
    this.clock += seconds;
    const narrow = this.width < 450;
    const margin = narrow ? 24 : 33;
    const goal = this.station ?? (pointer ? {
      x: clamp(pointer.x, margin, this.width - margin),
      y: clamp(pointer.y, margin, this.height - margin),
    } : {
      x: this.width * (.5 + .25 * Math.sin(this.clock * .48)),
      y: this.height * (.49 + .21 * Math.sin(this.clock * .69 + .5)),
    });

    const guide = this.guide;
    if (this.station && this.direct && !snap) {
      const dx = goal.x - guide.x;
      const dy = goal.y - guide.y;
      const distance = Math.hypot(dx, dy);
      const pace = distance ? Math.min(narrow ? 250 : 365, distance * 5.5) / distance : 0;
      guide.vx = dx * pace;
      guide.vy = dy * pace;
      guide.x += guide.vx * seconds;
      guide.y += guide.vy * seconds;
    } else {
      steer(guide, goal.x, goal.y, seconds, 21, pointer ? 7.5 : 6.1, snap);
    }
    const speed = Math.hypot(guide.vx, guide.vy);
    if (speed > 12) guide.angle = Math.atan2(guide.vy, guide.vx);
    const aligned = this.station && Math.hypot(guide.x - goal.x, guide.y - goal.y) < 36;
    const desiredBlend = aligned ? 1 : 0;
    this.blend += (desiredBlend - this.blend) * (snap ? 1 : 1 - Math.exp(-seconds * (aligned ? 5.4 : 8)));

    const along = Math.cos(guide.angle);
    const across = Math.sin(guide.angle);
    const stretch = Math.min(speed * .145, narrow ? 38 : 65);
    const radius = narrow ? 24 : 34;
    const forming = this.slots.length > 0;
    const phase = this.clock * .62;
    let centerX = 0;
    let centerY = 0;
    this.dots.forEach((dot, index) => {
      const angle = dot.angle + phase * (index % 2 ? .7 : -.48);
      const horizontal = Math.cos(angle) * dot.spread * (radius + stretch) - stretch * dot.spread * .55;
      const vertical = Math.sin(angle) * dot.spread * (radius - Math.min(stretch * .22, 13));
      let x = guide.x + horizontal * along - vertical * across;
      let y = guide.y + horizontal * across + vertical * along;

      if (forming) {
        const assigned = index < 266 ? this.slots[index % this.slots.length] : null;
        const ring = 13 + 19 * dot.spread + 2 * Math.sin(dot.angle + this.clock * 2);
        const tx = assigned?.x ?? this.station.x + Math.cos(angle) * ring;
        const ty = assigned?.y ?? this.station.y + Math.sin(angle) * ring * .84;
        x += (tx - x) * this.blend;
        y += (ty - y) * this.blend;
        dot.letter = Boolean(assigned) && this.blend > .7;
      } else {
        dot.letter = false;
      }

      if (pointer && this.blend < .9) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > .1 && distance < 17) {
          const push = (17 - distance) * (1 - this.blend);
          x += dx / distance * push;
          y += dy / distance * push;
        }
      }

      const stiffness = this.blend > .6 ? 124 + dot.stiffness * .3 : dot.stiffness;
      steer(dot, clamp(x, 3, this.width - 3), clamp(y, 3, this.height - 3), seconds,
        stiffness, this.blend > .6 ? 21 : 10.2, snap);
      // Hold the last heading when a particle slows into its formation.
      if (dot.vx * dot.vx + dot.vy * dot.vy > 36) {
        dot.direction = Math.atan2(dot.vy, dot.vx);
      }
      centerX += dot.x;
      centerY += dot.y;
    });
    this.center.x = centerX / this.dots.length;
    this.center.y = centerY / this.dots.length;
  }

  hasArrived() {
    return this.blend > .86;
  }

  draw(ink, color, highlight, animate) {
    ink.save();
    ink.lineCap = "round";
    ink.lineJoin = "round";
    for (const bright of [false, true]) {
      ink.beginPath();
      for (const dot of this.dots) {
        if ((dot.letter || dot.light) !== bright) continue;
        const size = dot.letter ? .95 : 1 + dot.size * 1.15;
        const dx = Math.cos(dot.direction) * size;
        const dy = Math.sin(dot.direction) * size;
        const baseX = dot.x - dx * .6;
        const baseY = dot.y - dy * .6;
        ink.moveTo(baseX - dy * .6, baseY + dx * .6);
        ink.lineTo(dot.x + dx, dot.y + dy);
        ink.lineTo(baseX + dy * .6, baseY - dx * .6);
      }
      ink.strokeStyle = bright ? highlight : color;
      ink.lineWidth = bright ? .9 : .8;
      ink.globalAlpha = bright ? 1 : .74;
      ink.stroke();
    }

    const ripple = this.clock - this.rippleAt;
    if (animate && this.station && this.rippleAt >= 0 && ripple < .85) {
      const radius = 10 + ripple * 56;
      ink.beginPath();
      for (let index = 0; index < 28; index += 1) {
        const angle = index / 28 * TAU;
        const x = this.station.x + radius * Math.cos(angle);
        const y = this.station.y + radius * Math.sin(angle);
        ink.moveTo(x + 1.15, y);
        ink.arc(x, y, 1.15, 0, TAU);
      }
      ink.fillStyle = highlight;
      ink.globalAlpha = .8 * (1 - ripple / .85);
      ink.fill();
    }
    ink.restore();
  }
}

export function clamp(value, floor, ceiling) {
  return Math.max(floor, Math.min(value, Math.max(floor, ceiling)));
}

function steer(point, x, y, dt, stiffness, damping, snap) {
  if (snap) {
    point.x = x;
    point.y = y;
    point.vx = point.vy = 0;
    return;
  }
  const drag = Math.exp(-damping * dt);
  point.vx = (point.vx + (x - point.x) * stiffness * dt) * drag;
  point.vy = (point.vy + (y - point.y) * stiffness * dt) * drag;
  point.x += point.vx * dt;
  point.y += point.vy * dt;
}

const bookShape = [
  [[0, -.55], [-.4, -.82], [-.94, -.67], [-.9, .65], [-.44, .49], [0, .72], [.44, .49], [.9, .65], [.94, -.67], [.4, -.82], [0, -.55], [0, .72]],
  [[-.75, -.32], [-.43, -.43], [-.17, -.28]],
  [[.17, -.28], [.43, -.43], [.75, -.32]],
  [[-.75, .03], [-.43, -.08], [-.17, .07]],
  [[.17, .07], [.43, -.08], [.75, .03]],
];

const envelopeShape = [
  [[-.86, -.58], [.86, -.58], [.86, .58], [-.86, .58], [-.86, -.58]],
  [[-.86, -.58], [0, .05], [.86, -.58]],
  [[-.86, .58], [-.32, -.16]], [[.86, .58], [.32, -.16]],
];

const shieldShape = [
  [[0, -.9], [.76, -.6], [.7, .22], [0, .9], [-.7, .22], [-.76, -.6], [0, -.9]],
  [[-.36, .02], [-.08, .3], [.42, -.3]],
];

const crossShape = [
  [[-.28, -.86], [.28, -.86], [.28, -.28], [.86, -.28], [.86, .28], [.28, .28], [.28, .86], [-.28, .86], [-.28, .28], [-.86, .28], [-.86, -.28], [-.28, -.28], [-.28, -.86]],
];

const waveShape = [-.5, 0, .5].map((y) =>
  [[-.9, y], [-.6, y - .2], [-.3, y], [0, y + .2], [.3, y], [.6, y - .2], [.9, y]]);

const routeShapes = {
  home: [
    [[0, -.88], [.88, 0], [0, .88], [-.88, 0], [0, -.88]],
    [[-.54, 0], [.54, 0]], [[0, -.54], [0, .54]],
  ],
  davis: bookShape,
  contact: envelopeShape,
  music: [.22, .43, .73, .95, .51, .68, .3].map((amplitude, index) =>
    [[(index - 3) * .26, -amplitude], [(index - 3) * .26, amplitude]]),
  care: crossShape,
  tiktok: shieldShape,
  pipeline: waveShape,
  intern: [
    [[-.88, .56], [.94, -.74], [.57, .93], [.15, .28], [-.88, .56]],
    [[.15, .28], [.94, -.74]],
  ],
  beyond: [
    [[-.82, .58], [-.47, -.06], [-.24, .31], [.21, -.78], [.86, .58], [-.82, .58]],
    [[-.61, .8], [.61, .8]],
  ],
  about: [
    [[-.76, -.74], [.76, -.74], [.76, .74], [-.76, .74], [-.76, -.74]],
    [[-.49, -.31], [.49, -.31]], [[-.49, 0], [.49, 0]], [[-.49, .31], [.26, .31]],
  ],
  research: [
    [[-.88, -.7], [-.88, .67], [.92, .67]],
    [[-.7, .31], [-.4, -.05], [-.03, .18], [.31, -.37], [.64, -.17], [.95, -.67]],
  ],
  expertise: [
    [[-.8, 0], [0, -.79], [.8, 0], [0, .79], [-.8, 0]],
    [[-.4, 0], [0, -.4], [.4, 0], [0, .4], [-.4, 0]],
    [[-.8, 0], [.8, 0]],
  ],
};

function waypointSlots(station, entry, readLabel, width, height) {
  if (readLabel) return letterSlots(entry.code, station, width, height);
  const scale = width < 440 ? 25 : 35;
  const x = clamp(station.x, scale + 4, width - scale - 4);
  const y = clamp(station.y - scale - 16, scale + 3, height - scale - 3);
  const paths = routeShapes[entry.id] ?? routeShapes.home;
  return paths.flatMap((path) => path.slice(1).flatMap(([endX, endY], index) => {
    const [startX, startY] = path[index];
    const steps = Math.max(1, Math.round(Math.hypot(endX - startX, endY - startY) * scale / 2.5));
    return Array.from({ length: steps }, (_, position) => {
      const t = position / steps;
      return { x: x + (startX + (endX - startX) * t) * scale, y: y + (startY + (endY - startY) * t) * scale };
    });
  }));
}

const glyphs = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31], K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], W: [17, 17, 17, 21, 21, 21, 10],
  Y: [17, 17, 10, 4, 4, 4, 4],
  P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17],
  V: [17, 17, 17, 17, 17, 10, 4],
};

function letterSlots(word, station, width, height) {
  const gap = width < 420 ? 2.65 : 3.55;
  const run = word.length * 6 * gap;
  const left = clamp(station.x - run / 2, 5, width - run - 5);
  const top = station.y > 54 ? station.y - 44 : Math.min(station.y + 36, height - gap * 7 - 5);
  return Array.from(word).flatMap((letter, index) => (glyphs[letter] ?? []).flatMap((row, y) => {
    const dots = [];
    for (let x = 0; x < 5; x += 1) {
      if (row & (16 >> x)) dots.push({ x: left + (index * 6 + x) * gap, y: top + y * gap });
    }
    return dots;
  }));
}
