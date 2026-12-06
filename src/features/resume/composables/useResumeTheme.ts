import { computed, ref } from 'vue';

import type { Theme, ThemePreference } from '../types';

const STORAGE_KEY = 'rb-resume-theme';
const FALLBACK_THEME: Theme = 'dark';
const SYSTEM_PREFERENCE: ThemePreference = 'system';
const LIGHT_QUERY = '(prefers-color-scheme: light)';

const theme = ref<Theme>(FALLBACK_THEME);
const preference = ref<ThemePreference>(SYSTEM_PREFERENCE);

let stopSystemThemeWatch: (() => void) | null = null;

const isTheme = (value: string | null): value is Theme => {
  return value === 'light' || value === 'dark';
};

const isThemePreference = (value: string | null): value is ThemePreference => {
  return isTheme(value) || value === SYSTEM_PREFERENCE;
};

const readStoredPreference = (): ThemePreference | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (isThemePreference(stored)) {
      return stored;
    }
  } catch {
    // private mode / blocked storage
  }

  return null;
};

const persistPreference = (next: ThemePreference): void => {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // private mode / blocked storage
  }
};

const matchLightQuery = (): MediaQueryList | null => {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }

  return window.matchMedia(LIGHT_QUERY);
};

const getSystemTheme = (): Theme => {
  return matchLightQuery()?.matches ? 'light' : FALLBACK_THEME;
};

// `data-theme` несёт разрешённую тему, `data-theme-pref` — сам выбор. Второй
// атрибут нужен переключателю: по одной только разрешённой теме «тёмная» не
// отличить от «авто, сейчас тёмная».
const applyTheme = (next: Theme, nextPreference: ThemePreference): void => {
  theme.value = next;
  preference.value = nextPreference;
  document.documentElement.dataset.theme = next;
  document.documentElement.dataset.themePref = nextPreference;
};

const unwatchSystemTheme = (): void => {
  stopSystemThemeWatch?.();
  stopSystemThemeWatch = null;
};

const watchSystemTheme = (): void => {
  unwatchSystemTheme();

  const query = matchLightQuery();

  if (!query) {
    return;
  }

  const onChange = (event: MediaQueryListEvent): void => {
    applyTheme(event.matches ? 'light' : FALLBACK_THEME, SYSTEM_PREFERENCE);
  };

  query.addEventListener('change', onChange);
  stopSystemThemeWatch = () => query.removeEventListener('change', onChange);
};

export const initResumeTheme = (): void => {
  const stored = readStoredPreference();

  if (stored && stored !== SYSTEM_PREFERENCE) {
    unwatchSystemTheme();
    applyTheme(stored, stored);

    return;
  }

  applyTheme(getSystemTheme(), SYSTEM_PREFERENCE);
  watchSystemTheme();
};

export const useResumeTheme = () => {
  const setTheme = (next: ThemePreference): void => {
    persistPreference(next);

    if (next === SYSTEM_PREFERENCE) {
      applyTheme(getSystemTheme(), SYSTEM_PREFERENCE);
      watchSystemTheme();

      return;
    }

    unwatchSystemTheme();
    applyTheme(next, next);
  };

  return {
    theme,
    preference,
    setTheme,
    isLight: computed(() => theme.value === 'light'),
    isDark: computed(() => theme.value === 'dark'),
  };
};
