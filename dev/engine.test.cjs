const test = require('node:test');
const assert = require('node:assert/strict');
const HexGame = require('../engine.js');
const { cells, move, canMove, spawn } = HexGame;
const blank = () => Array(19).fill(0);
const total = values => values.reduce((x, y) => x + y, 0);

test('script API and row-major axial coordinates', () => {
  assert.equal(globalThis.HexGame, HexGame);
  assert.equal(cells.length, 19);
  assert.deepEqual(cells.map(c => c.r), [
    -2,-2,-2, -1,-1,-1,-1, 0,0,0,0,0, 1,1,1,1, 2,2,2
  ]);
  cells.forEach(({q,r,x,y}, i) => {
    assert.ok(Math.max(Math.abs(q), Math.abs(r), Math.abs(q+r)) <= 2);
    if (r === cells[i-1]?.r) assert.equal(q, cells[i-1].q + 1);
    assert.equal(x, q + r / 2);
    assert.equal(y, r * Math.sqrt(3) / 2);
  });
});

// Indices from the opposite edge to the destination, through the center.
const lines = [
  [7,8,9,10,11], [0,4,9,14,18], [2,5,9,13,16],
  [11,10,9,8,7], [18,14,9,4,0], [16,13,9,5,2]
];
for (const [dir, line] of lines.entries()) {
  test('direction ' + dir + ' compresses gaps and merges from the destination', () => {
    const b = blank();
    line.forEach((id, i) => b[id] = [4,2,0,2,2][i]);
    const out = move(Object.freeze(b), dir);
    const expected = blank();
    line.forEach((id, i) => expected[id] = [0,0,4,2,4][i]);
    assert.deepEqual(out.board, expected);
    assert.equal(out.gain, 4);
    assert.equal(out.changed, true);
    assert.deepEqual(out.merged, [line[4]]);
    assert.deepEqual(out.slides, [[4,4],[3,4],[1,3],[0,2]].map(([a,b]) => ({
      from: line[a], to: line[b]
    })));
    const still = move(out.board, dir);
    assert.equal(still.changed, false);
    assert.equal(still.slides.length, 3);
    assert.ok(still.slides.every(s => s.from === s.to));
  });
}

test('multiple rows score once per pair and never chain during a move', () => {
  const b = [
    4,2,2,
    2,2,2,2,
    4,4,4,4,8,
    4,2,0,2,
    2,0,2
  ];
  const out = move(b, 0);
  assert.deepEqual(out.board, [
    0,4,4,
    0,0,4,4,
    0,0,8,8,8,
    0,0,4,4,
    0,0,4
  ]);
  assert.equal(out.gain, 36);
  assert.equal(out.merged.length, 7);
});

test('full board can be stuck or have a single diagonal merge', () => {
  const b = cells.map((_, i) => 2 ** (i + 1));
  assert.equal(canMove(b), false);
  assert.equal(canMove(blank()), false);
  b[5] = b[9];
  assert.equal(canMove(b), true);
  assert.deepEqual(lines.map((_, dir) => move(b, dir).changed),
    [false, false, true, false, false, true]);
});

test('spawn selects only empty cells, respects chance4 and skips a full board', () => {
  const b = blank().fill(4);
  b[1] = b[13] = 0;
  Object.freeze(b);
  const draws = [0.5, 0.09];
  const first = spawn(b, undefined, () => draws.shift());
  assert.equal(first.index, 13);
  assert.equal(first.board[13], 4);
  const second = spawn(first.board, 0.25, () => 0.25);
  assert.equal(second.index, 1);
  assert.equal(second.board[1], 2);
  assert.deepEqual(spawn(second.board), { board: second.board, index: -1 });
});

test('seeded boards preserve tile mass and animation provenance across all axes', () => {
  let seed = 2048;
  const draw = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let round = 0; round < 400; round++) {
    const b = Object.freeze(cells.map(() => draw() < 0.3 ? 0 : 2 ** (1 + Math.floor(draw() * 6))));
    let possible = false;
    for (let dir = 0; dir < 6; dir++) {
      const out = move(b, dir);
      assert.equal(out.changed, b.some((v, i) => v !== out.board[i]));
      possible ||= out.changed;
      assert.equal(total(out.board), total(b));
      assert.equal(total(out.merged.map(i => out.board[i])), out.gain);
      const sources = new Set();
      const reconstructed = blank();
      for (const {from, to} of out.slides) {
        assert.ok(b[from] && !sources.has(from));
        sources.add(from);
        if (reconstructed[to]) assert.equal(reconstructed[to], b[from]);
        reconstructed[to] += b[from];
      }
      assert.deepEqual(reconstructed, out.board);
      assert.equal(sources.size, b.filter(Boolean).length);
      assert.equal(sources.size - out.board.filter(Boolean).length, out.merged.length);
    }
    assert.equal(canMove(b), possible);
  }
});
