export function preference(key) {
  try { return localStorage.getItem('rytmo-'+key)==='yes'; } catch { return false; }
}
export function remember(key,enabled) {
  try { localStorage.setItem('rytmo-'+key,enabled?'yes':'no'); } catch { /* unavailable */ }
}

export function tap(pattern=10) {
  if (!preference('touch')) return;
  try { navigator.vibrate?.(pattern); } catch { /* Device policy may block vibration. */ }
}

export function readVolume() {
  try {
    const raw=localStorage.getItem('rytmo-volume');
    if (raw!==null && raw.trim() && Number.isFinite(+raw)) return Math.max(0,Math.min(100,+raw));
  } catch { /* Use the default for this visit. */ }
  return 70;
}
