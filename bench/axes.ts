import { RBush3D } from '../src/index.js';

let seed = 1;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const points = Array.from({ length: 65536 }, () => {
  const x = random(), y = random(), z = random();
  return { minX: x, maxX: x, minY: y, maxY: y, minZ: z, maxZ: z };
});
const tree = new RBush3D().load(points);

for (const axis of ['X', 'Y', 'Z'] as const) {
  const slices = Array.from({ length: 100 }, (_, i) => ({
    minX: 0, minY: 0, minZ: 0, maxX: 1, maxY: 1, maxZ: 1,
    [`min${axis}`]: i / 100, [`max${axis}`]: (i + 1) / 100,
  }));
  const times = [];
  for (let round = 0; round < 8; round++) {
    let hits = 0;
    const start = performance.now();
    for (const query of slices) hits += tree.search(query).length;
    if (round) times.push(performance.now() - start);
    if (hits !== points.length) throw new Error(`Unexpected hit count on ${axis}: ${hits}`);
  }
  const median = times.sort((a, b) => a - b)[3];
  console.log(`${axis} axis, 100 slices, median of 7 runs: ${median.toFixed(2)} ms`);
}
