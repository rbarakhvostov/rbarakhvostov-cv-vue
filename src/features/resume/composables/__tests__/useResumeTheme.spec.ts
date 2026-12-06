import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { initResumeTheme, useResumeTheme } from '../useResumeTheme';

const STORAGE_KEY = 'rb-resume-theme';

type SystemTheme = {
  setPrefersLight: (next: boolean) => void;
  listenerCount: () => number;
};

const stubSystemTheme = (prefersLight: boolean): SystemTheme => {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let matches = prefersLight;

  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    get matches() {
      return matches;
    },
    addEventListener: (
      _type: string,
      listener: (event: MediaQueryListEvent) => void,
    ) => {
      listeners.add(listener);
    },
    removeEventListener: (
      _type: string,
      listener: (event: MediaQueryListEvent) => void,
    ) => {
      listeners.delete(listener);
    },
  }));

  return {
    setPrefersLight: (next) => {
      matches = next;
      listeners.forEach((listener) => {
        listener({ matches: next } as MediaQueryListEvent);
      });
    },
    listenerCount: () => listeners.size,
  };
};

const resetThemeState = (): void => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-theme-pref');
  useResumeTheme().setTheme('dark');
  localStorage.clear();
};

const readPreferenceAttribute = (): string | undefined => {
  return document.documentElement.dataset.themePref;
};

describe('useResumeTheme', () => {
  beforeEach(() => {
    resetThemeState();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetThemeState();
    vi.unstubAllGlobals();
  });

  it('uses the system theme when nothing is stored', () => {
    stubSystemTheme(true);

    initResumeTheme();

    const { theme, preference, isDark, isLight } = useResumeTheme();
    expect(theme.value).toBe('light');
    expect(preference.value).toBe('system');
    expect(isLight.value).toBe(true);
    expect(isDark.value).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(readPreferenceAttribute()).toBe('system');
  });

  it('uses dark when the system prefers dark and nothing is stored', () => {
    stubSystemTheme(false);

    initResumeTheme();

    const { theme, isDark } = useResumeTheme();
    expect(theme.value).toBe('dark');
    expect(isDark.value).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('falls back to dark when matchMedia is unavailable', () => {
    vi.stubGlobal('matchMedia', undefined);

    initResumeTheme();

    expect(useResumeTheme().theme.value).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('initResumeTheme applies a stored theme', () => {
    localStorage.setItem(STORAGE_KEY, 'light');

    initResumeTheme();

    const { theme, preference, isDark, isLight } = useResumeTheme();
    expect(theme.value).toBe('light');
    expect(preference.value).toBe('light');
    expect(isDark.value).toBe(false);
    expect(isLight.value).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(readPreferenceAttribute()).toBe('light');
  });

  it('follows the system when "system" is the stored preference', () => {
    const system = stubSystemTheme(false);
    localStorage.setItem(STORAGE_KEY, 'system');

    initResumeTheme();

    const { theme, preference } = useResumeTheme();
    expect(theme.value).toBe('dark');
    expect(preference.value).toBe('system');

    system.setPrefersLight(true);
    expect(theme.value).toBe('light');
    expect(readPreferenceAttribute()).toBe('system');
  });

  it('prefers the stored theme over the system one', () => {
    stubSystemTheme(true);
    localStorage.setItem(STORAGE_KEY, 'dark');

    initResumeTheme();

    expect(useResumeTheme().theme.value).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('falls back to the system theme when the stored value is invalid', () => {
    stubSystemTheme(true);
    localStorage.setItem(STORAGE_KEY, 'neon');

    initResumeTheme();

    const { theme } = useResumeTheme();
    expect(theme.value).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('follows system theme changes while no choice is stored', () => {
    const system = stubSystemTheme(false);

    initResumeTheme();
    system.setPrefersLight(true);

    const { theme } = useResumeTheme();
    expect(theme.value).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');

    system.setPrefersLight(false);
    expect(theme.value).toBe('dark');
  });

  it('does not follow the system after the user picks a theme', () => {
    const system = stubSystemTheme(false);

    initResumeTheme();

    const { setTheme, theme } = useResumeTheme();
    setTheme('dark');

    system.setPrefersLight(true);

    expect(theme.value).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('does not follow the system when a stored theme was applied', () => {
    const system = stubSystemTheme(false);
    localStorage.setItem(STORAGE_KEY, 'dark');

    initResumeTheme();
    system.setPrefersLight(true);

    expect(useResumeTheme().theme.value).toBe('dark');
  });

  it('setTheme applies the theme and persists it', () => {
    const { setTheme, theme, preference, isDark } = useResumeTheme();

    setTheme('light');

    expect(theme.value).toBe('light');
    expect(preference.value).toBe('light');
    expect(isDark.value).toBe(false);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(readPreferenceAttribute()).toBe('light');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('light');
  });

  it('setTheme("system") hands control back to the system', () => {
    const system = stubSystemTheme(false);

    initResumeTheme();

    const { setTheme, theme, preference } = useResumeTheme();
    setTheme('light');
    expect(theme.value).toBe('light');

    setTheme('system');

    expect(preference.value).toBe('system');
    expect(theme.value).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('system');
    expect(readPreferenceAttribute()).toBe('system');

    system.setPrefersLight(true);
    expect(theme.value).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('does not stack system listeners when "system" is picked twice', () => {
    const system = stubSystemTheme(false);

    const { setTheme } = useResumeTheme();
    setTheme('system');
    setTheme('system');

    expect(system.listenerCount()).toBe(1);
  });

  it('drops the system listener once an explicit theme is picked', () => {
    const system = stubSystemTheme(false);

    const { setTheme } = useResumeTheme();
    setTheme('system');
    setTheme('dark');

    expect(system.listenerCount()).toBe(0);
  });

  it('falls back to the system theme when reading storage throws', () => {
    stubSystemTheme(true);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    initResumeTheme();

    expect(useResumeTheme().theme.value).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('still applies the theme when writing storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    const { setTheme, theme } = useResumeTheme();
    setTheme('dark');

    expect(theme.value).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
