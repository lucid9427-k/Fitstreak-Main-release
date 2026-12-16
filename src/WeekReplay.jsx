import { TrailMap } from './TrailMap.jsx';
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

// Replay uses fictional entries and a changing end date. It never writes to the user’s log.
export function WeekReplay({ weekEntries, getSmartAlerts, onExit }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (!playing || day === 6) return;
    const timer = window.setTimeout(() => setDay(day + 1), 4000);
    return () => window.clearTimeout(timer);
  }, [day, playing]);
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
        <div className="timer-actions">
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
      <TrailMap
        activities={activities}
        goal={150}
        today={end}
        end={dates[6]}
        weekEntries={weekEntries}
        replay
      />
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
