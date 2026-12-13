const PROGRESS_STORAGE_KEY = 'zlc_rekenkaart_solved_v1';

export function loadSolvedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

export function saveSolvedIds(ids: string[]): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Negeer opslagfouten in private browsing
  }
}

export function clearSolvedIds(): void {
  try {
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Negeer opslagfouten
  }
}
