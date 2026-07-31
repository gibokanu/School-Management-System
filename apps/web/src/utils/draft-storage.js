function storage() {
  return globalThis.window?.localStorage;
}

export function loadDraft(key, fallback) {
  const localStorage = storage();
  if (!localStorage) return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return { ...fallback, ...JSON.parse(raw), restored: true };
  } catch {
    return fallback;
  }
}

export function saveDraft(key, value) {
  const localStorage = storage();
  if (!localStorage) return;
  localStorage.setItem(key, JSON.stringify({ ...value, savedAt: new Date().toISOString() }));
}

export function clearDraft(key) {
  const localStorage = storage();
  if (!localStorage) return;
  localStorage.removeItem(key);
}
