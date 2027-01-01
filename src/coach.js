import { boardOf, outcome, turn, name, directions, color, CENTER, rays } from './board.js';
import { profile } from './engine.js';

function label(s) {
  if (s.five) return '连五';
  if (s.fours > 1)
    return s.lines.some((l) => l.wins.some((p) => l.wins.includes(p + 5))) ? '活四' : '双杀';
  if (s.fours && s.threes) return '四三连攻';
  if (s.fours) return '冲四';
  if (s.threes > 1) return '双活三';
  if (s.threes) return '活三';
  if (s.lines.some((l) => l.three)) return '眠三';
  if (s.lines.some((l) => l.two)) return '连子';
  return '布局';
}
function points(ps) {
  return ps.map(name).join('、');
}
export function inspect(moves, p) {
  const b = boardOf(moves),
    side = turn(moves);
  const a = profile(b, p, side),
    d = profile(b, p, 3 - side);
  const axis = a.axis[0].d,
    dir = directions[axis];
  const t = label(a),
    pos = name(p);
  const reply = boardOf([...moves, p]);
  const danger = [];
  for (let i = 0; i < b.length; i++) if (!reply[i] && profile(reply, i, 3 - side).five) danger.push(i);
  if (a.five)
    return [
      '连五取胜',
      pos + ' 补齐' + dir + '，' + color(side) + '棋直接获胜。能连五时，就不用再防守了。',
    ];
  if (danger.length)
    return [
      '对方能连五',
      '下在 ' +
        pos +
        ' 后，对手可以在 ' +
        points(danger) +
        ' 连五。' +
        (d.five ? '这里有不止一个胜点，一手已经挡不住了。' : '先看看能不能封住胜点。'),
    ];
  if (a.fours >= 2)
    return [t, pos + ' 落下后，' + points(a.wins) + ' 都能连五。对手只能挡一处，你就下在另一处。'];
  if (d.five)
    return [
      '封住胜点',
      '对手只差 ' +
        pos +
        ' 就能在' +
        directions[d.axis[0].d] +
        '上连五。先堵住这里' +
        (a.fours ? '，还能反过来冲四！' : '，再找反击机会。'),
    ];
  if (a.fours && a.threes)
    return [
      t,
      '下在 ' + pos + '，对手得补 ' + points(a.wins) + '。再看另一条线的活三，找机会把它伸成活四。',
    ];
  if (a.fours)
    return [
      t,
      pos +
        ' 在' +
        dir +
        '上冲四，下一手就能在 ' +
        points(a.wins) +
        ' 连五。趁对方补棋，找第二条进攻线。',
    ];
  if (a.threes > 1)
    return [
      t,
      pos + ' 同时做出两条活三。盯住 ' + points(a.grows) + '，看哪边还能做活四，也要提防反冲四。',
    ];
  if (d.fours >= 2)
    return [
      '防住双杀',
      '让对手占到 ' + pos + '，就会留下 ' + points(d.wins) + ' 两个胜点。提前卡住，别等对手成四。',
    ];
  if (a.threes)
    return [
      t,
      '在 ' + pos + ' 做出活三。若对方不挡也不反击，下一步可在 ' + points(a.grows) + ' 做活四。',
    ];
  if (d.threes > 1 || (d.fours && d.threes))
    return ['抢占要点', '如果被对方抢到 ' + pos + '，就会形成' + label(d) + '。先拆掉这个交叉点。'];
  if (!moves.length)
    return [
      p === CENTER ? '占据天元' : '开局选点',
      p === CENTER
        ? 'H8 就是天元。第一手占住中心，横、竖和两条斜线都有足够的延伸空间。'
        : '从 ' + pos + ' 起手也合规。对比天元 H8，看看四个方向各有多少空间。',
    ];
  const friends = rays[p][axis].filter(
    (x) => b[x] === side && Math.abs(rays[p][axis].indexOf(x) - 4) <= 2,
  );
  if (d.threes)
    return ['限制活三', '占住 ' + pos + '，对方就不能在这里做活三了。再看自己的棋能往哪边延伸。'];
  if (friends.length)
    return [
      t,
      '下在 ' + pos + '，可以沿' + dir + '和 ' + points(friends) + ' 配合。优先保留两头都有空位的路线。',
    ];
  if (moves.length < 4)
    return [
      '争夺中心',
      '这里离天元 ' +
        (p === CENTER
          ? '最近'
          : '有 ' + Math.max(Math.abs((p % 15) - 7), Math.abs(Math.floor(p / 15) - 7)) + ' 格') +
        '。开局多看中心，别太早贴近边线。',
    ];
  return [t, '在 ' + pos + ' 落子后，先看对方会不会冲四，再找能让两条线路互相照应的位置。'];
}
export function hint(moves, option) {
  if (!option) return ['观察局面', '先找双方能连五的点，再找能让两条线同时发力的交叉点。'];
  const [title] = inspect(moves, option.line[0]);
  const clues = {
    连五取胜: '你已经有四颗子在同一条线上了。找找空隙，这一手就能结束棋局！',
    封住胜点: '对手下一手就能连五，先别急着进攻。顺着那四颗子找唯一的缺口。',
    对方能连五: '对手有多个连五点。可以悔棋，看看上一手能否提前化解。',
    四三连攻: '找找两条线的交叉点。能不能一手冲四，同时在另一个方向做出活三？',
    双活三: '观察两组相邻的棋子，找一手能让两个方向同时变成活三的位置。',
    防住双杀: '对手离活四只差一步！守在三颗子的延伸处，最好还能连上自己的棋。',
    冲四: '试着用冲四拿到先手。想一想，对手补上缺口以后你还能往哪儿走？',
    活四: '找一条两端都空着的线。连出四子，对手就只能顾得上一头了。',
    活三: '连成三颗时，两头都要留出空间。找找下一手还能变成活四的位置。',
    双杀: '找一个落点，能同时留下两个连五的机会。别忘了检查跳着连的棋子。',
    抢占要点: '对手有机会在两个方向同时进攻。先一步抢走交叉点吧！',
    限制活三: '对手的两颗棋子就快连成活三了。找一个既能干扰对方，又能帮自己连子的位置。',
  };
  if (!moves.length)
    return ['开局占中', '你执黑先行。第一颗子试试放在棋盘正中间，四个方向都留有伸展的余地。'];
  return [title, clues[title] || '尽量把棋子连在一起，给两头留出空位。落子前也看看对手能不能马上成四。'];
}

// Look only for verifiable tactical omissions in a player's actual decisions.
// Ignore the preset part of the exercise and avoid grading moves by raw scores.
export function turningPoint(game) {
  const b = boardOf([]),
    side = game.side;
  let fork = null;
  for (let step = 0; step < game.moves.length; step++) {
    const p = game.moves[step],
      who = (step % 2) + 1;
    if (step >= Math.max(6, game.base) && who === side) {
      const mine = profile(b, p, side);
      if (mine.five) break;
      let win, block, open;
      for (let q = 0; q < b.length; q++) {
        if (b[q]) continue;
        const a = profile(b, q, side);
        if (a.five) win = q;
        if (a.fours >= 2) open = q;
        if (profile(b, q, 3 - side).five) block = q;
      }
      if (win !== undefined)
        return { step, q: win, reason: '你下了 ' + name(p) + '，当时 ' + name(win) + ' 就能直接连五。' };
      // If the opponent already has two wins, no single block would suffice.
      if (block !== undefined && block !== p && !profile(b, p, 3 - side).five) {
        const defended = b.slice();
        defended[block] = side;
        if (!defended.some((v, q) => !v && profile(defended, q, 3 - side).five))
          return {
            step,
            q: block,
            reason: '你下了 ' + name(p) + '，给对方留下了连五的机会。试着先守 ' + name(block) + '。',
          };
      }
      if (block === undefined && open !== undefined && mine.fours < 2 && !fork) {
        fork = {
          step,
          q: open,
          reason: '当时下在 ' + name(open) + ' 就有两个胜点。对比实战的 ' + name(p) + '，哪条线更快？',
        };
      }
    }
    b[p] = who;
  }
  return fork;
}

export function compare(moves, option, best) {
  if (!option || !best || option === best) return '';
  const chosen = option.line[0],
    target = best.line[0];
  const side = turn(moves),
    b = boardOf(moves);
  const first = profile(b, target, side),
    alt = profile(b, chosen, side);
  if (first.five)
    return alt.five ? '两个落点都能立刻取胜。' : '对比 ' + name(target) + '，那里能马上连五。';
  if (first.fours >= 2 && alt.fours >= 2) return '两种下法都能同时留下两个胜点。';
  if (best.proof && outcome([...moves, ...option.line]) === side)
    return '这条变化也能赢棋。试试比较两条路线，哪一手迫使对方应手？';
  const reason = inspect(moves, target)[0];
  const reply = option.line[1];
  if (reply != null) {
    const defense = profile(boardOf([...moves, chosen]), reply, 3 - side);
    if (defense.five) return '对手应在 ' + name(reply) + ' 就能结束对局。回头看看 ' + name(target) + '。';
    if (defense.fours >= 2)
      return '对手可下 ' + name(reply) + ' 形成两个胜点。看看 ' + name(target) + ' 能否避开。';
    if (defense.fours) return '提防对手在 ' + name(reply) + ' 冲四。比较 ' + name(target) + ' 的后续。';
  }
  return '再看 ' + name(target) + ' 的「' + reason + '」，比较双方接下来的应手。';
}
