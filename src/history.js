import { CATEGORIES } from './pace.js';

// Use the date on the user’s device. Near midnight the UTC date can be a day ahead or behind.
export const todayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;

// Ignore saved entries that are missing the fields the app relies on.
export function restoreActivities(entries) {
  // Each ID represents one saved activity. Skipping duplicate IDs prevents double-counting.
  const seen = new Set();
  const restored = [];
  for (const a of entries) {
    if (!a || typeof a.id !== 'string' || !a.id || seen.has(a.id) ||
        typeof a.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(a.date) ||
        todayKey(new Date(a.date+'T12:00:00')) !== a.date ||
        !CATEGORIES.includes(a.category) || !Number.isInteger(a.duration) ||
        a.duration < 1 || a.duration > 600) continue;
    seen.add(a.id);
    const entry = {...a, note:typeof a.note==='string'?a.note:''};
    if (!Number.isInteger(a.energy) || a.energy<1 || a.energy>5) entry.energy=3;
    for (const field of ['weight','distance']) {
      if (!Number.isFinite(a[field]) || a[field]<=0) delete entry[field];
    }
    restored.push(entry);
  }
  return restored;
}

// 299 out of 300 rounds to 100%. Keep it at 99% until all required minutes are logged.
export function goalPercent(minutes, goal) {
  return minutes >= goal ? 100 : Math.min(99, Math.round(minutes / goal * 100));
}
