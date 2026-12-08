// Self-check for the gallery table layout. Run: npx tsx scripts/check-layout.ts
import assert from 'node:assert/strict';
import { layoutTable } from '../src/tableLayout';

const photo = (i: number) => ({ id: String(i), imageUrl: '', width: i % 3 ? 1500 : 1000, height: i % 3 ? 1000 : 1500 });

for (const [W, H, mobile, avoid] of [
  [1920, 1005, false, { w: 480, h: 470 }],
  [390, 844, true, { w: 390, h: 260 }],
] as const) {
  for (const count of [1, 44, 200, 500]) {
    const spots = layoutTable(Array.from({ length: count }, (_, i) => photo(i)), W, H, avoid, mobile);
    assert.equal(spots.length, count);
    const centres = new Set(spots.map((s) => `${Math.round(s.x / 20)},${Math.round(s.y / 20)}`));
    assert.ok(centres.size >= count * 0.98, `${W}x${H} ${count}: prints piled on the same spot`);
    for (const s of spots) {
      assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y) && s.w > 0 && s.h > 0);
      // a print's centre never sits inside the title column
      assert.ok(!(s.x < avoid.w - s.w * 0.2 && s.y < avoid.h - s.h * 0.2), `${W}x${H} ${count}: print under title`);
    }
  }
}
console.log('layout ok');
