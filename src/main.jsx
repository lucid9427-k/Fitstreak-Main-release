import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import { Sheet, GoalForm, Notice } from './Controls.jsx';
import { ActivityIcon } from './ActivityPicker.jsx';
import { readVolume, tap } from './feedback.js';
import { todayKey, restoreActivities, goalPercent } from './history.js';
import { feedback, FeedbackSettings, SessionRhythm } from './Rhythm.jsx';
import { ChartDetails, insights } from './Overview.jsx';
import { Dashboard } from './Dashboard.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { store } from './storage.js';
import { Welcome, Tour } from './GettingStarted.jsx';
import { newAwards } from './milestones.js';
import { Achievements, MilestonePanel, Celebration } from './Achievements.jsx';
import {
  distanceActivities,
  hasDistance,
  distanceError,
  pace,
  bestPaces,
  liftingActivities,
  hasWeight,
  validWeight,
  weightLimits,
  speedLimits,
  usesPace,
  distanceHint,
  longSession,
} from './pace.js';
import { Reminders, defaultReminders, reminderDue, useHydration } from './Reminders.jsx';
import brandMark from './rytmo.svg';
import { Navigation } from './Navigation.jsx';
import { ComebackChain, WeekReplay, calendarGap } from './WeekReplay.jsx';

const MIN_ACTIVITY_MINUTES = 2;
import { ActivityPicker, CATEGORIES, recentActivities } from './ActivityPicker.jsx';
const STORAGE_KEY = 'fitstreak-judge-v1';
// crypto.randomUUID only exists on secure (https or localhost) pages.
const newId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
// Move by local calendar days so a clock change cannot shift a session to another date.
const shiftKey = (key, amount) => {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + amount);
  return todayKey(date);
};
const emptyDraft = () => ({
  date: todayKey(),
  category: 'Walking',
  duration: '',
  energy: '3',
  note: '',
});

function sampleActivities() {
  return [
    {
      daysAgo: 0,
      category: 'Walking',
      duration: 30,
      distance: 3,
      energy: 4,
      note: 'Easy afternoon walk',
    },
    {
      daysAgo: 1,
      category: 'Cycling',
      duration: 40,
      distance: 12,
      energy: 5,
      note: 'Ride around the park',
    },
    { daysAgo: 3, category: 'Yoga', duration: 25, energy: 4, note: 'Short stretch session' },
    { daysAgo: 5, category: 'Running', duration: 35, distance: 5, energy: 3, note: 'Steady jog' },
    { daysAgo: 9, category: 'Walking', duration: 20, distance: 2, energy: 4, note: 'Morning loop' },
    {
      daysAgo: 12,
      category: 'Walking',
      duration: 24,
      distance: 2.5,
      energy: 5,
      note: 'Brisk riverside walk',
    },
    {
      daysAgo: 10,
      category: 'Walking',
      duration: 32,
      distance: 3,
      energy: 3,
      note: 'Easy trail walk',
    },
    {
      daysAgo: 11,
      category: 'Walking',
      duration: 18,
      distance: 1.8,
      energy: 4,
      note: 'Evening stroll',
    },
    {
      daysAgo: 13,
      category: 'Walking',
      duration: 26,
      distance: 2.7,
      energy: 4,
      note: 'Walk around the lake',
    },
  ].map((a, i) => ({ ...a, id: `sample-${i + 1}`, date: shiftKey(todayKey(), -a.daysAgo) }));
}

function readSaved() {
  try {
    const value = JSON.parse(store.get(STORAGE_KEY) || '{}');
    const legacyMode = ['light', 'dark', 'system'].includes(value.theme) ? value.theme : 'dark';
    const days = value.reminders?.days;
    const reminders = {
      days: Number.isInteger(days) && days >= 1 && days <= 7 ? days : defaultReminders.days,
      enabled: value.reminders?.enabled !== false,
      hydration: value.reminders?.hydration !== false,
    };
    return {
      reminders,
      activities: Array.isArray(value.activities) ? restoreActivities(value.activities) : [],
      goal: Number.isInteger(value.goal) && value.goal > 0 && value.goal <= 3000 ? value.goal : 150,
      theme: {
        scheme: value.theme?.scheme === 'amber' ? 'amber' : 'blue',
        mode: ['light', 'dark', 'system'].includes(value.theme?.mode) ? value.theme.mode : legacyMode,
      },
    };
  } catch {
    return {
      reminders: defaultReminders,
      activities: [],
      goal: 150,
      theme: { scheme: 'blue', mode: 'dark' },
    };
  }
}
function OverviewHeading({ onAdd, onSession, live, title, end = todayKey() }) {
  const start = shiftKey(end, -6);
  const label = (k) =>
    new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(
      new Date(`${k}T12:00:00`),
    );
  return (
    <div className="hero-top">
      <div>
        <h1>{title}</h1>
        <small>
          {label(start)} — {label(end)}
        </small>
      </div>
      <div className="hero-actions">
        <button className="primary" onClick={onAdd}>
          <span aria-hidden="true">＋ </span>Log an activity
        </button>
        <button className="secondary" onClick={onSession}>
          <span aria-hidden="true">▶ </span>
          {live ? 'View session' : 'Start a session'}
        </button>
      </div>
    </div>
  );
}
function StreakHero({ activities, goal, minutes, end = todayKey(), onAddDay, onGoal }) {
  const [editingGoal, setEditingGoal] = useState(false);
  const week = weekEntries(activities, end);
  const Goal = onGoal ? 'button' : 'div';
  // The chain shows 14 days. Add every session on each date to choose its colour.
  const chain = Array.from({ length: 14 }, (_, i) => {
    const date = shiftKey(end, i - 13);
    return {
      date,
      minutes: activities.filter((a) => a.date === date).reduce((n, a) => n + a.duration, 0),
    };
  });
  // A date appears only once in a Set, even if the user logged three sessions that day.
  // Count the full history so a streak can grow beyond the 14 visible days.
  const active = new Set(activities.map((a) => a.date));
  let streak = 0;
  // If today is still empty, start with yesterday. Stop at the first missing day.
  let offset = active.has(end) ? 0 : 1;
  while (active.has(shiftKey(end, -offset))) {
    streak++;
    offset++;
  }

  return (
    <section className="streak-hero">
      <div className="chain-panel">
        <div className="chain-days">
          <div className="chain-heading">
            <b>Last 14 days</b>
          </div>
          <ComebackChain chain={chain} activities={activities} end={end} onAddDay={onAddDay} />
        </div>
        <div className="streak-number">
          <strong>{streak}</strong>
          <b>day streak</b>
        </div>
        <div className="summary-strip">
          <Goal
            className="hero-goal"
            {...(onGoal
              ? {
                  onClick: () => setEditingGoal(!editingGoal),
                  'aria-label': 'Edit weekly goal',
                  'aria-expanded': editingGoal,
                }
              : {})}
          >
            <div>
              <span className="goal-name">
                <svg viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="16" />
                  <circle
                    cx="20"
                    cy="20"
                    r="16"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 - Math.min(100, (minutes / goal) * 100)}
                  />
                </svg>
                Weekly goal{onGoal ? ' ↗' : ''}
              </span>
              <b>{goalPercent(minutes, goal)}%</b>
            </div>
            <div className="progress">
              <i style={{ width: `${Math.min(100, (minutes / goal) * 100)}%` }} />
            </div>
            <small>
              {minutes} of {goal} minutes
            </small>
          </Goal>
          <div>
            <strong>{new Set(week.map((a) => a.date)).size} / 7</strong>Active days
          </div>
          <div>
            <strong>{week.length}</strong>Sessions
          </div>
        </div>
        {editingGoal && (
          <GoalForm
            key={goal}
            goal={goal}
            onCancel={() => setEditingGoal(false)}
            onSave={(n) => {
              onGoal(n);
              setEditingGoal(false);
            }}
          />
        )}
      </div>
    </section>
  );
}
// The week rolls forward each day. For example, on Dec 15 we include Dec 9 through Dec 15.
// The replay passes its own end date so it can reuse the same calculation.
function weekEntries(entries, end = todayKey()) {
  const start = shiftKey(end, -6);
  return entries.filter((a) => a.date >= start && a.date <= end);
}

// Refresh the dashboard at local midnight or when the user returns to a sleeping tab.
function useLocalDay() {
  const [day, setDay] = useState(todayKey);
  useEffect(() => {
    const refresh = () => setDay(todayKey());
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(refresh, midnight.getTime() - Date.now() + 1);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('focus', refresh);
    };
  }, [day]);
  return day;
}

// For an empty log, count from the first visit. Remember the last reminder date across reloads.
function useActivityReminder(day, latestDate, enabled, frequency, notify) {
  useEffect(() => {
    const firstVisitKey = STORAGE_KEY + '-first-visit';
    const reminderKey = STORAGE_KEY + '-last-reminder';
    const firstVisit = store.get(firstVisitKey) || day;
    if (!store.get(firstVisitKey)) store.set(firstVisitKey, firstVisit);
    function remind() {
      if (!enabled || document.hidden || store.get(reminderKey) === day) return;
      const gap = calendarGap(latestDate || firstVisit, day);
      const lastAlert = store.get(reminderKey);
      const sinceAlert = lastAlert ? calendarGap(lastAlert, day) : Infinity;
      if (!reminderDue(gap, sinceAlert, frequency)) return;
      const message = latestDate
        ? gap === 1
          ? 'Your last activity was yesterday.'
          : `Your last activity was ${gap} days ago.`
        : 'Your activity log is still empty.';
      store.set(reminderKey, day);
      notify(message + ' Have a session to add?');
    }
    remind();
    document.addEventListener('visibilitychange', remind);
    return () => document.removeEventListener('visibilitychange', remind);
  }, [day, latestDate, enabled, frequency, notify]);
}
// The two dashboard messages use separate inputs. The latest activity sets the first message,
// while the difference between the weekly goal and logged minutes sets the second.
function getSmartAlerts({ activityCount, since, minutes, goal }) {
  let activityMessage;
  if (!activityCount) activityMessage = 'Log your first activity to get started.';
  else if (since === 0) activityMessage = 'You logged activity today. Nice work!';
  else if (since === 1) activityMessage = 'Your last activity was yesterday.';
  else if (since === 2) activityMessage = 'Your last activity was two days ago.';
  else activityMessage = `It’s been ${since} days since your last activity. Have a session to log?`;

  const remaining = goal - minutes;
  const goalMessage =
    remaining <= 0
      ? `You’ve reached your weekly goal with ${minutes} minutes of activity!`
      : `${remaining} more ${remaining === 1 ? 'minute' : 'minutes'} to your goal.`;
  return [activityMessage, goalMessage];
}
const TIMER_STORAGE_KEY = 'fitstreak-timer-v1';
const MAX_TIMER_MS = 600 * 60_000;
const emptyTimer = () => ({ status: 'idle', elapsedMs: 0, startedAt: null, category: CATEGORIES[0] });
// Restore a saved session paused so time spent away from the app does not count as exercise.
function readTimer() {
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
function ActivityTimer({ onLive, away, notify, volume, entries, onReview, hydration, recent }) {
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
  const start = () => setTimer((current) => ({ ...current, status: 'running', startedAt: Date.now() }));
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
// Start here to trace a session. App owns the saved data and a separate, editable draft.
// Follow saveActivity to see how a valid draft becomes a history entry.
function App({ demo, initial, changeMode }) {
  const [live, setLive] = useState(() => readTimer().status !== 'idle');
  const [welcome, setWelcome] = useState(
    () => !demo && !live && !initial.activities.length && !store.get('rytmo-intro'),
  );
  const [tour, setTour] = useState(false);
  function showTimer() {
    const tracker = document.getElementById('session-tracker');
    tracker.focus({ preventScroll: true });
    tracker.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  function explore() {
    if (live) {
      setBanner('Finish or reset your session before exploring the demo.');
      return;
    }
    changeMode(data);
  }
  function showTour() {
    setPage('Overview');
    setCustomize(false);
    setWelcome(false);
    setTour(true);
  }
  const [volume, setVolume] = useState(readVolume);
  function changeVolume(value) {
    setVolume(value);
    store.set('rytmo-volume', String(value));
  }
  const [intro] = useState(() => !demo && !store.get('rytmo-intro'));
  useEffect(() => {
    store.set('rytmo-intro', 'seen');
  }, []);
  const [data, setData] = useState(initial),
    [page, setPage] = useState('Overview'),
    [draft, setDraft] = useState(emptyDraft),
    [editing, setEditing] = useState(null),
    [errors, setErrors] = useState({}),
    [query, setQuery] = useState(''),
    [category, setCategory] = useState('All'),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [notice, setNotice] = useState('');
  const [banner, setBanner] = useState('');
  const [customize, setCustomize] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [undo, setUndo] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [longCheck, setLongCheck] = useState(null);
  const timedClear = useRef(null);
  useEffect(() => {
    if (!undo) return;
    const id = setTimeout(() => setUndo(null), 9000);
    return () => clearTimeout(id);
  }, [undo]);
  function closeEditor() {
    timedClear.current = null;
    setSheet(false);
    setEditing(null);
    setErrors({});
    setLongCheck(null);
  }
  const [awards, setAwards] = useState(null);
  const [replayOpen, setReplayOpen] = useState(false);
  const [reviewEntry, setReviewEntry] = useState(null);
  const reviewDialogRef = useRef(null);
  useEffect(() => {
    const dialog = reviewDialogRef.current;
    if (!dialog) return;
    if (reviewEntry && !dialog.open) dialog.showModal();
    else if (!reviewEntry && dialog.open) dialog.close();
  }, [reviewEntry]);
  const initialData = useRef(data);
  const [storageFailed, setStorageFailed] = useState(false);
  useEffect(() => {
    // Leave the original history untouched until the user changes it.
    // localStorage stores text, so we turn the data into JSON. readSaved converts it back.
    if (data !== initialData.current) setStorageFailed(!store.set(STORAGE_KEY, JSON.stringify(data)));
    else setStorageFailed(store.get('rytmo-intro') !== 'seen');
  }, [data]);
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      root.dataset.scheme = data.theme.scheme;
      root.dataset.theme =
        data.theme.mode === 'system' ? (media.matches ? 'dark' : 'light') : data.theme.mode;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [data.theme]);
  const day = useLocalDay();
  useEffect(() => {
    if (!tour) window.scrollTo(0, 0);
  }, [page, tour]);
  // Derive the numbers from the log so edits, deletions and Undo update the same dashboard.
  // Records use the whole history. Weekly totals use just the seven dates ending today.
  const records = useMemo(() => bestPaces(data.activities), [data.activities]);
  const recent = useMemo(() => recentActivities(data.activities), [data.activities]);
  const week = useMemo(() => weekEntries(data.activities, day), [data.activities, day]);
  const minutes = week.reduce((sum, a) => sum + a.duration, 0);
  const story = useMemo(
    () => insights(data.activities, day, minutes, data.goal),
    [data.activities, day, minutes, data.goal],
  );
  const suggestedMinutes = Math.min(30, Math.max(MIN_ACTIVITY_MINUTES, data.goal - minutes));
  const byCategory = Object.entries(
    week.reduce((acc, a) => ({ ...acc, [a.category]: (acc[a.category] || 0) + a.duration }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const days = Array.from({ length: 7 }, (_, i) => shiftKey(todayKey(), i - 6));
  const dayMinutes = days.map((date) =>
    week.reduce((sum, entry) => sum + (entry.date === date ? entry.duration : 0), 0),
  );
  const chartMax = Math.max(1, ...dayMinutes);
  const latest = [...data.activities].sort((a, b) => b.date.localeCompare(a.date))[0];
  const since = latest ? calendarGap(latest.date, day) : null;
  useActivityReminder(
    day,
    latest?.date,
    !demo &&
      !welcome &&
      !tour &&
      data.reminders.enabled &&
      page === 'Overview' &&
      !replayOpen &&
      !reviewEntry,
    data.reminders.days,
    setBanner,
  );
  // Apply search and date filters only to the log view. They should never change the weekly goal.
  const filtered = [...data.activities]
    .filter(
      (a) =>
        (category === 'All' || a.category === category) &&
        (!from || a.date >= from) &&
        (!to || a.date <= to) &&
        (!query || `${a.category} ${a.note}`.toLowerCase().includes(query.toLowerCase())),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  function clearFilters() {
    setQuery('');
    setCategory('All');
    setFrom('');
    setTo('');
  }
  function addSampleData() {
    setBanner('');
    setConfirmClear(false);
    setUndo(null);
    const samples = sampleActivities();
    setData((s) => ({
      ...s,
      activities: [...s.activities.filter((a) => !a.id.startsWith('sample-')), ...samples],
    }));
    setNotice('Samples added. Try the walking beat.');
    setTimeout(() => setNotice(''), 2500);
  }
  function clearSampleData() {
    const sampleCount = data.activities.filter((a) => a.id.startsWith('sample-')).length;
    if (!sampleCount) {
      setNotice('There are no sample activities to clear');
      setTimeout(() => setNotice(''), 2500);
      return;
    }
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    setUndo(null);
    setData((s) => ({ ...s, activities: s.activities.filter((a) => !a.id.startsWith('sample-')) }));
    setNotice('Sample activities cleared');
    setTimeout(() => setNotice(''), 2500);
  }
  // Manual logging and timer review share this validation so both follow the same rules.
  function saveActivity(event) {
    event.preventDefault();
    const e = {};
    // JavaScript can turn February 31 into a March date. Check that the date comes back unchanged.
    const date = new Date(`${draft.date}T12:00:00`);
    if (!draft.date || todayKey(date) !== draft.date || draft.date > todayKey())
      e.date = 'Enter a valid date that is today or earlier.';
    if (
      !/^\d+$/.test(String(draft.duration)) ||
      +draft.duration < MIN_ACTIVITY_MINUTES ||
      +draft.duration > 600
    )
      e.duration = 'Enter whole minutes from ' + MIN_ACTIVITY_MINUTES + ' to 600.';
    if (!Number.isInteger(+draft.energy) || +draft.energy < 1 || +draft.energy > 5)
      e.energy = 'Choose a rating from 1 to 5.';
    if (!CATEGORIES.includes(draft.category)) e.category = 'Choose an activity.';
    if (String(draft.note).trim().length > 200) e.note = 'Keep notes under 200 characters.';
    if (distanceError(draft)) e.distance = distanceError(draft);
    if (hasWeight(draft) && !validWeight(draft.weight, draft.category))
      e.weight = 'Check the weight in kilograms.';
    setErrors(e);
    if (Object.keys(e).length) {
      tap([12, 45, 12]);
      return;
    }
    // The second click confirms this exact draft. Editing any field creates a fresh draft.
    if (longSession(draft) && longCheck !== draft) {
      setLongCheck(draft);
      return;
    }
    const record = {
      ...draft,
      id: editing || newId(),
      duration: +draft.duration,
      energy: +draft.energy,
      note: draft.note.trim(),
    };
    if (hasDistance(draft)) record.distance = Number(draft.distance);
    else delete record.distance;
    if (hasWeight(draft)) record.weight = Number(draft.weight);
    else delete record.weight;
    // An edit keeps the original ID and position. New entries go first so same-day logs stay newest first.
    const activities = editing
      ? data.activities.map((a) => (a.id === editing ? record : a))
      : [record, ...data.activities];
    const total = weekEntries(activities, day).reduce((sum, a) => sum + a.duration, 0);
    // Compare the old and new totals before updating React so an existing badge does not celebrate again.
    const unlocked = newAwards(data.activities, activities, data.goal, minutes, total);
    feedback(unlocked.length > 0);
    setAwards(unlocked.length ? unlocked : null);
    reviewEntry?.clearTimer?.();
    setData((s) => ({ ...s, activities }));
    setDraft(emptyDraft());
    setEditing(null);
    setReviewEntry(null);
    timedClear.current?.();
    closeEditor();
    setBanner('');
    if (unlocked.length) setNotice('');
    else setNotice(editing ? 'Activity updated' : 'Activity saved');
    setTimeout(() => setNotice(''), 2500);
  }
  function addActivityForDay(date) {
    setDraft({ ...emptyDraft(), date });
    setErrors({});
    setEditing(null);
    setSheet(true);
  }
  function editActivity(a) {
    setDraft({ ...a, duration: String(a.duration) });
    setEditing(a.id);
    setErrors({});
    setSheet(true);
  }
  function deleteActivity(id) {
    setNotice('');
    const index = data.activities.findIndex((a) => a.id === id);
    if (index < 0) return;
    tap();
    setUndo({ index, entry: data.activities[index] });
    setData((s) => ({ ...s, activities: s.activities.filter((a) => a.id !== id) }));
  }
  // Reinsert only the deleted entry so Undo preserves other changes made since deletion.
  function restoreDeleted() {
    setData((s) => {
      if (s.activities.some((a) => a.id === undo.entry.id)) return s;
      const activities = [...s.activities];
      activities.splice(undo.index, 0, undo.entry);
      return { ...s, activities };
    });
    setUndo(null);
  }
  function saveGoal(goal) {
    tap(18);
    setData((s) => ({ ...s, goal }));
    setNotice('Weekly goal saved');
    setTimeout(() => setNotice(''), 2500);
  }
  function beginTimedActivity(activityType, duration) {
    const next = emptyDraft();
    setDraft({ ...next, category: activityType, duration: String(duration) });
    setErrors({});
    setEditing(null);
    setSheet(true);
  }
  function reviewTimedActivity(activityType, duration, clearTimer) {
    setConfirmDiscard(false);
    setLongCheck(null);
    const next = { ...emptyDraft(), category: activityType, duration: String(duration) };
    setDraft(next);
    setErrors({});
    setEditing(null);
    setReviewEntry({ ...next, clearTimer });
  }
  function editReviewedActivity() {
    timedClear.current = reviewEntry?.clearTimer;
    setConfirmDiscard(false);
    setReviewEntry(null);
    setSheet(true);
  }
  function discardReviewedActivity() {
    if (!confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    reviewEntry?.clearTimer?.();
    setReviewEntry(null);
    setDraft(emptyDraft());
  }
  return (
    <div className="shell">
      <aside>
        <button
          type="button"
          aria-label="Rytmo overview"
          className="brand"
          onClick={() => {
            setCustomize(false);
            setConfirmClear(false);
            setPage('Overview');
          }}
        >
          <img
            className={intro ? 'brand-mark intro' : 'brand-mark'}
            src={brandMark}
            alt=""
            width="42"
            height="42"
          />
          <span>
            Rytmo<small>One step at a time.</small>
          </span>
        </button>
        <Navigation
          page={page}
          onNavigate={(next) => {
            if (next !== page) tap();
            setCustomize(false);
            setConfirmClear(false);
            setNotice('');
            setPage(next);
          }}
        />
      </aside>
      <main>
        {welcome && <Welcome onClose={() => setWelcome(false)} onDemo={explore} onTour={showTour} />}
        {tour && <Tour onClose={() => setTour(false)} />}
        {demo && (
          <div className="demo-bar">
            <span>
              <b>Demo mode</b> · Changes disappear on exit or refresh.
            </span>
            <button className="secondary" onClick={() => changeMode(null)}>
              Exit demo
            </button>
          </div>
        )}
        {storageFailed && (
          <p className="panel" role="alert">
            Browser storage is blocked or full. Changes may be lost when you refresh or close this tab.
          </p>
        )}
        {page !== 'Overview' && (
          <header>
            <h1>{page === 'History' ? 'Activity log' : page}</h1>
          </header>
        )}
        {banner && <Notice message={banner} onClose={() => setBanner('')} />}
        {undo && (
          <div className="undo">
            <Notice
              message="Activity deleted"
              label="Undo"
              action={restoreDeleted}
              onClose={() => setUndo(null)}
            />
          </div>
        )}
        {awards && <Celebration awards={awards} onFinish={setAwards} />}
        {notice && (
          <div className="toast" role="status">
            {storageFailed && /saved|updated/.test(notice) ? 'Changes applied in this tab only' : notice}
          </div>
        )}
        <dialog
          ref={reviewDialogRef}
          className="review-dialog"
          aria-labelledby="review-title"
          aria-describedby="review-description"
          onCancel={(event) => {
            event.preventDefault();
            setConfirmDiscard(false);
            setReviewEntry(null);
          }}
        >
          {reviewEntry && (
            <>
              <span className="eyebrow">SESSION COMPLETE</span>
              <h2 id="review-title">Review your activity</h2>
              <p id="review-description" className="muted">
                Check this session before adding it to your activity history.
              </p>
              <dl className="review-details">
                <div>
                  <dt>Activity</dt>
                  <dd>{reviewEntry.category}</dd>
                </div>
                <div>
                  <dt>Date</dt>
                  <dd>
                    {new Intl.DateTimeFormat('en', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }).format(new Date(`${reviewEntry.date}T12:00:00`))}
                  </dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>{reviewEntry.duration} minutes</dd>
                </div>
                <div>
                  <dt>Energy after activity</dt>
                  <dd>
                    3 / 5 <small>(Okay by default)</small>
                  </dd>
                </div>
              </dl>
              <p className="review-note">
                Energy is set to Okay by default. Choose <b>Edit details</b> if you want to change it or
                add a note, distance or lifting weight where applicable.
              </p>
              {Object.keys(errors).length > 0 && (
                <p className="error" role="alert">
                  Please edit the activity details to correct the highlighted fields.
                </p>
              )}
              <div className="review-actions">
                <button type="button" className="quiet danger" onClick={discardReviewedActivity}>
                  {confirmDiscard ? 'Confirm discard' : 'Discard session'}
                </button>
                <button
                  className="quiet"
                  onClick={() => {
                    setReviewEntry(null);
                    setConfirmDiscard(false);
                  }}
                >
                  Keep paused
                </button>
                <button type="button" className="secondary" onClick={editReviewedActivity}>
                  Edit details
                </button>
                <button type="button" className="primary" onClick={saveActivity}>
                  {longCheck === draft ? 'Confirm long session' : 'Save activity'}
                </button>
              </div>
            </>
          )}
        </dialog>
        {page === 'Overview' && (
          <OverviewHeading
            onAdd={() => addActivityForDay(day)}
            title={story.title}
            live={live}
            onSession={showTimer}
          />
        )}
        {replayOpen && (
          <WeekReplay
            Hero={StreakHero}
            weekEntries={weekEntries}
            getSmartAlerts={getSmartAlerts}
            onExit={() => setReplayOpen(false)}
          />
        )}
        {page === 'Overview' && (
          <div className="quick-start">
            {!demo && (
              <button className="quiet" onClick={explore}>
                Explore demo
              </button>
            )}
            {demo && (
              <button className="quiet" onClick={() => setReplayOpen(true)}>
                Watch a sample week
              </button>
            )}
            <button className="quiet" aria-pressed={customize} onClick={() => setCustomize(!customize)}>
              {customize ? 'Done' : 'Rearrange dashboard'}
            </button>
          </div>
        )}
        <Dashboard
          customize={customize}
          visible={page === 'Overview'}
          cards={{
            rhythm: (
              <StreakHero
                onGoal={saveGoal}
                onAddDay={addActivityForDay}
                activities={data.activities}
                goal={data.goal}
                minutes={minutes}
              />
            ),
            chart: (
              <section className="panel analytics">
                <ChartDetails
                  type="daily"
                  week={week}
                  days={days}
                  byCategory={byCategory}
                  dayMinutes={dayMinutes}
                  chartMax={chartMax}
                />
                <ChartDetails
                  type="mix"
                  week={week}
                  days={days}
                  byCategory={byCategory}
                  dayMinutes={dayMinutes}
                  chartMax={chartMax}
                />
              </section>
            ),
            alerts: (
              <article className="panel">
                <h3>Your week so far</h3>
                {getSmartAlerts({
                  activityCount: data.activities.length,
                  since,
                  minutes,
                  goal: data.goal,
                }).map((message, index) => (
                  <p className="alert-line" key={index}>
                    {message}
                  </p>
                ))}
                {story.notes.length > 0 && (
                  <details className="insights">
                    <summary>More insights</summary>
                    {story.notes.map((note) => (
                      <p key={note} className="pattern">
                        {note}
                      </p>
                    ))}
                  </details>
                )}
                {minutes < data.goal && (
                  <button
                    type="button"
                    className="secondary alert-action"
                    onClick={() => beginTimedActivity('Walking', suggestedMinutes)}
                  >
                    Log {suggestedMinutes} minutes
                  </button>
                )}
              </article>
            ),
            milestones: <MilestonePanel activities={data.activities} goal={data.goal} popup />,
            timer: (
              <ActivityTimer
                onLive={setLive}
                away={page !== 'Overview'}
                notify={setBanner}
                volume={volume}
                entries={data.activities}
                recent={recent}
                hydration={data.reminders.hydration}
                onReview={reviewTimedActivity}
              />
            ),
          }}
        />
        {sheet && (
          <Sheet title={editing ? 'Edit activity' : 'Add activity'} onClose={closeEditor}>
            <form onSubmit={saveActivity} noValidate>
              <div className="form-grid">
                <label>
                  Date
                  <input
                    type="date"
                    value={draft.date}
                    max={todayKey()}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  />
                  {errors.date && <small className="error">{errors.date}</small>}
                </label>
                <ActivityPicker
                  value={draft.category}
                  recent={recent}
                  error={errors.category}
                  onChange={(category) => {
                    if (category !== draft.category)
                      setDraft({ ...draft, category, distance: '', weight: '' });
                  }}
                />
                <label>
                  Duration <small>({MIN_ACTIVITY_MINUTES}–600 minutes)</small>
                  <input
                    type="number"
                    min={MIN_ACTIVITY_MINUTES}
                    max="600"
                    step="1"
                    placeholder="e.g. 30"
                    value={draft.duration}
                    onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                  />
                  {errors.duration && <small className="error">{errors.duration}</small>}
                  {longSession(draft) && Number(draft.duration) <= 600 && (
                    <small>Check the duration. You’ll be asked to confirm this long session.</small>
                  )}
                </label>
                <label>
                  Energy after activity
                  <select
                    value={draft.energy}
                    onChange={(e) => setDraft({ ...draft, energy: e.target.value })}
                  >
                    {[1, 2, 3, 4, 5].map((x) => (
                      <option key={x} value={x}>
                        {x} — {['', 'Low', 'A little low', 'Okay', 'Good', 'Great'][x]}
                      </option>
                    ))}
                  </select>
                  {errors.energy && <small className="error">{errors.energy}</small>}
                </label>
                <details
                  className="wide optional-fields"
                  open={Boolean(editing || errors.distance || errors.weight || errors.note)}
                >
                  <summary>
                    {distanceActivities.includes(draft.category)
                      ? 'Distance and note'
                      : liftingActivities.includes(draft.category)
                        ? 'Weight and note'
                        : 'Add a note'}{' '}
                    (optional)
                  </summary>
                  {distanceActivities.includes(draft.category) && (
                    <label className="wide">
                      Distance in km (optional)
                      <input
                        inputMode="decimal"
                        placeholder="e.g. 3.5"
                        value={draft.distance ?? ''}
                        onChange={(event) => setDraft({ ...draft, distance: event.target.value })}
                      />
                      <small>
                        {distanceHint(draft.category)} Maximum average speed:{' '}
                        {speedLimits[draft.category]} km/h.
                      </small>
                      {hasDistance(draft) &&
                        draft.duration &&
                        (distanceError(draft) ? (
                          <small className="error" role="alert">
                            {distanceError(draft)}
                          </small>
                        ) : (
                          <small>
                            Average {usesPace(draft.category) ? 'pace' : 'speed'} · {pace(draft)}
                          </small>
                        ))}
                    </label>
                  )}
                  {liftingActivities.includes(draft.category) && (
                    <label className="wide">
                      External weight in kg (optional)
                      <input
                        inputMode="decimal"
                        placeholder="e.g. 12.5"
                        value={draft.weight ?? ''}
                        onChange={(event) => setDraft({ ...draft, weight: event.target.value })}
                      />
                      <small>
                        Enter the external weight for one repetition or hold. Leave blank for bodyweight
                        exercises. Maximum: {weightLimits[draft.category]} kg.
                      </small>
                      {hasWeight(draft) && !validWeight(draft.weight, draft.category) && (
                        <small className="error" role="alert">
                          Enter more than 0 and up to {weightLimits[draft.category]} kg for this
                          activity.
                        </small>
                      )}
                    </label>
                  )}
                  <label className="wide">
                    Note <small>(optional, up to 200 characters)</small>
                    <textarea
                      maxLength="200"
                      rows="3"
                      placeholder="How did it feel?"
                      value={draft.note}
                      onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                    />
                    {errors.note && <small className="error">{errors.note}</small>}
                  </label>
                </details>
              </div>
              {longCheck === draft && (
                <p className="error" role="alert">
                  This is a long session. Check the duration before confirming.
                </p>
              )}
              <div className="form-actions">
                <button type="button" className="secondary" onClick={closeEditor}>
                  Cancel
                </button>
                <button className="primary">
                  {longCheck === draft
                    ? 'Confirm long session'
                    : editing
                      ? 'Save changes'
                      : 'Save activity'}
                </button>
              </div>
            </form>
          </Sheet>
        )}
        {page === 'History' && (
          <section className="panel">
            <button className="primary history-add" onClick={() => addActivityForDay(day)}>
              ＋ Add activity
            </button>
            <div className="panel-head">
              <span className="muted">{filtered.length} entries</span>
            </div>
            <div className="filters">
              <input
                aria-label="Search activity or note"
                placeholder="Search activity or note"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select
                aria-label="Filter by activity"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>All</option>
                {CATEGORIES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <label>
                From
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label>
                To
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </label>
              <button className="secondary" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
            {from && to && from > to && (
              <p className="error">The start date must be before the end date.</p>
            )}
            <p className="muted">
              Filtered total: {filtered.reduce((sum, a) => sum + a.duration, 0)} minutes
            </p>
            <div className="history-list">
              {filtered.map((a, i) => (
                <React.Fragment key={a.id}>
                  {a.date !== filtered[i - 1]?.date && (
                    <h3 className="date-heading">
                      {a.date === day
                        ? 'Today'
                        : a.date === shiftKey(day, -1)
                          ? 'Yesterday'
                          : new Date(a.date + 'T12:00:00').toLocaleDateString('en', {
                              dateStyle: 'medium',
                            })}
                    </h3>
                  )}
                  <article className="history-item">
                    <div className="activity-icon">
                      <ActivityIcon name={a.category} />
                    </div>
                    <div className="activity-info">
                      <b>{a.category}</b>
                      {hasWeight(a) && (
                        <span>
                          External weight · {a.weight} kg
                          {!validWeight(a.weight, a.category) && ' (check weight)'}
                        </span>
                      )}
                      {hasDistance(a) && (
                        <span>
                          {a.distance} km · {distanceError(a) ? 'Check distance or duration' : pace(a)}
                          {records.get(a.category)?.id === a.id && (
                            <strong className="pace-pr">
                              {usesPace(a.category) ? 'Best pace' : 'Best speed'}
                            </strong>
                          )}
                        </span>
                      )}
                      <span>
                        {a.date} · {a.duration} min · Energy {a.energy}/5{a.note && ` · ${a.note}`}
                      </span>
                    </div>
                    <button className="secondary" onClick={() => editActivity(a)}>
                      Edit
                    </button>
                    <button className="quiet danger" onClick={() => deleteActivity(a.id)}>
                      Delete
                    </button>
                  </article>
                </React.Fragment>
              ))}
              {!filtered.length && data.activities.length > 0 && (
                <p className="muted">No matching activities. Change or clear the filters.</p>
              )}
              {!data.activities.length && (
                <div className="empty">
                  <span>✳</span>
                  <h3>No activities yet</h3>
                  <p>When you log movement, it will show up here.</p>
                  <button className="primary" onClick={() => addActivityForDay(day)}>
                    Log your first activity
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
        {page === 'Achievements' && (
          <Achievements
            records={records}
            badges={<MilestonePanel activities={data.activities} goal={data.goal} />}
          />
        )}
        {page === 'Settings' && (
          <div className="settings-grid">
            <section className="panel wide starter-tools">
              <h2>Getting started</h2>
              <button className="secondary" onClick={showTour}>
                Take the tour
              </button>
              <button className="secondary" onClick={() => setReplayOpen(true)}>
                Watch a sample week
              </button>
              {!demo && (
                <button className="secondary" onClick={explore}>
                  Explore demo
                </button>
              )}
            </section>
            <section className="panel">
              <h2>Weekly goal</h2>
              <p className="muted">Today and the previous six days.</p>
              <GoalForm goal={data.goal} onSave={saveGoal} />
            </section>
            <Reminders
              settings={data.reminders}
              onSave={(reminders) => setData((s) => ({ ...s, reminders }))}
            />
            <section className="panel">
              <h2>Theme and display</h2>
              <p className="muted">Pick a color scheme, then choose how it appears on this device.</p>
              <div className="palette-picker">
                <button
                  className={data.theme.scheme === 'blue' ? 'palette-choice chosen' : 'palette-choice'}
                  onClick={() => setData((s) => ({ ...s, theme: { ...s.theme, scheme: 'blue' } }))}
                >
                  <span className="palette-swatch blue-swatch" />
                  <b>Graphite and electric blue</b>
                </button>
                <button
                  className={data.theme.scheme === 'amber' ? 'palette-choice chosen' : 'palette-choice'}
                  onClick={() => setData((s) => ({ ...s, theme: { ...s.theme, scheme: 'amber' } }))}
                >
                  <span className="palette-swatch amber-swatch" />
                  <b>Black and amber</b>
                </button>
              </div>
              <div className="mode-picker">
                <b>Display mode</b>
                <div>
                  {['light', 'dark', 'system'].map((mode) => (
                    <button
                      key={mode}
                      className={data.theme.mode === mode ? 'mode-choice chosen' : 'mode-choice'}
                      onClick={() => setData((s) => ({ ...s, theme: { ...s.theme, mode } }))}
                    >
                      {mode[0].toUpperCase() + mode.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </section>
            <section className="panel">
              <FeedbackSettings volume={volume} onVolume={changeVolume} />
            </section>
            <section className="panel wide">
              <div className="sample-controls">
                <div>
                  <b>Add samples to this log</b>
                  <p className="muted">
                    These nine fictional sessions count toward this log’s goals and badges until cleared.
                  </p>
                </div>
                <div className="form-actions">
                  <button className="secondary" onClick={addSampleData}>
                    Add sample data
                  </button>
                  {confirmClear && (
                    <button className="quiet" onClick={() => setConfirmClear(false)}>
                      Cancel
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={clearSampleData}
                    disabled={!data.activities.some((a) => a.id.startsWith('sample-'))}
                  >
                    {confirmClear ? 'Confirm clearing samples' : 'Clear sample data'}
                  </button>
                </div>
              </div>
              <div className="privacy">
                <b>Your data stays here</b>
                <p>
                  Rytmo saves activity entries in this browser only. Use fictional sample data and never
                  enter private health details.
                </p>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
// Remount on each switch so forms, timers and Undo cannot cross between logs.
// Keep the original data in memory even if browser storage is unavailable.
function Rytmo() {
  const [original, setOriginal] = useState(readSaved);
  const [demo, setDemo] = useState(null);
  function changeMode(current) {
    store.useDemo(Boolean(current));
    if (current) {
      setOriginal(current);
      setDemo({ ...readSaved(), theme: current.theme, activities: sampleActivities() });
    } else setDemo(null);
  }
  return (
    <App
      key={demo ? 'demo' : 'saved'}
      demo={Boolean(demo)}
      initial={demo || original}
      changeMode={changeMode}
    />
  );
}
createRoot(document.getElementById('root')).render(<Rytmo />);
