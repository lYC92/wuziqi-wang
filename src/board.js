// A1 is the bottom left intersection. A move is an index in screen order.
export const N = 15,
  AREA = N * N,
  CENTER = 112;
export const name = (i) => String.fromCharCode(65 + (i % N)) + (N - Math.floor(i / N));
export const parse = (s) => (N - Number(s.slice(1))) * N + s.charCodeAt(0) - 65;
export const movesOf = (s) => (s.trim() ? s.trim().split(/\s+/).map(parse) : []);
export const turn = (moves) => 1 + (moves.length % 2);
export const color = (side) => (side === 1 ? '黑' : '白');
export const directions = ['横线', '竖线', '左上到右下的斜线', '左下到右上的斜线'];
export const indices = Array.from({ length: AREA }, (_, i) => i);
export const distance = (i) => Math.max(Math.abs((i % N) - 7), Math.abs(Math.floor(i / N) - 7));
const inside = (x, y) => (x >= 0 && x < N && y >= 0 && y < N ? y * N + x : -1);
export const rays = indices.map((i) =>
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ].map(([x, y]) =>
    Array.from({ length: 9 }, (_, j) => inside((i % N) + (j - 4) * x, Math.floor(i / N) + (j - 4) * y)),
  ),
);
export const nearby = indices.map((i) =>
  indices.filter(
    (j) =>
      i !== j && Math.abs((i % N) - (j % N)) <= 2 && Math.abs(Math.floor(i / N) - Math.floor(j / N)) <= 2,
  ),
);
export function boardOf(moves) {
  const b = new Uint8Array(AREA);
  moves.forEach((p, k) => {
    b[p] = 1 + (k % 2);
  });
  return b;
}
export function connected(b, p) {
  if (!b[p]) return [];
  for (const line of rays[p]) {
    let lo = 4,
      hi = 4;
    while (lo > 0 && b[line[lo - 1]] === b[p]) lo--;
    while (hi < 8 && b[line[hi + 1]] === b[p]) hi++;
    if (hi - lo >= 4) return line.slice(lo, hi + 1);
  }
  return [];
}
export function outcome(moves) {
  if (connected(boardOf(moves), moves[moves.length - 1]).length) return 3 - turn(moves);
  return moves.length === AREA ? 3 : 0;
}
export function validMoves(moves) {
  if (!Array.isArray(moves) || moves.length > AREA) return false;
  const b = boardOf([]);
  return moves.every((p, i) => {
    if (!Number.isInteger(p) || p < 0 || p >= AREA || b[p]) return false;
    b[p] = (i % 2) + 1;
    return i === moves.length - 1 || !connected(b, p).length;
  });
}
