import { tap } from './feedback.js';
import React, { useEffect, useRef, useState } from 'react';

const dates = [
  '2026-12-07',
  '2026-12-08',
  '2026-12-09',
  '2026-12-10',
  '2026-12-11',
  '2026-12-12',
  '2026-12-13',
];
const sessions = [
  { date: dates[0], category: 'Walking', duration: 30 },
  { date: dates[4], category: 'Cycling', duration: 45 },
  { date: dates[5], category: 'Walking', duration: 35 },
  { date: dates[6], category: 'Sports', duration: 40 },
];

import { calendarGap } from './milestones.js';
export { calendarGap };

export function ComebackChain({ chain, activities, end, onAddDay }) {
  const [selected, select] = useState(null);
  const datesLogged = [...new Set(activities.map((a) => a.date))].sort();
  const gaps = new Map();
  datesLogged.slice(1).forEach((date, i) => {
    // A Monday session followed by a Friday session leaves three full days without activity.
    const quietDays = calendarGap(datesLogged[i], date) - 1;
    if (quietDays >= 3) gaps.set(date, quietDays);
  });
  const detail = chain.find((day) => day.date === selected);
  const entries = activities.filter((entry) => entry.date === selected);
  const hasMarker = chain.some((day) => gaps.has(day.date));
  return (
    <>
      <div className="chain-grid">
        {chain.map((day, index) => {
          const date = new Date(day.date + 'T12:00:00');
          const marker = gaps.has(day.date);
          const intensity = day.minutes >= 60 ? 4 : day.minutes >= 45 ? 3 : day.minutes >= 25 ? 2 : 1;
          const circle = (
            <i
              className={day.minutes ? 'active intensity-' + intensity : ''}
              data-today={day.date === end}
            />
          );
          return (
            <div
              className="chain-day"
              key={day.date}
              style={{ '--angle': ((index + 1) * 360) / 14 + 'deg' }}
            >
              <b>{date.toLocaleDateString('en', { weekday: 'short' }).slice(0, 2).toUpperCase()}</b>
              <button
                type="button"
                className={'day-button' + (marker ? ' comeback' : '')}
                aria-label={
                  (marker ? 'Comeback on ' : '') + date.toDateString() + ', ' + day.minutes + ' minutes'
                }
                aria-expanded={selected === day.date}
                onClick={() => {
                  tap();
                  select(selected === day.date ? null : day.date);
                }}
              >
                {circle}
              </button>
            </div>
          );
        })}
      </div>
      <div className="legend">
        <span>Minutes</span>
        {['1–24', '25–44', '45–59', '60+'].map((n, i) => (
          <span key={n}>
            <i className={'intensity-' + (i + 1)} />
            {n}
          </span>
        ))}
      </div>
      <small>Select a day for details.{hasMarker && ' A dot marks a comeback.'}</small>
      {detail && (
        <section key={selected} className="day-log" aria-label="Selected day">
          <div className="day-log-heading">
            <h3>
              {new Date(selected + 'T12:00:00').toLocaleDateString('en', {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </h3>
            <strong>{detail.minutes} min</strong>
          </div>
          {gaps.has(selected) && <p>First session after {gaps.get(selected)} quiet days.</p>}
          {entries.length ? (
            <ul>
              {entries.map((entry) => (
                <li key={entry.id || entry.category}>
                  <div>
                    <b>{entry.category}</b>
                    {entry.note && <small>{entry.note}</small>}
                  </div>
                  <span>{entry.duration} min</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>No activity logged for this day.</p>
          )}
          {onAddDay && (
            <button type="button" className="secondary" onClick={() => onAddDay(selected)}>
              Log activity for this day
            </button>
          )}
        </section>
      )}
    </>
  );
}

// Replay uses fictional entries and a changing end date. It never writes to the user’s log.
export function WeekReplay({ Hero, weekEntries, getSmartAlerts, onExit }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const [speed, setSpeed] = useState(1);
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (!playing || day === 6) return;
    const timer = window.setTimeout(() => setDay(day + 1), 4000 / speed);
    return () => window.clearTimeout(timer);
  }, [day, playing, speed]);
  const end = dates[day];
  const activities = sessions.filter((a) => a.date <= end);
  const minutes = weekEntries(activities, end).reduce((sum, a) => sum + a.duration, 0);
  const latest = activities[activities.length - 1];
  const step = (next) => {
    setPlaying(false);
    setDay(next);
  };
  return (
    <dialog
      ref={dialogRef}
      className="replay-dialog"
      aria-labelledby="replay-title"
      onCancel={(event) => {
        event.preventDefault();
        onExit();
      }}
    >
      <div className="panel replay-controls">
        <div className="replay-heading">
          <h2 id="replay-title">Sample replay</h2>
          <button type="button" className="secondary" onClick={onExit} autoFocus>
            Close replay
          </button>
        </div>
        <p>
          Day {day + 1} of 7 ·{' '}
          {new Date(end + 'T12:00:00').toLocaleDateString('en', {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          })}
        </p>
        <p>
          {latest.date === end
            ? latest.category + ' · ' + latest.duration + ' minutes'
            : 'No session logged.'}
        </p>
        <div className="replay-track" role="group" aria-label="Jump to a day">
          {dates.map((date, i) => {
            const short = new Date(date + 'T12:00:00').toLocaleDateString('en', { weekday: 'short' });
            return (
              <button
                key={date}
                className={i <= day ? 'visited' : ''}
                aria-current={i === day ? 'step' : undefined}
                aria-label={'Day ' + (i + 1) + ', ' + short}
                onClick={() => step(i)}
              >
                <b>{short}</b>
                <span>{Number(date.slice(-2))}</span>
              </button>
            );
          })}
        </div>
        <div className="timer-actions">
          <select
            aria-label="Replay speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            {[0.5, 1, 1.5, 2].map((rate) => (
              <option key={rate} value={rate}>
                {rate}×
              </option>
            ))}
          </select>
          <button className="secondary" disabled={day === 0} onClick={() => step(day - 1)}>
            Previous day
          </button>
          <button
            className="secondary"
            onClick={() => {
              if (day === 6) {
                setDay(0);
                setPlaying(true);
              } else setPlaying(!playing);
            }}
          >
            {day === 6 ? 'Replay again' : playing ? 'Pause replay' : 'Play replay'}
          </button>
          {day < dates.length - 1 && (
            <button className="secondary" onClick={() => step(day + 1)}>
              Next day
            </button>
          )}
        </div>
      </div>
      <Hero activities={activities} goal={150} minutes={minutes} end={end} replay />
      <article className="panel">
        <h3>Your week so far</h3>
        {getSmartAlerts({
          activityCount: activities.length,
          since: calendarGap(latest.date, end),
          minutes,
          goal: 150,
        }).map((message) => (
          <p className="alert-line" key={message}>
            {message}
          </p>
        ))}
      </article>
    </dialog>
  );
}
