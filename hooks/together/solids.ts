// @ts-nocheck From Headwaters-AI/videos, videos/together/solids.ts, as it is there: change it there.
/** Solids drawn as lines: their corners, one unit from the middle at most, and which corners each line joins. */
export interface Solid { at: number[][]; lines: [number, number][] }

/** Lines between the corners that are nearest to each other. */
const near = (at: number[][], reach = 1.02): [number, number][] => {
  const far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i])), out: [number, number][] = [];
  let least = Infinity;
  at.forEach((a, i) => at.forEach((b, j) => { if (j > i) least = Math.min(least, far(a, b)); }));
  at.forEach((a, i) => at.forEach((b, j) => { if (j > i && far(a, b) < least * reach) out.push([i, j]); }));
  return out;
};
const unit = (at: number[][]) => { const most = Math.max(...at.map((a) => Math.hypot(...a))); return at.map((a) => a.map((v) => v / most)); };
const solid = (at: number[][], reach?: number): Solid => ({ at: unit(at), lines: near(at, reach) });
const smaller = (s: Solid, k: number): Solid => ({ at: s.at.map((a) => a.map((v) => v * k)), lines: s.lines });
/** Several in one. `tied` joins each corner of the first to the nearest ones of the second. */
const both = (a: Solid, b: Solid, tied = 0): Solid => {
  const n = a.at.length, lines: [number, number][] = [...a.lines, ...b.lines.map(([i, j]): [number, number] => [i + n, j + n])];
  if (tied) a.at.forEach((p, i) => b.at.map((q, j) => [Math.hypot(...p.map((v, d) => v - q[d])), j]).sort((x, y) => x[0] - y[0]).slice(0, tied).forEach(([, j]) => lines.push([i, j + n])));
  return { at: [...a.at, ...b.at], lines };
};

const G = (1 + Math.sqrt(5)) / 2, ONE = [-1, 1];
const turns = (at: number[][]) => at.flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]);
const octa = solid(turns(ONE.map((x) => [x, 0, 0])));
const icosa = solid(turns(ONE.flatMap((a) => ONE.map((b) => [0, a, b * G]))));
const dodeca = solid([...ONE.flatMap((x) => ONE.flatMap((y) => ONE.map((z) => [x, y, z]))), ...turns(ONE.flatMap((a) => ONE.map((b) => [0, a / G, b * G])))]);

/** One in the other: the outer two hold each other up, and the inner two turn on their own. */
export const SHELLS: { solid: Solid; way: number }[] = [{ solid: both(dodeca, smaller(icosa, 0.72), 1), way: 1 }, { solid: both(smaller(icosa, 0.42), smaller(octa, 0.2), 1), way: -1.7 }];
