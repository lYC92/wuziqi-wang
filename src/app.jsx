import React, { useEffect, useState, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  GitBranch,
  Lightbulb,
  Play,
  RotateCcw,
  Undo2,
  Trophy,
  PawPrint,
  History,
  Eye,
  NotebookTabs,
} from 'lucide-react';
import { name, turn, color, outcome, validMoves } from './board.js';
import { levels, lessons, starter, classics } from './lessons.js';
import { hint, inspect, turningPoint, compare } from './coach.js';
import {
  tap,
  Header,
  Difficulty,
  Board,
  Stone,
  Coach,
  Dialog,
  Steps,
  useAnalysis,
  useStored,
} from './shared.jsx';
import { Course, Curriculum } from './training.jsx';
import { courses } from './courses.js';
import { matchCourse, progressKey, cleared } from './training.js';
import { wood } from './wood.js';
import coach from '../assets/coach.webp';
document.documentElement.style.setProperty('--wood', 'url(' + wood() + ')');

const validGame = (g) =>
  g &&
  validMoves(g.moves) &&
  [1, 2].includes(g.side) &&
  [1, 2, 3].includes(g.level) &&
  typeof g.mode === 'string' &&
  Number.isInteger(g.base) &&
  g.base >= 0 &&
  g.base <= Math.max(1, g.moves.length);
const opening = { moves: starter, side: 1, level: 1, base: starter.length, mode: '教学局' };
const result = (win, side) =>
  !win ? '进行中' : win === 3 ? '和棋' : win === side ? '你赢了！' : '电脑获胜';
function App() {
  const [game, setGame] = useStored('wang-match', opening, validGame);
  const [saved, setSaved] = useStored(
    'wang-history',
    [],
    (items) => Array.isArray(items) && items.every(validGame),
  );
  const [prefs, setPrefs] = useStored('wang-prefs', {
    sound: true,
    confirm: false,
    numbered: false,
    auto: true,
  });
  const [progress, setProgress] = useStored('wang-study', {});
  const [tab, setTab] = useState(0);
  const [page, setPage] = useState(0),
    [modal, setModal] = useState(null),
    [detail, setDetail] = useState(null);
  const [show, setShow] = useState(false),
    [selected, setSelected] = useState(null);
  const { moves, side, level, base } = game;
  const win = outcome(moves),
    human = turn(moves) === side;
  const active = page === 0 && !detail && !modal && !win;
  const tutoring = level === 1 && prefs.auto;
  const analysis = useAnalysis(moves, active ? (human ? (show || tutoring ? 3 : 0) : level) : 0);
  const best = analysis?.lines[0];
  function reset() {
    setShow(false);
    setSelected(null);
  }
  function navigate(p) {
    setPage(p);
    setDetail(null);
    setModal(null);
    reset();
  }
  function change(key) {
    setPrefs({ ...prefs, [key]: !prefs[key] });
    if (key === 'sound') tap(!prefs.sound);
  }
  function place(p) {
    if (!active || moves.includes(p) || p == null) return;
    tap(prefs.sound, turn(moves));
    setGame({ ...game, moves: [...moves, p] });
    reset();
  }
  useEffect(() => {
    if (human || !best || !active) return;
    const id = setTimeout(() => place(best.line[0]), level === 1 ? 480 : 260);
    return () => clearTimeout(id);
  }, [best, human, active, level, moves]);
  function undo() {
    const n = moves.length - (human ? 2 : 1);
    if (n < base) return;
    setGame({ ...game, moves: moves.slice(0, n) });
    reset();
  }
  function start(g) {
    if (moves.length > base) setSaved([{ ...game, date: Date.now() }, ...saved].slice(0, 30));
    setGame(g);
    navigate(0);
  }
  function back() {
    if (modal) setModal(null);
    else if (detail) setDetail(detail.parent || null);
    else if (selected !== null) setSelected(null);
    else if (page) navigate(0);
    else return false;
    return true;
  }
  useEffect(() => {
    window.wangBack = back;
    const key = (e) => {
      if (e.key === 'Escape' && !modal) back();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const solve = (i, ok, solo = false) => {
    if (progress[i] === 'solo' || (!ok && cleared(progress[i]))) return;
    setProgress({ ...progress, [i]: ok ? (solo ? 'solo' : 'done') : 'wrong' });
  };
  const ready = human && !win;
  const tip = ready && (show || tutoring) ? matchCourse(moves, best) : null;
  const [theme, note] = win
    ? [
        result(win, side),
        win === 3
          ? '棋盘已满，双方都没连成五子。'
          : win === side
            ? '漂亮！你在 ' +
              name(moves[moves.length - 1]) +
              ' 连成了五子。去复盘看看，哪一手让对方来不及防守？'
            : '电脑在 ' +
              name(moves[moves.length - 1]) +
              ' 连成了五子。试试回到上一手，看看还能不能防住。',
      ]
    : !human
      ? ['电脑思考中', '想想对手最需要防哪里，你又准备接着下在哪儿？']
      : show && best
        ? inspect(moves, best.line[0])
        : show
          ? ['正在推演', '我在检查双方的进攻和防守路线…']
          : selected !== null
            ? [
                '已选 ' + name(selected),
                '再点一次这个位置即可落子，也可以点「推演几步」和我的建议比一比。',
              ]
            : level === 1 && moves.length === starter.length && game.mode === '教学局'
              ? ['教学局', '试试一子两用！找一个交叉点，让黑棋同时形成冲四和活三。']
              : tutoring
                ? tip
                  ? [tip.tag, tip.note]
                  : hint(moves, best)
                : [
                    level === 3 ? '高级挑战' : '独立思考',
                    '轮到你执' + color(side) + '落子。先看有没有必须防守的地方，想听建议时随时叫我！',
                  ];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page, detail]);
  const detailProps = { prefs, back, level, start, open: setDetail };
  const canUndo = moves.length - (human ? 2 : 1) >= base;
  function review(g) {
    setDetail({ kind: 'review', game: g });
    setPage(2);
  }
  return (
    <>
      <Header
        page={page}
        navigate={navigate}
        sound={prefs.sound}
        toggle={() => change('sound')}
        settings={() => setModal('settings')}
      />
      {detail?.kind === 'course' ? (
        <Course
          key={progressKey(detail.course, detail.branch)}
          {...detailProps}
          {...detail}
          progress={progress}
          solve={solve}
        />
      ) : detail?.kind === 'analysis' ? (
        <Analysis
          key={detail.moves.length}
          {...detailProps}
          info={detail}
          play={(p) => {
            tap(prefs.sound, side);
            setGame({ ...game, moves: [...moves, p] });
            navigate(0);
          }}
        />
      ) : detail?.kind === 'review' ? (
        <Replay {...detailProps} info={detail} />
      ) : detail?.kind === 'lesson' ? (
        <Practice {...detailProps} index={detail.index} solve={solve} />
      ) : page === 1 ? (
        <School
          tab={tab}
          setTab={setTab}
          progress={progress}
          open={setDetail}
          rules={() => setModal('rules')}
        />
      ) : page === 2 ? (
        <Records game={game} saved={saved} review={review} />
      ) : (
        <main className="arena">
          <div className="status paper">
            <b>
              <Stone side={side} />你
            </b>
            <div aria-live="polite">
              <i />
              {win ? '对局结束' : human ? '轮到你落子' : '电脑思考中'}
              <span>第 {moves.length + (win ? 0 : 1)} 手</span>
            </div>
            <b>
              电脑
              <Stone side={3 - side} />
            </b>
          </div>
          <div className="difficulty paper">
            <Difficulty
              value={level}
              onChange={(n) => {
                setGame({ ...game, level: n });
                reset();
              }}
            />
          </div>
          <Board
            moves={moves}
            onPlay={
              ready
                ? (p) => {
                    if (prefs.confirm && selected !== p) {
                      setSelected(p);
                      return;
                    }
                    place(p);
                  }
                : null
            }
            mark={show ? best?.line[0] : null}
            numbered={prefs.numbered}
            preview={selected}
          />
          <div className="side">
            <Coach
              actions={
                win ? (
                  <>
                    <button className="cream" onClick={() => review(game)}>
                      <History />
                      复盘本局
                    </button>
                    <button
                      className="gold"
                      onClick={() => start({ ...game, moves: [], base: 0, mode: '自由对弈' })}
                    >
                      再来一局
                    </button>
                  </>
                ) : (
                  <>
                    <button className="gold" disabled={!ready} onClick={() => setShow(!show)}>
                      {show ? <Eye /> : <Lightbulb />}
                      {show ? '收起提示' : '提示落点'}
                    </button>
                    <button
                      className="mint"
                      disabled={!ready}
                      onClick={() => setDetail({ kind: 'analysis', moves, extra: selected })}
                    >
                      <GitBranch />
                      推演几步
                    </button>
                  </>
                )
              }
            >
              <p>
                {show && best && ready ? (
                  <strong>
                    推荐 {name(best.line[0])} · {theme}
                  </strong>
                ) : (
                  <strong>{theme}</strong>
                )}
                <Rich text={note} />
              </p>
              {tip && selected === null && (
                <button
                  className="learn-tip"
                  onClick={() => setDetail({ kind: 'course', course: tip.course, branch: 0 })}
                >
                  <BookOpen />
                  练一练 · {tip.course.title}
                  <ChevronRight />
                </button>
              )}
            </Coach>
            <div className="row actions">
              <button className="cream" disabled={!canUndo} onClick={undo}>
                <Undo2 />
                悔棋
              </button>
              <button className="green" onClick={() => setModal('new')}>
                <RotateCcw />
                新对局
              </button>
            </div>
          </div>
        </main>
      )}
      {modal === 'new' && <NewGame game={game} start={start} close={back} />}
      {modal === 'settings' && (
        <Dialog title="对弈设置" close={back}>
          {[
            ['sound', '落子音效'],
            ['confirm', '点两次确认落子'],
            ['numbered', '显示落子顺序'],
            ['auto', '初级自动讲棋'],
          ].map(([k, t]) => (
            <button
              key={k}
              className="option"
              role="switch"
              aria-checked={prefs[k]}
              onClick={() => change(k)}
            >
              {t}
              <i />
            </button>
          ))}
          <button className="option" onClick={() => setModal('rules')}>
            五子棋规则
            <ChevronRight />
          </button>
          <small>五子棋汪 1.1 · 棋局和学习进度仅保存在本机</small>
        </Dialog>
      )}
      {modal === 'rules' && (
        <Dialog title="五子棋规则" close={back}>
          <div className="rules">
            <p>
              本局使用 15 × 15
              自由规则。黑先白后，在空的交叉点落子。横、竖或斜向连续五子及以上即胜。没有禁手，满盘无人连五为和棋。
            </p>
            <p>
              <b>活三</b> 再加一子就能形成两端都空的四连。
              <br />
              <b>冲四</b> 只差一格就能成五，对手通常必须堵。
              <br />
              <b>活四</b> 两端都能成五，对手一次只能堵一边。
            </p>
            <p>
              小红点标记最新一手。点「提示落点」看推荐位置，点「推演几步」试下和对比。推演是限时搜索的参考路线，对手可能另有应法。
            </p>
          </div>
          <button className="green full" onClick={back}>
            知道了
          </button>
        </Dialog>
      )}
    </>
  );
}
function Rich({ text }) {
  return text
    .split(/(冲四|活三|双杀|连五|活四|[A-O]\d+)/g)
    .map((s, i) => (i % 2 ? <em key={i}>{s}</em> : s));
}
function NewGame({ game, start, close }) {
  const [side, setSide] = useState(game.side),
    [level, setLevel] = useState(game.level);
  return (
    <Dialog title="新对局" close={close}>
      <h3>对弈难度</h3>
      <Difficulty value={level} onChange={setLevel} />
      <p className="help">
        {
          [
            '自动讲棋，适合熟悉棋形。',
            '对手会预判你的回应，按需查看提示。',
            '对手会深入搜索和连续冲四，建议先独立思考。',
          ][level - 1]
        }
      </p>
      <h3>我的棋子</h3>
      <div className="row choose">
        {[1, 2].map((s) => (
          <button key={s} aria-pressed={s === side} onClick={() => setSide(s)}>
            <Stone side={s} />
            {s === 1 ? '执黑先手' : '执白后手'}
          </button>
        ))}
      </div>
      <button
        className="green full"
        onClick={() => start({ moves: [], level, side, base: side === 2 ? 1 : 0, mode: '自由对弈' })}
      >
        <Play />
        从空棋盘开始
      </button>
      <button className="text full" onClick={() => start(opening)}>
        重玩初级教学局
      </button>
      {game.moves.length > game.base && <small>当前棋局会自动存入「对局复盘」</small>}
    </Dialog>
  );
}
function SubHead({ back, title, tail }) {
  return (
    <div className="paper subhead">
      <button aria-label="返回" onClick={back}>
        <ArrowLeft />
      </button>
      <h2>{title}</h2>
      {tail}
    </div>
  );
}
function Analysis({ info, back, play }) {
  const { moves, parent } = info;
  const [extra, setExtra] = useState(info.extra ?? null),
    [selected, setSelected] = useState(info.extra ?? null),
    [step, jump] = useState(0);
  const a = useAnalysis(moves, 3, extra);
  const idx = Math.max(0, a?.lines.findIndex((x) => x.line[0] === selected) ?? 0);
  const choice = a?.lines[idx],
    line = choice?.line || [],
    shown = [...moves, ...line.slice(0, step)];
  const [title, desc] = choice ? inspect(moves, line[0]) : ['正在推演', '我在比较双方接下来的攻防路线…'];
  const contrast = compare(moves, choice, a?.lines[0]);
  const current = step ? inspect(shown.slice(0, -1), line[step - 1]) : null;
  function pick(p) {
    setExtra(p);
    setSelected(p);
    jump(0);
  }
  return (
    <main className="arena study">
      <SubHead
        back={back}
        title="推演几步"
        tail={
          <span>
            第 {moves.length + 1} 手 · {color(turn(moves))}方
          </span>
        }
      />
      <Board
        moves={shown}
        from={moves.length}
        onPlay={pick}
        mark={step === 0 ? line[0] : null}
        preview={extra}
      />
      <section className="paper sidebar">
        <h2>
          <GitBranch />
          比较落点
        </h2>
        <p className="help">点棋盘空位加入比较，原局不变。</p>
        <div className="options">
          {a?.lines.map(({ line: [p] }, i) => (
            <button
              key={p}
              aria-pressed={i === idx}
              onClick={() => {
                setSelected(p);
                jump(0);
              }}
            >
              {i === 0 ? '推荐' : p === extra ? (parent ? '实战' : '自选') : '备选'} {name(p)}
              {p === extra && i === 0 ? ' ✓' : ''}
            </button>
          ))}
        </div>
        <h3>
          {choice ? name(line[0]) + ' · ' : ''}
          {title}
        </h3>
        <p>
          <Rich text={desc} />
        </p>
        {contrast && (
          <p className="contrast">
            <Rich text={contrast} />
          </p>
        )}
        {choice && (
          <>
            <div className="variation">
              {line.map((p, i) => (
                <button key={p} aria-pressed={step === i + 1} onClick={() => jump(i + 1)}>
                  <Stone side={1 + ((moves.length + i) % 2)} />
                  {name(p)}
                </button>
              ))}
            </div>
            <Steps step={step} max={line.length} jump={jump} />
            <p className="help">
              {current
                ? color(turn(shown.slice(0, -1))) + ' ' + name(line[step - 1]) + ' · ' + current[1]
                : choice.proof
                  ? '已核对连续先手路线。点箭头逐手查看。'
                  : '本机搜索 ' + a.depth + ' 层，显示其中一种应法。'}
            </p>
            {parent ? (
              <button className="mint full" onClick={back}>
                返回复盘
              </button>
            ) : (
              <button className="green full" onClick={() => play(line[0])}>
                实战落子 {name(line[0])}
              </button>
            )}
          </>
        )}
      </section>
    </main>
  );
}
function School({ tab, setTab, progress, open, rules }) {
  const routes = courses.flatMap((c) => c.routes.map((_, i) => progressKey(c, i)));
  const passed = routes.filter((k) => cleared(progress[k])).length;
  const done = lessons.filter((_, i) => progress[i] === 'done').length;
  return (
    <main className="paper library">
      <div className="lib-top">
        <img src={coach} alt="" />
        <div>
          <h1>战术课堂</h1>
          <p>
            {tab === 2 ? (
              <>
                已掌握 {done} / {lessons.length} 个棋形
              </>
            ) : (
              <>
                已完成 {passed} / {routes.length} 条变化
              </>
            )}
          </p>
        </div>
        <button className="cream" onClick={rules}>
          <BookOpen />
          规则速查
        </button>
      </div>
      <Curriculum tab={tab} setTab={setTab} open={open} progress={progress} />
      {tab === 2 &&
        levels.map((label, k) => (
          <section key={label}>
            <h2>
              {label} · {['连五与防守', '先手与空间', '组合进攻'][k]}
            </h2>
            <div className="lesson-grid">
              {lessons.map(
                ({ title, level }, i) =>
                  level === k + 1 && (
                    <button key={i} onClick={() => open({ kind: 'lesson', index: i })}>
                      <b>{String(i + 1).padStart(2, '0')}</b>
                      {title}
                      {progress[i] === 'done' ? (
                        <Check />
                      ) : progress[i] === 'wrong' ? (
                        <small>重练</small>
                      ) : (
                        <ChevronRight />
                      )}
                    </button>
                  ),
              )}
            </div>
          </section>
        ))}
      <section>
        <h2>
          <Trophy />
          CodeCup 2020 · 冠军棋谱
        </h2>
        <div className="classics">
          {classics.map((g) => (
            <button key={g.id} onClick={() => open({ kind: 'review', game: g })}>
              <NotebookTabs />
              {g.title}
              <small>{g.moves.length} 手</small>
              <ChevronRight />
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
function Practice({ index, open, solve, back, prefs, start }) {
  const l = lessons[index];
  const [guess, setGuess] = useState(null),
    [reveal, setReveal] = useState(false);
  const correct = l.answers.includes(guess);
  function tryPoint(p) {
    tap(prefs.sound);
    setGuess(p);
    solve(index, l.answers.includes(p));
  }
  function reset() {
    setGuess(null);
    setReveal(false);
  }
  return (
    <main className="arena study">
      <SubHead
        title={l.title}
        tail={
          <span>
            {levels[l.level - 1]} · {index + 1} / {lessons.length}
          </span>
        }
        back={back}
      />
      <Board
        moves={correct ? [...l.moves, guess] : l.moves}
        onPlay={correct ? null : tryPoint}
        preview={!correct ? guess : null}
        showLast={correct}
        mark={!correct && reveal ? l.answers[0] : null}
      />
      <div className="side">
        <Coach
          actions={
            <>
              {correct ? (
                <>
                  <button className="cream" onClick={reset}>
                    再练一次
                  </button>
                  <button
                    className="green"
                    onClick={() => {
                      reset();
                      if (index + 1 < lessons.length) open({ kind: 'lesson', index: index + 1 });
                      else back();
                    }}
                  >
                    {index === lessons.length - 1 ? '完成练习' : '下一题'}
                    <ArrowRight />
                  </button>
                </>
              ) : (
                <>
                  <button className="gold" onClick={() => setReveal(!reveal)}>
                    <Lightbulb />
                    {reveal ? '收起提示' : '提示落点'}
                  </button>
                  <button className="cream" onClick={back}>
                    返回课堂
                  </button>
                </>
              )}
            </>
          }
        >
          <p>
            <strong>
              {correct ? '答对了！' : guess !== null ? name(guess) + ' 再想想' : '执黑找一手'}
            </strong>
            <Rich text={correct ? l.reason : l.clue} />
          </p>
          {!correct && guess !== null && <p className="help">{inspect(l.moves, guess)[1]}</p>}
        </Coach>
        <button
          className="green full"
          onClick={() =>
            start({ moves: l.moves, base: l.moves.length, mode: l.title, side: 1, level: l.level })
          }
        >
          <Play />
          从题面开始对弈
        </button>
      </div>
    </main>
  );
}
function Records({ game, saved, review }) {
  const items = [game, ...saved].filter((g) => g.moves.length);
  return (
    <main className="paper library history">
      <div className="lib-top">
        <img src={coach} alt="" />
        <div>
          <h1>对局复盘</h1>
          <p>保留本局和最近 30 局，随时回到关键一手。</p>
        </div>
      </div>
      {items.map((g, i) => (
        <button className="record" key={i} onClick={() => review(g)}>
          <Stone side={g.side} />
          <span>
            <b>
              {g.mode} · {levels[g.level - 1]}
            </b>
            <small>
              {g === game ? '当前棋局' : new Date(g.date).toLocaleString('zh-CN')} · {g.moves.length} 手
            </small>
          </span>
          <em>
            {result(outcome(g.moves), g.side) === '进行中' && g !== game
              ? '未完局'
              : result(outcome(g.moves), g.side)}
          </em>
          <ChevronRight />
        </button>
      ))}
      {!items.length && <p>还没有落子。开始对弈后，棋谱会自动出现在这里。</p>}
    </main>
  );
}
function Replay({ info, back, open, start, level }) {
  const g = info.game,
    [step, jump] = useState(info.step ?? g.start ?? g.moves.length);
  const shown = g.moves.slice(0, step),
    p = g.moves[step],
    last = g.moves[step - 1];
  const end = outcome(shown);
  const keyMove = useMemo(() => (g.id ? null : turningPoint(g)), [g]);
  const review = step ? inspect(shown.slice(0, -1), last) : null;
  function useThis() {
    start({ moves: shown, base: step, mode: '复盘续弈', side: turn(shown), level: g.level || level });
  }
  return (
    <main className="arena study">
      <SubHead
        title={g.title || '逐手复盘'}
        tail={<span>{g.id ? 'CodeCup 2020' : g.mode}</span>}
        back={back}
      />
      <Board moves={shown} numbered />
      <section className="paper sidebar">
        <h2>
          <History />
          {step ? '第 ' + step + ' 手 · ' + color(3 - turn(shown)) + ' ' + name(last) : '开局'}
        </h2>
        <Steps step={step} max={g.moves.length} jump={jump} />
        <input
          type="range"
          aria-label="回放进度"
          value={step}
          min="0"
          max={g.moves.length}
          onChange={(e) => jump(Number(e.target.value))}
        />
        {keyMove &&
          (step === keyMove.step ? (
            <p className="contrast">
              <b>第 {step + 1} 手 · </b>
              <Rich text={keyMove.reason} />
            </p>
          ) : (
            <button className="text keyMove" onClick={() => jump(keyMove.step)}>
              <Lightbulb />
              回看关键手 · 第 {keyMove.step + 1} 手<ChevronRight />
            </button>
          ))}
        <h3>
          <PawPrint />
          汪教练 · {review?.[0] || '布局'}
        </h3>
        <p>
          <Rich text={g.notes?.[step] || review?.[1] || '点击下一手，跟着棋谱一起看。'} />
        </p>
        {g.id && (
          <small>
            OOOOO 对 {g.rival} · 第 {g.id} 局<br />
            保留实战落子顺序，移至 15 路棋盘。
          </small>
        )}
        {!end ? (
          <>
            <p className="help">
              轮到{color(turn(shown))}棋{p != null ? '，实战下一手为 ' + name(p) : ''}。
            </p>
            <button
              className="mint full"
              onClick={() =>
                open({ kind: 'analysis', moves: shown, extra: p, parent: { ...info, step } })
              }
            >
              <GitBranch />
              比较下一手
            </button>
            <button className="green full" onClick={useThis}>
              <Play />
              从这里执{color(turn(shown))}续弈
            </button>
          </>
        ) : (
          <button className="green full" onClick={() => jump(Math.max(0, step - 2))}>
            回看最后两手
          </button>
        )}
      </section>
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);
