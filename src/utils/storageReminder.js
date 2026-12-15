const KEY = 'trusti_storage_review_at';
const INTERVAL = 30 * 24 * 60 * 60 * 1000;

// Une visite du gestionnaire ou une impression de la carte relance le délai.
export function postponeStorageReminder(now = Date.now()) {
  try {
    localStorage.setItem(KEY, String(now));
  } catch {
    // Stockage indisponible : ne pas bloquer la navigation.
  }
}

export function takeStorageReminder(now = Date.now()) {
  try {
    const previous = Number(localStorage.getItem(KEY));
    if (previous > 0 && previous <= now && now - previous < INTERVAL) return false;
    localStorage.setItem(KEY, String(now));
    return previous > 0 && now - previous >= INTERVAL;
  } catch {
    return false;
  }
}
