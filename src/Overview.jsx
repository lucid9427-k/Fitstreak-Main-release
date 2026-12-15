import React, { useState } from 'react';
import { calendarGap } from './milestones.js';

export function insights(entries, day, minutes, goal) {
  const totals = new Map();
  let prior = 0;
  for (const a of entries) {
    const ago = calendarGap(a.date, day);
    // Today is day zero. Days 7 through 13 form the previous week, with no overlap.
    if (ago >= 7 && ago < 14) prior += a.duration;
    totals.set(a.date, (totals.get(a.date) || 0) + a.duration);
  }
  const dates = [...totals.keys()].sort().reverse();
  const previous = dates[1];
  const gap = previous && calendarGap(previous, day);
  const comeback = dates[0] === day && gap >= 4;
  const title = comeback
    ? 'Welcome back!'
    : minutes >= goal
      ? 'Weekly goal reached!'
      : !entries.length
        ? 'Every minute counts.'
        : minutes === 0
          ? 'Ready for a fresh start?'
          : minutes + ' active minutes';
  const notes = [];
  if (comeback) notes.push('Your first activity in ' + gap + ' days started a new streak.');
  const diff = minutes - prior;
  if (prior && diff)
    notes.push(
      'You logged ' +
        Math.abs(diff) +
        (diff > 0 ? ' more' : ' fewer') +
        (Math.abs(diff) === 1 ? ' minute' : ' minutes') +
        ' than in the previous seven days.',
    );
  const recent = dates.filter((d) => calendarGap(d, day) < 7);
  if (recent.length > 1) {
    const best = recent.reduce((a, b) => (totals.get(a) >= totals.get(b) ? a : b));
    const weekday = new Date(best + 'T12:00:00').toLocaleDateString('en', { weekday: 'long' });
    const tied = recent.some((d) => d !== best && totals.get(d) === totals.get(best));
    notes.push(
      weekday +
        (tied ? ' tied for your most active day' : ' was your most active day') +
        ' this week with ' +
        totals.get(best) +
        ' minutes.',
    );
  }
  return { title, notes };
}

export function ChartDetails({ week, days, byCategory, dayMinutes, chartMax, type }) {
  const [selected, choose] = useState('');
  const daily = type === 'daily';
  const rows = daily ? days.map((date, i) => [date, dayMinutes[i]]) : byCategory;
  const label = (d) =>
    new Date(d + 'T12:00:00').toLocaleDateString('en', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  const sessions = week.filter((a) => (daily ? a.date : a.category) === selected);
  return (
    <article className={daily ? 'chart-panel' : 'activity-mix'}>
      <h3>{daily ? 'Minutes by day' : 'Minutes by activity'}</h3>
      {rows.length > 0 ? (
        <p className="muted">
          {daily ? 'Select a day to see its sessions.' : 'Select an activity for a breakdown.'}
        </p>
      ) : (
        <p>Log an activity to see your mix.</p>
      )}
      {daily && (
        <div className="axis">
          <span>Last 7 days</span>
          <span>Peak · {Math.max(0, ...dayMinutes)} min</span>
        </div>
      )}
      <div className={daily ? 'bars' : ''}>
        {rows.map(([key, n]) => (
          <button
            className={daily ? 'bar-col' : 'mix-row'}
            key={key}
            aria-pressed={key === selected}
            title={(daily ? label(key) : key) + ' · ' + n + ' min'}
            aria-label={(daily ? label(key) : key) + ', ' + n + ' minutes'}
            onClick={() => choose(selected === key ? '' : key)}
          >
            {daily ? <b>{n || ''}</b> : <span>{key}</span>}
            <span className={daily ? 'bar-track' : 'mix-track'}>
              <i
                className={'intensity-' + (n >= 60 ? 4 : n >= 45 ? 3 : n >= 25 ? 2 : 1)}
                style={{
                  [daily ? 'height' : 'width']: (n / (daily ? chartMax : rows[0][1])) * 100 + '%',
                }}
              />
            </span>
            {daily ? <span>{label(key).slice(0, 3)}</span> : <b>{n} min</b>}
          </button>
        ))}
      </div>
      {selected && rows.some(([key]) => key === selected) && (
        <div className="breakdown" role="status">
          <b>{daily ? label(selected) : selected}</b>
          {sessions.length ? (
            sessions.map((a) => (
              <p key={a.id}>
                {daily ? a.category : label(a.date)} · {a.duration} min · Energy {a.energy}/5
              </p>
            ))
          ) : (
            <p>No activities logged.</p>
          )}
        </div>
      )}
      {!daily && (
        <p className="top-activity">
          Top activity <b>{byCategory[0]?.[0] || '—'}</b>
        </p>
      )}
    </article>
  );
}
