import React, { useRef, useState } from 'react';

const groups = {
  Movement: ['Walking', 'Running', 'Cycling', 'Swimming', 'Yoga', 'Dancing'],
  Strength: ['Strength', 'Weight training', 'Push-ups', 'Pull-ups', 'Squats', 'Plank'],
  Sports: ['Cricket', 'Football', 'Basketball', 'Badminton', 'Tennis', 'Sports', 'Other'],
};
export const CATEGORIES = Object.values(groups).flat();

export function recentActivities(entries) {
  const sorted = [...entries].reverse().sort((a,b) => b.date.localeCompare(a.date));
  const names = sorted.map(entry => entry.category).filter(name => CATEGORIES.includes(name) && name !== 'Other');
  return [...new Set(names)].slice(0, 4);
}

export function ActivityPicker({value, onChange, recent, disabled, error}) {
  const card = useRef(null);
  const [strengthOnly, setStrengthOnly] = useState(false);
  const choices = [...new Set([value, 'Walking', 'Running', 'Cycling', 'Strength'])]
    .filter(name => !recent.includes(name) && name !== 'Other');
  function choose(name) {
    card.current.close();
    onChange(name);
  }
  return <div className="activity-picker">
    <label>Activity
      <select value={value} disabled={disabled} onChange={event => {
        const next = event.target.value;
        if (next === 'browse' || next === 'Strength') {
          setStrengthOnly(next === 'Strength');
          card.current.showModal();
        } else onChange(next);
      }}>
        {recent.length > 0 && <optgroup label="Recent activities">
          {recent.map(name => <option key={name}>{name}</option>)}
        </optgroup>}
        <optgroup label="Activities">
          {choices.map(name => <option key={name}>{name}</option>)}
          {value === 'Other' && <option value="Other">Other activity</option>}
          <option value="browse">Other…</option>
        </optgroup>
      </select>
      {error && <small className="error">{error}</small>}
    </label>
    <dialog className="review-dialog picker-card" ref={card} aria-label={strengthOnly ? 'Strength workouts' : 'All activities'}>
      <div className="panel-head"><h2>{strengthOnly ? 'Strength workouts' : 'All activities'}</h2>
        <button type="button" className="secondary" onClick={() => card.current.close()}>Close</button>
      </div>
      {Object.entries(groups).filter(([group]) => !strengthOnly || group === 'Strength').map(([group, names]) => <section key={group}>
        {!strengthOnly && <h3>{group}</h3>}
        <div className="picker-options">{names.map(name =>
          <button type="button" className="secondary" key={name} aria-pressed={name === value}
            onClick={() => choose(name)}>{name}</button>
        )}</div>
      </section>)}
    </dialog>
  </div>;
}
