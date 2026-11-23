export function readSetting(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function storeSetting(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
