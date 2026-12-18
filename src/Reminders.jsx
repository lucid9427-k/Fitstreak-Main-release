import React, { useEffect, useRef, useState } from 'react';

// Wait for both a long enough break and a full reminder interval since the previous nudge.
export function reminderDue(inactiveDays, daysSinceAlert, frequency) {
  return inactiveDays >= frequency && daysSinceAlert >= frequency;
}

export function useHydration(timer, enabled, notify) {
  // Count completed 20-minute blocks of active time. Only crossing into a new block triggers a reminder.
  const interval = Math.floor(timer.elapsedMs / 1_200_000);
  const previous = useRef(interval);
  useEffect(() => {
    const due = interval > previous.current;
    previous.current = interval;
    if (due && enabled && timer.status === 'running') notify('Remember to hydrate!');
  }, [interval, timer.status, enabled, notify]);
}

export function Reminders({ settings, onSave }) {
  const [draft, setDraft] = useState(settings);
  // Sync the form when another tab changes reminder preferences.
  const { days, enabled, hydration } = settings;
  useEffect(() => {
    setDraft({ days, enabled, hydration });
  }, [days, enabled, hydration]);
  const [message, setMessage] = useState('');
  function update(change) {
    setMessage('');
    setDraft({ ...draft, ...change });
  }
  function save(event) {
    event.preventDefault();
    const days = Number(draft.days);
    if (!Number.isInteger(days) || days < 1 || days > 7) {
      setMessage('Choose 1 to 7 whole days.');
      return;
    }
    onSave({ ...draft, days });
    setMessage('Reminders saved.');
  }
  return (
    <form className="panel form-panel reminders" onSubmit={save} noValidate>
      <h2>Activity reminders</h2>
      <p className="muted">
        Get a reminder on Overview after a break. If Rytmo is closed, you’ll see it when you return.
      </p>
      <label className="check-row">
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
        />
        Remind me when my log is quiet
      </label>
      <label>
        Repeat after each period of inactivity
        <select value={draft.days} onChange={(e) => update({ days: e.target.value })}>
          {[1, 2, 3, 4, 5, 6, 7].map((days) => (
            <option key={days} value={days}>
              {days} {days === 1 ? 'day' : 'days'}
            </option>
          ))}
        </select>
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          checked={draft.hydration}
          onChange={(e) => update({ hydration: e.target.checked })}
        />
        Hydration reminder every 20 minutes of active timer time
      </label>
      <button className="primary">Save reminders</button>
      <p role="status">{message}</p>
    </form>
  );
}
