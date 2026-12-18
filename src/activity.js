import { todayKey } from './history.js';
import { CATEGORIES, distanceError, hasWeight, validWeight } from './pace.js';
import { MIN_ACTIVITY_MINUTES } from './week.js';

export function validateActivity(draft, today = todayKey()) {
  const e = {};
  // JavaScript can turn February 31 into a March date. Check that the date comes back unchanged.
  const date = new Date(`${draft.date}T12:00:00`);
  if (
    !draft.date ||
    todayKey(date) !== draft.date ||
    draft.date > today ||
    !/^\d{4}-\d{2}-\d{2}$/.test(draft.date)
  )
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
  if (String(draft.note).trim().length > 200) e.note = 'Use 200 characters or fewer.';
  if (distanceError(draft)) e.distance = distanceError(draft);
  if (hasWeight(draft) && !validWeight(draft.weight, draft.category))
    e.weight = 'Check the weight in kilograms.';
  return e;
}

// Use exactly the same criteria for the visible list and the confirmation after a save.
export function matchesFilters(entry, { category, from, to, query }) {
  return (
    (category === 'All' || entry.category === category) &&
    (!from || entry.date >= from) &&
    (!to || entry.date <= to) &&
    `${entry.category} ${entry.note}`.toLowerCase().includes(query.trim().toLowerCase())
  );
}

export function filteredHistory(entries, filters) {
  return entries
    .filter((entry) => matchesFilters(entry, filters))
    .sort((a, b) => b.date.localeCompare(a.date));
}
