import React from 'react';
import { Sheet } from './Controls.jsx';
import { ActivityPicker } from './ActivityPicker.jsx';
import { EnergyPicker, Duration } from './ActivityControls.jsx';
import { todayKey } from './history.js';
import {
  distanceActivities,
  hasDistance,
  distanceError,
  pace,
  liftingActivities,
  hasWeight,
  validWeight,
  weightLimits,
  speedLimits,
  usesPace,
  distanceHint,
  longSession,
} from './pace.js';

// The same form handles a new entry, a correction and a timer review.
export function ActivityEditor({
  draft,
  setDraft,
  editing,
  recent,
  errors,
  confirming,
  onSave,
  onClose,
}) {
  return (
    <Sheet title={editing ? 'Edit activity' : 'Log activity'} onClose={onClose}>
      <form onSubmit={onSave} noValidate>
        <div className="form-grid">
          <ActivityPicker
            drawer
            value={draft.category}
            recent={recent}
            error={errors.category}
            onChange={(category) => {
              if (category !== draft.category)
                setDraft({ ...draft, category, distance: '', weight: '' });
            }}
          />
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

          <Duration
            value={draft.duration}
            onChange={(duration) => setDraft({ ...draft, duration })}
            error={errors.duration}
            long={longSession(draft) && Number(draft.duration) <= 600}
          />
          <EnergyPicker
            value={draft.energy}
            onChange={(energy) => setDraft({ ...draft, energy })}
            error={errors.energy}
          />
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
                    <small className="pace-preview">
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
                    Enter more than 0 and up to {weightLimits[draft.category]} kg for this activity.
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
        {confirming && (
          <p className="error" role="alert">
            This is a long session. Check the duration before confirming.
          </p>
        )}
        {errors.conflict && (
          <p className="error" role="alert">
            {errors.conflict}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary">
            {confirming ? 'Confirm long session' : editing ? 'Save changes' : 'Save activity'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
