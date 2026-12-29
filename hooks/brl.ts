// @ts-nocheck: a copy, whole and unchanged below this line, from a release of the film (Headwaters-AI/videos); its own repo checks it
/*
 * The braille film (.brl): the one decoder, for this mod, the site's player and
 * 3rdI, which take a copy from a release of Headwaters-AI/origin-unknown.
 * A mod has no DOM, no Node and no DecompressionStream, so nothing here needs
 * any of them. The format is told in brl.py, its writer.
 */

export type Caption = [from: number, to: number, lines: string[]];
export type Label = [from: number, to: number, row: number, col: number, words: string, colour: number];
type Head = {
  cols: number;
  rows: number;
  fps: number;
  frames: number;
  palette: string[];
  /** The colour a dark film is drawn on. Without one it is light on black, or ink on paper. */
  ground?: string;
  captions: Caption[];
  labels: Label[];
  parts: number[];
};

/** One frame as characters: code points, and an index into the palette each. */
export type Cells = { chars: Uint16Array; inks: Uint8Array };

const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_X = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_X = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** A Huffman code as how many codes each length has, and its symbols in order. */
function codeOf(lengths: ArrayLike<number>) {
  const count = new Uint16Array(16);
  const at = new Uint16Array(16);
  const symbols = new Uint16Array(lengths.length);
  for (let i = 0; i < lengths.length; i++) count[lengths[i]]++;
  count[0] = 0;
  for (let i = 1; i < 16; i++) at[i] = at[i - 1] + count[i - 1];
  for (let i = 0; i < lengths.length; i++) if (lengths[i]) symbols[at[lengths[i]]++] = i;
  return { count, symbols };
}

/** Inflates the gzip member starting at `start` (RFC 1951 and 1952). */
export function gunzip(src: Uint8Array, start = 0): { data: Uint8Array; end: number } {
  if (src[start] !== 31 || src[start + 1] !== 139 || src[start + 3] !== 0) throw new Error("Not a .brl film");
  let pos = start + 10;
  let hold = 0;
  let held = 0;
  let out = new Uint8Array(1 << 18);
  let n = 0;
  const bits = (want: number) => {
    while (held < want) {
      if (pos >= src.length) throw new Error("The film is cut short");
      hold |= src[pos++] << held;
      held += 8;
    }
    const v = hold & ((1 << want) - 1);
    hold >>>= want;
    held -= want;
    return v;
  };
  const symbol = ({ count, symbols }: ReturnType<typeof codeOf>) => {
    let code = 0;
    let first = 0;
    let index = 0;
    for (let i = 1; i < 16; i++) {
      code |= bits(1);
      if (code - count[i] < first) return symbols[index + code - first];
      index += count[i];
      first = (first + count[i]) << 1;
      code <<= 1;
    }
    throw new Error("The film is damaged");
  };
  const room = (more: number) => {
    if (n + more <= out.length) return;
    const wider = new Uint8Array(Math.max(out.length * 2, n + more));
    wider.set(out);
    out = wider;
  };

  for (let last = 0; !last; ) {
    last = bits(1);
    const kind = bits(2);
    if (kind === 0) {
      hold = held = 0;
      const size = src[pos] | (src[pos + 1] << 8);
      room(size);
      out.set(src.subarray(pos + 4, pos + 4 + size), n);
      n += size;
      pos += 4 + size;
      continue;
    }
    let lengths: Uint8Array;
    let split = 288;
    if (kind === 1) {
      lengths = new Uint8Array(318).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280, 288).fill(5, 288);
    } else {
      split = bits(5) + 257;
      lengths = new Uint8Array(split + bits(5) + 1);
      const short = new Uint8Array(19);
      const shorts = bits(4) + 4;
      for (let i = 0; i < shorts; i++) short[ORDER[i]] = bits(3);
      const code = codeOf(short);
      for (let i = 0; i < lengths.length; ) {
        const s = symbol(code);
        if (s < 16) lengths[i++] = s;
        else {
          const value = s === 16 ? lengths[i - 1] : 0;
          for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k; k--) lengths[i++] = value;
        }
      }
    }
    const letters = codeOf(lengths.subarray(0, split));
    const distances = codeOf(lengths.subarray(split));
    for (let s = symbol(letters); s !== 256; s = symbol(letters)) {
      if (s < 256) {
        room(1);
        out[n++] = s;
        continue;
      }
      const size = LEN[s - 257] + bits(LEN_X[s - 257]);
      const d = symbol(distances);
      const back = DIST[d] + bits(DIST_X[d]);
      room(size);
      for (let k = 0; k < size; k++, n++) out[n] = out[n - back];
    }
  }
  return { data: out.subarray(0, n), end: pos + 8 };
}

/**
 * A film held in memory: any frame, the words on it, and what the caption says.
 * `me` is the viewer's own face, such as `@ada~me`, for a film that has a place for it.
 */
export function openFilm(file: Uint8Array, me = "~me") {
  const first = gunzip(file);
  const head = JSON.parse(new TextDecoder().decode(first.data)) as Head;
  const named = (words: string) => words.split("{me}").join(me);
  for (const caption of head.captions) caption[2] = caption[2].map(named);
  for (const label of head.labels) {
    const words = named(label[4]);
    label[3] -= Math.floor((words.length - label[4].length) / 2);
    label[4] = words;
  }
  const size = head.cols * head.rows;
  const starts = [first.end];
  for (const part of head.parts) starts.push(starts[starts.length - 1] + part);
  let second = -1;
  let frames = new Uint8Array(0);

  return {
    ...head,

    /** Decodes the second a frame is in, once, so playing costs one per second. */
    cells(frame: number): Cells {
      const wanted = Math.floor(frame / head.fps);
      if (wanted !== second) {
        frames = new Uint8Array(gunzip(file, starts[wanted]).data);
        for (let i = size * 2; i < frames.length; i++) frames[i] ^= frames[i - size * 2];
        second = wanted;
      }
      const at = (frame - wanted * head.fps) * size * 2;
      const chars = Uint16Array.from(frames.subarray(at, at + size), (dots) => 0x2800 + dots);
      const inks = frames.slice(at + size, at + size * 2);
      for (const [from, to, row, col, words, colour] of head.labels) {
        if (frame < from || frame >= to) continue;
        const padded = ` ${words} `;
        for (let i = 0; i < padded.length; i++) {
          const x = col - 1 + i;
          if (x < 0 || x >= head.cols) continue;
          chars[row * head.cols + x] = padded.charCodeAt(i);
          inks[row * head.cols + x] = colour;
        }
      }
      return { chars, inks };
    },

    /** The caption up at a frame, and its lines as typed so far at full width. */
    caption(frame: number): { lines: string[]; typed: string[] } | null {
      const up = head.captions.find(([from, to]) => from <= frame && frame < to);
      if (!up) return null;
      let left = Math.floor(((frame - up[0]) * 26) / head.fps);
      const typed = up[2].map((line) => {
        const said = line.slice(0, Math.max(0, left)).padEnd(line.length);
        left -= line.length;
        return said;
      });
      return { lines: up[2], typed };
    },
  };
}

/**
 * A palette colour as something to lay on any ground: which colour, and how
 * much of it covers. The palette is light on black. On paper the same strength
 * is ink instead: no hue is black, and a hue keeps its hue (`ink` in braille.py).
 */
export function pigment(colour: string, onPaper: boolean): { rgb: [number, number, number]; alpha: number } {
  const c = [0, 2, 4].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255);
  const alpha = Math.max(...c);
  const hue = c.map((v) => v / (alpha || 1));
  const low = Math.min(...hue);
  const chroma = Math.min(1, Math.max(0, (1 - low - 0.12) / 0.45)) * 0.97;
  const [r, g, b] = onPaper ? hue.map((v) => ((v - low) / (1 - low || 1)) * chroma) : hue;
  return { rgb: [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)], alpha };
}

export type Film = ReturnType<typeof openFilm>;
