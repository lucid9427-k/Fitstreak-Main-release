import { store } from './storage.js';
export function preference(key) {
  return store.get('rytmo-' + key) === 'yes';
}
export function remember(key, enabled) {
  store.set('rytmo-' + key, enabled ? 'yes' : 'no');
}

export function tap(pattern = 10) {
  if (!preference('touch')) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* Device policy may block vibration. */
  }
}

export function readVolume() {
  try {
    const raw = store.get('rytmo-volume');
    if (raw !== null && raw.trim() && Number.isFinite(+raw)) return Math.max(0, Math.min(100, +raw));
  } catch {
    /* Use the default for this visit. */
  }
  return 70;
}
