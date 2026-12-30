// @ts-nocheck From Headwaters-AI/videos, videos/goals/stage.ts, as it is there: change it there.
/**
 * What the scenes after the first share: the sky and the page they draw on, the app's flowers, ghost and faces drawn large,
 * the white ground with what stirs in it, and the words it says.
 */
import { BG, blend, cell, clamp, ease, hash, keep, mix, sky, type Frame } from "../grows/scene.ts";

export const LIME = 0xc8ff37, BROWN = 0xb08d7a, WHITE = 0xf2f2f2, OPEN = 0x6b7780, GREEN = 0x8fc1a9, VIOLET = 0x9a8fd1, ROSE = 0xb77a9c, LILAC = 0xc3a9d9;
export const SNAKES = [GREEN, VIOLET, ROSE, LIME, BROWN, LILAC, 0xd9a86c, 0xa9c48a];
const FADE = 0.4;

/** 3rdI's own ghost and pac-man, blown up: the characters as a terminal draws them. For a place in it, 2 on its line, 1 inside, 0 out. */
export function figure(x: number, y: number, wide: number, eats: boolean, left: boolean) {
  const inside = (px: number, py: number) => {
    if (left && eats) px = -px;
    const u = (eats ? py : px) / wide, v = (eats ? px : py) / wide, a = Math.abs(u);
    const half = v < 0.15 ? 0.5 * Math.sqrt(clamp(1 - ((v - 0.15) / 0.72) ** 2)) : 0.5 - (0.05 * (v - 0.15)) / 0.4;
    return a < half && v < 0.57 - 0.2 * (1 - a / 0.47);
  };
  if (!inside(x, y)) return 0;
  const d = Math.max(1.6, Math.min(5, wide * 0.13)), e = d * 0.7;
  return inside(x - d, y) && inside(x + d, y) && inside(x, y - d) && inside(x, y + d) && inside(x - e, y - e) && inside(x + e, y - e) && inside(x - e, y + e) && inside(x + e, y + e) ? 1 : 2;
}
/** For each line of a shape this wide, where it is crossed. */
const CUTS = new Map<string, number[][]>();
export function fill(name: string, shape: number[][], wide: number) {
  const key = `${name} ${wide}`, had = CUTS.get(key);
  if (had) return had;
  const lines: number[][] = [], reach = Math.ceil(wide * 0.75);
  for (let v = -reach; v <= reach; v++) {
    const cuts: number[] = [];
    for (const p of shape) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const a = p[j + 1] * wide, b = p[i + 1] * wide;
      if (a > v + 0.02 !== b > v + 0.02) cuts.push(mix(p[j], p[i], (v + 0.02 - a) / (b - a)) * wide);
    }
    lines.push(cuts.sort((a, b) => a - b));
  }
  if (CUTS.size > 60) CUTS.clear();
  CUTS.set(key, lines);
  return lines;
}
/** A face is a patchwork: each patch runs from its own colour toward a lighter one. */
export function patch(c: number, x: number, y: number, size = 5, bright = 0.5) {
  let near = 9, one = 0, run = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const p = Math.floor(x * size) + a, q = Math.floor(y * size) + b, dx = x * size - p - hash(p, q, 100), dy = y * size - q - hash(p, q, 101), d = dx * dx + dy * dy;
    if (d < near) (near = d), (one = hash(p, q, 102)), (run = dx);
  }
  return blend(c, one < 0.3 ? BG : WHITE, clamp((one < 0.3 ? 0.22 : bright * one) + 0.16 * run));
}

/** ~me's mask is large patches: each has its place among the colours it can earn, and is brown until that one is earned. Never yellow: that means a person is needed. */
export const EARNED: readonly number[] = [GREEN, ROSE, 0x86b9c9, 0xe2917c, VIOLET, 0xa9c48a, LILAC];
const CREAM = 0xf0dfd2, DARK = 0x6f5a50;
const SEEDS = Array.from({ length: 21 }, (_, i): [number, number] => [((i * 0.618) % 1) - 0.5, ((Math.floor(i / 3) + 0.2 + 0.6 * hash(i, 3, 45)) / 7) * 1.3 - 0.65]);
/** Where the patches are at `t`: they drift by `sway`. */
export const patches = (t: number, sway: number): [number, number][] => SEEDS.map(([x, y], i) => [x + sway * Math.sin(t * 0.5 + i * 1.7), y + sway * Math.cos(t * 0.4 + i * 2.3)]);
/** One of the colours, once `earned` of them are: a part of one is on its way from brown. */
export const colour = (n: number, earned: number) => blend(BROWN, EARNED[n], clamp(earned - n));
/** The mask's colour at a place on it, both ways in its own widths. */
export function worn(x: number, y: number, earned: number, at: [number, number][]) {
  let near = 9, one = 0;
  for (let i = 0; i < at.length; i++) { const dx = x - at[i][0], dy = y - at[i][1], d = dx * dx + dy * dy; if (d < near) (near = d), (one = i); }
  return blend(colour(one % EARNED.length, earned), hash(one, 5, 45) < 0.4 ? DARK : CREAM, 0.05 + 0.2 * hash(one, 6, 45));
}

/** One of the app's flowers, the way round it stands. */
export const turned = (o: { flip?: boolean }, rows_: string[]) => (o.flip ? rows_.map((l) => [...l].reverse().join("")) : rows_);

/** A page for one frame. `now` moves the sky, `t` all the rest; `S` is the window's scale. Dots are put on it in layers, and `cells` makes them letters. */
export function stage(now: number, t: number, cols: number, rows: number, S: number) {
  const w = cols * 2, h = rows * 4, mid = w / 2;
  const known = keep(cols, rows, S), stale = new Uint8Array(cols);
  for (let x = 0; x < w; x++) {
    const step = Math.floor(now * 0.45 + hash(x, 0, 12));
    if (step !== known.steps[x]) sky(known, x, (known.steps[x] = step)), (stale[x >> 1] = 1);
  }
  for (let col = 0; col < cols; col++) if (stale[col]) for (let row = 0; row < rows; row++) cell(known.on, known.ink, known.layer, w, row, col, known.chars, known.inks, row * cols + col);
  const on = known.on.slice(), ink = known.ink.slice(), layer = known.layer.slice(), touched = new Uint8Array(cols * rows);
  const put = (x: number, y: number, c: number, l: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    (on[i] = 1), (ink[i] = c), (layer[i] = l), (touched[(y >> 2) * cols + (x >> 1)] = 1);
  };
  const clear = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < w && y < h) (on[y * w + x] = 0), (touched[(y >> 2) * cols + (x >> 1)] = 1); };
  const frame: Frame = { cols, rows, chars: known.chars.slice(), inks: known.inks.slice(), grounds: new Uint32Array(cols * rows).fill(BG), bold: new Uint8Array(cols * rows) };

  /** One of the app's drawings, each of its dots `q` across, from the row `from`. `apart` throws its dots outward. */
  const art = (rows_: string[], cx: number, top: number, q: number, c: number, l: number, from = 0, to = rows_.length, apart = 0, n = 0) => {
    const wide = rows_[0].length, left = cx - (wide * q) / 2;
    if (left > w || left + wide * q < 0 || top > h) return;
    if (!apart) {
      for (let y = Math.ceil(top + from * q - 0.5); y < top + to * q - 0.5; y++) for (let x = Math.ceil(left - 0.5); x < left + wide * q - 0.5; x++)
        if (rows_[Math.min(to - 1, Math.floor((y + 0.5 - top) / q))]?.[Math.floor((x + 0.5 - left) / q)] === "#") put(x, y, c, l);
      return;
    }
    for (let b = from; b < to; b++) for (let a = 0; a < wide; a++) if (rows_[b][a] === "#") {
      const dx = a + 0.5 - wide / 2, dy = b + 0.5 - to / 2, far = 1 + apart * (1 + 1.3 * hash(a, b, 61 + n)), s = q * (1 - apart ** 1.5);
      const x = cx + dx * q * far, y = top + (to / 2) * q + dy * q * far + 26 * S * apart * apart;
      for (let v = Math.ceil(y - s / 2); v < y + s / 2; v++) for (let u = Math.ceil(x - s / 2); u < x + s / 2; u++) put(u, v, c, l);
    }
  };
  const stalk = (cx: number, from: number, to: number, thick: number, c: number) => { for (let y = Math.ceil(from); y < to; y++) for (let x = Math.ceil(cx - thick / 2); x < cx + thick / 2; x++) put(x, y, c, 6); };
  const leaf = (cx: number, y: number, q: number, side: number, c: number) => {
    for (let i = 0; i < 3.4 * q; i++) { const k = i / (3.4 * q), thick = 0.75 * q * Math.sin(Math.PI * Math.min(1, k * 1.15)) + 0.4; for (let v = 0; v < thick * 2; v++) put(Math.round(cx + side * i), Math.round(y - k * 1.9 * q + v - thick), c, 6); }
  };
  const hole = (cx: number, cy: number, r: number) => { for (let y = Math.ceil(-r); y <= r; y++) for (let x = Math.ceil(-r); x <= r; x++) if (x * x + y * y <= r * r) clear(Math.round(cx) + x, Math.round(cy) + y); };
  const chew = Math.floor(t * 5) % 2 === 1;
  const ghost = (cx: number, cy: number, wide: number, c: number, eats: boolean, left: boolean, there = 1) => {
    const reach = Math.ceil(wide * 0.72);
    (cx = Math.round(cx)), (cy = Math.round(cy));
    for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) {
      const f = figure(x, y, wide, eats, left);
      if (!f || (there < 1 && hash(x, y, 98) > there)) continue;
      if (f === 2) put(cx + x, cy + y, c, 9); else clear(cx + x, cy + y);
    }
  };

  /** The ground, whose edge is at `level(x)`, and the colours that stir in it. `went`: how far it has gone by. `into` may lead a snake
   *  elsewhere: for its number, how far along it, 0 to 1, and where that would be. `thin`: how far it has thinned to a line. */
  const soil = (level: (x: number) => number, floor: number, went: number, t: number, stirs: boolean, into?: (n: number, k: number, x: number, y: number) => [number, number], thin = 0) => {
    for (let x = 0; x < w; x++) {
      const top = level(x) + known.rough[(x + went) % w];
      for (let y = Math.max(12, Math.ceil(top)); y < h; y++) {
        if (known.soil[y * w + ((x + went) % w)] < clamp(0.55 + (y - top) / 14, 0, 0.97)) put(x, y, WHITE, 10); else clear(x, y);
      }
    }
    // Snakes: each follows its own way round, and its tail the way it came.
    const depth = h - floor;
    if (stirs) SNAKES.forEach((c, n) => {
      const pace = 0.16 + 0.07 * hash(n, 0, 96), long = 26 + 12 * hash(n, 1, 96), thick = Math.max(1.4, 2.5 * S);
      for (let i = 0; i < long; i++) {
        const q = (t - i * 0.055) * pace * 2 + 6.28 * hash(n, 2, 96), x_ = mid + w * 0.52 * Math.sin(q * (0.8 + 0.5 * hash(n, 3, 96)) + n), y_ = level(x_) + 7 * S + (depth - 12 * S) * (0.5 + 0.42 * Math.sin(q * 2.3 + n * 2.1) + 0.08 * Math.sin(q * 5));
        const [x, y] = into ? into(n, i / long, x_, y_) : [x_, y_];
        const r = thick * (1 - (i / long) ** 2) * (i === 0 ? 0.8 : 1) * mix(1, 0.3, thin);
        for (let v = Math.ceil(-r); v <= r; v++) for (let u = Math.ceil(-r * 1.3); u <= r * 1.3; u++) {
          const px = Math.round(x) + u, py = Math.round(y) + v;
          if ((u / 1.3) ** 2 + v * v <= r * r && px >= 0 && px < w && py > level(px) + 4 && py < h && on[py * w + px]) put(px, py, c, 11);
        }
      }
    });
  };
  const cells = () => {
    for (let row = 0, i = 0; row < rows; row++) for (let col = 0; col < cols; col++, i++) {
      if (!touched[i]) continue;
      cell(on, ink, layer, w, row, col, frame.chars, frame.inks, i);
      frame.grounds[i] = BG;
    }
  };
  const write = (text: string, row: number, col: number, c: number) => {
    for (let i = 0; i < text.length; i++) {
      const j = row * cols + col + i;
      if (row < 3 || row >= rows || col + i < 0 || col + i >= cols) continue;
      (frame.chars[j] = text.charCodeAt(i)), (frame.inks[j] = c), (frame.grounds[j] = BG), (frame.bold[j] = 1);
    }
  };
  /** What the ground says at `t`, of all it says (from, to, and the words), and the box it is in, in cells. `ground`: where its edge is. */
  const said = (all: [number, number, string][], t: number, ground: number) => all.flatMap(([a, b, text]) => {
    const k = ease(t, a, a + FADE) * (1 - ease(t, b - FADE, b));
    if (k < 0.02) return [];
    const room = Math.min(cols - 6, 66), lines: string[] = [];
    if (text.length <= room) lines.push(text);
    else { // two lines of like length, or as many as it takes
      const most = Math.min(room, Math.ceil(text.length / Math.ceil(text.length / room)) + 6);
      for (const word of text.split(" ")) if (lines.length && lines[lines.length - 1].length + word.length < most) lines[lines.length - 1] += ` ${word}`; else lines.push(word);
    }
    const wide = Math.max(...lines.map((l) => l.length)) + 4, row = Math.min(rows - lines.length - 1, Math.round((ground / 4 + rows) / 2 - lines.length / 2 + 0.5)), pad = rows > 40 ? 1 : 0;
    return [{ k, lines, wide, left: (cols - wide) >> 1, row, from: row - pad, to: row + lines.length + pad }];
  });
  const say = (all: [number, number, string][], t: number, ground: number) => {
    for (const { k, lines, wide, left, row, from, to } of said(all, t, ground)) {
      const open = ease(k, 0, 0.6);
      for (let y = from; y < to; y++) for (let x = Math.ceil(left + (wide * (1 - open)) / 2); x < left + (wide * (1 + open)) / 2; x++) write(" ", y, x, WHITE);
      if (k > 0.55) lines.forEach((l, y) => write(l, row + y, left + ((wide - l.length) >> 1), blend(BG, WHITE, ease(k, 0.55, 1))));
    }
  };
  /** The first rows are the app's own. */
  const top = () => { for (let i = 0; i < cols * 3; i++) (frame.chars[i] = 32), (frame.grounds[i] = BG); };
  return { w, h, mid, known, on, frame, put, clear, art, stalk, leaf, hole, ghost, chew, soil, cells, write, said, say, top };
}
