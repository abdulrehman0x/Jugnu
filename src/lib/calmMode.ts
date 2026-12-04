const CALM_MODE_STORAGE_KEY = 'jugnu_calm_mode_v1';

export function loadCalmMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CALM_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveCalmMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CALM_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}
