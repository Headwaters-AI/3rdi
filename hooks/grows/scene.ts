// @ts-nocheck From Headwaters-AI/videos, videos/story/open.ts, as it is there: change it there.
// @ts-nocheck From Headwaters-AI/videos, release grows-v1.0.1, as it is there: change it there.
/**
 * The third I grows: what a new person sees while their first feed is read.
 *
 * `draw(t, cols, rows)` is the whole scene. The same numbers always give the
 * same picture: no file or clock is read, and anything random comes from `hash`. It draws in dots, 2 x 4 to a cell, and
 * gives each cell one character, one ink and one ground.
 *
 * What does not change from frame to frame (the clouds' noise, a petal's outline,
 * a mask's rows) is worked out once for a window and kept in `Kept`: it makes a
 * frame quick, and never changes what it looks like.
 *
 * Lengths are in dots for a window of 94 x 50, times `S`, the window's scale;
 * places are shares of the window; times are seconds.
 */
import { CROWN, DOT, FACE, MANY } from "./shapes.ts";

// ---- The numbers that set the timing ----

export const FPS = 12;
/** When each part begins. */
export const AT = { dot: 0, sink: 5, rain: 9, flowers: 15, face: 21, specialists: 27, wait: 34 };
const GATHER = 3.2; // the loose dots are one dot
const STAY = 1.5; // it stays there, breathing, while it says who it is
/** Then the black box, in its own seconds: they count from when it has said who it is. */
export const BOX = { comes: [0, 2], words: [1.4, 4.2], drops: [3.9, 4.9], seams: [4.8, 5.9], fills: [5.4, 7], melts: [6.5, 9.4], late: 6.3 };
export const HOLD = STAY + BOX.late; // all that follows comes this much later
const TURN = 0.4; // how fast the box turns, radians a second
const TILT = 0.25; // how far from above it is seen
const SIDES = [0x0b1012, 0x000000, 0x11181b], RIM = 0x5a6a72; // its top, its left side, its right side; its edges
/** It has been seen through once. */
export const ONCE = AT.wait + HOLD;
const BREATH = [3.4, 4.9]; // it breathes, once every 1.5 while it stays
const SUNK = 7.8; // its upper edge starts to be the ground
const WORDS = 6; // how long each of the longer words stays
const FADE = 0.5; // words come, and go
const DART = 1.7; // a colour in the ground
const SWAY = 5.5; // there and back

const NAME = "I AM 3rdI"; // under the dot
const SEE = "I help you see inside the black box of AI."; // under the dot, over the box
const SAID: [number, string][] = [
  [AT.rain, "I am mapping your information"],
  [AT.flowers, "I am learning your goals, taste, and judgment"],
  [AT.face, "I am understanding you"],
  [AT.specialists, "Setting up specialized intelligence for you"],
];
const LONGER = [
  "I am continuing to map your information",
  "I am learning more about you",
  "I am understanding you better",
  "I am preparing more specialized intelligence for you",
];

// ---- What the sync says, which is 3rdI's to give ----

export interface Sync {
  feed: string;
  /** How much of the feed is read at `t`, 0 to 1. */
  progress: (t: number) => number;
  /** When the sync was done, in the scene's seconds; Infinity until then. */
  done: number;
}
/** The preview's: done after two rounds of the longer words. */
export const PREVIEW: Sync = {
  feed: "GMAIL",
  progress: (t) => along(t, [[0, 0.02], [7, 0.12], [12, 0.3], [18, 0.5], [24, 0.68], [30, 0.82], [82, 1]]),
  done: ONCE + 2 * LONGER.length * WORDS,
};

// ---- Colours ----

const BG = 0x1c262a, WHITE = 0xf2f2f2, LIME = 0xc8ff37, BROWN = 0xb08d7a, MASK = 0xe6cfc0, GREEN = 0x8fc1a9, VIOLET = 0x9a8fd1;
const DARTS = [LIME, BROWN, GREEN, VIOLET, 0xc77fa8, 0xd9a86c];
const SHADES = [0x2a373c, 0x334248, 0x3d4d54, 0x485a61, 0x54676e];
const UNDERSIDE = [0x8a9ba3, 0x71828a, 0x5a6a72];
const RAIN = 0xa9c3ce, DIM = 0x82888a, PROG = 0x56676e, TRACK = 0x323d42, FEED = 0x7d8c93, FEED_DONE = 0x2f4148;

// ---- The garden ----

type Kind = "daisy" | "clover" | "aster";
interface Flower {
  x: number; // share of the width
  tall: number; // ground to the middle of the head
  r: number;
  kind: Kind;
  petals: number;
  ink: number;
  hollow: number; // how much of the head its middle takes
  from: number; // when it sprouts, and how long it takes to open
  takes: number;
  stem: number;
  leaves: [number, number][]; // how far up, and which side
  mask?: { shape: number[][]; wide: number; ink: number };
}
const yellow = (x: number, tall: number, r: number, kind: Kind, petals: number, from: number): Flower => ({
  x, tall, r, kind, petals, from, takes: 2.6, ink: LIME, hollow: 0.3, stem: 1.1, leaves: [[0.4, 1]],
});
/** From the back to the front. */
const GARDEN: Flower[] = [
  { x: 0.205, tall: 52, r: 27, kind: "clover", petals: 7, ink: GREEN, hollow: 0.62, from: 27.3, takes: 4.4, stem: 1.5, leaves: [[0.35, 1], [0.6, -1]], mask: { shape: MANY, wide: 30, ink: WHITE } },
  { x: 0.785, tall: 46, r: 27, kind: "aster", petals: 11, ink: VIOLET, hollow: 0.62, from: 28.8, takes: 4.4, stem: 1.5, leaves: [[0.35, 1], [0.6, -1]], mask: { shape: CROWN, wide: 30, ink: WHITE } },
  { x: 0.5, tall: 78, r: 46, kind: "daisy", petals: 9, ink: BROWN, hollow: 0.6, from: 21.2, takes: 5, stem: 2.2, leaves: [[0.3, 1], [0.55, -1]], mask: { shape: FACE, wide: 48, ink: MASK } },
  yellow(0.075, 24, 10, "daisy", 6, 15.3),
  yellow(0.345, 17, 9, "clover", 4, 17.1),
  yellow(0.905, 31, 11, "aster", 9, 18.9),
];
const FACE_FIRST = 0.9; // the face's size until the specialists come
const YELLOW_FIRST = 1.4; // the yellow ones' size until the face comes

// ---- Small things ----

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before `a`, 1 after `b`, and gently between. */
function ease(t: number, a: number, b: number) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}
function along(t: number, points: [number, number][]) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [a, x] = points[i - 1];
    const [b, y] = points[i];
    if (t < b) return mix(x, y, (t - a) / (b - a));
  }
  return points[points.length - 1][1];
}
/** 0 to 1, the same for the same three whole numbers. */
function hash(a: number, b: number, seed: number) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x: number, y: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y);
  let a = x - i, b = y - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  return mix(mix(hash(i, j, seed), hash(i + 1, j, seed), a), mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), a), b);
}
function blend(a: number, b: number, k: number) {
  const part = (s: number) => Math.round(mix((a >> s) & 255, (b >> s) & 255, k)) << s;
  return part(16) | part(8) | part(0);
}
/** The top and the bottom of an outline at `x`, or null where it is not. */
function span(outline: number[], x: number): [number, number] | null {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const ax = outline[j], ay = outline[j + 1], bx = outline[i], by = outline[i + 1];
    if (ax > x === bx > x) continue;
    const y = ay + ((by - ay) * (x - ax)) / (bx - ax);
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return lo < hi ? [lo, hi] : null;
}
const DOT_TALL = (() => {
  const ys = DOT[0].filter((_, i) => i % 2);
  return Math.max(...ys) - Math.min(...ys);
})();

// ---- What is worked out once for a window ----

/** A flower's head, dot by dot: how far out each is, how deep in a petal, and how far that petal reaches when open. */
interface Head { reach: number; far: Float32Array; vein: Float32Array; full: Float32Array; grain: Float32Array }
interface Kept {
  cols: number;
  rows: number;
  on: Uint8Array; // the sky alone, as dots and as cells
  ink: Uint32Array;
  layer: Uint8Array;
  chars: Uint16Array;
  inks: Uint32Array;
  steps: Int32Array; // how far each column of it has drifted
  grain: { rows: number; run: Float32Array; away: Float32Array; dots: Float32Array; edge: Float32Array } | null;
  field: Map<number, Float32Array>; // the clouds' thickness, and how lit, in a column of the sky
  air: Float32Array; // hash(x, y, 5), and the ground's hash(x, y, 2)
  soil: Float32Array;
  rough: Float32Array;
  heads: (Head | undefined)[];
  masks: Map<string, number[][]>;
}
let kept: Kept | null = null;
function keep(cols: number, rows: number, S: number): Kept {
  if (kept && kept.cols === cols && kept.rows === rows) return kept;
  const w = cols * 2, h = rows * 4, n = w * h;
  const air = new Float32Array(n), soil = new Float32Array(n), rough = new Float32Array(w);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) (air[i] = hash(x, y, 5)), (soil[i] = hash(x, y, 2));
  for (let x = 0; x < w; x++) rough[x] = 6 * S * (noise(x / (7 * S) + 50, 0, 20) - 0.5);
  return (kept = { cols, rows, on: new Uint8Array(n), ink: new Uint32Array(n), layer: new Uint8Array(n), chars: new Uint16Array(cols * rows), inks: new Uint32Array(cols * rows), steps: new Int32Array(w).fill(-1), field: new Map(), air, soil, rough, grain: null, heads: [], masks: new Map() });
}
/** What makes the light uneven, and the clouds' edge round the box. It never changes, so it is worked out once: some rows of it with each picture, and all of them by the time `row` is needed. */
function grainOf(k: Kept, row: number) {
  const w = k.cols * 2, h = k.rows * 4;
  const g = (k.grain ??= { rows: 0, run: new Float32Array(w * h), away: new Float32Array(w * h), dots: new Float32Array(w * h), edge: new Float32Array(w * h) });
  for (const to = Math.min(h, Math.max(row, g.rows + 8)); g.rows < to; g.rows++) for (let x = 0, y = h - 1 - g.rows, i = y * w; x < w; x++, i++) {
    g.run[i] = 0.25 * noise(x / 7, y / 7, 70);
    g.away[i] = 0.55 * noise(x / 13, y / 13, 71) + 0.2 * noise(x / 4, y / 4, 72);
    g.dots[i] = hash(x, y, 73);
    g.edge[i] = noise(x / 6, y / 6, 73) - 0.5;
  }
  return g;
}
/** One column of the sky: the clouds, and the underside of the one they chose, below the feed. */
function sky(k: Kept, x: number, step: number) {
  const w = k.cols * 2, h = k.rows * 4, u = x + step;
  let f = k.field.get(u);
  if (!f) {
    f = new Float32Array(h * 2 + 1);
    for (let y = 12; y < h; y++) {
      const thick = 0.55 * noise(u / 15, y / 11, 1) + 0.3 * noise(u / 6, y / 5, 2) + 0.15 * noise(u / 2.5, y / 2.5, 3);
      f[y * 2] = 0.08 + 0.68 * clamp((thick - 0.26) / 0.4) ** 1.2;
      f[y * 2 + 1] = Math.floor(clamp((0.6 * thick + 0.4 * noise(u / 9, y / 7, 4) - 0.22) / 0.5, 0, 0.99) * 5);
    }
    f[h * 2] = 14 + 15 * clamp((0.7 * noise(u / 15, 0, 7) + 0.3 * noise(u / 5, 0, 8) - 0.2) / 0.55);
    if (k.field.size > w * 2) k.field.clear();
    k.field.set(u, f);
  }
  const low = f[h * 2];
  for (let y = 12, i = 12 * w + x; y < h; y++, i += w) {
    k.on[i] = 0;
    if (k.air[i] < f[y * 2]) (k.on[i] = 1), (k.layer[i] = 1), (k.ink[i] = SHADES[f[y * 2 + 1]]);
    if (y < low + 4 && hash(x, y, 11) < 1 - 0.6 * ((y - 12) / (low - 12)) ** 2) (k.on[i] = 1), (k.layer[i] = 2), (k.ink[i] = UNDERSIDE[Math.min(2, (y >> 2) - 3)]);
  }
}
const BITS = [0x01, 0x08, 0x02, 0x10, 0x04, 0x20, 0x40, 0x80];
/** A cell of dots as a character and one ink: the ink most of its foremost dots have. */
function cell(on: Uint8Array, ink: Uint32Array, layer: Uint8Array, w: number, row: number, col: number, chars: Uint16Array, inks: Uint32Array, at: number) {
  let bits = 0, front = 0, first = 0, same = true;
  const from = row * 4 * w + col * 2;
  for (let a = 0, i = from; a < 8; a++, i += a & 1 ? 1 : w - 1) {
    if (!on[i]) continue;
    bits |= BITS[a];
    if (layer[i] > front) (front = layer[i]), (first = ink[i]), (same = true);
    else if (layer[i] === front && ink[i] !== first) same = false;
  }
  chars[at] = bits ? 0x2800 + bits : 32;
  if (!bits) return;
  if (!same) {
    let best = 0;
    for (let x = 0; x < 2; x++) for (let y = 0; y < 4; y++) {
      const i = from + y * w + x;
      if (!on[i] || layer[i] !== front) continue;
      let n = 0;
      for (let b = 0; b < 4; b++) {
        const j = from + b * w;
        if (on[j] && layer[j] === front && ink[j] === ink[i]) n++;
        if (on[j + 1] && layer[j + 1] === front && ink[j + 1] === ink[i]) n++;
      }
      if (n > best) (best = n), (first = ink[i]);
    }
  }
  inks[at] = first;
}

// ---- What a frame is ----

export interface Frame {
  cols: number;
  rows: number;
  /** For each cell: its character, the colours of its ink and of its ground, 0xrrggbb, and whether it is bold. */
  chars: Uint16Array;
  inks: Uint32Array;
  grounds: Uint32Array;
  bold: Uint8Array;
}

export function draw(now: number, cols: number, rows: number, sync: Sync = PREVIEW): Frame {
  const t = now < AT.sink ? now : Math.max(AT.sink, now - HOLD); // the story's own time, which stands still while the dot does
  const w = cols * 2, h = rows * 4, mid = w / 2;
  // The garden at its tallest leaves room above it for the words and the feed.
  const S = Math.min(Math.min(cols / 94, rows / 50) ** 0.85, Math.max(0.2, (h * 0.87 - 32) / 124));

  // The sky first. It drifts a dot at a time, each column at its own moment.
  const known = keep(cols, rows, S);
  const drift = now * 0.45, stale = new Uint8Array(cols);
  for (let x = 0; x < w; x++) {
    const step = Math.floor(drift + hash(x, 0, 12));
    if (step !== known.steps[x]) sky(known, x, (known.steps[x] = step)), (stale[x >> 1] = 1);
  }
  for (let col = 0; col < cols; col++) if (stale[col]) for (let row = 0; row < rows; row++) cell(known.on, known.ink, known.layer, w, row, col, known.chars, known.inks, row * cols + col);

  // Over it, whatever a dot is put on or taken from is worked out again.
  const on = known.on.slice(), ink = known.ink.slice(), layer = known.layer.slice(), touched = new Uint8Array(cols * rows);
  const put = (x: number, y: number, c: number, l: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    on[i] = 1;
    ink[i] = c;
    layer[i] = l;
    touched[(y >> 2) * cols + (x >> 1)] = 1;
  };
  const clear = (x: number, y: number) => {
    if (x >= 0 && y >= 0 && x < w && y < h) (on[y * w + x] = 0), (touched[(y >> 2) * cols + (x >> 1)] = 1);
  };

  // ---- The ground, which is the dot ----

  const share = (x: number) => (x - mid) / mid;
  const groundTop = (at: number) => h * along(at, [[15, 0.66], [21, 0.74], [26, 0.82], [27.5, 0.82], [33, 0.86]]);
  const groundBulge = (at: number) => S * along(at, [[15, 14], [21, 12], [26, 9]]);
  /** The ground without its roughness. */
  const level = (x: number, at: number) => groundTop(at) + groundBulge(at) * share(x) ** 2;
  const breath = now > BREATH[0] && now < BREATH[1] + STAY ? 1 + 0.13 * Math.sin((Math.PI * (now - BREATH[0])) / (BREATH[1] - BREATH[0])) ** 2 : 1;
  const small = 26 * S, rest = h * 0.55;
  const box = now - AT.sink - STAY; // the box's own time
  const during = (span: number[]) => ease(box, span[0], span[1]);
  const wide = small * breath, settled = ease(t, SUNK, AT.rain + 0.3), melted = during(BOX.melts);

  // ---- The black box ----

  // It comes up from under the screen, and stays partly there. It gives a little as the dot goes in, and swells as it fills with light.
  const gulp = Math.max(0, box - BOX.drops[1] + 0.12), dip = 4 * S * Math.sin(gulp * 7) * Math.exp(-gulp * 3);
  const size0 = Math.min(w * 0.34, h * 0.55), corner = Math.SQRT2 * Math.sin(TILT), poke = 0.12; // how far its lid reaches from its middle, and how much of its sides is seen
  const crown = h - (2 * corner + poke) * size0, base = h * 1.12;
  const half = size0 * (1 + 0.07 * during(BOX.fills));
  const boxY = h + (Math.cos(TILT) - corner - poke) * size0 + 1.1 * (h - crown) * (1 - during(BOX.comes)) + dip, lidY = boxY - half * Math.cos(TILT);
  const stops = BOX.melts[0], left = stops - box, turn = 0.5 - TURN * (left <= 0 ? 0 : left > 2 ? left - 1 : (left * left) / 4);
  const net = new Uint8Array(box >= 0 && settled <= 0 ? w * h : 0), shade = new Int32Array(net.length).fill(-1); // 1: light, 2: an edge, 3: black
  const lit = during(BOX.seams), filled = during(BOX.fills);
  const top = new Float64Array(w).fill(h + 60), foot = new Float64Array(w).fill(-1), crest = new Float64Array(w);
  if (net.length) {
    const cs = Math.cos(turn), sn = Math.sin(turn), ct = Math.cos(TILT), st = Math.sin(TILT);
    const seen = (p: number[]) => { const x = p[0] * cs + p[2] * sn, z = p[2] * cs - p[0] * sn; return [x, z * st - p[1] * ct, z * ct + p[1] * st]; };
    const line = 1.6 / half, uneven = grainOf(known, Math.ceil(h - (lidY - half * corner)) + 3);
    for (const out of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]) {
      const C = seen(out);
      if (C[2] <= 0.001) continue;
      const lid = out[1] > 0, A = seen(lid ? [1, 0, 0] : [out[2], 0, -out[0]]), B = seen(lid ? [0, 0, 1] : [0, -1, 0]), det = A[0] * B[1] - A[1] * B[0];
      if (Math.abs(det) < 1e-3) continue;
      const X = mid + C[0] * half, Y = boxY + C[1] * half, rx = (Math.abs(A[0]) + Math.abs(B[0])) * half, ry = (Math.abs(A[1]) + Math.abs(B[1])) * half;
      const tone = lid ? SIDES[0] : C[0] < 0 ? SIDES[1] : SIDES[2], grain = mix(lid ? 0.97 : C[0] < 0 ? 0.72 : 0.86, 0.97, melted ** 0.5);
      for (let y = Math.max(12, Math.floor(Y - ry)); y <= (lid ? Math.min(h - 1, Y + ry) : h - 1); y++) for (let x = Math.max(0, Math.floor(X - rx)); x <= Math.min(w - 1, X + rx); x++) {
        const dx = (x + 0.5 - X) / half, dy = (y + 0.5 - Y) / half, u = (dx * B[1] - dy * B[0]) / det, v = (dy * A[0] - dx * A[1]) / det;
        if (Math.abs(u) > 1 || v < -1 || (lid && v > 1)) continue; // its sides go on under the screen
        const i = y * w + x, seam = 1 - Math.max(Math.abs(u), lid ? Math.abs(v) : -v), deep = lid ? 0 : Math.min(1, (v + 1) / 2);
        // Light runs down the seams from the lid, then creeps in over the sides from them, unevenly.
        const run = lit * 1.5 - deep - uneven.run[i];
        const creep = run <= 0 ? 0 : 0.07 * Math.min(1, run * 3) + 1.75 * filled - 0.35 * deep * filled * (1 - filled) * 4;
        const away = seam + filled * uneven.away[i];
        const light = run > 0 && uneven.dots[i] < clamp((creep - away) / (0.06 + 0.22 * filled));
        net[i] = light ? (known.soil[i] < grain ? 1 : 4) : seam < line ? 2 : 3;
        shade[i] = light && filled > 0.3 ? -1 : tone;
      }
    }
    for (let x = 0; x < w; x++) for (let y = 12; y < h; y++) if (net[y * w + x]) { top[x] = crest[x] = y; foot[x] = h; break; }
    // Then it loses its corners, slumps and runs out to both sides: what is high flows to what is low, until it is the ground.
    if (melted > 0) {
      let mass = Float64Array.from(top, (y) => Math.max(0, base - y));
      const reach = Math.round(w * 0.34 * melted ** 1.6);
      for (let pass = 0; pass < 3 && reach > 0; pass++) {
        const next = new Float64Array(w);
        let sum = 0;
        const at = (x: number) => mass[Math.min(w - 1, Math.max(0, x))];
        for (let x = -reach; x <= reach; x++) sum += at(x);
        for (let x = 0; x < w; x++) (next[x] = sum / (2 * reach + 1)), (sum += at(x + reach + 1) - at(x - reach));
        mass = next;
      }
      const rise = ease(melted, 0.35, 1), loose = 7 * S * Math.sin(Math.PI * melted);
      for (let x = 0; x < w; x++) {
        const y = mix(base - mass[x], level(x, t), rise) + loose * (noise(x / (15 * S) + 0.4 * box, box * 0.7, 74) - 0.5);
        top[x] = y;
        foot[x] = h;
      }
    }
  } else for (let x = 0; x < w; x++) {
    const dot = box < 0 ? span(DOT[0], (x + 0.5 - mid) / wide) : null;
    if (dot) (top[x] = rest + dot[0] * wide), (foot[x] = rest + dot[1] * wide);
    if (settled) (top[x] = level(x, t) + known.rough[x] * settled), (foot[x] = h);
  }

  // ---- The clouds ----

  const gathered = ease(t, 0.3, GATHER);
  const hole = 24 * S * ease(t, 1, GATHER) * (1 - ease(box, 0, 1.2));
  for (let y = Math.max(12, Math.ceil(rest - hole)); y < Math.min(h, rest + hole); y++) {
    for (let x = Math.ceil(mid - hole); x < mid + hole; x++) if (Math.hypot(x - mid, y - rest) < hole) clear(x, y);
  }
  // They part round the box, and close in again as it melts.
  const apart = 1.55 * size0 * during(BOX.comes) * (1 - melted);
  if (apart > 1) {
    const from = Math.max(12, Math.floor(boxY - apart)), { edge } = grainOf(known, h - from), sure = apart - 4.5 * S, maybe = apart + 4.5 * S;
    for (let y = from; y < Math.min(h, boxY + apart); y++) for (let x = Math.max(0, Math.floor(mid - apart * 1.15)); x < Math.min(w, mid + apart * 1.15); x++) {
      if (!melted && net[y * w + x]) continue;
      const u = (x - mid) / 1.15, d = Math.sqrt(u * u + (y - boxY) * (y - boxY));
      if (d < sure || (d < maybe && d + 9 * S * edge[y * w + x] < apart)) clear(x, y);
    }
  }
  // Some of them stay round the dot, and leave as it grows.
  const round = gathered * (1 - ease(box, 0, 0.9));
  if (round > 0) {
    const reach = Math.ceil(27 * S);
    for (let y = -reach; y <= reach; y++) {
      for (let x = -reach; x <= reach; x++) {
        const far = (Math.hypot(x, y) - 13 * S) / (14 * S);
        if (far < 1 && hash(x, y, 6) < 0.5 * clamp(1 - far) * round) put(Math.round(mid) + x, Math.round(rest) + y, SHADES[4], 1);
      }
    }
  }
  // ---- The rain, and the colours it sends through the ground ----

  /** How hard it rains: drops in the air for each column. */
  const hard = (at: number) => along(at, [[5.6, 0], [7, 0.35], [9, 1], [10.5, 1.5], [15, 1.4], [21, 1.1], [34, 0.9]]);
  const darts: { x: number; y: number; long: number; tilt: number; ink: number; age: number }[] = [];
  const most = Math.ceil(cols * 1.5);
  for (let i = 0; i < most; i++) {
    const fall = h * mix(0.42, 0.62, hash(i, 0, 30)); // dots a second
    const every = h / fall;
    const now = Math.floor(t / every + hash(i, 1, 30));
    for (let pass = now; pass >= now - Math.ceil(DART / every) - 1; pass--) {
      const start = (pass - hash(i, 1, 30)) * every;
      if (hash(i, pass, 31) * 1.5 >= hard(start)) continue;
      const x = Math.floor(hash(i, pass, 32) * w), long = Math.round(mix(7, 17, hash(i, pass, 33)));
      const head = 20 + fall * (t - start), land = top[x];
      for (let k = 0; k < long; k++) {
        const y = Math.floor(head) - k;
        if (y > 20 && (y < land || y > foot[x])) put(x, y, blend(BG, RAIN, 1 - (0.6 * k) / long), 3);
      }
      const age = (head - land) / fall, struck = t - age;
      if (age < 0 || age > DART || struck < AT.rain - 0.4 || hash(i, pass, 34) > 0.06 + (0.42 * (h - land)) / h) continue;
      const side = hash(i, pass, 35) < 0.5 ? -1 : 1, tilt = mix(-0.45, 0.45, hash(i, pass, 40));
      const gone = side * mix(16, 40, hash(i, pass, 36)) * S * (1 - (1 - age / DART) ** 3);
      darts.push({
        x: x + gone,
        tilt,
        y: land + mix(4, Math.max(5, h - land - 2), hash(i, pass, 37)) + gone * Math.sin(tilt) * 0.5,
        long: mix(6, 13, hash(i, pass, 38)) * Math.sqrt(S) * ease(age, -0.1, 0.35),
        ink: DARTS[Math.floor(hash(i, pass, 39) * DARTS.length)],
        age: age / DART,
      });
    }
  }

  // ---- The dot ----

  if (t < GATHER) {
    // Each of its dots comes from somewhere in the cloud.
    const reach = Math.ceil(small);
    for (let y = -reach; y <= reach; y++) {
      for (let x = -reach; x <= reach; x++) {
        const px = Math.round(mid) + x, py = Math.round(rest) + y;
        if (px < 0 || px >= w || py < top[px] || py > foot[px]) continue;
        const from = 0.2 + 1.1 * hash(x, y, 40), k = ease(t, from, from + 1.8);
        const far = (1 - k) * mix(18, 80, hash(x, y, 41)) * S, turn = 2 * Math.PI * hash(x, y, 42) + 0.8 * (1 - k);
        put(Math.round(px + far * Math.cos(turn)), Math.round(py + far * Math.sin(turn)), blend(SHADES[4], WHITE, k * k), 5);
      }
    }
  } else if (net.length) {
    // It shines over its edges.
    const shine = lit * (1 - ease(melted, 0.2, 0.8)), tall = mix(9, 30, filled) * S * (0.9 + 0.1 * Math.sin(box * 4));
    if (shine > 0) for (let x = 0; x < w; x++) {
      const over = Math.max(0, Math.abs(x - mid) - 1.25 * half) / tall;
      if (over >= 1) continue;
      const from = Math.min(h, foot[x] > 0 ? top[x] : lidY + half * 0.5);
      for (let y = Math.max(12, Math.floor(from - tall)); y < from; y++) {
        const k = 1 - Math.hypot((from - y) / tall, over);
        if (k > 0 && hash(x, y, 75) < 0.6 * k * k * shine) put(x, y, blend(SHADES[4], WHITE, k), 4);
      }
    }
    for (let x = 0; x < w; x++) {
      const down = melted > 0 ? Math.round(top[x] - crest[x]) : 0;
      for (let y = Math.max(12, Math.ceil(top[x])); y < h; y++) {
        // As it slumps, what was on its sides goes with it.
        const from = y - down, i = from * w + x, was = crest[x] && from >= 12 && from < h ? net[i] : melted > 0 ? 1 : 0;
        if (!was) continue;
        if (melted > 0) shade[y * w + x] = -1;
        if (was === 2) put(x, y, RIM, 6);
        else if (was === 1 && (melted === 0 || known.soil[y * w + x] < 0.97)) put(x, y, WHITE, 5);
        else clear(x, y);
      }
    }
    // the dot rises to make room, then goes in through the lid
    const high = Math.max(12 + 15 * S, 0.42 * crown), fall = clamp((box - BOX.drops[0]) / (BOX.drops[1] - BOX.drops[0]));
    const y0 = mix(rest, high, ease(box, 0, 1.6)), drop = fall <= 0 ? 0 : fall < 0.3 ? -5 * S * Math.sin((fall / 0.3) * Math.PI / 2) : mix(-5 * S, lidY - high + small * 0.62, ((fall - 0.3) / 0.7) ** 2);
    const dotY = y0 + drop, over = (lidY - dotY) / Math.cos(TILT), r = small / 2, cut = Math.sqrt(Math.max(0, r * r - over * over));
    if (fall < 1) for (let x = Math.floor(mid - r - 2); x <= mid + r + 2; x++) {
      const at = span(DOT[0], (x + 0.5 - mid) / small), dx = Math.abs(x + 0.5 - mid);
      if (!at) continue;
      const low = over >= r ? Infinity : dx < cut ? lidY + Math.sin(TILT) * Math.sqrt(cut * cut - dx * dx) : over > 0 ? Infinity : -Infinity;
      for (let y = Math.ceil(dotY + at[0] * small); y < Math.min(dotY + at[1] * small, low); y++) if (y > 0 && y < h && x >= 0 && x < w) {
        if (net[y * w + x]) shade[y * w + x] = SIDES[0];
        if (known.soil[y * w + x] < 0.98) put(x, y, WHITE, 9); else clear(x, y);
      }
    }
  } else {
    for (let x = 0; x < w; x++) {
      for (let y = Math.max(0, Math.ceil(top[x])); y < Math.min(h, foot[x]); y++) {
        const solid = mix(0.97, clamp(0.55 + (y - top[x]) / 14, 0, 0.97), settled);
        if (known.soil[y * w + x] < solid) put(x, y, WHITE, 5);
        else clear(x, y);
      }
    }
    for (const d of darts) {
      const c = blend(d.ink, WHITE, ease(d.age, 0.45, 1));
      const cos = Math.cos(d.tilt), sin = Math.sin(d.tilt), high = 3 + d.long * Math.abs(sin);
      for (let y = Math.floor(d.y - high); y <= d.y + high; y++) {
        for (let x = Math.floor(d.x - d.long); x <= d.x + d.long; x++) {
          const u = (x - d.x) * cos + (y - d.y) * sin, v = (y - d.y) * cos - (x - d.x) * sin;
          if ((u / d.long) ** 2 + (v / 2.8) ** 2 < 1 && x >= 0 && x < w && y > top[x] + 2 && y < h && on[y * w + x]) put(x, y, c, 5);
        }
      }
    }
  }

  // ---- The flowers ----

  const size = (f: Flower, at: number) =>
    f.ink === LIME ? mix(YELLOW_FIRST, 1, ease(at, 21.5, 25.5)) : f.ink === BROWN ? mix(FACE_FIRST, 1, ease(at, 27.5, 31.5)) : 1;
  /** Its head at a time: how high it is, how wide, and how far open. */
  const head = (f: Flower, at: number) => {
    const age = (at - f.from) / f.takes, k = size(f, at) * S;
    const open = ease(age, 0.58, 1);
    return { age, k, open, y: level(f.x * w, at) + 3 - f.tall * k * ease(age, 0, 0.75), r: f.r * Math.min(k, 1.25 * S) * ease(age, 0.28, 0.6) * mix(0.42, 1, open) };
  };
  const leaf = (x: number, y: number, side: number, r: number, c: number) => {
    for (let v = -1; v <= r * 1.2; v++) {
      for (let u = -1; u <= r * 2; u++) if (Math.hypot(u - r * 0.93, (v - r * 0.53) * 1.8) < r) put(Math.round(x + u * side), Math.round(y - v), c, 7);
    }
  };
  GARDEN.forEach((f, n) => {
    const { age, k, open, y, r } = head(f, t);
    if (age <= 0) return;
    // It moves in whole dots, so that its grain goes with it and nothing glitters.
    const swing = 2.6 * S * ease(age, 0.3, 1) * Math.sin((2 * Math.PI * t) / SWAY + n * 1.9);
    const base = f.x * w, x = Math.round(base + swing), cy = Math.round(y), floor = level(base, t) + 6;
    const thick = Math.max(0.8, f.stem * Math.min(1, S * 1.15));
    const at = (u: number) => mix(base, x, u * u) + 3 * S * Math.sin(u * 4) * (1 - u);
    for (let v = Math.round(floor); v >= cy; v--) {
      const b = at((floor - v) / Math.max(1, floor - cy));
      for (let u = Math.ceil(b - thick); u <= b + thick; u++) put(u, v, f.ink, 7);
    }
    // A sprout has two leaves at its tip; they go as the bud comes.
    const sprout = 4.5 * k * ease(age, 0.02, 0.15) * (1 - ease(age, 0.3, 0.42));
    if (sprout > 0.8) for (const side of [-1, 1]) leaf(x, cy, side, sprout, f.ink);
    for (const [u, side] of f.leaves) {
      const grown = 7.5 * Math.min(1.25 * S, k) * ease(age, 0.3 + 0.2 * u, 0.6 + 0.2 * u);
      if (grown > 0.8) leaf(at(u), mix(floor, cy, u), side, grown, f.ink);
    }
    if (r < 1) return;
    const hollow = f.hollow * open, reach = Math.ceil(r) + 1;
    let p = known.heads[n];
    if (!p) {
      // As large as it will ever be.
      const most = Math.ceil(f.r * 1.25 * S) + 2, side = most * 2 + 1, turn = f.mask ? Math.PI / 2 : 0.3;
      p = known.heads[n] = { reach: most, far: new Float32Array(side * side), vein: new Float32Array(side * side), full: new Float32Array(side * side), grain: new Float32Array(side * side) };
      for (let v = -most, i = 0; v <= most; v++) for (let u = -most; u <= most; u++, i++) {
        const s = Math.abs(Math.cos(((Math.atan2(v, u) + turn) * f.petals) / 2));
        p.far[i] = Math.hypot(u, v);
        p.vein[i] = s;
        p.full[i] = f.kind === "daisy" ? 0.66 + 0.34 * s ** 0.7 : f.kind === "aster" ? 0.5 + 0.5 * s ** 2.2 : 0.55 + 0.45 * s ** 0.45;
        p.grain[i] = hash(u, v, 50 + n);
      }
    }
    const vein = 0.16 * ease(open, 0.1, 0.5);
    for (let v = -reach; v <= reach; v++) {
      for (let u = -reach, i = (v + p.reach) * (p.reach * 2 + 1) + p.reach - reach; u <= reach; u++, i++) {
        const d = p.far[i] / r;
        if (d > 1.05) continue;
        const edge = 0.92 + (p.full[i] - 0.92) * open;
        if (d < edge && d > hollow && !(p.vein[i] < vein && d > hollow + 0.06) && p.grain[i] < 0.84 + (0.16 * (d - hollow)) / (edge - hollow)) put(x + u, cy + v, f.ink, 8);
        else if (d < edge + 0.04) clear(x + u, cy + v);
      }
    }
    if (!f.mask || open <= 0) return;
    // The mask is there already: the petals open and show it.
    // Its rows are kept for each quarter of a dot it is wide.
    const across = Math.round(f.mask.wide * k * 4) / 4, seen = r * hollow * (1 + 0.6 * ease(open, 0.75, 1));
    const reachY = Math.ceil(across), name = `${n} ${across}`;
    let lines = known.masks.get(name);
    if (!lines) {
      lines = [];
      for (let v = -reachY; v <= reachY; v++) {
        const cuts: number[] = [];
        for (const p of f.mask.shape) {
          for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
            const ay = p[j + 1] * across, by = p[i + 1] * across;
            if (ay > v + 0.02 !== by > v + 0.02) cuts.push(mix(p[j], p[i], (v + 0.02 - ay) / (by - ay)) * across);
          }
        }
        lines.push(cuts.sort((a, b) => a - b));
      }
      if (known.masks.size > 40) known.masks.clear();
      known.masks.set(name, lines);
    }
    lines.forEach((cuts, row) => {
      const v = row - reachY;
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        for (let u = Math.ceil(cuts[i]); u < cuts[i + 1]; u++) if (u * u + v * v < seen * seen) put(x + u, cy + v, f.mask!.ink, 9);
      }
    });
  });

  // ---- Where the ground speaks ----

  let since = -1, until = t + 60, text = "";
  if (t >= AT.wait) {
    const n = Math.floor((t - AT.wait) / WORDS);
    since = AT.wait + n * WORDS;
    until = since + WORDS;
    text = LONGER[n % LONGER.length];
  } else SAID.forEach(([at, words], i) => t >= at && ((since = at), (until = SAID[i + 1]?.[0] ?? AT.wait), (text = words)));
  const shown = text ? ease(t, since + 0.15, since + 0.15 + FADE) * (1 - ease(t, until - FADE, until - 0.05)) : 0;
  const lines = [""];
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1];
    if (last && last.length + 1 + word.length > cols - 6) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  // In the middle of the ground, as low as it is when these words go: they stay where they are.
  const tall = lines.length, first = Math.ceil(groundTop(Math.min(until, AT.wait)) / 4) + 1;
  const row = Math.min(rows - tall - 1, Math.max(first, Math.round((first + rows - tall) / 2)));
  /** The ground parts round a line of words, and closes after it. */
  const part = (at: number, long: number, open: number) => {
    const middle = at * 4 + 1.5, wide = (long + 5) * open, high = 6.5 * open;
    for (let y = Math.floor(middle - high - 2); y <= middle + high + 2; y++) {
      for (let x = Math.floor(mid - wide - 6); x <= mid + wide + 6; x++) {
        const out = Math.hypot(Math.max(0, Math.abs(x + 0.5 - mid) - wide + 6) / 6, (y - middle) / high) + 0.5 * (noise(x / 5, y / 4, 60) - 0.5);
        if (out < 1) clear(x, y);
      }
    }
  };
  if (shown > 0.02) lines.forEach((line, i) => part(row + i, line.length, shown));

  // ---- To cells ----

  const frame: Frame = { cols, rows, chars: known.chars.slice(), inks: known.inks.slice(), grounds: new Uint32Array(cols * rows).fill(BG), bold: new Uint8Array(cols * rows) };
  for (let row = 0, at = 0; row < rows; row++) for (let col = 0; col < cols; col++, at++) if (touched[at]) cell(on, ink, layer, w, row, col, frame.chars, frame.inks, at);

  // The black of the box: the cells it has most of.
  if (net.length) for (let row = 3, at = 3 * cols; row < rows; row++) for (let col = 0; col < cols; col++, at++) {
    let n = 0, c = 0;
    for (let y = row * 4; y < row * 4 + 4; y++) for (let x = col * 2; x < col * 2 + 2; x++) { const z = shade[y * w + x]; if (z >= 0) n++, (c = z); }
    if (n >= 6) frame.grounds[at] = c;
  }

  // ---- The words ----

  const write = (text: string, row: number, col: number, c: number, ground = BG, bold = false) => {
    for (let i = 0; i < text.length; i++) {
      if (row < 0 || row >= rows || col + i < 0 || col + i >= cols) continue;
      const at = row * cols + col + i;
      frame.chars[at] = text.charCodeAt(i);
      frame.inks[at] = c;
      frame.grounds[at] = ground;
      frame.bold[at] = bold ? 1 : 0;
    }
  };
  const say = (text: string, row: number, c: number, ground = BG, open = 1) => {
    const col = (cols - text.length) >> 1;
    const shut = (1 - open) * (text.length / 2 + 3); // as wide as the ground has parted
    for (let c2 = Math.max(0, Math.ceil(col - 3 + shut)); c2 < Math.min(cols, col + text.length + 3 - shut); c2++) frame.chars[row * cols + c2] = 32;
    if (open > 0.6) write(text, row, col, c, ground, true);
    return col;
  };
  if (now < AT.sink + STAY) {
    const seen = ease(now, GATHER, GATHER + FADE) * (1 - ease(now, AT.sink + STAY - FADE, AT.sink + STAY - 0.05));
    if (seen > 0.02) say(NAME, Math.min(rows - 2, Math.ceil((rest + 0.6 * 1.13 * small) / 4) + 1), blend(BG, WHITE, seen));
  }
  const told = ease(box, BOX.words[0], BOX.words[0] + FADE) * (1 - ease(box, BOX.words[1] - FADE, BOX.words[1]));
  if (told > 0.02) {
    const two = SEE.length + 6 > cols ? [SEE.slice(0, 22), SEE.slice(23)] : [SEE], under = Math.ceil((Math.max(12 + 15 * S, 0.42 * crown) + small * 0.55) / 4) + 1;
    two.forEach((line, i) => say(line, under + i, blend(BG, WHITE, told)));
  }
  if (shown > 0.02) lines.forEach((line, i) => say(line, row + i, blend(BG, WHITE, clamp((shown - 0.6) / 0.4)), BG, shown));

  // ---- The feed's own line ----

  const read = now >= sync.done ? 1 : Math.min(0.99, sync.progress(now));
  const block = Math.max(1, Math.min(12, Math.floor((cols - sync.feed.length - 21) / 4)));
  frame.chars.fill(32, 0, cols * 3);
  frame.grounds.fill(BG, 0, cols * 3);
  write(` ${sync.feed} `, 1, 1, WHITE, read < 1 ? FEED : FEED_DONE, true);
  for (let i = 0, col = sync.feed.length + 4; i < 4; i++, col += block + 1) {
    const full = Math.round(block * clamp(read * 4 - i));
    for (let k = 0; k < block; k++) write(" ", 1, col + k, WHITE, k < full ? PROG : TRACK);
  }
  const state = read < 1 ? "syncing 1" : "in 1h";
  write(state, 1, cols - 1 - state.length, DIM);
  return frame;
}
