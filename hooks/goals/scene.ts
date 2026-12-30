// @ts-nocheck From Headwaters-AI/videos, videos/goals/scene.ts, as it is there: change it there.
/**
 * The third I, second part: we map your goals. It plays as the first goal is accepted, over Home, and gives Home back.
 *
 * Into the goal's own flower, as it stands on Home with its ghost in it, on ground that comes up white under it; the ghost eats the clouds, row by row, and leaves the goal; down into it,
 * to one step that turns yellow and waits for the person; they answer, and colour falls out of it into the ground. There flowers open, one
 * after another, each with a face in it and its name; from further back the faces turn into ghosts, and the ghosts work through the goal, until all of it is white; then back to
 * today, to the goal as it stands on their map. Only the goal's own name is ever written.
 */
import { BG, along, blend, cell, clamp, ease, hash, keep, mix, noise, sky, span, type Frame } from "../grows/scene.ts";
import { MANY } from "../grows/shapes.ts";
import { BEAK, FLOWERS, TOTEM } from "./shapes.ts";

export const FPS = 12;
/** When each part begins. */
export const AT = { zoom: 0.5, burst: 3.1, grows: 3.9, dive: 9.8, diamond: 12.8, asks: 13.7, button: 14.8, yes: 16.8, leaves: 18, garden: 18.8, pulls: 27.2, shut: 28.8, free: 29.6, work: 31.2, white: 35.6, back: 36.4, home: 39.4 };
export const END = 40;

/** One of Home's own flowers: its column, its colour, which kind it is, and which way round. */
export interface Bed { x: number; ink: number; kind: number; flip?: boolean }
/** What Home shows: which flower was pressed, those beside it, and the goal as it stands on the map once it is there. */
export interface Home {
  /** The goal's, in bloom, and those that still wait, in bud. */
  flower: Bed;
  others: Bed[];
  name: string[];
  /** The map's cells: column and row from its middle, character, ink, ground or -1. */
  cells: number[][];
  at: [number, number]; // its middle, in cells
  /** The row the flowers stand on, where something stands under them: before it begins, and once it is over. Else the last. */
  foot?: number;
  after?: number;
}
const LIME = 0xc8ff37, BROWN = 0xb08d7a, WHITE = 0xf2f2f2, OPEN = 0x6b7780, GREEN = 0x8fc1a9, VIOLET = 0x9a8fd1, ROSE = 0xb77a9c, LILAC = 0xc3a9d9;
const SNAKES = [GREEN, VIOLET, ROSE, LIME, BROWN, LILAC, 0xd9a86c, 0xa9c48a];

const SAYS: [number, number, string][] = [
  [2.4, 9.4, "We map your vision into goals, sub-goals, and actionable tasks."],
  [9.8, 13, "We go as granular as you want."],
  [13.3, 17.8, "Yellow means I need your input."],
  [19.2, 35.5, "When you're ready, I deploy specialized intelligences to work on your behalf."],
];
const ASKS = "Is this right?", YES = "YES";
const FADE = 0.4;

// ---- The goal, a tile at a time ----

/** Eight arms, clockwise from the top: how long, and how wide. */
const ARMS: [number, number][] = [[8, 1.6], [6, 1.2], [9, 1.7], [5, 1.3], [8, 1.5], [6, 1.4], [9, 1.5], [6, 1.1]];
const TILES = 10; // from its middle to its furthest tile
interface Tile { arm: number; out: number; part: number; who: number; turn: number } // which ghost comes to it, and when: 0 first, 1 last
/** The way each ghost goes through its arms: out along one, back along the next. */
interface Laid { tiles: (Tile | null | "name")[]; ways: number[][][] }
const SHARE = [[7, 0, 1], [4, 3, 2], [6, 5]];
const LAID = new Map<string, Laid>();
/** Its tiles for a middle of this size: the name's room, then arms that taper and turn in steps. */
function lay(rx: number, ry: number) {
  const key = `${rx} ${ry}`, had = LAID.get(key);
  if (had) return had;
  const tiles: (Tile | null | "name")[] = [];
  for (let y = -TILES; y <= TILES; y++) for (let x = -TILES; x <= TILES; x++) {
    if (Math.abs(x) <= rx && Math.abs(y) <= ry) { tiles.push("name"); continue; }
    let arm = 0, best = -Infinity;
    for (let a = 0; a < 8; a++) { const f = (Math.PI * a) / 4, s = x * Math.sin(f) - y * Math.cos(f); if (s > best) (best = s), (arm = a); }
    const f = (Math.PI * arm) / 4, [long, wide] = ARMS[arm], beside = Math.abs(x * Math.cos(f) + y * Math.sin(f));
    const out = Math.max(Math.abs(x) - rx, Math.abs(y) - ry), far = best / (arm % 2 ? 1.2 : 1);
    const ragged = hash(x, y, 90) < 0.75 ? 0 : 1, sure = x === WAY.x && y === WAY.y, bare = Math.abs(x - WAY.x) < 2 && y === WAY.y + 1; // the way in, and nothing under it
    tiles.push(!bare && (sure || out <= 1 || (far <= long && beside <= wide + (out <= 3 ? 0.8 : 0) - (far > long - 2 ? ragged : 0))) ? { arm, out, part: arm * 64 + (out <= 1 ? 0 : 1 + ((out - 2) >> 1)) * 2 + (x * Math.cos(f) + y * Math.sin(f) > 0.4 ? 1 : 0), who: 0, turn: 0 } : null);
  }
  if (LAID.size > 8) LAID.clear();
  const ways = SHARE.map((arms, who) => {
    const stops: { x: number; y: number; tile: Tile; key: number }[] = [];
    tiles.forEach((tile, i) => {
      if (!tile || tile === "name" || !arms.includes(tile.arm)) return;
      const n = arms.indexOf(tile.arm);
      stops.push({ x: (i % (TILES * 2 + 1)) - TILES, y: Math.floor(i / (TILES * 2 + 1)) - TILES, tile, key: n * 100 + (n % 2 ? 20 - tile.out : tile.out) + tile.part / 1e4 });
    });
    stops.sort((a, b) => a.key - b.key).forEach((s, i) => { (s.tile.who = who), (s.tile.turn = i / stops.length); });
    return stops.map((_, i) => { const near = stops.slice(Math.max(0, i - 3), i + 4); const x = near.reduce((n, s) => n + s.x, 0) / near.length, y = near.reduce((n, s) => n + s.y, 0) / near.length, k = Math.max(1, 1 / Math.max(0.2, Math.abs(x) / (rx + 2.4), Math.abs(y) / (ry + 2.4))); return [x * k, y * k]; }); // clear of the name
  });
  const laid = { tiles, ways };
  LAID.set(key, laid);
  return laid;
}
const NONE = -1, EMPTY = -2;
/** The way in: a tile of the third arm, one of its 25, and one of that one's 25, at its lower edge: the step that waits. */
const WAY = { x: 7, y: 1, one: [1, 4], two: [2, 4] };
const DEEP = [WAY.x - 0.5 + (WAY.one[0] + (WAY.two[0] + 0.5) / 5) / 5, WAY.y - 0.5 + (WAY.one[1] + (WAY.two[1] + 0.5) / 5) / 5];
/** How a tile falls into steps, seen from nearer: five across and five down, a letter to a step. The first holds the one that waits. */
const STEPS = ["AABBC ADDBC ADEEC FFEGG FHXIG", "AABBC ADDBC EDFFC EGGFH EEGHH", "ABBCC ABDDC AEEDF GGEFF GHHHF", "AAABC DDEBC DEEBB FFGGH FIIGH"].map((s) => {
  const rows = s.split(" ");
  return rows.flatMap((line, b) => [...line].map((ch, a) => {
    let x = 0, y = 0, n = 0;
    rows.forEach((l, q) => [...l].forEach((o, p) => { if (o === ch) (x += p + 0.5), (y += q + 0.5), n++; }));
    const other = (p: number, q: number) => rows[q]?.[p] !== ch;
    return { ch: ch.charCodeAt(0), x: x / n / 5, y: y / n / 5, left: other(a - 1, b), right: other(a + 1, b), up: other(a, b - 1), down: other(a, b + 1) };
  }));
});

/** 3rdI's own ghost and pac-man, blown up: the characters as a terminal draws them. For a place in it, 2 on its line, 1 inside, 0 out. */
function figure(x: number, y: number, wide: number, eats: boolean, left: boolean) {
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
function fill(name: string, shape: number[][], wide: number) {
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
/** Those that come, one after the other: each in a flower of the app's, how high that stands among the others, and when it opens. */
const FACES = [
  { title: "CFO", name: "beak", shape: BEAK, ink: GREEN, kind: 0, stands: 3.4, opens: 19.9 },
  { title: "DESIGNER", name: "many", shape: MANY, ink: ROSE, kind: 3, stands: 4.7, opens: 22.4 },
  { title: "LAWYER", name: "totem", shape: TOTEM, ink: VIOLET, kind: 2, stands: 6, opens: 24.9 },
];

export function draw(now: number, cols: number, rows: number, home: Home): Frame {
  const t = clamp(now, 0, END), w = cols * 2, h = rows * 4, mid = w / 2;
  const S = Math.min(Math.min(cols / 94, rows / 50) ** 0.85, Math.max(0.2, (h * 0.87 - 32) / 124));

  // ---- The sky, as in the first part ----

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

  // ---- Where things are ----

  const comes_ = ease(t, AT.zoom, 2.5), goes = ease(t, AT.back + 0.5, AT.home - 0.5), up = comes_ * (1 - goes); // the ground
  const floor = h * 0.8, none = h + 9 * S, foot = (home.foot ?? rows) * 4, after = (home.after ?? rows) * 4;
  /** It comes up to where the flowers stand, and goes down to there: they are never without it. */
  const rests = (y: number) => (y < h ? y - 1.5 * S : none);
  const ground = t < AT.back ? mix(mix(none, rests(foot), ease(t, 0, AT.zoom)), floor, comes_) : mix(floor, rests(after), goes);
  /** Where a stem that stands at `x` goes into it: at the foot of the screen, until there is ground. */
  const root = (x: number) => Math.min(t < AT.back ? mix(foot, h, comes_) : mix(h, after, goes), level(clamp(x, 0, w)) + 6 * S);
  const level = (x: number) => ground + 13 * S * ((x + 0.5 - mid) / mid) ** 2;
  const eye = [mid, 12 + (floor - 12) * 0.5]; // the middle of what is over it

  // The ghost eats the clouds, along one row and back along the next, and what it leaves is the goal.
  const ROWS = 4, size = Math.max(12, Math.min(((floor - 12) / ROWS) * 0.92, w * 0.24)), high = (floor - 12) / ROWS, across = w - size, lap = across + high;
  const gone = clamp((t - AT.grows) / (AT.dive - 0.4 - AT.grows)) * (ROWS * lap - high), band = Math.min(ROWS - 1, Math.floor(gone / lap)), along_ = Math.min(across, gone - band * lap), right = band % 2 === 0;
  const eats = [right ? size / 2 + along_ : w - size / 2 - along_, 12 + (band + 0.5) * high + Math.max(0, gone - band * lap - across)];
  /** How far behind it a place is: under 0 it has not been there. */
  const behind = (x: number, y: number) => {
    const b = Math.floor((y - 12) / high);
    return t < AT.grows ? -1 : b < band || gone >= ROWS * lap - high - 1 ? 1e3 : b > band ? -1 : right ? eats[0] - x : x - eats[0];
  };
  const comeBack = ease(t, AT.back + 0.6, AT.home - 0.6);
  if (t > AT.grows && comeBack < 1) for (let row = 3; row < rows; row++) for (let col = 0; col < cols; col++) {
    if (behind(col * 2 + 1, Math.min(row * 4 + 2, floor - 1)) < 0 || hash(col, row, 99) < comeBack) continue;
    const i = row * cols + col;
    (frame.chars[i] = 32), (frame.grounds[i] = BG);
    for (let y = row * 4; y < row * 4 + 4; y++) (on[y * w + col * 2] = 0), (on[y * w + col * 2 + 1] = 0);
  }

  // From flower to flower: which one is in view, and how far the ground has gone by.
  const views = ease(t, 21.8, 22.7) + ease(t, 24.3, 25.2), stride = Math.round(w * 0.98), went = Math.round(views * stride);
  const labels: { x: number; y: number; text: string }[] = [];

  // ---- Into the flower ----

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
  const turned = (o: Bed, rows_: string[]) => (o.flip ? rows_.map((l) => [...l].reverse().join("")) : rows_);
  const fx = home.flower.x * 2 + 1, burst = ease(t, AT.burst, AT.burst + 1), into = ease(t, AT.zoom, 2.5);
  const big = Math.min((floor - 12) / 16.2, w / 11.5), q = big ** into, ax = mix(fx, mid, into);
  const at = [ax, root(ax) - (6 + 3.4 * into) * q]; // the middle of its head; its stem shows as we come nearer
  if (into < 1) for (const o of home.others) { const x = ax + (o.x * 2 + 1 - fx) * q; art(turned(o, FLOWERS[o.kind].bud), x, root(x) - 12 * q, q, o.ink, 5); }
  // Those that still wait come up again out of the ground as it goes.
  const again = ease(t, AT.home - 2.2, AT.home - 0.8);
  if (again > 0) for (const o of home.others) art(turned(o, FLOWERS[o.kind].bud), o.x * 2 + 1, root(o.x * 2 + 1) - 12 * again, 1, o.ink, 5);
  // What it rushes past.
  const rush = into > 0 && into < 1 ? Math.sin(Math.PI * into) : 0;
  if (rush > 0.05) for (let i = 0; i < 90; i++) {
    const a = 2 * Math.PI * hash(i, 0, 62), far = (hash(i, 1, 62) + into * 1.6) % 1, d = big * 4 + far * far * w * 0.7;
    for (let k = 0; k < 3 + 16 * far * rush; k++) put(Math.round(at[0] + (d + k) * Math.cos(a)), Math.round(at[1] + (d + k) * Math.sin(a)), blend(BG, 0xa9c3ce, 0.35 + 0.6 * far * rush), 3);
  }
  if (t < AT.burst + 1) {
    const c = home.flower.ink, clearing = 3.75 * q * ease(into, 0.35, 0.95);
    if (into > 0) stalk(ax, mix(at[1] + 5.6 * q, root(ax), ease(t, AT.burst + 0.1, AT.burst + 0.8)), root(ax), Math.max(1, 0.8 * q), c);
    art(turned(home.flower, FLOWERS[home.flower.kind].bloom), ax, at[1] - 6 * q, q, c, 7, 0, 12, burst);
    if (!burst && clearing > 2) hole(ax, at[1], clearing);
  }

  // ---- The goal ----

  const names = home.name, letters = Math.max(...names.map((n) => n.length));
  const z1 = Math.min((floor - 12) / 21.5, w / 23), rx = Math.max(1, Math.ceil((letters + 2) / z1 - 0.5)), ry = Math.max(1, Math.ceil((names.length * 2 + 1) / z1 - 0.5));
  const { tiles, ways } = lay(rx, ry), tileAt = (x: number, y: number) => (Math.abs(x) <= TILES && Math.abs(y) <= TILES ? tiles[(y + TILES) * (TILES * 2 + 1) + x + TILES] : null);
  const D = Math.min((floor - 12) * 0.36, w * 0.27), z2 = D * 25, stands = [mid - D * 0.3, 12 + (floor - 12) * 0.35]; // the step that waits: how wide, dots to a tile then, and where
  const dive = ease(t, AT.dive, AT.diamond), pull = ease(t, AT.garden + 1, AT.free - 1), deep = dive * (1 - pull);
  const z = z1 * (z2 / z1) ** deep;
  const slide = 1 - (1 - deep) ** 3, today = ease(t, AT.back + 1, AT.home - 0.4);
  const heart = [mix(eye[0], home.at[0] * 2, today), mix(eye[1], home.at[1] * 4, today)];
  const lift = -(h + 6 * z1) * ease(t, AT.leaves, AT.garden + 0.9) * (1 - ease(t, AT.free - 0.1, AT.work - 0.1)); // it goes up out of sight while the flowers grow
  const aim = [mix(heart[0] + DEEP[0] * z1, stands[0], slide), mix(heart[1] + DEEP[1] * z1, stands[1], slide) + lift];
  const wilt = ease(t, AT.back, AT.home - 0.8); // and go back, from their tips
  const beat = t - AT.diamond, hit = t - AT.yes;
  const comes = (tile: Tile) => mix(AT.work, AT.white - 0.6, tile.turn);
  /** A step's colour: `id` its own number. Where a ghost has been it has the ghost's, then it is white. */
  const tone = (tile: Tile, id: number) => {
    const c = hash(id, 1, 91) < 0.14 ? WHITE : OPEN, done = comes(tile);
    return t < done ? c : blend(blend(c, FACES[tile.who].ink, ease(t, done, done + 0.15)), WHITE, ease(t, done + 0.45, done + 0.9));
  };
  const line_ = mix(1, Math.max(1.4, D * 0.045), slide); // half the dark between two steps, in dots
  const showing = t > AT.grows && today < 1 && (t < AT.garden + 1 || t > AT.free - 0.1);
  const px = 1 / z;
  if (showing) for (let row = 3; row < rows; row++) for (let col = 0; col < cols; col++) {
    for (let half = 0; half < 2; half++) {
      const sx = col * 2, sy = row * 4 + half * 2, dx = (sx + 1 - aim[0]) * px, dy = (sy + 1 - aim[1]) * px;
      const set = (c: number) => { for (let k = 0; k < 4; k++) if (c === EMPTY) clear(sx + (k & 1), sy + (k >> 1)); else put(sx + (k & 1), sy + (k >> 1), c, 5); };
      if (deep === 0 && (Math.abs(dx + DEEP[0]) > TILES + 1 || Math.abs(dy + DEEP[1]) > TILES + 1)) continue;
      const wx = dx + DEEP[0] + 0.5, wy = dy + DEEP[1] + 0.5, ix = Math.floor(wx), iy = Math.floor(wy), tile = tileAt(ix, iy);
      if (!tile) continue;
      if (tile === "name") continue;
      const left = t < AT.dive ? behind(sx, sy) : 1e3; // the ghost has been here, and is this far on
      if (left < 0 || (wilt > 0 && tile.out / 9 + 0.12 * hash(ix, iy, 93) > 1.12 * (1 - wilt))) continue;
      let u = wx - ix, v = wy - iy, s = z;
      // Between two steps there is a line, as wide wherever it is seen from.
      const other = (o: Tile | null | "name") => (z > 30 || !o || o === "name" || o.part !== tile.part), thin = z > 30 ? line_ : 2.01;
      if (z > 30 ? u * s < thin || (1 - u) * s < thin || v * s < thin || (1 - v) * s < thin : ((1 - u) * s < thin && other(tileAt(ix + 1, iy))) || ((1 - v) * s < thin && other(tileAt(ix, iy + 1)))) { set(EMPTY); continue; }
      let id = (ix + 40) * 100 + iy + 40, cx = ix - 0.5, cy = iy - 0.5, size = 1, c = blend(tone(tile, tile.part + 5000), tone(tile, id), ease(z, 12, 30)), hot = false;
      let onWay = ix === WAY.x && iy === WAY.y, near = 9;
      for (let deepen = 0; deepen < 2; deepen++) {
        const seen = ease(s / 5, 5, 15);
        if (seen <= 0) break;
        const a = Math.min(4, Math.floor(u * 5)), b = Math.min(4, Math.floor(v * 5)), way = deepen ? WAY.two : WAY.one;
        const step = STEPS[onWay && deepen ? 0 : 1 + Math.floor(3 * hash(id, 8, 91))][b * 5 + a];
        const inner = (Math.imul(id, 31) + a * 7 + b * 131 + 17) | 0, whole = (Math.imul(id, 37) + step.ch * 101) | 0;
        near = Math.hypot(cx + step.x * size - DEEP[0], cy + step.y * size - DEEP[1]) * 25;
        (cx += (a * size) / 5), (cy += (b * size) / 5), (size /= 5);
        (u = u * 5 - a), (v = v * 5 - b), (s /= 5), (onWay = onWay && a === way[0] && b === way[1]);
        hot = onWay && deepen === 1;
        if (deepen === 1 && ix === WAY.x && iy === WAY.y && step === STEPS[0][23]) { c = EMPTY; break; } // room for the ghost, beside the one that waits
        if (!onWay && !(deepen === 1 && near < 2.6) && hash(whole, 5, 91) < 0.1) { c = seen > 0.6 ? EMPTY : blend(c, BG, seen); break; }
        c = blend(c, tone(tile, whole), seen);
        id = inner;
        if (!hot && seen > 0.3 && ((step.left && u * s < line_) || (step.right && (1 - u) * s < line_) || (step.up && v * s < line_) || (step.down && (1 - v) * s < line_))) { c = EMPTY; break; }
      }
      if (hot && c !== EMPTY) {
        // The one that waits: a step, then a diamond until it is answered, then done.
        const asks = ease(t, AT.diamond, AT.diamond + 0.7), turn = (Math.PI / 4) * asks * (1 - ease(hit, 0, 0.4)), p = u - 0.5, q = v - 0.5;
        const reach = mix(0.42, 0.355 * (1 + 0.04 * Math.sin(beat * 3.6)), asks * (1 - ease(hit, 0, 0.4))) * (hit > 0 ? 1 + 0.25 * Math.exp(-hit * 5) : 1);
        c = Math.max(Math.abs(p * Math.cos(turn) - q * Math.sin(turn)), Math.abs(p * Math.sin(turn) + q * Math.cos(turn))) < reach ? (hit > 0 ? WHITE : blend(OPEN, LIME, asks)) : EMPTY;
      } else if (c !== EMPTY && hit > 0 && deep > 0.9) {
        // Light runs out of it, from step to step.
        const k = hit - 0.12 * near;
        c = blend(c, WHITE, 0.95 * ease(k, 0, 0.15) * (1 - 0.75 * ease(k, 0.3, 0.9)));
      }
      if (c !== EMPTY && left < size * 1.6) c = blend(WHITE, c, ease(left, size * 0.4, size * 1.6));
      if (c === OPEN && z < 16 && t < AT.dive && hash(tile.part, 7, 91) < 0.09) c = LIME;
      set(c);
    }
  }

  // Colour comes from the answer: grains of it fly out, and fall into the ground where the flowers will stand. At the end what is left of it falls back.
  const grains = (n: number, from: number, spread: number, x0: (i: number) => number, y0: (i: number) => number, x1: (i: number) => number) => {
    for (let i = 0; i < n; i++) {
      const age = t - from - spread * hash(i, 0, 97), k = age / (0.9 + 0.7 * hash(i, 1, 97)), a = 6.28 * hash(i, 2, 97), out = D * (0.5 + 1.3 * hash(i, 3, 97)) * ease(k, 0, 0.6), half = Math.max(1, Math.round(2.2 * S));
      if (age < 0 || k > 1.05) continue;
      const x = Math.round(mix(x0(i) + out * Math.cos(a), x1(i), ease(k, 0.35, 1))), y = Math.round(mix(y0(i) + out * 0.7 * Math.sin(a), level(x) + 9, ease(k, 0.3, 1) ** 2));
      for (let v = -half; v <= half; v++) for (let u = -half; u <= half; u++) put(x + u, y + v, FACES[i % 3].ink, 8);
    }
  };
  grains(150, AT.yes + 0.05, 1.1, () => stands[0], () => stands[1], (i) => mid + (hash(i, 4, 97) - 0.5) * w * 0.85);

  // ---- The ghost ----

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
  if (t < AT.garden + 0.8) {
    // It is in the flower; it goes out and eats its way across, then down to the step that waits.
    const out = ease(t, AT.burst + 0.2, AT.grows), down = ease(t, AT.dive - 0.3, AT.diamond), on_ = ease(hit, 0.5, 1.6);
    const wide = mix(mix(mix(3.2, 5, ease(into, 0.35, 0.95)) * q, size, out), D * 0.62, down);
    const x = mix(mix(at[0], eats[0], out), stands[0] + D * 1.02 + w * 0.7 * on_, down), y = mix(mix(at[1], eats[1], out), stands[1], down) + lift;
    if (wide >= 9) ghost(x, y, wide, WHITE, chew && (t < AT.diamond ? t > AT.burst : hit > 0.3), t > AT.grows && t < AT.dive - 0.4 && !right);
  }
  const under = Math.ceil((stands[1] + D * 0.56) / 4) + 1, tall = rows > 40 ? 5 : 3, box = { x: Math.round(stands[0] / 2), y: under + 2 }, asked = t > AT.button && hit < 0.35;
  if (asked) {
    // The one button; and the person, who presses it.
    const wide = 11, on_ = hit > 0 || t < AT.button + 0.1;
    for (let y = box.y * 4; y < (box.y + tall) * 4; y++) for (let x = (box.x - wide) * 2; x < (box.x + wide) * 2; x++) {
      const edge = y < box.y * 4 + 3 || y >= (box.y + tall) * 4 - 3 || x < (box.x - wide) * 2 + 3 || x >= (box.x + wide) * 2 - 3;
      if (edge || on_) put(x, y, LIME, 9); else clear(x, y);
    }
  }
  if (t > AT.yes - 1 && hit < 0.6) {
    const k = ease(t, AT.yes - 0.8, AT.yes), r = Math.max(4, 7 * S) * ease(t, AT.yes - 1, AT.yes - 0.75) * (1 - ease(hit, 0.2, 0.6));
    const x = mix(stands[0] + w * 0.3, stands[0] + 14, k), y = mix(floor - 6, (box.y + tall / 2) * 4, k) - 8 * S * Math.sin(Math.PI * k);
    for (let v = Math.ceil(-r); v <= r; v++) for (let u = Math.ceil(-r); u <= r; u++) if (u * u + v * v <= r * r) put(Math.round(x) + u, Math.round(y) + v, WHITE, 12);
  }

  // ---- The flowers, and who is in them ----

  /** A face is a patchwork: each patch runs from its own colour toward a lighter one. */
  const patch = (c: number, x: number, y: number) => {
    let near = 9, one = 0, run = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const p = Math.floor(x * 5) + a, q = Math.floor(y * 5) + b, dx = x * 5 - p - hash(p, q, 100), dy = y * 5 - q - hash(p, q, 101), d = dx * dx + dy * dy;
      if (d < near) (near = d), (one = hash(p, q, 102)), (run = dx);
    }
    return blend(c, one < 0.3 ? BG : WHITE, clamp((one < 0.3 ? 0.22 : 0.5 * one) + 0.16 * run));
  };
  if (t > AT.garden && t < AT.back + 1.8) {
    const far = ease(t, AT.pulls, AT.pulls + 1.3), q1 = Math.min(w * 0.31 / 10, (floor - 12) / 18.6), g = mix(big, q1, far), apart = ease(t, AT.free, AT.free + 1), hides = ease(t, AT.shut, AT.shut + 0.8);
    FACES.forEach((f, n) => {
      const rise = ease(t, f.opens - 1.2, f.opens + 0.1), x = Math.round(mid + mix((n - views) * stride, (n - 1) * w * 0.325, far)), foot = root(x) + 2, open = ease(t, f.opens, f.opens + 0.8);
      if (x < -7 * g || x > w + 7 * g) return;
      const y = mix(foot + 7 * g, Math.min(floor, level(x)) - (6 + mix(3.4, f.stands, far)) * g, rise), petals = blend(BG, f.ink, 0.62), art_ = FLOWERS[f.kind];
      if (apart < 1 && rise > 0) {
        const s = g * mix(0.62, 1, open), top = mix(y + (open ? 5.6 * s : 3 * g), foot, apart);
        stalk(x, top, foot, Math.max(1, 0.7 * g), petals);
        if (rise > 0.6 && !apart) [1, -1].forEach((side, k) => { const ly = y + (7.9 + k * 1) * g; if (ly < foot - 6) leaf(x, ly, g * ease(rise, 0.6, 1), side, petals); });
        if (!open) art(art_.bud, x, y - 3 * g, g, petals, 7, 0, 6); else art(art_.bloom, x, y - 6 * s, s, petals, 7, 0, 12, apart, n);
        if (open && !apart) hole(x, y, 3.7 * s);
        if (t > f.opens + 0.9 && t < AT.free) labels.push({ x, y: y + 6.75 * g, text: f.title.slice(0, Math.floor((t - f.opens - 0.9) * 16)).padEnd(f.title.length) });
      }
      if (!open) return;
      // It grows in there, and turns into a ghost.
      const wide = Math.round(6.4 * g * mix(0.12, 1, ease(t, f.opens + 0.2, f.opens + 1.5)));
      if (hides < 1 && wide > 4) {
        const lines = fill(f.name, f.shape, wide), reach = (lines.length - 1) / 2;
        lines.forEach((cuts, i) => { for (let c = 0; c + 1 < cuts.length; c += 2) for (let u = Math.ceil(cuts[c]); u <= cuts[c + 1]; u++) if (hash(u, i - reach, 98) > hides) put(Math.round(x) + u, Math.round(y) + i - reach, patch(f.ink, u / wide, (i - reach) / wide), 8); });
      }
      if (hides <= 0) return;
      // It goes up to the goal, and through its part of it.
      const way = ways[n], p = clamp((t - AT.work) / (AT.white - 0.6 - AT.work)) * (way.length - 1), i = Math.floor(p), here = way[i], next = way[Math.min(way.length - 1, i + 1)];
      const flies = ease(t, AT.free, AT.work), leave = ease(t, AT.white + 0.1 + 0.15 * n, AT.back + 0.9 + 0.15 * n), works = Math.max(12, 3.3 * z1);
      const gx = heart[0] + mix(here[0], next[0], p - i) * z1, gy = heart[1] + mix(here[1], next[1], p - i) * z1;
      ghost(mix(mix(x, gx, flies), mid + (n - 1) * w * 0.3, leave), mix(mix(y, gy, flies), h + works, leave * leave), mix(5 * g, works, flies), f.ink, chew !== (n === 1) && t > AT.free, way[Math.min(way.length - 1, i + 3)][0] < way[Math.max(0, i - 3)][0], hides);
    });
  }

  // ---- The ground, and the colours that stir in it ----

  if (ground < none) {
    for (let x = 0; x < w; x++) {
      const top = level(x) + known.rough[(x + went) % w];
      for (let y = Math.max(12, Math.ceil(top)); y < h; y++) {
        if (known.soil[y * w + ((x + went) % w)] < clamp(0.55 + (y - top) / 14, 0, 0.97)) put(x, y, WHITE, 10); else clear(x, y);
      }
    }
    // Snakes: each follows its own way round, and its tail the way it came.
    const depth = h - floor, stirs = up > 0.02;
    if (stirs) SNAKES.forEach((c, n) => {
      const pace = 0.16 + 0.07 * hash(n, 0, 96), long = 26 + 12 * hash(n, 1, 96), thick = Math.max(1.4, 2.5 * S);
      for (let i = 0; i < long; i++) {
        const q = (t - i * 0.055) * pace * 2 + 6.28 * hash(n, 2, 96), x = mid + w * 0.52 * Math.sin(q * (0.8 + 0.5 * hash(n, 3, 96)) + n), y = level(x) + 7 * S + (depth - 12 * S) * (0.5 + 0.42 * Math.sin(q * 2.3 + n * 2.1) + 0.08 * Math.sin(q * 5));
        const r = thick * (1 - (i / long) ** 2) * (i === 0 ? 0.8 : 1);
        for (let v = Math.ceil(-r); v <= r; v++) for (let u = Math.ceil(-r * 1.3); u <= r * 1.3; u++) {
          const px = Math.round(x) + u, py = Math.round(y) + v;
          if ((u / 1.3) ** 2 + v * v <= r * r && px >= 0 && px < w && py > level(px) + 4 && py < h && on[py * w + px]) put(px, py, c, 11);
        }
      }
    });
  }

  // ---- To cells ----

  for (let row = 0, i = 0; row < rows; row++) for (let col = 0; col < cols; col++, i++) {
    if (!touched[i]) continue;
    cell(on, ink, layer, w, row, col, frame.chars, frame.inks, i);
    frame.grounds[i] = BG;
  }

  // The goal as it stands on their map today.
  const real = ease(t, AT.back + 1.1, AT.home - 0.6);
  if (real > 0) for (const [x, y, ch, c, g] of home.cells) {
    const col = Math.round(heart[0] / 2) + x, row = Math.round(heart[1] / 4) + y;
    if (row < 3 || row >= rows || col < 0 || col >= cols || (hash(x, y, 94) > real && (ch < 33 || ch > 0x24ff))) continue; // its name at once, the rest bit by bit
    const i = row * cols + col;
    (frame.chars[i] = ch), (frame.inks[i] = c), (frame.grounds[i] = g < 0 ? BG : g);
  }

  // ---- The words ----

  const write = (text: string, row: number, col: number, c: number) => {
    for (let i = 0; i < text.length; i++) {
      const j = row * cols + col + i;
      if (row < 3 || row >= rows || col + i < 0 || col + i >= cols) continue;
      (frame.chars[j] = text.charCodeAt(i)), (frame.inks[j] = c), (frame.grounds[j] = BG), (frame.bold[j] = 1);
    }
  };
  // Its ghost is the character itself until it is large enough to draw.
  if (t < 2.5 && mix(3.2, 5, ease(into, 0.35, 0.95)) * q < 9) write("\u15e3", clamp(Math.floor(at[1] / 4), 3, rows - 1), clamp(Math.floor(at[0] / 2), 0, cols - 1), WHITE);
  // Its name stays in its middle; a light runs along it as it is written.
  const from = mix(AT.grows, AT.dive - 0.4, 2.45 / ROWS), seen = deep < 0.25 && real === 0;
  if (t > from && seen && lift > -2) names.forEach((line, n) => {
    const col = Math.round((aim[0] - DEEP[0] * z) / 2 - line.length / 2), row = Math.ceil((aim[1] - DEEP[1] * z) / 4 - names.length / 2 - 0.5) + n;
    for (let i = 0; i < line.length; i++) {
      const age = t - from - (n * 10 + i) / 26;
      if (age > 0 && row >= 3 && row < rows && col + i >= 0 && col + i < cols) write(line[i], row, col + i, blend(BG, WHITE, 1 - ease(deep, 0.05, 0.22)));
    }
  });
  if (t > AT.asks && hit < 0) { const line = ASKS.slice(0, Math.floor((t - AT.asks) * 22)).padEnd(ASKS.length); write(` ${line} `, under, box.x - (ASKS.length >> 1) - 1, WHITE); }
  if (asked) for (let i = 0; i < 3; i++) { const j = (box.y + (tall >> 1)) * cols + box.x - 1 + i, on_ = hit > 0; if (t > AT.button + 0.1) (frame.chars[j] = YES.charCodeAt(i)), (frame.inks[j] = on_ ? BG : LIME), (frame.grounds[j] = on_ ? LIME : BG), (frame.bold[j] = 1); }
  for (const l of labels) write(` ${l.text} `, Math.floor(l.y / 4), Math.round(l.x / 2 - l.text.length / 2) - 1, WHITE);
  for (const [a, b, text] of SAYS) {
    const k = ease(t, a, a + FADE) * (1 - ease(t, b - FADE, b));
    if (k < 0.02) continue;
    const room = Math.min(cols - 6, 66), lines: string[] = [];
    if (text.length <= room) lines.push(text);
    else { // two lines of like length, or as many as it takes
      const most = Math.min(room, Math.ceil(text.length / Math.ceil(text.length / room)) + 6);
      for (const word of text.split(" ")) if (lines.length && lines[lines.length - 1].length + word.length < most) lines[lines.length - 1] += ` ${word}`; else lines.push(word);
    }
    const wide = Math.max(...lines.map((l) => l.length)) + 4, left = (cols - wide) >> 1, row = Math.min(rows - lines.length - 1, Math.round((ground / 4 + rows) / 2 - lines.length / 2 + 0.5)), open = ease(k, 0, 0.6);
    for (let y = -(rows > 40 ? 1 : 0); y < lines.length + (rows > 40 ? 1 : 0); y++) for (let x = Math.ceil(left + (wide * (1 - open)) / 2); x < left + (wide * (1 + open)) / 2; x++) write(" ", row + y, x, WHITE);
    if (k > 0.55) lines.forEach((l, y) => write(l, row + y, left + ((wide - l.length) >> 1), blend(BG, WHITE, ease(k, 0.55, 1))));
  }
  for (let i = 0; i < cols * 3; i++) (frame.chars[i] = 32), (frame.grounds[i] = BG);
  return frame;
}
