import { DEFAULT_ORDYNE_SETTINGS } from '../data/demo-organization';
import type { OrdyneSettingsState } from '../types';

export const WORKSPACE_STATE_STORAGE_KEY = 'ordyne_workspace_state_v2';

export const getTimeBasedGreeting = (now: Date = new Date()): string => {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export const ORDYNE_SETTINGS_STORAGE_KEY = 'ordyne_enterprise_settings_v5';

export const loadPersistedOrdyneSettings = (): OrdyneSettingsState => {
  if (typeof window === 'undefined') {
    return structuredClone(DEFAULT_ORDYNE_SETTINGS);
  }
  try {
    const raw = window.localStorage.getItem(ORDYNE_SETTINGS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_ORDYNE_SETTINGS);
    const parsed = JSON.parse(raw) as Partial<OrdyneSettingsState>;
    return {
      organisation: {
        ...DEFAULT_ORDYNE_SETTINGS.organisation,
        ...(parsed.organisation ?? {}),
      },
      users:
        Array.isArray(parsed.users) && parsed.users.length > 0
          ? parsed.users
          : structuredClone(DEFAULT_ORDYNE_SETTINGS.users),
      notifications: {
        digestTime:
          parsed.notifications?.digestTime ??
          DEFAULT_ORDYNE_SETTINGS.notifications.digestTime,
        events: {
          ...DEFAULT_ORDYNE_SETTINGS.notifications.events,
          ...(parsed.notifications?.events ?? {}),
        },
      },
      operationalRules: {
        ...DEFAULT_ORDYNE_SETTINGS.operationalRules,
        ...(parsed.operationalRules ?? {}),
      },
      integrations:
        Array.isArray(parsed.integrations) && parsed.integrations.length > 0
          ? parsed.integrations
          : structuredClone(DEFAULT_ORDYNE_SETTINGS.integrations),
      security: {
        ...DEFAULT_ORDYNE_SETTINGS.security,
        ...(parsed.security ?? {}),
      },
      preferences: {
        ...DEFAULT_ORDYNE_SETTINGS.preferences,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_ORDYNE_SETTINGS);
  }
};

export const persistOrdyneSettings = (settings: OrdyneSettingsState): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ORDYNE_SETTINGS_STORAGE_KEY,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
};


export const loadJsonStorage = <T>(key: string): T | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

export const saveJsonStorage = (key: string, value: unknown): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
};
