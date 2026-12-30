// @ts-nocheck From Headwaters-AI/videos, videos/together/scene.ts, as it is there: change it there.
/**
 * The third I, third part: together. It plays over Home when LEARN MORE is pressed on AWAKEN ~ME, and stays on its last picture, with two buttons.
 *
 * Into the brown flower, which closes and glows, with ~me over it; the feeds rain on it, it opens, and the mask steps out. White
 * light falls on the mask: what passes its eyes goes on as one ordered path, into the ground, and what stirs there turns into
 * one great structure of thin lines. Six faces come out from behind it and go to a goal each; from further back there are goals everywhere, all
 * turning white at once. Then the mask alone, and the two of us.
 */
import { BG, blend, clamp, ease, hash, mix, type Frame } from "../grows/scene.ts";
import { FACE, MANY } from "../grows/shapes.ts";
import { lay, TILES, type Bed } from "../goals/scene.ts";
import { BEAK, FLOWERS, TOTEM } from "../goals/shapes.ts";
import { colour, EARNED, fill, GREEN, LILAC, LIME, OPEN, patch, patches, ROSE, SNAKES, stage, turned, VIOLET, WHITE, worn } from "../goals/stage.ts";
import { LOW, PAIR, TRIO } from "./shapes.ts";
import { SHELLS } from "./solids.ts";

export const FPS = 12;
/** When each part begins. */
export const AT = { zoom: 0.5, named: 2.4, feeds: 6.4, opens: 8, steps: 10.2, light: 13.6, path: 14.8, figures: 16, craft: 21.4, fan: 26.6, back: 28, white: 33.4, settle: 34.6, alone: 40, buttons: 41.6 };
export const END = 46; // it only breathes from here on, for as long as it is up

/** What Home shows: ~me's flower, those beside it, and the row they stand on, where something stands under them. */
export interface Home { flower: Bed; others: Bed[]; foot?: number }
/** Where the two buttons are, once they can be pressed: column, row, columns, rows. */
export interface Buttons { join: [number, number, number, number]; later: [number, number, number, number] }

const SAYS: [number, number, string][] = [
  [2.4, 6.4, "~me is my surrogate for you."],
  [6.8, 13.2, "I create and maintain it from your feeds, to better understand and work for you."],
  [13.7, 21, "I continuously learn from you and evolve through causal reasoning."],
  [21.6, 27.7, "We craft specialized intelligences for all your unique needs."],
  [28.3, 34.2, "All your goals, moving forward at once."],
  [34.8, 39.8, "You set the vision. I multiply your capabilities."],
  [40.3, 1e9, "Together, we go further."],
];
const JOIN = "JOIN", LATER = "LATER", WHY = ["Subscribe to Headwaters to", "unlock many more features."];
const CREAM = 0xf0dfd2, DARK = 0x6f5a50;
/** Those that come, their colour, and the place each goes to: across and down, from the mask. */
const FACES = [
  { name: "beak", shape: BEAK, ink: GREEN, to: [-1, -1] }, { name: "trio", shape: TRIO, ink: 0xd9a86c, to: [1, -1] }, { name: "many", shape: MANY, ink: ROSE, to: [-1, 0] },
  { name: "totem", shape: TOTEM, ink: VIOLET, to: [1, 0] }, { name: "pair", shape: PAIR, ink: 0xa9c48a, to: [-1, 1] }, { name: "low", shape: LOW, ink: LILAC, to: [1, 1] },
];
const EYES = (() => { // the holes in the mask, each its middle and how wide
  const box = (p: number[]) => { let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < p.length; i += 2) (a = Math.min(a, p[i])), (b = Math.max(b, p[i])), (c = Math.min(c, p[i + 1])), (d = Math.max(d, p[i + 1])); return { x: (a + b) / 2, y: (c + d) / 2, wide: b - a }; };
  return FACE.map(box).filter((b) => b.wide < 0.5).sort((a, b) => b.wide - a.wide).slice(0, 2).sort((a, b) => a.x - b.x);
})();

export function draw(now: number, cols: number, rows: number, home: Home): Frame & { buttons?: Buttons } {
  const t = Math.max(0, now), S = Math.min(Math.min(cols / 94, rows / 50) ** 0.85, Math.max(0.2, (rows * 4 * 0.87 - 32) / 124));
  const G = stage(now, t, cols, rows, S), { w, h, mid, on, frame, put, art, stalk, leaf, hole, ghost, write, chew } = G;

  // ---- Where things are ----

  const comes = ease(t, AT.zoom, 2.5), floor = h * 0.8, none = h + 9 * S, foot = (home.foot ?? rows) * 4;
  const deep = ease(t, AT.path, AT.figures + 1) * (1 - ease(t, AT.craft - 0.4, AT.craft + 1)); // the ground comes up, to show what is in it
  const ground = mix(mix(mix(none, foot < h ? foot - 1.5 * S : none, ease(t, 0, AT.zoom)), floor, comes), h * 0.6, deep);
  const level = (x: number) => ground + 13 * S * ((x + 0.5 - mid) / mid) ** 2;
  const root = (x: number) => Math.min(mix(foot, h, comes), level(clamp(x, 0, w)) + 6 * S);
  const air = floor - 12, eye = [mid, 12 + air * 0.5];

  // The clouds go as we come nearer.
  const thin = ease(t, 0.9, 2.8);
  if (thin > 0) for (let row = 3; row < rows; row++) for (let col = 0; col < cols; col++) {
    if (hash(col, row, 99) >= thin) continue;
    const i = row * cols + col;
    (frame.chars[i] = 32), (frame.grounds[i] = BG);
    for (let y = row * 4; y < row * 4 + 4; y++) (on[y * w + col * 2] = 0), (on[y * w + col * 2 + 1] = 0);
  }

  // ---- A face, turned about, tipped back ----

  const face = (name: string, shape: number[][], cx: number, cy: number, wide: number, c: (x: number, y: number) => number, spin = 1, tip = 1, there = 1, l = 8) => {
    wide = Math.round(wide);
    if (wide < 4) return;
    const lines = fill(name, shape, wide), reach = (lines.length - 1) / 2, thick = Math.max(1, wide * 0.02);
    for (let y = Math.ceil(-reach * tip); y <= reach * tip; y++) {
      const v = Math.round(y / tip), cuts = lines[v + reach];
      if (!cuts) continue;
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const a = cuts[i] * spin, b = cuts[i + 1] * spin, from = Math.min(a, b, (a + b) / 2 - thick), to = Math.max(a, b, (a + b) / 2 + thick);
        for (let x = Math.ceil(from); x <= to; x++) if (there >= 1 || hash(x, v, 98) < there) put(Math.round(cx) + x, Math.round(cy) + y, c(x / (Math.abs(spin) < 0.05 ? 1 : spin) / wide, v / wide), l);
      }
    }
  };

  // ---- Its flower ----

  const fx = home.flower.x * 2 + 1, into = comes, big = Math.min(air / 18.5, w / 13), q = big ** into, ax = mix(fx, mid, into);
  const headAt = root(ax) - (6 + 2.6 * into) * q;
  if (into < 1) for (const o of home.others) { const x = ax + (o.x * 2 + 1 - fx) * q; art(turned(o, FLOWERS[o.kind].bud), x, root(x) - 12 * q, q, o.ink, 5); }
  const rush = into > 0 && into < 1 ? Math.sin(Math.PI * into) : 0;
  if (rush > 0.05) for (let i = 0; i < 90; i++) {
    const a = 2 * Math.PI * hash(i, 0, 62), far = (hash(i, 1, 62) + into * 1.6) % 1, d = big * 4 + far * far * w * 0.7;
    for (let k = 0; k < 3 + 16 * far * rush; k++) put(Math.round(ax + (d + k) * Math.cos(a)), Math.round(headAt + (d + k) * Math.sin(a)), blend(BG, 0xa9c3ce, 0.35 + 0.6 * far * rush), 3);
  }
  const open = ease(t, AT.opens, AT.opens + 0.9), gone = ease(t, AT.steps, AT.steps + 1.3), glow = ease(t, AT.named, AT.named + 1) * (0.5 + 0.5 * Math.sin((t - AT.named) * 3.2 - 1.5));
  // The feeds: they come from everywhere, and what falls on it stays.
  const wet = ease(t, AT.feeds, AT.feeds + 0.6) * (1 - ease(t, AT.steps + 0.4, AT.steps + 1.6));
  if (wet > 0) for (let i = 0; i < 70 * Math.max(0.4, w / 188); i++) {
    const pace = (0.55 + 0.3 * hash(i, 0, 71)) * h, turn = (t * pace + hash(i, 1, 71) * h * 1.2) / (h * 1.2), k = turn % 1, near = i % 2 === 0;
    const x = Math.round(near ? mid + (hash(i, Math.floor(turn), 72) - 0.5) * 9 * big : hash(i, Math.floor(turn), 73) * w), y = 12 + k * h * 1.2, stop = near ? headAt + (Math.abs(x - mid) / big - 3) * 0.6 * big : level(x);
    if (hash(i, 2, 71) > wet || y > stop) continue;
    for (let v = 0; v < (near ? 11 : 8) * S; v++) for (let u = 0; u < (near ? 2 : 1); u++) put(x + u, Math.round(y - v), near ? WHITE : blend(BG, 0xa9c3ce, 0.65), 4);
  }
  if (t < AT.steps + 1.3) {
    const lit = blend(blend(home.flower.ink, CREAM, 0.7 * glow * (1 - open)), BG, gone), body = blend(home.flower.ink, BG, gone * 0.9);
    if (into > 0) {
      stalk(ax, headAt + 2.6 * q, root(ax), Math.max(1, 0.8 * q), body);
      if (into > 0.7 && !gone) [1, -1].forEach((side, k) => leaf(ax, headAt + (6.2 + k) * q, q * ease(into, 0.7, 1), side, body));
    }
    // On Home it is open, as what is in the box is; it closes as we come.
    const shut = ease(t, 0.6, 1.3), s = q * mix(1, mix(0.62, 0.95, open), into);
    if (shut < 1 && into < 0.4) art(turned(home.flower, FLOWERS[home.flower.kind].bloom), ax, headAt - 6 * q, q * (1 - 0.4 * shut), lit, 7);
    else if (!open) {
      art(turned(home.flower, FLOWERS[home.flower.kind].bud), ax, headAt - 3 * q, q, lit, 7, 0, 6);
      // it gives light
      for (let i = 0; i < 260 * glow; i++) { const a = 6.283 * hash(i, 0, 74), d = Math.min(1, 0.55 + Math.abs(a - 4.71)) * q * (4 + 4.5 * hash(i, 1, 74) ** 1.5); put(Math.round(ax + d * Math.cos(a)), Math.round(headAt + d * Math.sin(a)), blend(BG, CREAM, glow * clamp(1 - (d / q - 4) / 5)), 4); }
    } else { art(turned(home.flower, FLOWERS[home.flower.kind].bloom), ax, headAt - 6 * s, s, lit, 7, 0, 12, gone * 0.8); if (!gone) hole(ax, headAt, 3.8 * s); }
  }
  // ---- ~me ----

  const small = Math.min(air * 0.36, w * 0.25), large = Math.min(air * 0.72, w * 0.44), stepped = ease(t, AT.steps, AT.steps + 1.6), lying = ease(t, AT.light - 0.8, AT.light + 0.4) * (1 - ease(t, AT.craft - 0.5, AT.craft + 0.6));
  const shrinks = ease(t, AT.craft - 0.3, AT.craft + 0.9), alone = ease(t, AT.alone - 0.8, AT.alone + 0.8), pull = ease(t, AT.back, AT.back + 1.6) * (1 - ease(t, AT.settle, AT.settle + 1.8)), zoom = mix(1, 0.52, pull) * mix(1, 2.6, alone);
  const born = ease(t, AT.opens + 0.3, AT.opens + 1.8), breath = 1 + 0.012 * Math.sin(t * 1.7);
  const wide = mix(mix(mix(5.6 * big * mix(0.1, 1, born), large, stepped), small, shrinks) * mix(1, 0.52, pull), Math.min(air * 0.56, w * 0.4), alone) * breath;
  const mx = mid, my = mix(mix(mix(headAt, eye[1], stepped), 12 + air * 0.24, lying), 12 + air * 0.38, alone), tip = mix(1, 0.5, lying);
  // Each time the light has gone through it, it has earned more of its colours; what passes its eyes has the same ones.
  const lessons = [AT.light + 1, AT.light + 2.4, AT.light + 3.8, AT.light + 5.2], learnt = lessons.reduce((n, at) => n + ease(t, at, at + 0.5), 0);
  const earned = (learnt * EARNED.length) / lessons.length, at = patches(t, 0.02 * learnt);
  const shade = (x: number, y: number) => blend(worn(x, y, earned, at), DARK, 0.3 * lying * (1 - learnt / lessons.length));
  // ---- The goals, and who works on them ----

  const dy = air * 0.335, dx = Math.min(w * 0.345, dy * 1.9), across = Math.ceil(mid / (dx * 0.52)), tile = Math.max(1, Math.min(dx, dy) * 0.92 / (TILES * 2 + 1)) * 1.16, leaves = ease(t, AT.fan, AT.fan + 1.3);
  if (t > AT.craft) {
    const shown = ease(t, AT.fan + 0.3, AT.back + 0.4), far = 3;
    if (shown > 0 && alone < 1) for (let j = -far; j <= far; j++) for (let i = -across; i <= across; i++) {
      if (!i && !j) continue;
      const z = zoom, cx = mid + i * dx * z, cy = eye[1] + j * dy * z, size = tile * z, half = TILES * size, ring = Math.abs(i) <= 1 && Math.abs(j) <= 1;
      if (cx < -half || cx > w + half || cy < -half || cy > floor + half) continue;
      const id = i * 17 + j * 5, { tiles } = lay(1 + Math.floor(3 * hash(id, 0, 79)), 1 + Math.floor(2 * hash(id, 5, 79))), flip = hash(id, 1, 79) < 0.5 ? -1 : 1, up = hash(id, 2, 79) < 0.5 ? -1 : 1;
      const who = FACES[((i + 30) * 7 + j + 3) % 6], begins = (ring ? AT.fan + 1.6 : AT.back + 1) + 1.1 * hash(id, 3, 79), ends = AT.white - 0.9 * hash(id, 4, 79), ink = FACES.find((f) => f.to[0] === i && f.to[1] === j)?.ink ?? who.ink;
      const comesIn = ring ? shown : ease(t, AT.back, AT.back + 1.2);
      let gx = 0, gy = 0, best = -1;
      const tileOf = (x: number, y: number) => { // its arms are as long as its own number has them
        const o = Math.abs(x) <= TILES && Math.abs(y) <= TILES ? tiles[(y * up + TILES) * (TILES * 2 + 1) + x * flip + TILES] : null;
        return o && o !== "name" && o.out <= 2 + 8 * hash(id, o.arm, 82) ? o : null;
      };
      const at = clamp((t - begins) / (ends - begins));
      for (let y = Math.max(12, Math.ceil(cy - half)); y < Math.min(floor + 13 * S, cy + half); y++) for (let x = Math.max(0, Math.ceil(cx - half)); x < Math.min(w, cx + half); x++) {
        const tx = (x - cx) / size, ty = (y - cy) / size, ix = Math.round(tx), iy = Math.round(ty), one = tileOf(ix, iy);
        if (!one || hash(ix + id, iy, 80) > comesIn) continue;
        const turn = (one.arm + one.turn) / 8 * 0.94 + 0.03 * hash(ix, iy, 81), done = at - turn;
        if (done > 0 && turn > best) (best = turn), (gx = ix), (gy = iy);
        if (size > 1.6 && ((tx - ix > 0.5 - 1 / size && tileOf(ix + 1, iy)?.part !== one.part) || (ty - iy > 0.5 - 1 / size && tileOf(ix, iy + 1)?.part !== one.part))) continue;
        put(x, y, done > 0 ? blend(ink, WHITE, clamp(done / 0.12)) : hash(one.part + id, 7, 81) < 0.1 ? WHITE : OPEN, 5);
      }
      const wide_ = Math.max(8, Math.min(5 * size, dy * z * 0.4));
      if (at > 0 && at < 1 && best >= 0) ghost(cx + gx * size, cy + gy * size, wide_, ink, chew, flip < 0);
    }
    // The six: each comes out from behind it, stands about it, then goes to its goal as a ghost.
    FACES.forEach((f, n) => {
      const from = AT.craft + 0.5 + n * 0.62, out = ease(t, from, from + 0.9);
      if (out <= 0 || t > AT.fan + 1.7) return;
      const near = 0.9 + 0.1 * Math.sin(t * 1.3 + n), x = mid + f.to[0] * dx * out * near, y = eye[1] + f.to[1] * dy * out * near, size = Math.min(dx * 0.85, dy) * 0.82 * mix(0.3, 1, out);
      const spin = Math.cos(Math.PI * (1 - out)), hides = ease(leaves, 0.05, 0.5);
      if (hides < 1) face(f.name, f.shape, x, y, size, (u, v) => patch(f.ink, u, v), spin, 1, 1 - hides, 7);
      if (hides > 0) ghost(x, y, size * mix(0.8, 0.34, leaves), f.ink, chew && leaves > 0.4, false, hides);
    });
  }

  // ---- The light, and what it becomes ----

  const light = ease(t, AT.light, AT.light + 1) * (1 - ease(t, AT.craft - 1.2, AT.craft - 0.4));
  if (light > 0) {
    // White light, down behind it.
    const step = Math.max(4, Math.round(6 * S)), reach = wide * 0.5, foot_ = mix(-20, my - wide * 0.08, ease(t, AT.light, AT.light + 0.8));
    for (let n = 0, x = Math.ceil(mid - reach); x < mid + reach; x += step, n++) for (let y = 12; y < foot_; y++) {
      const beat = Math.sin(y / (9 * S) - t * 7 + n * 2.1);
      for (let u = 0; u < Math.max(1, Math.round(2 * S)); u++) if (hash(n, y, 77) < light) put(x + u, y, beat > -0.2 ? WHITE : 0x8c979c, 4);
    }
  }
  if (born > 0) {
    // it turns once as it steps out, thin as paper
    const spin = Math.cos(Math.PI * 2 * ease(t, AT.steps + 0.1, AT.steps + 2.1));
    face("me", FACE, mx, my, wide, shade, spin, tip, 1, 9);
  }
  if (light > 0) {
    // What passes its eyes: from each one, into one, and down into the ground.
    const runs = ease(t, AT.path, AT.path + 1.5), thick = Math.max(2.4, wide * 0.075), lanes = EARNED.map((_, n) => colour(n, earned));
    const meets = my + wide * 0.3, sinks = level(mid) + 5 * S, long = sinks - my;
    for (let e = 0; e < 2; e++) {
      const ex = mx + EYES[e].x * wide, ey = my + EYES[e].y * wide * tip;
      for (let y = Math.round(-wide * 0.03); y <= wide * 0.03; y++) for (let x = Math.round(-EYES[e].wide * wide * 0.42); x <= EYES[e].wide * wide * 0.42; x++) put(Math.round(ex) + x, Math.round(ey) + y, blend(DARK, WHITE, light), 10);
      for (let y = ey; y < my + long * runs; y++) {
        const k = ease(y, ey, meets), after = clamp((y - meets) / (sinks - meets)), x = mix(ex, mx, k) + w * 0.035 * Math.sin(after * Math.PI * 2) * after * (1 - after) * 4;
        for (let u = -thick - 2; u <= thick + 2; u++) {
          if (Math.abs(u) > thick) { if (y < level(mid) && k < 0.7) G.clear(Math.round(x + u), Math.round(y)); continue; }
          const lane = Math.min(lanes.length - 1, Math.floor(((u + thick) / (2 * thick)) * lanes.length)), pulse = 0.5 + 0.5 * Math.sin(y / (7 * S) - t * 6);
          if (hash(Math.round(u), Math.round(y), 78) < light) put(Math.round(x + u), Math.round(y), blend(lanes[lane], WHITE, 0.28 * pulse), 10);
        }
      }
    }
  }
  if (t > AT.steps + 1.4 && t < AT.light - 0.2) write(" ~me ", clamp(Math.round((my + wide * 0.56) / 4), 3, rows - 2), (cols >> 1) - 2, WHITE);

  // ---- The ground: what stirs in it finds its form ----

  const formed = ease(t, AT.figures, AT.figures + 3.4), words = mix(ground, floor, deep);
  if (ground < none) {
    // Set into the white is one great structure of thin lines, turning, more of it than the window shows. What is behind is only engraved.
    const crust = 9 * S, wideR = w * 0.55, tallR = Math.min(wideR, (h * 0.4 - crust) * 1.15), cy = ground + crust + tallR;
    const toward = (n: number, k: number, x: number, y: number): [number, number] => {
      const m = ease(formed, 0, 0.45), a = Math.PI * (1.05 + 0.9 * ((k * 0.5 + t * 0.06 + n / SNAKES.length) % 1)), far = n % 2 ? 0.95 : 0.7;
      return [mix(x, mid + wideR * far * Math.cos(a), m), mix(y, cy + tallR * far * Math.sin(a), m)];
    };
    G.soil(level, floor, 0, t, comes > 0.02 && formed < 0.6, formed > 0 ? toward : undefined, ease(formed, 0, 0.4));
    if (formed > 0.1) {
      const a0 = t * 0.11, tilt = 0.45 + 0.2 * Math.sin(t * 0.13), lines = new Map<number, number>(); // where they are, and their colour
      SHELLS.forEach(({ solid, way }, n) => {
        const at = solid.at.map(([x, y, z]) => { const a = a0 * way + n, u = x * Math.cos(a) + z * Math.sin(a), v = z * Math.cos(a) - x * Math.sin(a); return [mid + wideR * u, cy + tallR * (y * Math.cos(tilt) - v * Math.sin(tilt)), v * Math.cos(tilt) + y * Math.sin(tilt)]; });
        solid.lines.forEach(([i, j], e) => {
          const p = at[i], q = at[j], begins = 0.2 + 0.55 * hash(n, e, 88), to = ease(formed, begins, begins + 0.25), steps = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
          const runs = (t * 0.35 + 4 * hash(n, e, 89)) % 4; // now and then, light runs along it
          for (let k = 0; k <= steps * to; k++) {
            const c = k / steps, x = Math.round(mix(p[0], q[0], c)), y = Math.round(mix(p[1], q[1], c));
            if (x < 0 || x >= w || y >= h || y < level(x) + crust * 0.7) continue;
            if (mix(p[2], q[2], c) < -0.15) { G.clear(x, y); continue; }
            const lane = clamp(x / w) * (SNAKES.length - 1), ink = blend(SNAKES[Math.floor(lane)], SNAKES[Math.min(SNAKES.length - 1, Math.floor(lane) + 1)], lane % 1);
            lines.set(y * w + x, blend(ink, WHITE, 0.9 * Math.max(0, 1 - Math.abs(c - runs) * 6)));
          }
        });
      });
      // Its dark edge is the rest of the cells it goes through, which have one colour each: no more of the white is taken.
      for (const i of lines.keys()) {
        const x = i % w, y = (i - x) / w;
        for (let v = y & ~3; v < (y & ~3) + 4; v++) for (let u = x & ~1; u < (x & ~1) + 2; u++) G.clear(u, v);
      }
      for (const [i, c] of lines) put(i % w, Math.floor(i / w), c, 12);
    }
  }

  // ---- To cells, and the words ----

  G.cells();
  G.say(SAYS, t, words);
  // Its name, over the flower: typed, as all words are.
  const called = ease(t, AT.named, AT.named + 0.5) * (1 - ease(t, AT.opens - 0.4, AT.opens));
  if (called > 0) write("  ~me  ", Math.max(3, Math.floor((headAt - 3.6 * big) / 4) - 1), (cols >> 1) - 3, blend(BG, WHITE, called));
  let buttons: Buttons | undefined;
  const lit = ease(t, AT.buttons, AT.buttons + 0.6);
  if (lit > 0) {
    // two buttons the size of any other, and under them why
    const a = JOIN.length + 2, b = LATER.length + 2, gap = 2, left = (cols - a - b - gap) >> 1, row = Math.min(Math.floor(level(mid) / 4) - 5, Math.round((my + wide * 0.62) / 4) + 1);
    const line = (text: string, x: number, y: number, c: number, g: number, bold: number) => { for (let i = 0; i < text.length; i++) { const j = y * cols + x + i; (frame.chars[j] = text.charCodeAt(i)), (frame.inks[j] = blend(BG, c, lit)), (frame.grounds[j] = blend(BG, g, lit)), (frame.bold[j] = bold); } };
    line(` ${JOIN} `, left, row, 0xcbc8c7, 0x534c4c, 1);
    line(` ${LATER} `, left + a + gap, row, 0x82888a, 0x334248, 1);
    WHY.forEach((text, i) => line(text, (cols - text.length) >> 1, row + 2 + i, 0x60676a, BG, 0));
    if (lit === 1) buttons = { join: [left, row, a, 1], later: [left + a + gap, row, b, 1] };
  }
  G.top();
  return { ...frame, buttons };
}
