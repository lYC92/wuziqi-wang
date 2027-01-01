import { AREA, CENTER, indices, nearby, distance, boardOf, turn, rays, outcome } from './board.js';

// Each 9-point line has 8 neighbours. Encode each as empty, friendly, or blocked.
// Overlapping five-cell windows that share a winning point count as ONE threat.
const lookup = new Array(3 ** 8);
function pattern(code) {
  if (lookup[code]) return lookup[code];
  let x = code;
  const cells = Array(9).fill(1);
  for (let i = 8; i >= 0; i--)
    if (i !== 4) {
      cells[i] = x % 3;
      x = Math.floor(x / 3);
    }
  const wins = new Set(),
    grows = new Set();
  let five = false,
    three = false,
    two = false,
    space = 0;
  for (let start = 0; start <= 4; start++) {
    const row = cells.slice(start, start + 5);
    if (row.includes(2)) continue;
    space++;
    const count = row.reduce((a, c) => a + c, 0);
    if (count === 5) five = true;
    if (count === 4) wins.add(start + row.indexOf(0));
    if (count === 3) three = true;
    if (count === 2) two = true;
  }
  // A real live three must be able to make a straight four with TWO empty ends.
  for (let start = 1; start <= 4; start++) {
    if (cells[start - 1] || cells[start + 4]) continue;
    const row = cells.slice(start, start + 4);
    if (!row.includes(2) && row.filter((c) => c === 1).length === 3) grows.add(start + row.indexOf(0));
  }
  const value = five
    ? 1e6
    : wins.size > 1
      ? 80000
      : wins.size
        ? 8000
        : grows.size
          ? 1600
          : three
            ? 210
            : two
              ? 32 * space
              : space;
  return (lookup[code] = { five, wins: [...wins], grows: [...grows], three, two, value });
}
function shape(b, p, side) {
  const lines = [];
  let score = 0,
    fours = 0,
    threes = 0,
    five = false;
  for (const ray of rays[p]) {
    let code = 0;
    for (let j = 0; j < 9; j++) {
      if (j === 4) continue;
      const v = b[ray[j]];
      code = code * 3 + (v === 0 ? 0 : v === side ? 1 : 2);
    }
    const s = pattern(code);
    lines.push(s);
    score += s.value;
    fours += s.wins.length;
    if (s.grows.length && !s.wins.length) threes++;
    five ||= s.five;
  }
  if (fours >= 2) score += 120000;
  else if (fours && threes) score += 42000;
  else if (threes >= 2) score += 18000;
  return { lines, score, fours, threes, five };
}
export function profile(b, p, side) {
  const s = shape(b, p, side);
  const points = (key) => s.lines.flatMap((v, d) => v[key].map((j) => rays[p][d][j]));
  const axis = s.lines.map((v, d) => ({ ...v, d })).sort((a, c) => c.value - a.value);
  return { ...s, axis, wins: points('wins'), grows: points('grows') };
}
function candidate(b, p, side) {
  const a = shape(b, p, side),
    d = shape(b, p, 3 - side);
  return { p, a, d, rank: a.score + 0.91 * d.score - distance(p) * 1.25 };
}
function choices(b, side) {
  const list = [];
  for (let p = 0; p < AREA; p++) {
    if (b[p]) continue;
    const area = nearby[p];
    for (let j = 0; j < area.length; j++)
      if (b[area[j]]) {
        list.push(candidate(b, p, side));
        break;
      }
  }
  if (!list.length && !b[CENTER]) list.push(candidate(b, CENTER, side));
  list.sort((a, c) => c.rank - a.rank);
  return list;
}
const WIN = 1e7;
function select(list, width) {
  const win = list.filter((x) => x.a.five);
  if (win.length) return win;
  const defend = list.filter((x) => x.d.five);
  if (defend.length) return defend;
  const fork = list.filter((x) => x.a.fours > 1);
  if (fork.length) return fork;
  const danger = list.some((x) => x.d.fours >= 2);
  if (danger) return list.filter((x) => x.d.fours >= 2 || x.a.fours);
  return list.slice(0, width);
}
// Negamax with alpha-beta. Check wins before truncating, including at leaf nodes.
// Return an actual variation so the coach can replay and inspect its own advice.
function search(b, side, depth, alpha, beta, ply, ctx) {
  if ((++ctx.nodes & 15) === 0 && performance.now() > ctx.until) throw ctx;
  const list = choices(b, side);
  if (!list.length) return { score: 0, line: [] };
  const next = select(list, ctx.width);
  if (next[0].a.five) return { score: WIN - ply, line: [next[0].p] };
  const forced = next[0].d.five || next[0].a.fours >= 2;
  if (depth <= 0 && (!forced || ply >= 12)) {
    let own = 0,
      other = 0;
    for (const m of list) {
      own = Math.max(own, m.a.score);
      other = Math.max(other, m.d.score);
    }
    return { score: own * 1.13 - other * 0.88, line: [] };
  }
  let best = { score: -Infinity, line: [] };
  for (const m of next) {
    b[m.p] = side;
    const reply = search(b, 3 - side, depth - 1, -beta, -alpha, ply + 1, ctx);
    b[m.p] = 0;
    const score = -reply.score;
    if (score > best.score) best = { score, line: [m.p, ...reply.line] };
    alpha = Math.max(alpha, score);
    if (alpha >= beta) break;
  }
  return best;
}
// Continuous fours. A branch is accepted only if every defending response is
// forced, or the attacker has two winning points and defender cannot win now.
function vcf(b, side, left, ctx) {
  if (--ctx.limit < 0 || performance.now() > ctx.until) return null;
  const list = choices(b, side);
  const finish = list.find((x) => x.a.five);
  if (finish) return [finish.p];
  if (left < 3) return null;
  const blocks = list.filter((x) => x.d.five);
  if (blocks.length > 1) return null;
  for (const m of blocks.length ? blocks : list) {
    if (!m.a.fours) continue;
    const [q, r] = profile(b, m.p, side).wins;
    if (r !== undefined) return [m.p, q, r];
    b[m.p] = side;
    b[q] = 3 - side;
    const tail = vcf(b, side, left - 2, ctx);
    b[q] = b[m.p] = 0;
    if (tail) return [m.p, q, ...tail];
  }
  return null;
}
export function analyze(
  moves,
  { level = 3, ms = [0, 100, 330, 800][level], extra = null, random = Math.random } = {},
) {
  if (outcome(moves)) return { lines: [], depth: 0, nodes: 0 };
  const start = performance.now(),
    side = turn(moves),
    b = boardOf(moves);
  const list = choices(b, side);
  const urgent = select(list, level === 2 ? 7 : 10);
  if (level === 1) {
    const must = urgent[0].a.five || urgent[0].d.five || urgent[0].a.fours > 1;
    const m = urgent[must ? 0 : Math.floor(random() ** 1.65 * Math.min(5, urgent.length))];
    return { lines: [{ line: [m.p] }], depth: 1, nodes: list.length };
  }
  const ctx = { nodes: 0, width: level === 2 ? 6 : 8, until: start + ms };
  let proof = null;
  if (level === 3) {
    const budget = { until: start + ms * 0.23, limit: 240 };
    for (let size = 3; size <= 11 && !proof; size += 2) proof = vcf(b, side, size, budget);
  }
  // Analyse additional alternatives even when only one move is safe.
  const roots = [...new Set([...urgent.map((x) => x.p), ...list.slice(0, 3).map((x) => x.p)])];
  if (proof && !roots.includes(proof[0])) roots.unshift(proof[0]);
  if (indices.includes(extra) && !b[extra] && !roots.includes(extra)) roots.push(extra);
  let lines = roots.map((p) => ({ line: [p], score: candidate(b, p, side).rank })),
    depth = 1;
  for (let d = 2; d <= (level === 2 ? 2 : 6); d++) {
    try {
      const results = roots.map((p) => {
        if (shape(b, p, side).five) return { score: WIN, line: [p] };
        b[p] = side;
        const response = search(b, 3 - side, d - 1, -Infinity, Infinity, 1, ctx);
        b[p] = 0;
        return { score: -response.score, line: [p, ...response.line] };
      });
      lines = results.sort((a, c) => c.score - a.score);
      depth = d;
      if (Math.abs(lines[0].score) > WIN - 100 && d >= 3) break;
    } catch (e) {
      if (e !== ctx) throw e;
      break;
    }
  }
  if (proof) {
    const proven = lines.find((x) => x.line[0] === proof[0]);
    proven.line = proof;
    proven.proof = true;
    lines = [proven, ...lines.filter((x) => x !== proven)];
  }
  return { lines: lines.filter((x, i) => i < 3 || x.line[0] === extra), depth, nodes: ctx.nodes };
}
