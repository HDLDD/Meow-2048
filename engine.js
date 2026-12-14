(function () {
  'use strict';

  const cells = [];
  const radius = 2;
  for (let r = -radius; r <= radius; r++) {
    for (let q = -radius; q <= radius; q++) {
      if (Math.abs(q + r) > radius) continue;
      cells.push(Object.freeze({ q, r, x: q + r / 2, y: r * Math.sqrt(3) / 2 }));
    }
  }
  Object.freeze(cells);

  // Clockwise from east. Each lane starts at its destination edge.
  const directions = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const at = (q, r) => cells.findIndex(c => c.q === q && c.r === r);
  const lanes = directions.map(([dq, dr]) => {
    const rows = [];
    cells.forEach(({ q, r }, i) => {
      if (at(q + dq, r + dr) !== -1) return;
      const row = [];
      while (i !== -1) {
        row.push(i);
        q -= dq;
        r -= dr;
        i = at(q, r);
      }
      rows.push(row);
    });
    return rows;
  });

  function move(board, dir) {
    const next = Array(cells.length).fill(0);
    const slides = [];
    const merged = [];
    let gain = 0;
    for (const lane of lanes[dir]) {
      const occupied = lane.filter(i => board[i] !== 0);
      let write = 0;
      for (let read = 0; read < occupied.length; read++) {
        const from = occupied[read];
        const to = lane[write++];
        slides.push({ from, to });
        next[to] = board[from];
        // Consume pairs from the original lane only, so a new cat can't merge again.
        if (read + 1 < occupied.length && board[occupied[read + 1]] === board[from]) {
          slides.push({ from: occupied[++read], to });
          next[to] *= 2;
          gain += next[to];
          merged.push(to);
        }
      }
    }
    const changed = slides.some(s => s.from !== s.to);
    return { board: next, changed, gain, slides, merged };
  }

  function canMove(board) {
    // Checking three axes covers every pair of neighbors once.
    for (let dir = 0; dir < 3; dir++) {
      for (const lane of lanes[dir]) {
        for (let i = 1; i < lane.length; i++) {
          const a = board[lane[i - 1]];
          const b = board[lane[i]];
          if ((a === 0) !== (b === 0) || (a !== 0 && a === b)) return true;
        }
      }
    }
    return false;
  }

  function spawn(board, chance4 = 0.1, random = Math.random) {
    const next = board.slice();
    const empty = [];
    board.forEach((value, i) => {
      if (value === 0) empty.push(i);
    });
    if (!empty.length) return { board: next, index: -1 };
    const index = empty[Math.floor(random() * empty.length)];
    next[index] = random() < chance4 ? 4 : 2;
    return { board: next, index };
  }

  const api = Object.freeze({ cells, move, canMove, spawn });
  globalThis.HexGame = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
