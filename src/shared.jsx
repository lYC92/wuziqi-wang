import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Sprout,
  Mountain,
  Crown,
  ArrowLeft,
  ArrowRight,
  ChevronsLeft,
  ChevronsRight,
  Volume2,
  VolumeX,
  Settings,
  BookOpen,
  Swords,
  History,
  PawPrint,
} from 'lucide-react';
import { name, turn, boardOf, connected, indices, color } from './board.js';
import { analyze } from './engine.js';
import { levels } from './lessons.js';
import coach from '../assets/coach.webp';
import brand from '../assets/brand.svg';

let audio;
export function tap(sound, side = 1) {
  if (!sound) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime;
    for (const f of [side === 1 ? 470 : 640, 1270, 2310]) {
      const o = audio.createOscillator(),
        g = audio.createGain();
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.67, t + 0.045);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + 0.1);
    }
  } catch {
    /* Silent on platforms without Web Audio. */
  }
}
export function useStored(key, initial, valid = () => true) {
  const [v, set] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value != null && valid(value) ? value : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* Private browsing */
    }
  }, [key, v]);
  return [v, set];
}
const workerURL = URL.createObjectURL(new Blob([WORKER_CODE], { type: 'text/javascript' }));
export function useAnalysis(moves, level = 3, extra = null) {
  const key = JSON.stringify([moves, level, extra]);
  const [res, set] = useState(null);
  useEffect(() => {
    if (!level) return;
    const options = { level, extra };
    let active = true,
      worker;
    function finish(data) {
      if (active) set({ key, data });
      worker?.terminate();
    }
    function fallback() {
      if (active) finish(analyze(moves, { ...options, ms: 280 }));
    }
    try {
      worker = new Worker(workerURL);
      worker.onmessage = (e) => finish(e.data);
      worker.onerror = fallback;
      worker.postMessage({ moves, options });
    } catch {
      fallback();
    }
    return () => {
      active = false;
      worker?.terminate();
    };
  }, [key]);
  return res?.key === key ? res.data : null;
}
export function Header({ page, navigate, sound, toggle, settings }) {
  return (
    <header>
      <div className="top">
        <img src={brand} className="brand" alt="五子棋汪" />
        <nav aria-label="主菜单">
          {[
            [Swords, '人机对弈'],
            [BookOpen, '战术课堂'],
            [History, '对局复盘'],
          ].map(([Icon, t], i) => (
            <button key={t} aria-current={i === page ? 'page' : undefined} onClick={() => navigate(i)}>
              <Icon />
              {t}
            </button>
          ))}
        </nav>
        <div className="tools">
          <button aria-label={sound ? '关闭音效' : '开启音效'} onClick={toggle}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button aria-label="设置" onClick={settings}>
            <Settings />
          </button>
        </div>
      </div>
    </header>
  );
}
export function Difficulty({ value, onChange }) {
  return (
    <div className="levels" role="group" aria-label="对弈难度">
      {levels.map((label, i) => {
        const Icon = [Sprout, Mountain, Crown][i];
        return (
          <button key={i} aria-pressed={value === i + 1} onClick={() => onChange(i + 1)}>
            <Icon />
            {label}
          </button>
        );
      })}
    </div>
  );
}
export function Board({ moves, onPlay, mark, numbered, from, preview, showLast = true }) {
  const b = boardOf(moves),
    last = moves[moves.length - 1],
    line = connected(b, last);
  const [focus, setFocus] = useState(112);
  function keyboard(e, i) {
    const offset = { ArrowUp: -15, ArrowDown: 15, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (offset && indices.includes(i + offset)) {
      e.preventDefault();
      setFocus(i + offset);
      e.currentTarget.parentElement.children[i + offset].focus();
    }
  }
  return (
    <div className="board" aria-label="15 路五子棋盘">
      <svg className="grid" viewBox="0 0 160 160" aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => {
          let a = 10 + i * 10;
          return (
            <g key={i}>
              <path d={`M10 ${a}H150 M${a} 10V150`} strokeWidth={i === 0 || i === 14 ? 0.52 : 0.31} />
              {[4.5, 155.5].map((pos) => (
                <g key={pos}>
                  <text x={a} y={pos + 0.2}>
                    {String.fromCharCode(65 + i)}
                  </text>
                  <text x={pos} y={a + 0.2}>
                    {15 - i}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        {[
          [40, 40],
          [120, 40],
          [80, 80],
          [40, 120],
          [120, 120],
        ].map(([x, y]) => (
          <circle key={x + '-' + y} cx={x} cy={y} r={1.12} />
        ))}
      </svg>
      <div className={'points turn' + turn(moves)}>
        {indices.map((i) => {
          const k = moves.indexOf(i),
            number = k >= from ? k - from + 1 : numbered ? k + 1 : null;
          return (
            <button
              key={i}
              aria-label={name(i) + (b[i] ? ' ' + color(b[i]) + '棋' : '')}
              tabIndex={onPlay && i === focus ? 0 : -1}
              aria-disabled={!!b[i] || !onPlay}
              className={line.includes(i) ? 'winning' : ''}
              onKeyDown={(e) => keyboard(e, i)}
              onClick={() => !b[i] && onPlay?.(i)}
            >
              {b[i] ? (
                <span className={'stone s' + b[i] + (i === last && showLast ? ' latest' : '')}>
                  {number || null}
                </span>
              ) : i === mark ? (
                <i className="marker" />
              ) : i === preview ? (
                <i className="pick" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function Stone({ side }) {
  return <span className={'stone s' + side} />;
}
export function Coach({ children, actions, title = '汪教练' }) {
  return (
    <div className="mentor">
      <div className="portrait">
        <img alt="拿着教鞭的汪教练" src={coach} />
        <i />
        <i />
        <i />
      </div>
      <section className="paper coach">
        <h2>
          <PawPrint />
          {title}
        </h2>
        <div className="advice" aria-live="polite">
          {children}
        </div>
        {actions && <div className="row">{actions}</div>}
      </section>
    </div>
  );
}
export function Dialog({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="dialog-heading">
          <h2>{title}</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Steps({ step, max, jump }) {
  return (
    <div className="steps">
      <button disabled={!step} aria-label="回到起点" onClick={() => jump(0)}>
        <ChevronsLeft />
      </button>
      <button disabled={!step} aria-label="上一手" onClick={() => jump(step - 1)}>
        <ArrowLeft />
      </button>
      <span>
        {step} / {max}
      </span>
      <button disabled={step === max} aria-label="下一手" onClick={() => jump(step + 1)}>
        <ArrowRight />
      </button>
      <button disabled={step === max} aria-label="跳到最后" onClick={() => jump(max)}>
        <ChevronsRight />
      </button>
    </div>
  );
}
