import { boardOf, turn, name, color, indices, N } from './board.js';
import { profile } from './engine.js';
import { openings, tactics } from './courses.js';
import { inspect } from './coach.js';

export function transform(p, symmetry) {
  let x = p % N,
    y = Math.floor(p / N);
  if (symmetry >= 4) x = N - 1 - x;
  for (let n = 0; n < symmetry % 4; n++) [x, y] = [N - 1 - y, x];
  return y * N + x;
}
const formations = new Map();
for (const course of openings) {
  for (let s = 0; s < 8; s++) {
    const key = course.trio.map((p) => transform(p, s)).join(',');
    formations.set(key, course);
  }
}
export function openingOf(moves) {
  return formations.get(moves.slice(0, 3).join(','));
}

// Keep the recognition badge separate from the search result. Never present a
// historical continuation as the engine's recommendation in a different game.
export function matchCourse(moves, option) {
  const opening = openingOf(moves);
  const fallback =
    moves.length <= 6 && opening
      ? { course: opening, tag: opening.title + '开局', note: opening.lesson }
      : null;
  if (!option) return fallback;
  const [p] = option.line,
    b = boardOf(moves),
    side = turn(moves);
  const us = profile(b, p, side),
    them = profile(b, p, 3 - side);
  const match = (id, tag, note) => ({ course: tactics.find((c) => c.id === id), tag, note });
  if (us.five) return null;
  if ((them.five || them.fours >= 2) && us.fours) {
    return match('rescue', '以攻代守', '这一步既能破坏对手的威胁，又能逼对方回来防守。');
  }
  if (them.five) return null;
  if (us.lines.some((l) => l.wins.length >= 2 && !l.wins.some((j) => l.wins.includes(j + 5)))) {
    return match('same-line', '同线双四', '在同一条线上找两个不同的成五缺口。盯紧隔开摆放的子。');
  }
  if (us.fours >= 2) return null;
  if (option.proof && option.line.length >= 7) {
    const count = (option.line.length - 1) / 2;
    return match(
      count >= 4 ? 'long' : 'relay',
      '连续冲四',
      '试着连续冲四 ' + count + ' 次。先算对手每次得堵在哪，再找下一条线。',
    );
  }
  if (us.fours && us.threes)
    return match('four-three', '四三连攻', '先冲四把对手引开，再把另一条线的活三拉成活四。');
  if (us.threes >= 2)
    return match('fork', '双三择路', '先确认对手能不能反冲四，再选择没被堵住的那条线。');
  if (them.fours >= 2)
    return match('tempo', '争先防守', '对方马上能做出两个胜点。先看自己能否冲四反击，否则得提前拦住。');
  if (them.threes >= 2 || (them.fours && them.threes))
    return match('fork', '抢占交点', '检查对手的交叉点，别让它同时威胁两个方向。');
  return fallback;
}

export const progressKey = (course, branch) => 'course-' + course.id + '-' + branch;
export const cleared = (value) => value === 'done' || value === 'solo';

// Follow the lesson line. If another point makes an immediately decisive fork,
// actually play out that continuation instead of treating it as a wrong answer.
export function response(moves, p, route, at, opening) {
  const expected = route.line[at],
    reply = route.line[at + 1];
  if (p === expected) return reply === undefined ? [p] : [p, reply];
  if (opening) {
    // Align a reflected third move with the diagram so all later coordinates agree.
    return at === 0 && openingOf([...moves, p]) === openingOf(opening) ? [expected, reply] : null;
  }
  const side = turn(moves),
    b = boardOf(moves);
  const attack = profile(b, p, side);
  if (attack.five) return [p];
  if (at === route.line.length - 3 && attack.fours > 1) {
    const played = boardOf([...moves, p]);
    if (!indices.some((q) => !played[q] && profile(played, q, 3 - side).five)) return [p, attack.wins[0]];
  }
  return null;
}
export function feedback(moves, p, course) {
  const side = turn(moves),
    b = boardOf([...moves, p]);
  const win = indices.find((q) => !b[q] && profile(b, q, 3 - side).five);
  if (win !== undefined)
    return '下在 ' + name(p) + ' 会漏掉 ' + name(win) + '，' + color(3 - side) + '棋下一手就能连五。';
  if (course.trio && moves.length === 2) {
    const other = openingOf([...moves, p]);
    return other
      ? '这手摆成了' + other.title + '。对照题目再看黑第三手与白子的相对位置。'
      : '这里可以下。试试按图形要求摆出' + course.title + '，注意相对方向。';
  }
  const [shape] = inspect(moves, p);
  if (!course.trio && shape !== '冲四' && shape !== '四三连攻') {
    const danger = indices.find((q) => !b[q] && profile(b, q, 3 - side).fours > 1);
    if (danger !== undefined)
      return '走 ' + name(p) + ' 后，对方可在 ' + name(danger) + ' 制造两个胜点。先找更急的威胁。';
  }
  return name(p) + ' 属于「' + shape + '」，与本题示范路线不同。可以再试，或从这里续弈验证。';
}
