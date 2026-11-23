// Outline drawings the swarm can combine into, in normalised coordinates (-1..1).
// Each shape is a list of polylines. `sampleShape` spaces formation slots evenly
// along the total outline length, so every shape reads clearly at any agent count.

const circle = (cx, cy, r, steps = 28, from = 0, to = Math.PI * 2) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + (to - from) * (i / steps);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });

const EQ_BARS = [-.86, -.6, -.34, -.08, .18, .44, .7, .94];
const EQ_LEVELS = [.7, 1.1, 1.6, .9, 1.5, 1.2, .8, 1.3];
const EQ_FLOOR = .8;
const WAVE_ROWS = [-.55, 0, .55];
const WAVE_AMP = .2;
const WAVE_K = Math.PI * 2; // two full crests across the shape
const waveAngle = (x, phase) => (x + 1) * WAVE_K - phase;

export const SHAPES = {
  compass: [
    circle(0, 0, .78, 32),
    [[0, -1], [.2, -.2], [1, 0], [.2, .2], [0, 1], [-.2, .2], [-1, 0], [-.2, -.2], [0, -1]],
  ],
  book: [
    [[0, -.5], [-.42, -.78], [-.96, -.64], [-.92, .62], [-.45, .48], [0, .72], [.45, .48], [.92, .62], [.96, -.64], [.42, -.78], [0, -.5], [0, .72]],
    [[-.74, -.3], [-.2, -.26]], [[.2, -.26], [.74, -.3]],
    [[-.74, .06], [-.2, .1]], [[.2, .1], [.74, .06]],
  ],
  bug: [
    circle(0, .18, .5, 26),
    circle(0, -.5, .24, 16),
    [[0, -.3], [0, .68]],
    [[-.46, -.05], [-.95, -.32]], [[.46, -.05], [.95, -.32]],
    [[-.5, .2], [-1, .2]], [[.5, .2], [1, .2]],
    [[-.44, .46], [-.92, .78]], [[.44, .46], [.92, .78]],
    [[-.12, -.72], [-.34, -1]], [[.12, -.72], [.34, -1]],
  ],
  skyline: [
    [[-1, .8], [-1, .1], [-.72, .1], [-.72, -.25], [-.44, -.25], [-.44, .8]],
    [[-.3, .8], [-.3, -.55], [-.14, -.55]],
    [[-.22, -.55], [-.22, -.95]], [[-.36, -.7], [-.08, -.7]],
    [[.02, .8], [.02, -.1], [.3, -.1], [.3, .8]],
    [[.42, .8], [.42, -.62], [.56, -.86], [.7, -.62], [.7, .8]],
    [[.82, .8], [.82, .05], [1, .05], [1, .8]],
    [[-1, .8], [1, .8]],
  ],
  equalizer: EQ_BARS.map((x, i) => [[x, .8], [x, .8 - EQ_LEVELS[i]]]),
  cross: [
    [[-.3, -.92], [.3, -.92], [.3, -.3], [.92, -.3], [.92, .3], [.3, .3], [.3, .92], [-.3, .92], [-.3, .3], [-.92, .3], [-.92, -.3], [-.3, -.3], [-.3, -.92]],
  ],
  shield: [
    [[0, -.95], [.78, -.64], [.72, .2], [0, .95], [-.72, .2], [-.78, -.64], [0, -.95]],
    [[-.38, .02], [-.08, .32], [.42, -.3]],
  ],
  waves: WAVE_ROWS.map((y) =>
    Array.from({ length: 25 }, (_, i) => {
      const x = -1 + i / 12;
      return [x, y + Math.sin(waveAngle(x, 0)) * WAVE_AMP];
    })),
  layers: [0, 1, 2].map((i) => {
    const y = .5 - i * .46;
    return [[-.95, y], [0, y + .32], [.95, y], [0, y - .32], [-.95, y]];
  }),
  mountain: [
    [[-1, .7], [-.55, -.1], [-.32, .22], [.12, -.7], [.62, .12], [.8, -.1], [1, .7], [-1, .7]],
    circle(.62, -.68, .2, 14),
  ],
  page: [
    [[-.68, -.95], [.36, -.95], [.68, -.62], [.68, .95], [-.68, .95], [-.68, -.95]],
    [[-.42, -.45], [.42, -.45]], [[-.42, -.12], [.42, -.12]], [[-.42, .21], [.42, .21]], [[-.42, .54], [.14, .54]],
  ],
  envelope: [
    [[-.95, -.62], [.95, -.62], [.95, .62], [-.95, .62], [-.95, -.62]],
    [[-.95, -.62], [0, .08], [.95, -.62]],
    [[-.95, .62], [-.34, -.15]], [[.95, .62], [.34, -.15]],
  ],
};

/** Total outline length of a shape, in normalised units. */
export function shapeLength(name) {
  let total = 0;
  for (const path of SHAPES[name] ?? SHAPES.compass) {
    for (let i = 1; i < path.length; i += 1) total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  }
  return total;
}

/** Evenly spaced points along a shape's outline (normalised units). */
export function sampleShape(name, count) {
  const paths = SHAPES[name] ?? SHAPES.compass;
  const segments = [];
  let total = 0;
  paths.forEach((path, p) => {
    for (let i = 1; i < path.length; i += 1) {
      const [x1, y1] = path[i - 1];
      const [x2, y2] = path[i];
      const length = Math.hypot(x2 - x1, y2 - y1);
      if (!length) continue;
      segments.push({ x1, y1, x2, y2, length, start: total, path: p });
      total += length;
    }
  });
  const points = [];
  let index = 0;
  for (let k = 0; k < count; k += 1) {
    const distance = (k + .5) / count * total;
    while (index < segments.length - 1 && segments[index].start + segments[index].length < distance) index += 1;
    const segment = segments[index];
    const t = Math.min(1, Math.max(0, (distance - segment.start) / segment.length));
    points.push([segment.x1 + (segment.x2 - segment.x1) * t, segment.y1 + (segment.y2 - segment.y1) * t, segment.path]);
  }
  return points;
}

// How a held figure moves, `dt` steps after it formed. Each function takes a slot
// ([x, y, line] from sampleShape) and returns where it is now, plus the direction the
// agent there points (or null to keep the outline's own direction).
// The equalizer's bars rise and fall, each to its own beat; the waves run rightwards.
// Any other figure breathes: it swells and settles by about 2% every 3 s or so.
export const MOTION = {
  equalizer([x, y, bar], dt) {
    const beat = .5 + .5 * Math.sin(dt * (.05 + bar * .0083) + bar * 2.4);
    const swell = .72 + .28 * Math.sin(dt * .021 + bar * 1.3);
    const level = .38 + .72 * beat * swell; // share of the bar's resting height
    return [x, EQ_FLOOR - (EQ_FLOOR - y) * level, null];
  },
  waves([x, , row], dt) {
    const a = waveAngle(x, dt * .045), slope = Math.cos(a) * WAVE_AMP * WAVE_K;
    const m = Math.hypot(1, slope);
    return [x, WAVE_ROWS[row] + Math.sin(a) * WAVE_AMP, [1 / m, slope / m]];
  },
};

export const breathe = (dt) => 1 + .019 * Math.sin(dt * .034);
