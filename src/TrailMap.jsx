import { GateProgress, Stars, Trophy } from './TrailRewards.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildTrail } from './trail.js';
import { DayLog } from './DayLog.jsx';
import { Traveller, TrailIntro, useTrailIntro } from './TrailIntro.jsx';
import { TrailScene } from './TrailScene.jsx';
import { milestones } from './milestones.js';
import { tap } from './feedback.js';
import './trail.css';

const dateLabel = (date) =>
  new Date(date + 'T12:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' });
const place = (node) => ({ left: node.position.x + '%', top: node.position.y + 'px' });

// The viewBox is 100 units wide. Match each percentage-based button centre
// with a curve endpoint and use vertical tangents for smooth bends.
function route(nodes) {
  return nodes
    .map(({ position: { x, y } }, i) => {
      if (!i) return 'M' + x + ' ' + y;
      const last = nodes[i - 1].position;
      const mid = (last.y + y) / 2;
      return `C${last.x} ${mid} ${x} ${mid} ${x} ${y}`;
    })
    .join(' ');
}

export function TrailMap({
  activities,
  goal,
  today,
  end = today,
  onAddDay,
  weekEntries,
  replay = false,
}) {
  const viewport = useRef(null);
  const road = useRef(null);
  const { phase, start, setPhase } = useTrailIntro(replay);
  const panel = useRef(null);
  const badges = milestones(activities, goal).filter((b) => b.earned && b.date);
  const nodes = buildTrail(activities, goal, today, end);
  // Each gate checks a different seven-day window using the dashboard's own rule.
  for (const node of nodes) {
    node.badges = badges.filter((b) => b.date === node.date);
    if (node.number % 7 || node.state === 'locked') continue;
    const total = weekEntries(activities, node.date).reduce((sum, a) => sum + a.duration, 0);
    node.gate = { total, cleared: total >= goal };
  }
  const [selected, select] = useState(today);
  const current = nodes.find((n) => n.state === 'today');
  const detail = nodes.find((n) => n.date === selected && n.state !== 'locked') || current;
  const entries = activities.filter((a) => a.date === detail.date);
  // Replay changes the reference day, never the saved log. Move within this
  // scroll area only, so the replay controls stay within reach.
  useEffect(() => {
    if (!replay) return;
    select(today);
    const box = viewport.current;
    box.scrollTo({ top: Math.max(0, current.position.y - box.clientHeight / 2), behavior: 'auto' });
  }, [today, replay]);
  useEffect(() => {
    panel.current.scrollTop = 0;
  }, [detail.date]);
  useEffect(() => {
    if (!replay && phase === 'ready') viewport.current.scrollTop = 0;
  }, [phase, replay]);
  const path = route(nodes);
  const previous = useRef(nodes);
  const [cleared, setCleared] = useState([]);
  useEffect(() => {
    const wins = nodes.filter((node) => {
      const old = previous.current.find((n) => n.date === node.date);
      return (
        old &&
        ((!old.minutes && node.minutes) ||
          node.stars > old.stars ||
          (!old.gate?.cleared && node.gate?.cleared))
      );
    });
    previous.current = nodes;
    if (!wins.length) return;
    setCleared(wins.map((n) => n.date));
  }, [activities, goal, today, end]);
  useEffect(() => {
    if (!cleared.length) return;
    const timer = setTimeout(() => setCleared([]), 850);
    return () => clearTimeout(timer);
  }, [cleared]);
  return (
    <div className="trail-layout">
      <div
        className="trail-scroll"
        ref={viewport}
        inert={phase !== 'ready' ? true : undefined}
        role="region"
        aria-label="14-day route"
        tabIndex={0}
      >
        <div className="trail-world">
          <TrailScene />
          <svg
            className="trail-route"
            viewBox="0 0 100 1750"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {nodes
              .filter((n) => n.comeback)
              .map((n) => {
                // A return from outside the window enters from below the map.
                const from = nodes[n.number - 2 - n.comeback]?.position ?? { x: 50, y: 1770 };
                const side = n.position.x > 50 ? 6 : 94;
                return (
                  <path
                    key={n.date}
                    className="trail-shortcut"
                    d={`M${from.x} ${from.y} C${side} ${from.y} ${side} ${n.position.y} ${n.position.x} ${n.position.y}`}
                  />
                );
              })}
            <path ref={road} d={path} stroke="var(--edge)" strokeWidth="29" />
            <path d={path} stroke="var(--road)" strokeWidth="23" />
            <path d={path} stroke="var(--paint)" strokeWidth="3" strokeDasharray="5 10" />
          </svg>
          {nodes
            .slice()
            .reverse()
            .map((node) => (
              <button
                type="button"
                key={node.date}
                className={'trail-stop ' + node.state}
                data-gate={node.number % 7 === 0}
                data-won={node.gate?.cleared}
                data-side={node.position.x > 50 ? 'left' : 'right'}
                data-cleared={cleared.includes(node.date)}
                style={place(node)}
                aria-pressed={detail.date === node.date}
                aria-current={node === current ? 'date' : undefined}
                disabled={node.state === 'locked'}
                aria-label={
                  dateLabel(node.date) +
                  ', ' +
                  node.state +
                  ', ' +
                  node.minutes +
                  ' minutes, ' +
                  node.stars +
                  ' stars' +
                  (node.gate ? ', weekly gate ' + node.gate.total + ' minutes' : '') +
                  (node.comeback ? ', comeback' : '') +
                  (node.badges.length ? ', milestone earned' : '')
                }
                onClick={() => {
                  tap();
                  select(node.date);
                }}
              >
                <span className="trail-disc">
                  {node.state === 'locked' ? (
                    <svg aria-hidden="true" width="20" viewBox="0 0 20 22">
                      <path
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        d="M5 10V7a5 5 0 1 1 10 0v3M3 10h14v10H3Z"
                      />
                    </svg>
                  ) : (
                    node.number
                  )}
                </span>
                {node.state !== 'locked' && <Stars count={node.stars} />}
                {node.gate && (
                  <span className="trail-cup">
                    <Trophy />
                  </span>
                )}
                {!node.gate && node.badges.length > 0 && (
                  <span className="trail-cup trail-flag" aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 28 28">
                      <path
                        d="M7 4v21M4 25h9"
                        fill="none"
                        stroke="var(--ink)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <path d="M8 4q5-3 9 0t8 0v12q-4 3-8 0t-9 0z" fill="#f47735" />
                      <path d="m11 10 3 3 6-6" fill="none" stroke="white" strokeWidth="2" />
                    </svg>
                  </span>
                )}
                {!!node.comeback && <span className="trail-return">↗ Return</span>}
                {cleared.includes(node.date) && <span className="trail-burst" aria-hidden="true" />}
                <span className="trail-date">{dateLabel(node.date)}</span>
              </button>
            ))}
          <Traveller
            viewport={viewport}
            road={road}
            phase={phase}
            setPhase={setPhase}
            first={nodes[0]}
            current={current}
          />
        </div>
      </div>
      <div className="trail-info" ref={panel} aria-live="polite">
        {phase !== 'ready' ? (
          <TrailIntro phase={phase} start={start} target={current.target} />
        ) : (
          <>
            <div className="trail-score">
              <strong>{nodes.reduce((sum, n) => sum + n.stars, 0)} / 42 stars</strong>
            </div>
            <b className="trail-kicker">
              {detail === current && !replay ? 'Today' : 'Day ' + detail.number} · {detail.target} min
              target
            </b>
            <GateProgress node={detail} goal={goal} />
            {detail.badges.length > 0 && (
              <div className="trail-prizes">
                {detail.badges.map((b) => (
                  <span key={b.key || b.title}>⚑ {b.title}</span>
                ))}
              </div>
            )}
            <DayLog detail={detail} entries={entries} quietDays={detail.comeback} onAddDay={onAddDay} />
            <details className="trail-guide">
              <summary>How to earn stars</summary>
              <p>Each day starts fresh. All sessions on the same date count together.</p>
              {[1, 1.5, 2].map((factor, i) => (
                <div key={i}>
                  <Stars count={i + 1} /> {Math.ceil(factor * detail.target)} minutes
                </div>
              ))}
              <p>
                Trophies mark weekly gates. Flags mark medals. A dotted shortcut celebrates a return
                after three quiet days.
              </p>
            </details>
            {!replay && (
              <button
                className="secondary trail-help"
                onClick={() => {
                  panel.current.scrollTop = 0;
                  select(today);
                  setPhase('guide');
                }}
              >
                Trail guide
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function TrailButton(props) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  return (
    <>
      <button
        type="button"
        className="trail-launch"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M6 19h11a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h10" />
          <circle cx="5" cy="19" r="2.5" />
          <circle cx="19" cy="5" r="2.5" />
        </svg>
        Trail map
      </button>
      {open &&
        createPortal(
          <dialog
            className="trail-dialog"
            ref={ref}
            aria-label="Trail map"
            onCancel={() => setOpen(false)}
            onClick={(e) => {
              if (e.target === ref.current) setOpen(false);
            }}
          >
            <div className="trail-header">
              <h2>14-day trail</h2>
              <button className="secondary" onClick={() => setOpen(false)}>
                Back to chain
              </button>
            </div>
            <TrailMap {...props} />
          </dialog>,
          document.body,
        )}
    </>
  );
}
