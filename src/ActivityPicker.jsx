import React, { useState } from 'react';
import { groups, CATEGORIES } from './pace.js';
import { tap } from './feedback.js';
export { CATEGORIES };

export function recentActivities(entries) {
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  return [...new Set(sorted.map((a) => a.category).filter((name) => CATEGORIES.includes(name)))].slice(
    0,
    4,
  );
}

const sections = {
  Cardio: ['Walking', 'Running', 'Cycling', 'Swimming'],
  Strength: groups.Strength,
  'Mind & body': ['Yoga', 'Dancing'],
  Sports: groups.Sports,
};
const icons = {
  Walking:
    'M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 13l2-4 5-2 3 5 4 1M12 7l-2 7 5 3 1 5M10 14l-1 4-5 3',
  Running:
    'M18 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 9l4-3 5 2 3 4 4-2M14 8l-4 6 5 2-2 6M10 14l-4 3-4-2',
  Cycling:
    'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l5-8h6l-5 8-3-11H6m13 11-4-12h3',
  Swimming:
    'M2 16q3-3 6 0t6 0 7 0M2 20q3-3 6 0t6 0 7 0M5 14l8-6-5-3 4-3m8 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  Strength: 'M2 10v4m3-7v10m3-8v6m0-3h8m0-3v6m3-8v10m3-7v4',
  Sport: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2v20M5 5q7 7 0 14M19 5q-7 7 0 14',
  Yoga: 'M12 20Q3 19 2 9q6 0 10 8Q16 9 22 9q-1 10-10 11M8 10q0-4 4-8 4 4 4 8',
  Dancing: 'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 8v6l-4 6M12 14l4 6M6 11h12',
  Other: 'M2 13h5l3-9 4 16 3-7h5',
};
export function ActivityIcon({ name, size = 21 }) {
  const key = groups.Strength.includes(name)
    ? 'Strength'
    : groups.Sports.includes(name) && name !== 'Other'
      ? 'Sport'
      : name;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[key] || icons.Other} />
    </svg>
  );
}

export function ActivityPicker({ value, onChange, recent, disabled, error, drawer = false }) {
  const [expanded, setExpanded] = useState(false);
  const picks = [...new Set([...recent, 'Walking', 'Running', 'Cycling', 'Strength', 'Yoga'])].slice(
    0,
    drawer ? 5 : 4,
  );
  if (!picks.includes(value)) {
    picks.unshift(value);
    if (drawer) picks.pop();
  }
  function option(name) {
    return (
      <button
        type="button"
        key={name}
        aria-pressed={value === name}
        onClick={() => {
          tap();
          onChange(name);
          setExpanded(false);
        }}
      >
        <ActivityIcon name={name} size={drawer ? 26 : 19} />
        {name}
      </button>
    );
  }
  return (
    <fieldset className="activity-picker">
      <legend>Activity</legend>
      {disabled ? (
        <b>{value}</b>
      ) : (
        <>
          <div className="chips">
            {picks.map(option)}
            <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              {drawer && <span aria-hidden="true">•••</span>}
              {expanded ? 'Close list' : drawer ? 'More' : 'All activities'}
            </button>
          </div>
          {expanded && (
            <div className="picker-options">
              {Object.entries(sections).map(([title, list]) => (
                <section key={title}>
                  <h4>{title}</h4>
                  <div className="chips">{list.map(option)}</div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
      {error && <small className="error">{error}</small>}
    </fieldset>
  );
}
