/**
 * Safe Browser Storage Abstraction
 * Isolates all LocalStorage access so it can be replaced by a backend API cleanly.
 * Handles missing, disabled, or corrupted JSON data safely.
 */
const NAMESPACE = 'skillnex_v1_';

function getStorageEngine() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export const storage = {
  get(key, fallback = null) {
    const engine = getStorageEngine();
    if (!engine) return fallback;
    try {
      const raw = engine.getItem(`${NAMESPACE}${key}`);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch {
      // Corrupted JSON data: reset key to avoid persistent crashes
      try {
        engine.removeItem(`${NAMESPACE}${key}`);
      } catch {
        // Ignore cleanup failure
      }
      return fallback;
    }
  },

  set(key, value) {
    const engine = getStorageEngine();
    if (!engine) return false;
    try {
      engine.setItem(`${NAMESPACE}${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key) {
    const engine = getStorageEngine();
    if (!engine) return;
    try {
      engine.removeItem(`${NAMESPACE}${key}`);
    } catch {
      // Ignore
    }
  },

  clearAll() {
    const engine = getStorageEngine();
    if (!engine) return;
    try {
      const keysToRemove = [];
      for (let i = 0; i < engine.length; i += 1) {
        const k = engine.key(i);
        if (k && k.startsWith(NAMESPACE)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => engine.removeItem(k));
    } catch {
      // Ignore
    }
  },
};
