import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardOf, indices, validMoves, turn, outcome, parse, movesOf, name } from '../src/board.js';
import { profile } from '../src/engine.js';
import { tactics, openings, courses } from '../src/courses.js';
import { response, progressKey, transform, openingOf, feedback, matchCourse } from '../src/training.js';

const drill = (id) => tactics.find((c) => c.id === id);
test('All 22 branches can be played to completion, including both CodeCup records', () => {
  const keys = new Set();
  for (const course of courses)
    for (const [branch, route] of course.routes.entries()) {
      keys.add(progressKey(course, branch));
      let moves = course.base.slice();
      assert.equal(route.line.length, route.steps.length * 2 - 1);
      assert.ok(validMoves([...moves, ...route.line]));
      for (let i = 0; i < route.line.length; i += 2) {
        const result = response(moves, route.line[i], route, i, course.trio);
        assert.deepEqual(result, route.line.slice(i, i + 2));
        assert.ok(route.steps[i / 2].length === 3 && route.steps[i / 2].every((s) => s.length > 0));
        moves.push(...result);
      }
      assert.equal(outcome(moves), course.trio ? 0 : turn(course.base), course.title);
      if (course.trio) assert.deepEqual(moves.slice(0, 3), course.trio);
      if (course.game) assert.deepEqual(moves, course.game.moves);
    }
  assert.equal(keys.size, 22);
});
test('Six classical formations support all eight board symmetries and only the opening moves matter', () => {
  assert.equal(openings.length, 6);
  for (const course of openings)
    for (let s = 0; s < 8; s++) {
      const trio = course.trio.map((p) => transform(p, s));
      assert.equal(openingOf(trio), course);
      assert.equal(matchCourse([...trio, parse('A1')], null).course, course);
      assert.equal(openingOf(trio.slice(0, 2)), undefined);
      if (trio[1] === course.base[1]) {
        const route = course.routes[0];
        assert.deepEqual(response(course.base, trio[2], route, 0, course.trio), route.line.slice(0, 2));
      }
    }
  assert.equal(openingOf(movesOf('H8 A1 I9')), undefined);
  const flower = openings.find((c) => c.title === '花月');
  assert.match(feedback(flower.base, parse('J10'), flower), /疏星/);
  assert.equal(response(flower.base, parse('J10'), flower.routes[0], 0, flower.trio), null);
});
const wins = (b, side) => indices.filter((i) => !b[i] && profile(b, i, side).five);
test('Every VCF reply blocks a win, with no faster counter, and the last attack has two winning points', () => {
  for (const id of ['relay', 'long']) {
    const { base, routes } = drill(id);
    const line = routes[0].line;
    assert.equal(matchCourse(base, { line, proof: true }).course.id, id);
    for (let i = 0; i < line.length - 1; i += 2) {
      const board = boardOf([...base, ...line.slice(0, i + 1)]);
      const threats = wins(board, turn(base));
      assert.deepEqual(wins(board, 3 - turn(base)), []);
      assert.ok(threats.includes(line[i + 1]), name(line[i + 1]));
      assert.equal(threats.length, i === line.length - 3 ? 2 : 1);
    }
  }
});
test('Counterattack saves the game and creates a jump three and straight three', () => {
  const course = drill('rescue');
  const { base, routes } = course;
  const { line } = routes[0];
  assert.deepEqual(wins(boardOf(base), 1), movesOf('J8'));
  assert.equal(matchCourse(base, { line }).course, course);
  assert.match(feedback(base, parse('A1'), course), /漏掉 J8/);
  assert.deepEqual(wins(boardOf([...base, line[0]]), 2), movesOf('H6'));
  const attack = profile(boardOf([...base, ...line.slice(0, 2)]), line[2], 2);
  assert.equal(attack.threes, 2);
  assert.deepEqual(attack.lines.map((d) => d.grows.length).sort(), [0, 0, 1, 2]);
});
test('Link tactics from actual positions and accept alternative winning continuations', () => {
  const course = drill('four-three');
  const route = course.routes[0];
  const moves = course.base.concat(route.line.slice(0, 2));
  assert.equal(matchCourse(course.base, route).course, course);
  const result = response(moves, parse('G6'), route, 2);
  assert.equal(result[0], parse('G6'));
  const other = wins(boardOf([...moves, ...result]), 1);
  assert.equal(other.length, 1);
  assert.equal(outcome([...moves, ...result, other[0]]), 1);
  assert.deepEqual(response([...moves, ...result], other[0], route, 4), other);
  const same = drill('same-line');
  const line = same.routes[0].line;
  const pos = [...same.base, ...line.slice(0, -3)];
  assert.equal(matchCourse(pos, { line: line.slice(-3) }).course, same);
  assert.equal(matchCourse(drill('fork').base, drill('fork').routes[0]).course.id, 'fork');
});
