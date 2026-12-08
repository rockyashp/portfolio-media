import { PhotoItem } from './types';

// Small seeded PRNG so the table looks the same on every visit.
function prng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const aspectOf = (p: PhotoItem) => (p.width && p.height ? p.width / p.height : 1.4);

export type Spot = { x: number; y: number; w: number; h: number; rot: number; sway: number };

// Offset-row grid around a focus point; nearest cells fill first. The grid grows until every photo has a cell.
export function layoutTable(items: PhotoItem[], W: number, H: number, avoid: { w: number; h: number }, mobile: boolean): Spot[] {
  const unit = mobile ? clamp(W * 0.34, 100, 150) : clamp(W * 0.088, 120, 190);
  const gapX = unit * 1.08, gapY = unit * 1.12;
  const fx = mobile ? W * 0.5 : W * 0.6, fy = mobile ? H * 0.62 : H * 0.46;
  const noise = prng(7);
  let cells: { x: number; y: number; d: number }[] = [];
  for (let reach = 1; reach < 12 && cells.length < items.length; reach += 0.5) {
    cells = [];
    const halfCols = Math.ceil((W * 0.8 * reach) / gapX), halfRows = Math.ceil((H * 0.75 * reach) / gapY);
    for (let row = -halfRows; row <= halfRows; row++)
      for (let col = -halfCols; col <= halfCols; col++) {
        const x = fx + col * gapX + (row & 1 ? gapX / 2 : 0);
        const y = fy + row * gapY;
        if (x - gapX * 0.4 < avoid.w && y - gapY * 0.4 < avoid.h) continue; // keep the title column clear
        cells.push({ x, y, d: Math.hypot((x - fx) / W, (y - fy) / H) + noise() * 0.07 });
      }
  }
  cells.sort((a, b) => a.d - b.d);
  const rnd = prng(42);
  return items.map((p, i) => {
    const c = cells[i];
    const a = aspectOf(p);
    const w = unit * (a < 1 ? 0.74 : 1) * (0.88 + rnd() * 0.26);
    return {
      x: c.x + (rnd() - 0.5) * gapX * 0.22,
      y: c.y + (rnd() - 0.5) * gapY * 0.2,
      w,
      h: w / a,
      rot: (rnd() - 0.5) * 10,
      sway: 0.6 + rnd() * 0.8,
    };
  });
}

