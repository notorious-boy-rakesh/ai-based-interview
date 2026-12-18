const NAMESPACE = 'aips_v1_';

function getEngine(): Storage | null {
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
  get<T>(key: string, fallback: T): T {
    const engine = getEngine();
    if (!engine) return fallback;
    try {
      const raw = engine.getItem(`${NAMESPACE}${key}`);
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      try {
        engine.removeItem(`${NAMESPACE}${key}`);
      } catch {
        // Ignore cleanup failure
      }
      return fallback;
    }
  },

  set<T>(key: string, value: T): boolean {
    const engine = getEngine();
    if (!engine) return false;
    try {
      engine.setItem(`${NAMESPACE}${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  remove(key: string): void {
    const engine = getEngine();
    if (!engine) return;
    try {
      engine.removeItem(`${NAMESPACE}${key}`);
    } catch {
      // Ignore
    }
  },

  clearAll(): void {
    const engine = getEngine();
    if (!engine) return;
    try {
      const keys: string[] = [];
      for (let i = 0; i < engine.length; i += 1) {
        const k = engine.key(i);
        if (k && k.startsWith(NAMESPACE)) keys.push(k);
      }
      keys.forEach((k) => engine.removeItem(k));
    } catch {
      // Ignore
    }
  },
};
