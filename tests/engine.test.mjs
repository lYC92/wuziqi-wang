import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  turn,
  boardOf,
  connected,
  movesOf,
  name,
  parse,
  outcome,
  indices,
  validMoves,
} from '../src/board.js';
import { analyze, profile } from '../src/engine.js';
import { inspect } from '../src/coach.js';
import { classics, lessons, starter } from '../src/lessons.js';

test('all coordinates round-trip and both edges stay separate', () => {
  for (const p of indices) assert.equal(parse(name(p)), p);
  assert.equal(name(0), 'A15');
  assert.equal(name(224), 'O1');
  for (const row of [
    'A1 B1 C1 D1 E1',
    'K15 L15 M15 N15 O15',
    'A1 B2 C3 D4 E5',
    'O15 O14 O13 O12 O11',
    'A15 B14 C13 D12 E11',
    'I9 J9 K9 L9 M9 N9',
  ]) {
    const pts = movesOf(row),
      b = boardOf([]);
    pts.forEach((p) => (b[p] = 2));
    assert.equal(connected(b, pts[2]).length, pts.length);
  }
  const b = boardOf([]);
  b.fill(1, 13, 19);
  assert.equal(connected(b, 14).length, 0);
  assert.equal(validMoves([224, 224]), false);
  assert.equal(validMoves([-1]), false);
  assert.equal(validMoves([0, 15, 1, 16, 2, 17, 3, 18, 4, 19]), false);
});
test('draw prevents further play', () => {
  const a = [],
    b = [];
  for (const p of indices) (((p % 15) + 2 * Math.floor(p / 15)) % 4 < 2 ? a : b).push(p);
  assert.equal(a.length, b.length + 1);
  const moves = a.flatMap((p, i) => (i < b.length ? [p, b[i]] : [p]));
  assert.equal(moves.length, 225);
  assert.ok(validMoves(moves));
  assert.equal(outcome(moves), 3);
  assert.deepEqual(analyze(moves).lines, []);
});
test('all 12 lessons are legal and teach the stated tactical goal', () => {
  const themes = [
    '连五取胜',
    '连五取胜',
    '封住胜点',
    '活四',
    '封住胜点',
    '防住双杀',
    '活四',
    '连五取胜',
    '双活三',
    '四三连攻',
    '双杀',
    '冲四',
  ];
  assert.equal(lessons.length, 12);
  lessons.forEach(({ moves, answers, title }, i) => {
    assert.ok(validMoves(moves));
    assert.equal(outcome(moves), 0);
    for (const p of answers) {
      assert.ok(!moves.includes(p));
      assert.equal(inspect(moves, p)[0], themes[i], title);
    }
  });
});
test('game scores reproduce both CodeCup endings', () => {
  for (const g of classics) {
    assert.ok(validMoves(g.moves));
    assert.equal(outcome(g.moves), 1);
    const s = g.moves.slice(0, -3);
    assert.equal(profile(boardOf(s), g.moves.at(-3), 1).wins.length, 2);
  }
});
test('each opponent finishes, defends single gaps and respects counter-wins', () => {
  for (const level of [1, 2, 3])
    for (const i of [0, 1, 2, 3, 4, 6, 7, 10]) {
      const l = lessons[i],
        p = analyze(l.moves, { level, random: () => 0.99, ms: 150 }).lines[0].line[0];
      assert.ok(l.answers.includes(p), level + ' ' + l.title + ' ' + name(p));
    }
});
test('four-three remains a forcing win through all eight board symmetries', () => {
  for (let r = 0; r < 8; r++) {
    function rotate(p) {
      let x = p % 15,
        y = Math.floor(p / 15);
      if (r >= 4) x = 14 - x;
      for (let j = 0; j < r % 4; j++) [x, y] = [14 - y, x];
      return x + y * 15;
    }
    const s = starter.map(rotate),
      result = analyze(s, { ms: 600 }),
      { proof, line } = result.lines[0];
    assert.equal(line[0], rotate(parse('G8')));
    assert.equal(proof, true);
    assert.equal(line.length, 5);
    assert.equal(outcome([...s, ...line]), 1);
    assert.ok(validMoves([...s, ...line]));
  }
});
test('three must have space to extend to a straight open four', () => {
  const b = boardOf([]);
  b[parse('A8')] = b[parse('B8')] = 1;
  assert.equal(profile(b, parse('C8'), 1).threes, 0);
  const t = boardOf([]);
  t[parse('E8')] = t[parse('G8')] = 1;
  assert.deepEqual(profile(t, parse('H8'), 1).grows, [parse('F8')]);
});
test('self-selected remote move, variations and time limit return legal moves', () => {
  const seq = classics[0].moves.slice(0, 16),
    copy = seq.slice();
  for (const ms of [0, 200]) {
    const r = analyze(seq, { extra: 0, ms });
    assert.ok(r.lines.some((c) => c.line[0] === 0));
    for (const { line } of r.lines) assert.ok(validMoves([...seq, ...line]));
    assert.deepEqual(seq, copy);
  }
});
test('white also finds immediate wins', () => {
  const m = movesOf('F9 G8 F8 H8 L9 I8 J10 J8 E7');
  assert.equal(turn(m), 2);
  assert.equal(name(analyze(m, { level: 3, ms: 80 }).lines[0].line[0]), 'K8');
});
test('finds a missed finish or defense and skips the starting position', async () => {
  const { turningPoint } = await import('../src/coach.js');
  for (const [idx, q] of [
    [0, 'K8'],
    [4, 'H8'],
    [3, 'J8'],
  ]) {
    const { moves } = lessons[idx];
    const g = { side: 1, moves: [...moves, 0], base: moves.length };
    const critical = turningPoint(g);
    assert.equal(critical.step, moves.length);
    assert.ok(lessons[idx].answers.includes(critical.q), q);
    assert.equal(turningPoint({ ...g, base: g.moves.length }), null);
  }
});
