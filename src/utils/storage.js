const STORAGE_KEY = "traffiq-cases-v2";

export function loadCases(fallbackCases) {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return fallbackCases;
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.length ? parsed : fallbackCases;
  } catch {
    return fallbackCases;
  }
}

export function saveCases(cases) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  } catch {
    // Evidence images can exceed storage quota. The app still works in memory.
  }
}
