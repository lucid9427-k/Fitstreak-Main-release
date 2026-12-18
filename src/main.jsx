import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import { GoalForm, Notice } from './Controls.jsx';
import { ActivityEditor } from './ActivityEditor.jsx';
import { ActivityTimer, readTimer } from './ActivityTimer.jsx';
import { OverviewHeading, StreakHero } from './StreakHero.jsx';
import { readVolume, tap } from './feedback.js';
import { todayKey } from './history.js';
import { feedback, FeedbackSettings } from './Rhythm.jsx';
import { ChartDetails, insights } from './Overview.jsx';
import { usePhoneLayout } from './WeekCarousel.jsx';
import { Dashboard } from './Dashboard.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { ActivityHistory, emptyFilters } from './ActivityHistory.jsx';
import './refresh.css';
import { validateActivity, matchesFilters } from './activity.js';
import { store } from './storage.js';
import { Welcome, Tour } from './GettingStarted.jsx';
import { newAwards } from './milestones.js';
import { Achievements, MilestonePanel, Celebration } from './Achievements.jsx';
import { distanceActivities, hasDistance, bestPaces, hasWeight, longSession } from './pace.js';
import { Reminders, reminderDue } from './Reminders.jsx';
import brandMark from './rytmo.svg';
import { Navigation } from './Navigation.jsx';
import { WeekReplay, calendarGap } from './WeekReplay.jsx';

import { shiftKey, weekEntries, getSmartAlerts, suggestedDuration } from './week.js';
import { recentActivities } from './ActivityPicker.jsx';
import { STORAGE_KEY, savedLog, demoLog, saveRecord } from './log.js';
// crypto.randomUUID only exists on secure (https or localhost) pages.
const newId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
const emptyDraft = () => ({
  date: todayKey(),
  category: 'Walking',
  duration: '30',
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
function useActivityReminder(day, latestDate, enabled, frequency) {
  const [reminder, setReminder] = useState('');
  // Another tab may have logged a session while this message was visible.
  useEffect(() => setReminder(''), [day, latestDate, frequency]);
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
      setReminder(message + ' Have a session to add?');
    }
    remind();
    document.addEventListener('visibilitychange', remind);
    return () => document.removeEventListener('visibilitychange', remind);
  }, [day, latestDate, enabled, frequency]);
  return [enabled ? reminder : '', setReminder];
}
// Start here to trace a session. App owns the saved data and a separate, editable draft.
// Follow saveActivity to see how a valid draft becomes a history entry.
function App({ demo, log, changeMode }) {
  const data = React.useSyncExternalStore(log.subscribe, log.snapshot);
  const setData = log.update;
  const [live, setLive] = useState(() => readTimer().status !== 'idle');
  const [welcome, setWelcome] = useState(
    () => !demo && !live && !data.activities.length && !store.get('rytmo-intro'),
  );
  const phone = usePhoneLayout();
  const [tour, setTour] = useState(false);
  function showTimer() {
    const tracker = document.getElementById('session-tracker');
    tracker.focus({ preventScroll: true });
    tracker.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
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
  const [introFailed, setIntroFailed] = useState(false);
  const storageFailed = log.failed() || introFailed;
  useEffect(() => {
    setIntroFailed(!store.set('rytmo-intro', 'seen'));
  }, []);
  const [page, setPage] = useState('Overview'),
    [draft, setDraft] = useState(emptyDraft),
    [editing, setEditing] = useState(null),
    [errors, setErrors] = useState({}),
    [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(id);
  }, [notice]);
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
  const suggestedMinutes = suggestedDuration(minutes, data.goal);
  const byCategory = Object.entries(
    week.reduce((acc, a) => ({ ...acc, [a.category]: (acc[a.category] || 0) + a.duration }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const days = Array.from({ length: 7 }, (_, i) => shiftKey(day, i - 6));
  const dayMinutes = days.map((date) =>
    week.reduce((sum, entry) => sum + (entry.date === date ? entry.duration : 0), 0),
  );
  const chartMax = Math.max(1, ...dayMinutes);
  const latest = [...data.activities].sort((a, b) => b.date.localeCompare(a.date))[0];
  const since = latest ? calendarGap(latest.date, day) : null;
  const [reminder, setReminder] = useActivityReminder(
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
  );
  const [filters, setFilters] = useState(emptyFilters);
  const [hiddenSave, setHiddenSave] = useState(null);
  const [reveal, setReveal] = useState(null);
  const hiddenEntry = data.activities.find((a) => a.id === hiddenSave);
  const showHiddenSave = page === 'History' && hiddenEntry && !matchesFilters(hiddenEntry, filters);

  useEffect(() => {
    if (!showHiddenSave) setHiddenSave(null);
  }, [showHiddenSave]);
  useEffect(() => {
    if (!reveal) return;
    const row = document.getElementById('activity-' + reveal);
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'center' });
    setReveal(null);
  }, [reveal]);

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
  }
  function clearSampleData() {
    const sampleCount = data.activities.filter((a) => a.id.startsWith('sample-')).length;
    if (!sampleCount) {
      setNotice('There are no sample activities to clear');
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
  }
  // Manual logging and timer review share this validation so both follow the same rules.
  const saving = useRef(false);
  async function saveActivity(event) {
    event.preventDefault();
    const e = validateActivity(draft);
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
      id: editing?.id || newId(),
      duration: +draft.duration,
      energy: +draft.energy,
      note: draft.note.trim(),
    };
    if (hasDistance(draft)) record.distance = Number(draft.distance);
    // Preserve older measurements on same-sport edits without using them for pace or records.
    else if (editing?.category === draft.category && !distanceActivities.includes(draft.category) && editing.distance != null)
      record.distance = editing.distance;
    else delete record.distance;
    if (hasWeight(draft)) record.weight = Number(draft.weight);
    else delete record.weight;
    if (saving.current) return;
    saving.current = true;
    let saved;
    try {
      saved = await setData((current) => saveRecord(current, record, editing));
    } finally {
      saving.current = false;
    }
    if (!saved) {
      setErrors({
        conflict:
          'Another tab changed or deleted this activity. Close this form and check the latest log before editing.',
      });
      return;
    }
    const activities = log.snapshot().activities;
    const total = weekEntries(activities, day).reduce((sum, a) => sum + a.duration, 0);
    // Compare the totals before and after this save so an existing badge does not celebrate again.
    const unlocked = newAwards(data.activities, activities, data.goal, minutes, total);
    feedback(unlocked.length > 0);
    setAwards(unlocked.length ? unlocked : null);
    reviewEntry?.clearTimer?.();
    setDraft(emptyDraft());
    setEditing(null);
    setReviewEntry(null);
    timedClear.current?.();
    closeEditor();
    setBanner('');
    setReminder('');
    const hidden = page === 'History' && !matchesFilters(record, filters);
    setHiddenSave(hidden ? record.id : null);
    if (hidden || unlocked.length) setNotice('');
    else setNotice(editing ? 'Activity updated' : 'Activity saved');
  }
  function addActivityForDay(date) {
    setDraft({ ...emptyDraft(), date });
    setErrors({});
    setEditing(null);
    setSheet(true);
  }
  function editActivity(a) {
    setDraft({ ...a, duration: String(a.duration) });
    setEditing(a);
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
        {page === 'Overview' && (
          <label className="layout-toggle">
            Rearrange dashboard
            <input
              type="checkbox"
              checked={customize}
              onChange={(e) => setCustomize(e.target.checked)}
            />
          </label>
        )}
      </aside>
      <main>
        {welcome && (
          <Welcome onClose={() => setWelcome(false)} onDemo={explore} onTour={showTour} />
        )}
        {tour && <Tour demo={demo} phone={phone} onClose={() => setTour(false)} />}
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
            Browser storage is blocked or full. Changes may be lost when you refresh or close this
            tab.
          </p>
        )}
        {page !== 'Overview' && (
          <header>
            <h1>{page === 'History' ? 'Activity log' : page}</h1>
          </header>
        )}
        {reminder && !banner && <Notice message={reminder} onClose={() => setReminder('')} />}
        {banner && <Notice message={banner} onClose={() => setBanner('')} />}
        {showHiddenSave && (
          <Notice
            message={`${hiddenEntry.category} ${storageFailed ? 'updated in this tab' : 'saved'}. Your filters hide this activity.`}
            label="Show activity"
            action={() => {
              setFilters(emptyFilters);
              setReveal(hiddenSave);
            }}
            onClose={() => setHiddenSave(null)}
          />
        )}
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
            {storageFailed && /saved|updated/.test(notice)
              ? 'Changes applied in this tab only'
              : notice}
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
                Energy is set to Okay by default. Choose <b>Edit details</b> if you want to change
                it or add a note, distance or lifting weight where applicable.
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
            {(!customize || demo) && (
              <button
                className={demo ? 'quiet week-link' : 'quiet week-link desktop-week'}
                onClick={() => setReplayOpen(true)}
              >
                Watch a sample week
              </button>
            )}
            <button
              className="quiet mobile-layout"
              aria-pressed={customize}
              onClick={() => setCustomize(!customize)}
            >
              {customize ? 'Done' : 'Rearrange dashboard'}
            </button>
          </div>
        )}
        <Dashboard
          phone={phone}
          touring={tour}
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
                <h2 className="wide">Weekly breakdown</h2>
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
          <ActivityEditor
            draft={draft}
            setDraft={setDraft}
            editing={Boolean(editing)}
            recent={recent}
            errors={errors}
            confirming={longCheck === draft}
            onSave={saveActivity}
            onClose={closeEditor}
          />
        )}
        {page === 'History' && (
          <ActivityHistory
            activities={data.activities}
            day={day}
            filters={filters}
            setFilters={setFilters}
            records={records}
            recent={recent}
            onAdd={() => addActivityForDay(day)}
            onEdit={editActivity}
            onDelete={deleteActivity}
          />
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
              <GoalForm key={data.goal} goal={data.goal} onSave={saveGoal} />
            </section>
            <Reminders
              settings={data.reminders}
              onSave={(reminders) => setData((s) => ({ ...s, reminders }))}
            />
            <section className="panel">
              <h2>Appearance</h2>
              <p className="muted">
                Pick a color scheme, then choose how it appears on this device.
              </p>
              <div className="palette-picker">
                <button
                  className={
                    data.theme.scheme === 'blue' ? 'palette-choice chosen' : 'palette-choice'
                  }
                  onClick={() => setData((s) => ({ ...s, theme: { ...s.theme, scheme: 'blue' } }))}
                >
                  <span className="palette-swatch blue-swatch" />
                  <b>Graphite and electric blue</b>
                </button>
                <button
                  className={
                    data.theme.scheme === 'amber' ? 'palette-choice chosen' : 'palette-choice'
                  }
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
                    These nine fictional sessions count toward this log’s goals and badges until
                    cleared.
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
                  Rytmo saves activity entries in this browser only. Use fictional sample data and
                  never enter private health details.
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
  const [original] = useState(savedLog);
  const [demo, setDemo] = useState(null);
  function changeMode(current) {
    store.useDemo(Boolean(current));
    if (current) {
      setDemo(demoLog(current.theme, sampleActivities()));
    } else setDemo(null);
  }
  return (
    <App
      key={demo ? 'demo' : 'saved'}
      demo={Boolean(demo)}
      log={demo || original}
      changeMode={changeMode}
    />
  );
}
createRoot(document.getElementById('root')).render(<Rytmo />);
