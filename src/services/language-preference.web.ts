// Only the nonsecret display-language preference is stored here, never auth data.
const key = 'ymo.display-language';
export async function readLanguagePreference(): Promise<string | null> {
  try { return typeof window === 'undefined' ? null : window.localStorage.getItem(key); } catch { return null; }
}
export async function writeLanguagePreference(value: string): Promise<void> {
  window.localStorage.setItem(key, value);
}
