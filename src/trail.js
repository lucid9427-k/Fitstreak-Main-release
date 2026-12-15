import { calendarGap } from './milestones.js';

// Inputs are local YYYY-MM-DD dates. Use calendar arithmetic so a 23-hour or
// 25-hour day still takes exactly one place on the trail.
function dateAt(end, offset) {
  const [year, month, day] = end.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
}

// Replay fixes the finish line while its "today" moves. Overview ends today.
export function buildTrail(activities, goal, today, end = today) {
  const target = Math.ceil(goal / 7);
  const totals = new Map();
  for (const { date, duration } of activities) {
    if (date <= today) totals.set(date, (totals.get(date) || 0) + duration);
  }

  // Include the last active day before the map when checking for a comeback.
  const start = dateAt(end, -13);
  let previous = [...totals.keys()]
    .filter((date) => date < start)
    .sort()
    .pop();
  return Array.from({ length: 14 }, (_, i) => {
    const date = dateAt(end, i - 13);
    const minutes = totals.get(date) || 0;
    const state = date > today ? 'locked' : date === today ? 'today' : minutes ? 'done' : 'missed';
    const stars = [target, target * 1.5, target * 2].filter((limit) => minutes >= limit).length;
    const quietDays = minutes && previous ? calendarGap(previous, date) - 1 : 0;
    if (minutes) previous = date;
    return {
      date,
      minutes,
      state,
      stars,
      target,
      number: i + 1,
      comeback: quietDays >= 3 ? quietDays : 0,
      // x is a percentage of the map width. Day 14 sits at the summit.
      position: { x: 50 + 24 * Math.sin(((13 - i) * Math.PI) / 3), y: 152 + (13 - i) * 116 },
    };
  });
}
