import { RBush3D, BBox, Node } from './index.js';
import assert from 'node:assert/strict';
import t from 'tape';
import { Test } from 'tape';

const sortedEqual = (t: Test, a: any, b: any, compare?: (a: any, b: any) => number) => {
  compare = compare || defaultCompare;
  t.same(a.slice().sort(compare), b.slice().sort(compare));
};

const defaultCompare = (a: any, b: any) => {
  return (a.minX - b.minX) || (a.minY - b.minY) || (a.minZ - b.minZ) ||
    (a.maxX - b.maxX) || (a.maxY - b.maxY) || (a.maxZ - b.maxZ);
};

const someData = (n: number) => {
  const data: BBox[] = [];

  for (let i = 0; i < n; i++) {
    data.push({ minX: i, minY: i, minZ: 0, maxX: i, maxY: i, maxZ: 0 });
  }
  return data;
};

const arrToBBox = (arr: number[]) => {
  return {
    minX: arr[0],
    minY: arr[1],
    minZ: arr[2],
    maxX: arr[3],
    maxY: arr[4],
    maxZ: arr[5],
  } as BBox;
};

const data = [
  [0, 0, 0, 0, 0, 0], [10, 10, 10, 10, 10, 10], [20, 20, 20, 20, 20, 20], [25, 0, 0, 25, 0, 0],
  [35, 10, 5, 35, 10, 5], [45, 20, 10, 45, 20, 10], [0, 25, 50, 0, 25, 50], [10, 35, 60, 10, 35, 60],
  [20, 45, 30, 20, 45, 30], [25, 25, 25, 25, 25, 25], [35, 35, 35, 35, 35, 35], [45, 45, 45, 45, 45, 45],
  [50, 0, 25, 50, 0, 25], [60, 10, 30, 60, 10, 30], [70, 20, 30, 70, 20, 30],[75, 0, 10, 75, 0, 10],
  [85, 10, 60, 85, 10, 60], [95, 20, 0, 95, 20, 0], [50, 25, 20, 50, 25, 20], [60, 35, 50, 60, 35, 50],
  [70, 45, 70, 70, 45, 70], [75, 25, 45, 75, 25, 45], [85, 35, 15, 85, 35, 15], [95, 45, 5, 95, 45, 5],
  [0, 50, 0, 0, 50, 0], [10, 60, 80, 10, 60, 80], [20, 70, 40, 20, 70, 40], [25, 50, 20, 25, 50, 20],
  [35, 60, 55, 35, 60, 55], [45, 70, 35, 45, 70, 35], [0, 75, 30, 0, 75, 30], [10, 85, 50, 10, 85, 50],
  [20, 95, 25, 20, 95, 25], [25, 75, 45, 25, 75, 45], [35, 85, 50, 35, 85, 50], [45, 95, 15, 45, 95, 15],
  [50, 50, 50, 50, 50, 50], [60, 60, 60, 60, 60, 60], [70, 70, 70, 70, 70, 70], [75, 50, 30, 75, 50, 30],
  [85, 60, 30, 85, 60, 30], [95, 70, 45, 95, 70, 45], [50, 75, 20, 50, 75, 20], [60, 85, 65, 60, 85, 65],
  [70, 95, 85, 70, 95, 85], [75, 75, 75, 75, 75, 75], [85, 85, 85, 85, 85, 85], [95, 95, 95, 95, 95, 95],
].map(arrToBBox);

// Cross each candidate entry face and check the two remaining coordinates.
const bfRaycast = (data: BBox[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) => {
  const result = { dist: Infinity, node: undefined as BBox | undefined };
  if (!dx && !dy && !dz) return result;
  for (const box of data) {
    const insideX = ox >= box.minX && ox <= box.maxX;
    const insideY = oy >= box.minY && oy <= box.maxY;
    const insideZ = oz >= box.minZ && oz <= box.maxZ;
    if (insideX && insideY && insideZ) return { dist: 0, node: box };

    const tx = ((dx > 0 ? box.minX : box.maxX) - ox) / dx;
    const ty = ((dy > 0 ? box.minY : box.maxY) - oy) / dy;
    const tz = ((dz > 0 ? box.minZ : box.maxZ) - oz) / dz;
    if (dx && tx >= 0 && tx < result.dist &&
      oy + tx * dy >= box.minY && oy + tx * dy <= box.maxY &&
      oz + tx * dz >= box.minZ && oz + tx * dz <= box.maxZ) {
      result.dist = tx;
      result.node = box;
    }
    if (dy && ty >= 0 && ty < result.dist &&
      ox + ty * dx >= box.minX && ox + ty * dx <= box.maxX &&
      oz + ty * dz >= box.minZ && oz + ty * dz <= box.maxZ) {
      result.dist = ty;
      result.node = box;
    }
    if (dz && tz >= 0 && tz < result.dist &&
      ox + tz * dx >= box.minX && ox + tz * dx <= box.maxX &&
      oy + tz * dy >= box.minY && oy + tz * dy <= box.maxY) {
      result.dist = tz;
      result.node = box;
    }
  }
  return result;
};

const overlaps = (a: BBox, b: BBox) => !(a.minX > b.maxX || a.maxX < b.minX ||
  a.minY > b.maxY || a.maxY < b.minY || a.minZ > b.maxZ || a.maxZ < b.minZ);

const bfSearch = (bbox: BBox, data: BBox[]) => data.filter(node => overlaps(bbox, node));
const bfCollides = (bbox: BBox, data: BBox[]) => data.some(node => overlaps(bbox, node));

let seed = 42;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

const randBox = (size: number) => {
  const x = random() * (2 - size) - 1,
    y = random() * (2 - size) - 1,
    z = random() * (2 - size) - 1;
  return {
    minX: x,
    minY: y,
    minZ: z,
    maxX: x + size * random(),
    maxY: y + size * random(),
    maxZ: z + size * random(),
  };
};

const randBoxes = (n: number, size: number) => {
  const result = Array(n);
  for (let i = 0; i < n; i++) {
    result[i] = randBox(size);
  }
  return result;
};

const emptyData = [
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
  [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity],
].map(arrToBBox);

t('constructor uses 16 max entries by default', t => {
  const tree = RBush3D.alloc().load(someData(16));
  t.equal(tree.toJSON().height, 1);

  const tree2 = RBush3D.alloc().load(someData(17));
  t.equal(tree2.toJSON().height, 2);
  RBush3D.free(tree);
  RBush3D.free(tree2);
  t.end();
});


t('#load bulk-loads the given data given max node entries and forms a proper search tree', t => {

  const tree = new RBush3D(8).load(data);
  sortedEqual(t, tree.all(), data);

  t.end();
});

t('#load uses standard insertion when given a low number of items', t => {

  const tree = new RBush3D(16)
    .load(data)
    .load(data.slice(0, 6));

  const tree2 = new RBush3D(16)
    .load(data)
    .insert(data[0])
    .insert(data[1])
    .insert(data[2])
    .insert(data[3])
    .insert(data[4])
    .insert(data[5]);

  t.same(tree.toJSON(), tree2.toJSON());
  t.end();
});

t('#load does nothing if loading empty data', t => {
  const tree = RBush3D.alloc().load([]);
  const tree2 = RBush3D.alloc();
  t.same(tree.toJSON(), tree2.toJSON());
  RBush3D.free(tree);
  RBush3D.free(tree2);
  t.end();
});

t('#load handles the insertion of maxEntries + 2 empty bboxes', t => {
  const tree = new RBush3D(8)
    .load(emptyData);

  t.equal(tree.toJSON().height, 2);
  sortedEqual(t, tree.all(), emptyData);

  t.end();
});

t('#insert handles the insertion of maxEntries + 2 empty bboxes', t => {
  const tree = new RBush3D(8);

  emptyData.forEach(function (datum) {
    tree.insert(datum);
  });

  t.equal(tree.toJSON().height, 2);
  sortedEqual(t, tree.all(), emptyData);

  t.end();
});

t('#load properly splits tree root when merging trees of the same height', t => {
  const tree = new RBush3D(8)
    .load(data)
    .load(data);

  t.equal(tree.toJSON().height, 3);
  sortedEqual(t, tree.all(), data.concat(data));

  t.end();
});

t('#load properly merges data of smaller or bigger tree heights', t => {
  const smaller = someData(5);

  const tree1 = new RBush3D(8)
    .load(data)
    .load(smaller);

  const tree2 = new RBush3D(8)
    .load(smaller)
    .load(data);

  t.equal(tree1.toJSON().height, tree2.toJSON().height);

  sortedEqual(t, tree1.all(), data.concat(smaller));
  sortedEqual(t, tree2.all(), data.concat(smaller));

  t.end();
});

t('#search finds matching points in the tree given a bbox', t => {

  const tree = new RBush3D(8).load(data);
  const bbox = arrToBBox([40, 20, 90, 80, 70, 90]);
  const result = tree.search(bbox);
  const expectedResult = bfSearch(bbox, data);
  sortedEqual(t, result, expectedResult);
  t.end();
});

t('#collides returns true when search finds matching points', t => {

  const tree = new RBush3D(8).load(data);
  const result = tree.collides(arrToBBox([40, 20, 10, 80, 70, 90]));

  t.same(result, true);

  t.end();
});

t('#search returns an empty array if nothing found', t => {
  const result = new RBush3D(8).load(data).search(arrToBBox([200, 200, 200, 210, 210, 210]));

  t.same(result, []);
  t.end();
});

t('#collides returns false if nothing found', t => {
  const tree = new RBush3D(8).load(data);
  const result = tree.collides(arrToBBox([200, 200, 200, 210, 210, 210]));
  const result2 = tree.collides(arrToBBox([2, 2, 2, 3, 3, 3]));

  t.same(result, false);
  t.same(result2, false);
  t.end();
});

t('#all returns all points in the tree', t => {

  const tree = new RBush3D(8).load(data);
  const result = tree.all();

  sortedEqual(t, result, data);
  sortedEqual(t, tree.search(arrToBBox([0, 0, 0, 100, 100, 100])), data);

  t.end();
});

t('#toJSON & #fromJSON exports and imports search tree in JSON format', t => {

  const tree = new RBush3D(8).load(data);
  const tree2 = new RBush3D(8).fromJSON(tree.toJSON());

  sortedEqual(t, tree.all(), tree2.all());
  t.end();
});

t('#insert adds an item to an existing tree correctly', t => {
  const items = [
    [0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1],
    [2, 2, 2, 2, 2, 2],
    [3, 3, 3, 3, 3, 3],
    [4, 4, 4, 4, 4, 4],
    [5, 5, 5, 5, 5, 5],
    [1, 1, 2, 2, 3, 3],
    [2, 2, 3, 3, 4, 4],
    [3, 3, 4, 4, 5, 5],
  ].map(arrToBBox);

  const tree = new RBush3D(8).load(items.slice(0, 7));

  tree.insert(items[7]);
  t.equal(tree.toJSON().height, 1);
  sortedEqual(t, tree.all(), items.slice(0, 8));

  tree.insert(items[8]);
  t.equal(tree.toJSON().height, 2);
  sortedEqual(t, tree.all(), items);

  t.end();
});

t('#insert does nothing if given undefined', t => {
  const tree = RBush3D.alloc().load(data);
  const tree2 = RBush3D.alloc().load(data).insert();
  t.same(tree, tree2);
  RBush3D.free(tree);
  RBush3D.free(tree2);
  t.end();
});

t('#insert forms a valid tree if items are inserted one by one', t => {
  const tree = new RBush3D(8);

  for (let i = 0; i < data.length; i++) {
    tree.insert(data[i]);
  }

  const tree2 = new RBush3D(8).load(data);

  t.ok(tree.toJSON().height - tree2.toJSON().height <= 1);

  sortedEqual(t, tree.all(), tree2.all());
  t.end();
});

t('#remove removes items correctly', t => {
  const tree = new RBush3D(8).load(data);

  const len = data.length;

  tree.remove(data[0]);
  tree.remove(data[1]);
  tree.remove(data[2]);

  tree.remove(data[len - 1]);
  tree.remove(data[len - 2]);
  tree.remove(data[len - 3]);

  sortedEqual(t,
    data.slice(3, len - 3),
    tree.all());
  t.end();
});

t('#remove does nothing if nothing found', t => {
  const tree = RBush3D.alloc().load(data);
  const tree2 = RBush3D.alloc().load(data).remove(arrToBBox([13, 13, 13, 13, 13, 13]));
  t.same(tree, tree2);
  t.end();
});

t('#remove does nothing if given undefined', t => {
  const tree = RBush3D.alloc().load(data);
  const tree2 = RBush3D.alloc().load(data).remove();
  t.same(tree, tree2);
  t.end();
});
t('#remove brings the tree to a clear state when removing everything one by one', t => {
  const tree = new RBush3D(8).load(data).load(data);

  for (let i = 0; i < data.length; i++) {
    tree.remove(data[i]);
    tree.remove(data[i]);
  }

  t.same(tree.toJSON(), new RBush3D(8).toJSON());
  t.end();
});


t('#remove accepts an equals function', t => {
  const tree = new RBush3D(8).load(data as BBox[]);
  const item: BBox = { minX: 20, minY: 70, minZ: 90, maxX: 20, maxY: 70, maxZ: 90, foo: 'bar' };
  tree.insert(item);
  tree.remove(JSON.parse(JSON.stringify(item)), (a, b) => a.foo === b.foo);

  sortedEqual(t, tree.all(), data);
  t.end();
});

t('#clear should clear all the data in the tree', t => {
  t.same(
    new RBush3D(8).load(data).clear().toJSON(),
    new RBush3D(8).toJSON());
  t.end();
});

t('should have chainable API', t => {
  t.doesNotThrow(function () {
    RBush3D.free(RBush3D.alloc()
      .load(data)
      .insert(data[0])
      .remove(data[0]));
  });
  t.end();
});

t('compare #bulk-load and #insert with random data', t => {
  const BOXEX_NUMBER = 10000, BOX_SIZE = 100000;
  const randomBoxes = randBoxes(BOXEX_NUMBER, BOX_SIZE);
  const tree = new RBush3D(8).load(randomBoxes);
  const tree2 = new RBush3D(8);

  randomBoxes.forEach(function (bbox) {
    tree2.insert(bbox);
  });
  sortedEqual(t, tree.all(), randomBoxes);
  sortedEqual(t, tree2.all(), randomBoxes);
  t.end();
});

t('#search with random data', t => {
  const POINT_SIZE = 10000, BOX_SIZE = 10000;
  const POINTS_NUMBER = 10000, BOXEX_NUMBER = 100;

  const randomPoints = randBoxes(POINTS_NUMBER, POINT_SIZE);
  const randomBoxes = randBoxes(BOXEX_NUMBER, BOX_SIZE);
  const tree = new RBush3D(8).load(randomPoints);

  randomBoxes.forEach(function (bbox) {
    const result = tree.search(bbox);
    const expectedResult = bfSearch(bbox, randomPoints);
    sortedEqual(t, result, expectedResult);
  });
  t.end();
});

t('#collides with random data', t => {
  const POINT_SIZE = 100000, BOX_SIZE = 1000;
  const POINTS_NUMBER = 100000, BOXEX_NUMBER = 10000;

  const randomPoints = randBoxes(POINTS_NUMBER, POINT_SIZE);
  const randomBoxes = randBoxes(BOXEX_NUMBER, BOX_SIZE);
  const tree = new RBush3D(8).load(randomPoints);

  randomBoxes.forEach(function (bbox) {
    const result = tree.collides(bbox);
    const expectedResult = bfCollides(bbox, randomPoints);
    t.same(result, expectedResult);
  });
  t.end();
});

t('#raycast with one bbox', t => {
  const tree = RBush3D.alloc();
  tree.insert({
    minX: 1,
    minY: 1,
    minZ: 1,
    maxX: 100,
    maxY: 100,
    maxZ: 100,
  });
  t.equal(tree.raycast(0, 0, 0, 1, 0, 0).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 0, 1, 0).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 0, 0, 1).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 1, 1, 0).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 0, 1, 1).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 1, 0, 1).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, -1, 0, 0).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 0, -1, 0).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 0, 0, -1).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, -1, -1, 0).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, 0, -1, -1).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, -1, 0, -1).dist, Infinity);
  t.equal(tree.raycast(0, 0, 0, -1, -1, -1).dist, Infinity);
  t.equal(tree.raycast(50, 50, 50, 0, 0, 0).dist, Infinity);
  t.true(tree.raycast(0, 0, 0, 1, 1, 1).dist < Infinity);
  t.true(tree.raycast(20, 20, 20, 1, 1, 1).dist < Infinity);
  t.true(tree.raycast(50, 50, 0, 0, 0, 1).dist < Infinity);
  RBush3D.free(tree);
  t.end();
});

t('#raycast with finite length', t => {
  const tree = RBush3D.alloc();
  tree.insert({
    minX: 100,
    minY: 100,
    minZ: 100,
    maxX: 200,
    maxY: 200,
    maxZ: 200,
  });
  t.equal(tree.raycast(0, 0, 0, 1, 1, 1, 99).dist, Infinity);
  t.true(tree.raycast(0, 0, 0, 1, 1, 1, 101).dist < Infinity);
  t.equal(tree.raycast(150, 150, 50, 0, 0, 1, 49).dist, Infinity);
  t.true(tree.raycast(150, 150, 50, 0, 0, 1, 51).dist < Infinity);
  RBush3D.free(tree);
  t.end();
});

t('#raycast with random bboxes', t => {
  const randomBoxes = randBoxes(2000, 200);
  const randomRays = randBoxes(2000, 2000);
  const tree = new RBush3D(8).load(randomBoxes);
  const data = tree.all();
  randomRays.forEach(function (ray) {
    const a = bfRaycast(data, ray.minX, ray.minY, ray.minZ, ray.maxX, ray.maxY, ray.maxZ);
    const b = tree.raycast(ray.minX, ray.minY, ray.minZ, ray.maxX, ray.maxY, ray.maxZ);
    t.ok(a.dist === b.dist || Math.abs(a.dist - b.dist) <= Number.EPSILON * a.dist && Number.isFinite(a.dist));
    if (a.dist === 0) t.ok(b.node && overlaps(b.node, arrToBBox([ray.minX, ray.minY, ray.minZ, ray.minX, ray.minY, ray.minZ])));
    else t.equal(b.node, a.node);
  });
  t.end();
});

t('#load partitions a 4x4x4 grid into eight 2x2x2 octants', t => {
  const points = [];
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      for (let z = 0; z < 4; z++) points.push(arrToBBox([x, y, z, x, y, z]));
    }
  }
  const tree = new RBush3D(8).load(points);
  t.equal(tree.data.children.length, 8);
  for (const child of tree.data.children) {
    t.same([child.maxX - child.minX, child.maxY - child.minY, child.maxZ - child.minZ], [1, 1, 1]);
    t.equal(tree.search(child).length, 8);
  }
  t.end();
});

t('#raycast includes parallel faces, edges and corners on all axes', t => {
  const box = arrToBBox([0, 0, 0, 1, 1, 1]);
  const tree = new RBush3D().insert(box);
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      const direction: [number, number, number] = [0, -0, 0];
      direction[axis] = sign;
      for (const u of [-0.01, 0, 0.5, 1, 1.01]) {
        for (const v of [0, 0.5, 1]) {
          const origin: [number, number, number] = [0, 0, 0];
          origin[axis] = sign > 0 ? -1 : 2;
          origin[(axis + 1) % 3] = u;
          origin[(axis + 2) % 3] = v;
          const hit = u >= 0 && u <= 1;
          const result = tree.raycast(...origin, ...direction);
          t.equal(result.dist, hit ? 1 : Infinity);
          t.equal(result.node, hit ? box : undefined);
          t.equal(tree.raycast(...origin, ...direction, 1).dist, Infinity);
          origin[axis] = sign > 0 ? 1 : 0;
          t.equal(tree.raycast(...origin, ...direction).dist, hit ? 0 : Infinity);
        }
      }
    }
  }
  t.equal(tree.raycast(0.5, 0.5, 0.5, 0, -0, 0).dist, Infinity);
  t.equal(tree.raycast(-1, 1, 0, 1, -1, 0).dist, 1);
  const point = arrToBBox([1, 1, 1, 1, 1, 1]);
  t.equal(tree.clear().insert(point).raycastInv(1, 1, 2, Infinity, -Infinity, -1).node, point);
  t.end();
});

t('#clear and #free release items after bulk loading and raycasting', async t => {
  function populate() {
    const items = someData(10000);
    const tree = new RBush3D().load(items);
    tree.raycast(0, 0, 0, 1, 1, 0);
    tree.clear();
    const reused = RBush3D.alloc().load(items);
    RBush3D.free(reused);
    return { tree, refs: items.map(item => new WeakRef(item)) };
  }
  const { tree, refs } = populate();
  await new Promise(resolve => setImmediate(resolve));
  global.gc!();
  t.equal(refs.filter(ref => ref.deref()).length, 0);
  t.same(tree.all(), []);
});

t('exports and imports own their structure but preserve item identity', t => {
  for (const count of [1, 8, 9, 512]) {
    const items = someData(count);
    const original = new RBush3D(8).load(items);
    const snapshot = original.toJSON();
    const first = new RBush3D(8).fromJSON(snapshot);
    const second = new RBush3D(8).load(data).fromJSON(snapshot);
    original.remove(items[0]).clear();
    t.equal(first.search(items[0])[0], items[0]);
    first.remove(items[0]).insert(data[1]);
    t.equal(second.search(items[0])[0], items[0]);
    sortedEqual(t, second.all(), items);
    second.clear();
    sortedEqual(t, new RBush3D(8).fromJSON(snapshot).all(), items);
    sortedEqual(t, first.all(), [...items.slice(1), data[1]]);
  }
  t.end();
});

t('serialized empty and populated trees support subsequent updates', t => {
  for (const items of [[], data]) {
    const tree = new RBush3D(8).load(items);
    const restored = new RBush3D(8).fromJSON(JSON.parse(JSON.stringify(tree)));
    t.same(restored.data, tree.data);
    const extra = arrToBBox([-5, -5, -5, -1, -1, -1]);
    restored.insert(extra);
    t.equal(restored.search(extra)[0], extra);
    sortedEqual(t, restored.remove(extra).all(), items);
  }
  t.end();
});

t('#raycast prunes distant branches and returns the closest item in either direction', t => {
  const items = Array.from({ length: 512 }, (_, i) => arrToBBox([i, 0, 0, i + 0.5, 1, 1]));
  const tree = new RBush3D(8).load(items);
  let reads = 0;
  for (const child of tree.data.children) {
    const x = child.minX;
    Object.defineProperty(child, 'minX', { get() { reads++; return x; } });
  }
  t.equal(tree.raycast(-1, 0.5, 0.5, 1, 0, 0, 1).dist, Infinity);
  t.equal(reads, 0, 'a root beyond the length limit skips all children');
  t.equal(tree.raycast(-1, 0.5, 0.5, 1, 0, 0, 1.01).node, items[0]);
  t.equal(tree.raycast(513, 0.5, 0.5, -1, 0, 0).node, items[511]);
  t.equal(tree.raycast(256.25, 0.5, 0.5, -1, 0, 0).dist, 0);
  t.equal(tree.raycast(256.75, 0.5, 0.5, 1, 0, 0, 0.25).node, undefined);
  t.equal(tree.raycast(256.75, 0.5, 0.5, 1, 0, 0).node, items[257]);
  t.end();
});

t('#insert breaks enlargement ties using only the current best candidates', t => {
  const items = [[10, 11], [0, 8], [2, 6]].map(([lo, hi]) => arrToBBox([lo, 0, 0, hi, 1, 1]));
  const children = items.map(item => new RBush3D().insert(item).data);
  const tree = new RBush3D().fromJSON({
    ...arrToBBox([0, 0, 0, 11, 1, 1]), children, leaf: false, height: 2,
  });
  const item = arrToBBox([3, 0, 0, 4, 1, 1]);
  tree.insert(item);
  t.same(tree.data.children.map(child => child.children.length), [1, 1, 2]);
  t.end();
});

t('split volume ties are evaluated only among minimum-overlap splits', t => {
  const items = [
    [0,4,5], [1,2,4], [1,1,2], [1,0,2], [2,0,4], [2,2,0], [3,2,2],
    [3,0,0], [4,4,3], [4,4,1], [4,1,1], [5,5,3], [5,2,0],
  ].map(([x, y, z]) => arrToBBox([x, y, z, x + 1, y + 1, z + 1]));
  const tree = new RBush3D().load(items);
  // (overlap, total volume) for splits 5..8: (10,156), (0,162), (20,192), (0,160).
  t.equal(tree['chooseSplitIndex'](tree.data, 5, 13), 8);
  t.end();
});

t('#insert chooses a minimum-margin axis when X and Y tie', t => {
  const tree = new RBush3D(8);
  for (let i = 0; i < 9; i++) {
    const z = i % 2;
    tree.insert(arrToBBox([i, i, z, i + 1, i + 1, z + 1]));
  }
  const [left, right] = tree.data.children;
  t.equal(left.maxX, right.minX);
  t.equal(left.maxY, right.minY);
  t.end();
});

const checkNode = (node: Node, capacity: number) => {
  assert.ok(node.children.length <= capacity);
  assert.equal(node.leaf, node.height === 1);
  for (const axis of ['X', 'Y', 'Z'] as const) {
    const min = `min${axis}` as const, max = `max${axis}` as const;
    assert.equal(node[min], Math.min(...node.children.map(child => child[min])));
    assert.equal(node[max], Math.max(...node.children.map(child => child[max])));
  }
  if (!node.leaf) {
    for (const child of node.children) {
      assert.ok(child.children.length > 0);
      assert.equal(child.height, node.height - 1);
      checkNode(child, capacity);
    }
  }
};

t('mixed updates maintain tight bounds, balanced levels and exact query results', t => {
  for (const capacity of [8, 9, 16, 32]) {
    const tree = new RBush3D(capacity);
    const items: BBox[] = [];
    for (let step = 0; step < 300; step++) {
      if (step % 100 === 99) {
        tree.clear();
        items.length = 0;
      } else if (step % 10 === 0) {
        const batch = randBoxes(1 + Math.floor(random() * 100), 0.1);
        tree.load(batch);
        items.push(...batch);
      } else if (step % 3 === 0 && items.length) {
        const [item] = items.splice(Math.floor(random() * items.length), 1);
        tree.remove(item);
      } else {
        const item = randBox(0.1);
        tree.insert(item);
        items.push(item);
      }
      checkNode(tree.data, capacity);
      assert.deepEqual(tree.all().sort(defaultCompare), items.slice().sort(defaultCompare));
      const query = randBox(0.5);
      const expected = bfSearch(query, items);
      assert.deepEqual(tree.search(query).sort(defaultCompare), expected.sort(defaultCompare));
      assert.equal(tree.collides(query), expected.length > 0);
    }
    t.pass(`300 operations at capacity ${capacity}`);
  }
  t.end();
});
