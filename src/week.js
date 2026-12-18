import { todayKey } from './history.js';

export const MIN_ACTIVITY_MINUTES = 2;

// Move by local calendar days so a clock change cannot shift a session to another date.
export const shiftKey = (key, amount) => {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + amount);
  return todayKey(date);
};

// The week rolls forward each day. For example, on Dec 15 we include Dec 9 through Dec 15.
// The replay passes its own end date so it can reuse the same calculation.
export function weekEntries(entries, end = todayKey()) {
  const start = shiftKey(end, -6);
  return entries.filter((a) => a.date >= start && a.date <= end);
}

// The two dashboard messages use separate inputs. The latest activity sets the first message,
// while the difference between the weekly goal and logged minutes sets the second.
export function getSmartAlerts({ activityCount, since, minutes, goal }) {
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
      : remaining === 1
        ? `Just 1 minute left! A session of at least ${MIN_ACTIVITY_MINUTES} minutes will complete your goal.`
        : `${remaining} more minutes to your goal.`;
  return [activityMessage, goalMessage];
}

export function suggestedDuration(minutes, goal) {
  return Math.min(30, Math.max(MIN_ACTIVITY_MINUTES, goal - minutes));
}
