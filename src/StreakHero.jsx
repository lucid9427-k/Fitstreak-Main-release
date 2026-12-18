import React, { useState } from 'react';
import { GoalForm } from './Controls.jsx';
import { GoalRing } from './ActivityControls.jsx';
import { todayKey, goalPercent } from './history.js';
import { shiftKey, weekEntries } from './week.js';
import { usePhoneLayout } from './WeekCarousel.jsx';
import { ComebackChain } from './WeekReplay.jsx';
import brandMark from './rytmo.svg';

export function OverviewHeading({ onAdd, onSession, live, title, end = todayKey() }) {
  const start = shiftKey(end, -6);
  const label = (k) =>
    new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(
      new Date(`${k}T12:00:00`),
    );
  return (
    <div className="hero-top">
      <img className="compact-logo" src={brandMark} alt="Rytmo" width="34" height="34" />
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
export function StreakHero({ activities, goal, minutes, end = todayKey(), onAddDay, onGoal }) {
  const [editingGoal, setEditingGoal] = useState(false);
  const week = weekEntries(activities, end);
  const Goal = onGoal ? 'button' : 'div';
  const dayCount = usePhoneLayout() ? 7 : 14;
  const chain = Array.from({ length: dayCount }, (_, i) => {
    const date = shiftKey(end, i + 1 - dayCount);
    return {
      date,
      minutes: activities.filter((a) => a.date === date).reduce((n, a) => n + a.duration, 0),
    };
  });
  // A date appears only once in a Set, even if the user logged three sessions that day.
  // Count the full history so a streak can grow beyond the visible days.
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
            <b>Last {dayCount} days</b>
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
                  title: 'Edit weekly goal',
                  'aria-expanded': editingGoal,
                }
              : {})}
          >
            <span className="goal-title">
              Weekly goal
              {onGoal && (
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                >
                  <path d="M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1zM14 6l4 4" />
                </svg>
              )}
            </span>
            <GoalRing minutes={minutes} goal={goal} percent={goalPercent(minutes, goal)} />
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
