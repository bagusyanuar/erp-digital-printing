/**
 * Tema terang/gelap, dipilih manual per perangkat (localStorage).
 *
 * - "system" (default): ikut setting perangkat dan berubah otomatis kalau setting itu berubah.
 * - "light" / "dark": dipaksa, tidak peduli setting perangkat.
 *
 * Tema diterapkan dengan class `.dark` di <html>. Varian `dark:` Tailwind diarahkan ke class ini
 * lewat `@custom-variant dark` di apps/back-office-app/src/index.css.
 *
 * PENTING: logika penerapan awal juga ada sebagai script inline di apps/back-office-app/index.html
 * (supaya tidak ada kedipan putih sebelum React jalan). Kalau STORAGE_KEY atau aturannya diubah,
 * ubah juga di sana.
 */

export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "erp-theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const isPreference = (value: unknown): value is ThemePreference =>
  value === "light" || value === "dark" || value === "system";

export const readThemePreference = (): ThemePreference => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isPreference(stored) ? stored : "system";
  } catch {
    return "system"; // localStorage bisa diblokir (mode privat tertentu)
  }
};

const systemPrefersDark = (): boolean => window.matchMedia(DARK_QUERY).matches;

export const applyTheme = (preference: ThemePreference) => {
  const dark = preference === "dark" || (preference === "system" && systemPrefersDark());
  document.documentElement.classList.toggle("dark", dark);
};

// ---- Store kecil supaya semua komponen yang memakai tema selalu sinkron ----

type Listener = () => void;
const listeners = new Set<Listener>();
let current: ThemePreference = typeof window === "undefined" ? "system" : readThemePreference();

const emit = () => listeners.forEach((listener) => listener());

export const getThemePreference = (): ThemePreference => current;

export const setThemePreference = (preference: ThemePreference) => {
  current = preference;
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // tetap berlaku untuk sesi ini walaupun tidak tersimpan
  }
  applyTheme(preference);
  emit();
};

export const subscribeTheme = (listener: Listener): (() => void) => {
  listeners.add(listener);

  // Setting perangkat berubah: hanya berpengaruh saat preferensi "system".
  const media = window.matchMedia(DARK_QUERY);
  const onSystemChange = () => {
    if (current === "system") applyTheme("system");
  };
  // Pilihan diubah di tab lain.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
    current = readThemePreference();
    applyTheme(current);
    emit();
  };

  media.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
};
