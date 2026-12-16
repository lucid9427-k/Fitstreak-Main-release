import React from 'react';
import { tap } from './feedback.js';

export function GoalRing({ minutes, goal, percent }) {
  return (
    <span className="goal-ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" />
        <circle
          cx="50"
          cy="50"
          r="44"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - Math.min(100, (100 * minutes) / goal)}
        />
      </svg>
      <b>{percent}%</b>
    </span>
  );
}

export function Duration({ value, onChange, error, long }) {
  function adjust(step) {
    const current = value === '' ? 30 : Number(value);
    onChange(String(Math.max(2, Math.min(600, Math.round(current) + step))));
    tap();
  }
  return (
    <div className="duration-field">
      <label htmlFor="duration">Duration (min)</label>
      <div className="stepper">
        <button type="button" aria-label="Decrease duration" onClick={() => adjust(-5)}>
          −
        </button>
        <input
          id="duration"
          type="number"
          inputMode="numeric"
          min="2"
          max="600"
          step="1"
          placeholder="30"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" aria-label="Increase duration" onClick={() => adjust(5)}>
          +
        </button>
      </div>
      {error ? (
        <small className="error">{error}</small>
      ) : (
        <small>{long ? 'Check the duration before confirming.' : '2–600 minutes'}</small>
      )}
    </div>
  );
}

const levels = ['Low', 'A little low', 'Okay', 'Good', 'Great'];
export function EnergyPicker({ value, onChange, error }) {
  return (
    <fieldset className="wide energy-picker">
      <legend>
        Energy after activity <b>{levels[Number(value) - 1]}</b>
      </legend>
      <div>
        {levels.map((label, i) => (
          <label key={label}>
            <input
              type="radio"
              name="energy"
              aria-label={i + 1 + ' of 5, ' + label}
              checked={+value === i + 1}
              onChange={() => {
                tap();
                onChange(String(i + 1));
              }}
            />
            <span data-filled={i < Number(value)}>{i + 1}</span>
          </label>
        ))}
      </div>
      {error && <small className="error">{error}</small>}
    </fieldset>
  );
}
export function EnergyDots({ value }) {
  return (
    <span
      className="energy-dots"
      role="img"
      aria-label={'Energy ' + value + ' of 5'}
      title={'Energy ' + value + ' of 5'}
    >
      {levels.map((name, i) => (
        <i key={name} data-filled={i < value} />
      ))}
    </span>
  );
}
