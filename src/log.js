import { createStore } from './storage.js';
import { restoreActivities } from './history.js';

export const STORAGE_KEY = 'fitstreak-judge-v1';
export const defaultReminders = { days: 2, enabled: true, hydration: true };

function parseLog(raw) {
  try {
    const value = JSON.parse(raw || '{}');
    const legacyMode = ['light', 'dark', 'system'].includes(value.theme) ? value.theme : 'dark';
    const days = value.reminders?.days;
    const reminders = {
      days: Number.isInteger(days) && days >= 1 && days <= 7 ? days : defaultReminders.days,
      enabled: value.reminders?.enabled !== false,
      hydration: value.reminders?.hydration !== false,
    };
    return {
      reminders,
      activities: Array.isArray(value.activities) ? restoreActivities(value.activities) : [],
      goal: Number.isInteger(value.goal) && value.goal > 0 && value.goal <= 3000 ? value.goal : 150,
      theme: {
        scheme: value.theme?.scheme === 'amber' ? 'amber' : 'blue',
        mode: ['light', 'dark', 'system'].includes(value.theme?.mode)
          ? value.theme.mode
          : legacyMode,
      },
    };
  } catch {
    return {
      reminders: defaultReminders,
      activities: [],
      goal: 150,
      theme: { scheme: 'blue', mode: 'dark' },
    };
  }
}
// An edit is based on the record that was opened, not whatever another tab has since saved.
export function saveRecord(log, record, original) {
  if (!original) return { ...log, activities: [record, ...log.activities] };
  const current = log.activities.find((a) => a.id === original.id);
  if (JSON.stringify(current) !== JSON.stringify(original)) return null;
  return { ...log, activities: log.activities.map((a) => (a.id === original.id ? record : a)) };
}

// Keep the saved log independent of the temporary demo, even while a write is waiting.
export function createLog(storage, locks, sample) {
  let raw = storage?.get(STORAGE_KEY);
  let data = sample || parseLog(raw);
  let failed = false;
  const listeners = new Set();
  function publish(next) {
    data = next;
    listeners.forEach((listener) => listener());
  }
  function refresh(event) {
    if (event?.key && event.key !== STORAGE_KEY) return;
    if (sample || failed) return;
    const latest = storage.get(STORAGE_KEY);
    if (latest !== raw) {
      raw = latest;
      publish(parseLog(raw));
    }
  }
  function update(change) {
    // Apply just this action to the latest log, even if a storage event hasn't arrived yet.
    function write() {
      refresh();
      const next = change(data);
      if (!next) return false;
      if (!sample) {
        // Never overwrite changes from another tab after a period of failed writes.
        const encoded = JSON.stringify(next);
        failed = (failed && storage.get(STORAGE_KEY) !== raw) || !storage.set(STORAGE_KEY, encoded);
        if (!failed) raw = encoded;
      }
      publish(next);
      return true;
    }
    // Supported browsers serialize even simultaneous saves across tabs.
    if (!locks || sample) return write();
    return locks.request(STORAGE_KEY, write).catch((error) => {
      if (error.name === 'SecurityError') return write();
      throw error;
    });
  }
  function subscribe(listener) {
    listeners.add(listener);
    if (!sample) {
      window.addEventListener('storage', refresh);
      window.addEventListener('focus', refresh);
      window.addEventListener('pageshow', refresh);
      refresh();
    }
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }
  return { subscribe, update, snapshot: () => data, failed: () => failed };
}

export function savedLog() {
  const storage = createStore(() => localStorage);
  let locks;
  try {
    locks = navigator.locks;
  } catch {
    // A restricted browser can deny access to Web Locks.
  }
  return createLog(storage, locks);
}

export function demoLog(theme, activities) {
  return createLog(null, null, { ...parseLog(null), theme, activities });
}
