import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Lightbulb,
  Play,
  RotateCcw,
  ArrowLeft,
  Eye,
  GraduationCap,
  BookOpen,
  Trophy,
  Swords,
} from 'lucide-react';
import { Board, tap, Steps, Dialog, Stone } from './shared.jsx';
import { turn, name, color, outcome, indices } from './board.js';
import { inspect } from './coach.js';
import { tactics, openings } from './courses.js';
import { response, feedback, progressKey, cleared } from './training.js';
import coach from '../assets/coach.webp';

function Preview({ course }) {
  const moves = course.trio || course.base;
  const size = course.trio ? 5 : 9;
  const scale = 72 / size;
  const xy = (x) => 36 + (x - 7) * scale;
  return (
    <svg viewBox="0 0 72 72" className="mini-board" aria-hidden="true">
      {Array.from({ length: size }, (_, i) => {
        const axis = (i + 0.5) * scale;
        return <path key={i} d={`M0 ${axis}H72 M${axis} 0V72`} stroke="#a26330" strokeWidth=".65" />;
      })}
      {moves.map((p, i) => (
        <circle
          key={p}
          cx={xy(p % 15)}
          cy={xy(Math.floor(p / 15))}
          r={scale * 0.43}
          fill={i % 2 ? '#fffdf3' : '#30271e'}
          stroke={i % 2 ? '#a99370' : '#17100e'}
          strokeWidth=".6"
        />
      ))}
      {course.trio && (
        <circle cx={xy(moves[2] % 15)} cy={xy(Math.floor(moves[2] / 15))} r="2" fill="#ff7751" />
      )}
    </svg>
  );
}
export function Curriculum({ tab, setTab, open, progress }) {
  const pack = tab === 0 ? tactics : openings;
  return (
    <>
      <div className="curriculum-tabs">
        {[
          [Swords, '实战连招'],
          [GraduationCap, '经典开局'],
          [BookOpen, '基础棋形'],
        ].map(([Icon, label], i) => (
          <button key={label} aria-pressed={tab === i} onClick={() => setTab(i)}>
            <Icon />
            {label}
          </button>
        ))}
      </div>
      {tab !== 2 && (
        <>
          <p className="curriculum-guide">
            {tab === 0
              ? '你来下关键手，汪教练按示范棋谱应对。先独立算，再看提示。'
              : '红点标出黑第三手。每种开局练两种白棋应法，按自由规则续下。'}
          </p>
          <div className="course-grid">
            {pack.map((course) => {
              const states = course.routes.map((_, i) => progress[progressKey(course, i)]);
              const total = states.filter(cleared).length;
              const solo = states.every((s) => s === 'solo');
              return (
                <button
                  className="course"
                  key={course.id}
                  onClick={() =>
                    open({
                      kind: 'course',
                      course,
                      branch: Math.max(
                        0,
                        states.findIndex((s) => !cleared(s)),
                      ),
                    })
                  }
                >
                  <Preview course={course} />
                  <span>
                    <b>{course.title}</b>
                    <small>{course.caption}</small>
                    <i>
                      {course.trio
                        ? course.concept + ' · 两种应法'
                        : color(turn(course.base)) + '棋 · ' + course.routes[0].steps.length + ' 次判断'}
                    </i>
                    {solo ? (
                      <i className="complete">独立通关</i>
                    ) : total ? (
                      <i className="complete">
                        完成 {total}/{states.length}
                      </i>
                    ) : states.includes('wrong') ? (
                      <i>重练</i>
                    ) : null}
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
export function Course({ course, branch, progress, solve, open, back, start, prefs, level }) {
  const [played, setPlayed] = useState([]),
    [guess, setGuess] = useState(null),
    [clue, setClue] = useState(0);
  const [demo, setDemo] = useState(null),
    [aided, setAided] = useState(false),
    [payload, confirm] = useState(null);
  const [comment, setComment] = useState('');
  const route = course.routes[branch],
    key = progressKey(course, branch);
  const watching = demo !== null;
  const moves = course.base.concat(watching ? route.line.slice(0, demo) : played);
  const step = Math.floor(played.length / 2);
  const done = !!(played.length % 2);
  const question = route.steps[step];
  const expected = route.line[played.length];
  const side = turn(course.base);
  const changed = played.some((p, i) => p !== route.line[i]);
  const goal =
    changed && !done
      ? indices.find((p) => !moves.includes(p) && outcome([...moves, p]) === side)
      : expected;
  const helpers = course.trio ? '开局示例' : course.game ? '冠军实战' : '连招示范';
  function play(p) {
    const result = changed
      ? outcome([...moves, p]) === side
        ? [p]
        : null
      : response(moves, p, route, played.length, course.trio);
    setGuess(null);
    setClue(0);
    if (!result) {
      setGuess(p);
      setAided(true);
      solve(key, false);
      return;
    }
    tap(prefs.sound, side);
    setPlayed([...played, ...result]);
    setComment(
      result[0] !== p
        ? name(p) + ' 也是' + course.title + '。为方便跟谱，棋盘已转成示范方向。'
        : p === expected && !changed
          ? question[2]
          : inspect(moves, p)[1],
    );
    if (result.length === 1) solve(key, true, !aided);
  }
  function reset() {
    setPlayed([]);
    setComment('');
    setGuess(null);
    setClue(0);
    setDemo(null);
    setAided(false);
  }
  function toggleDemo() {
    setAided(true);
    setDemo(watching ? null : 0);
  }
  function practiceFrom() {
    const pos = guess !== null && !watching ? [...moves, guess] : moves;
    confirm({ moves: pos, side, base: pos.length, level, mode: course.title });
  }
  const pack = course.trio ? openings : tactics;
  const next =
    branch + 1 < course.routes.length
      ? { course, branch: branch + 1 }
      : pack.indexOf(course) < pack.length - 1
        ? { course: pack[pack.indexOf(course) + 1], branch: 0 }
        : null;
  const demoText =
    watching && demo
      ? demo % 2
        ? route.steps[(demo - 1) / 2][2]
        : inspect(moves.slice(0, -1), moves[demo - 1])[1]
      : course.lesson;
  return (
    <main className="arena study">
      <div className="paper subhead">
        <button aria-label="返回" onClick={back}>
          <ArrowLeft />
        </button>
        <h2>{course.title}</h2>
        <span>
          {watching
            ? '逐手示范'
            : done
              ? '本线完成'
              : color(side) + '棋 · 第 ' + (step + 1) + ' / ' + route.steps.length + ' 问'}
        </span>
      </div>
      <Board
        moves={moves}
        from={course.base.length}
        showLast={moves.length > course.base.length}
        preview={watching ? null : guess}
        mark={!watching && clue === 2 ? goal : null}
        onPlay={watching || done ? null : play}
      />
      <section className="paper sidebar train">
        <div className="teacher">
          <img src={coach} alt="" />
          <div>
            <b>汪教练</b>
            <small>
              {helpers} · {course.game ? 'CodeCup ' + course.game.id : course.concept}
            </small>
          </div>
          {!done && (
            <button className="watch" onClick={toggleDemo}>
              {watching ? <Swords /> : <Eye />}
              {watching ? '继续练' : '看示范'}
            </button>
          )}
        </div>
        {course.routes.length > 1 && (
          <div className="responses">
            {course.routes.map((r, i) => (
              <button
                key={i}
                aria-pressed={i === branch}
                onClick={() => {
                  if (i !== branch) open({ kind: 'course', course, branch: i });
                }}
              >
                {r.title}
                {cleared(progress[progressKey(course, i)]) && <Check />}
              </button>
            ))}
          </div>
        )}
        {watching ? (
          <>
            <Steps step={demo} max={route.line.length} jump={setDemo} />
            <p>
              <em>
                {demo
                  ? color(3 - turn(moves)) + ' ' + name(moves[moves.length - 1]) + ' · '
                  : '先看思路 · '}
              </em>
              {demoText}
            </p>
            <button className="green full" onClick={toggleDemo}>
              回到练习
            </button>
          </>
        ) : (
          <>
            <div className="trail" aria-label="练习进度">
              {route.steps.map((_, i) => (
                <i key={i} className={done || i < step ? 'passed' : i === step ? 'now' : ''} />
              ))}
            </div>
            <div aria-live="polite">
              {done ? (
                <>
                  <h3>
                    <Trophy />
                    {aided ? '完成这条变化' : '独立通关！'}
                  </h3>
                  <p>{comment}</p>
                  <p className="contrast">{course.lesson}</p>
                </>
              ) : (
                <>
                  {comment && (
                    <p className="previous">
                      <em>
                        {color(side)} {name(played[played.length - 2])} ·{' '}
                      </em>
                      {comment}
                    </p>
                  )}
                  <p className="ask">
                    {played.length > 0 && (
                      <b>
                        {color(3 - side)} {name(played[played.length - 1])}{' '}
                      </b>
                    )}
                    {question[0]}
                  </p>
                  {guess !== null && <p className="mistake">{feedback(moves, guess, course)}</p>}
                  {clue > 0 && (
                    <p className="contrast">
                      {clue === 2 ? '试试 ' + name(goal) + '。' : ''}
                      {question[1]}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="row drill-buttons">
              {!done ? (
                <button
                  className="gold"
                  onClick={() => {
                    setClue((clue + 1) % 3);
                    setAided(true);
                  }}
                >
                  <Lightbulb />
                  {['给个思路', '标出落点', '收起提示'][clue]}
                </button>
              ) : (
                <button
                  className="green"
                  onClick={() => (next ? open({ kind: 'course', ...next }) : back())}
                >
                  {next ? (next.course === course ? '换种应法' : '下一课') : '完成练习'}
                  <ChevronRight />
                </button>
              )}
              <button className="cream" onClick={reset}>
                <RotateCcw />
                重新练
              </button>
            </div>
          </>
        )}
        {!outcome(moves) && (
          <button className="text continue" onClick={practiceFrom}>
            <Play />
            {!watching && guess !== null ? '试下 ' + name(guess) : '从这里续弈'}
          </button>
        )}
      </section>
      {payload && (
        <Dialog title="转入人机对弈" close={() => confirm(null)}>
          <p>从当前棋形开始，轮到{color(turn(payload.moves))}棋。已落子的原对局会保留在复盘中。</p>
          <div className="row choose">
            {[1, 2].map((s) => (
              <button
                key={s}
                aria-pressed={s === payload.side}
                onClick={() => confirm({ ...payload, side: s })}
              >
                <Stone side={s} />
                我执{color(s)}
              </button>
            ))}
          </div>
          <button className="green full" onClick={() => start(payload)}>
            开始续弈
          </button>
        </Dialog>
      )}
    </main>
  );
}
