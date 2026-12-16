// Demo mode gets a fresh, temporary copy of the app's storage.
// Discarding that map leaves the browser's saved log and settings alone.
export function createStore(browser) {
  let demo = null;
  return {
    useDemo(enabled) {
      demo = enabled ? new Map() : null;
    },
    get(key) {
      if (demo) return demo.get(key) ?? null;
      try {
        return browser().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      if (demo) {
        demo.set(key, value);
        return true;
      }
      try {
        browser().setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
  };
}
export const store = createStore(() => localStorage);
