import React, { useEffect, useRef, useState } from 'react';
import { ActivityPicker, CATEGORIES } from './ActivityPicker.jsx';
import { tap } from './feedback.js';
import { feedback, SessionRhythm } from './Rhythm.jsx';
import { store } from './storage.js';
import { useHydration } from './Reminders.jsx';
import { MIN_ACTIVITY_MINUTES } from './week.js';

const TIMER_STORAGE_KEY = 'fitstreak-timer-v1';
const MAX_TIMER_MS = 600 * 60_000;
const emptyTimer = () => ({
  status: 'idle',
  elapsedMs: 0,
  startedAt: null,
  category: CATEGORIES[0],
});
// Restore a saved session paused so time spent away from the app does not count as exercise.
export function readTimer() {
  try {
    const saved = JSON.parse(store.get(TIMER_STORAGE_KEY) || 'null');
    if (!saved || !['running', 'paused'].includes(saved.status)) return emptyTimer();
    return {
      status: 'paused',
      elapsedMs: Number.isFinite(saved.elapsedMs) ? Math.max(0, saved.elapsedMs) : 0,
      startedAt: null,
      category: CATEGORIES.includes(saved.category) ? saved.category : CATEGORIES[0],
    };
  } catch {
    return emptyTimer();
  }
}
export function ActivityTimer({
  onLive,
  away,
  notify,
  volume,
  entries,
  onReview,
  hydration,
  recent,
}) {
  const [timer, setTimer] = useState(readTimer);
  const shortAlert = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const live = timer.status !== 'idle';
  useEffect(() => onLive(live), [live, onLive]);
  useEffect(() => setExpanded(false), [away]);
  useHydration(timer, hydration, notify);
  useEffect(() => {
    store.set(TIMER_STORAGE_KEY, JSON.stringify(timer));
  }, [timer]);
  useEffect(() => {
    if (timer.status !== 'running') return;
    const interval = window.setInterval(
      () =>
        setTimer((current) => {
          if (current.status !== 'running') return current;
          const now = Date.now();
          // A browser may delay a timer callback. Measure the actual time since the last update.
          const nextElapsed = Math.min(
            MAX_TIMER_MS,
            current.elapsedMs + Math.max(0, now - current.startedAt),
          );
          return nextElapsed >= MAX_TIMER_MS
            ? { ...current, status: 'paused', elapsedMs: MAX_TIMER_MS, startedAt: null }
            : { ...current, elapsedMs: nextElapsed, startedAt: now };
        }),
      1000,
    );
    return () => window.clearInterval(interval);
  }, [timer.status]);
  const elapsedMs =
    timer.elapsedMs +
    (timer.status === 'running' && timer.startedAt ? Math.max(0, Date.now() - timer.startedAt) : 0);
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const remainingSeconds = Math.max(0, MIN_ACTIVITY_MINUTES * 60 - totalSeconds);
  const displayTime = `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
  const pause = () =>
    setTimer((current) => ({
      ...current,
      status: 'paused',
      elapsedMs: current.elapsedMs + Math.max(0, Date.now() - current.startedAt),
      startedAt: null,
    }));
  const start = () =>
    setTimer((current) => ({ ...current, status: 'running', startedAt: Date.now() }));
  const finish = () => {
    const runningMs = timer.status === 'running' ? Math.max(0, Date.now() - timer.startedAt) : 0;
    const measuredMs = Math.min(MAX_TIMER_MS, timer.elapsedMs + runningMs);
    // Count completed minutes only. At 1:59 the timer pauses for the warning. At 2:00 review opens.
    const minutes = Math.floor(measuredMs / 60_000);
    tap();
    setTimer({ ...timer, status: 'paused', elapsedMs: measuredMs, startedAt: null });
    if (minutes < MIN_ACTIVITY_MINUTES) {
      setExpanded(true);
      shortAlert.current.showModal();
      return;
    }
    const clearTimer = () => {
      const cleared = emptyTimer();
      store.set(TIMER_STORAGE_KEY, JSON.stringify(cleared));
      setTimer(cleared);
    };
    onReview(timer.category, minutes, clearTimer);
  };
  function reset() {
    tap();
    setTimer(emptyTimer());
  }
  return (
    <article
      id="session-tracker"
      tabIndex={-1}
      aria-label="Session tracker"
      className="panel timer-panel"
      data-live={live}
      data-expanded={expanded}
    >
      {away && live && (
        <button
          className="mini-title"
          title="Session controls"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {timer.category} {expanded ? '▾' : '▴'}
        </button>
      )}
      <h3>Track a session</h3>
      <ActivityPicker
        value={timer.category}
        recent={recent}
        disabled={timer.status === 'running'}
        onChange={(category) => setTimer((current) => ({ ...current, category }))}
      />
      <output className="timer-readout" aria-label={`Elapsed time ${displayTime}`} aria-live="off">
        {displayTime}
      </output>
      <div className="timer-actions">
        {timer.status === 'running' ? (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              feedback();
              pause();
            }}
          >
            Pause
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            onClick={() => {
              feedback();
              start();
            }}
            disabled={timer.elapsedMs >= MAX_TIMER_MS}
          >
            {timer.status === 'paused' ? 'Resume' : 'Start timer'}
          </button>
        )}
        {timer.status !== 'idle' && (
          <>
            <button type="button" className="secondary" onClick={finish}>
              Review and log
            </button>
            <button type="button" className="quiet" onClick={reset}>
              Reset
            </button>
          </>
        )}
      </div>
      <dialog
        ref={shortAlert}
        role="alertdialog"
        aria-labelledby="minimum-title"
        aria-describedby="minimum-message"
      >
        <h2 id="minimum-title">Timer paused</h2>
        <p id="minimum-message">
          You need at least {MIN_ACTIVITY_MINUTES} minutes to log an activity. You have{' '}
          {Math.floor(remainingSeconds / 60)}:{String(remainingSeconds % 60).padStart(2, '0')} left.
        </p>
        <div className="form-actions">
          <button type="button" className="secondary" onClick={() => shortAlert.current.close()}>
            Keep paused
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              shortAlert.current.close();
              feedback();
              start();
            }}
          >
            Resume
          </button>
        </div>
      </dialog>
      <p className="timer-hint" role="status">
        {timer.elapsedMs >= MAX_TIMER_MS
          ? 'Maximum 600-minute session reached. Review or reset the timer.'
          : timer.status === 'running'
            ? remainingSeconds > 0
              ? `Review after ${MIN_ACTIVITY_MINUTES} minutes.`
              : 'Ready to review.'
            : timer.status === 'paused'
              ? 'Paused'
              : 'Review before saving.'}
      </p>
      {['Walking', 'Running'].includes(timer.category) && (
        <details className="rhythm-options" key={timer.category}>
          <summary>
            {timer.category === 'Walking' ? 'Walking beat' : 'Running beat and metronome'}
          </summary>
          <SessionRhythm
            volume={volume}
            key={timer.category}
            category={timer.category}
            entries={entries}
            status={timer.status}
          />
        </details>
      )}
    </article>
  );
}
