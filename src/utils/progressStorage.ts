import { MasteryLevel } from '../types/phrasal';

export type ThemeMode = 'dark' | 'light';

export interface StoredProgress {
  version: 1;
  mastery: Record<string, MasteryLevel>;
  bookmarks: string[];
  updatedAt: number;
}

export const PROGRESS_STORAGE_KEY = 'pvc_progress_v1';
export const THEME_STORAGE_KEY = 'pvc_theme';

const LEGACY_PROGRESS_KEYS = [
  'phrasal_verbs_progress',
  'phrasal-verbs-progress',
  'phrasalVerbsProgress',
  'compendium_progress',
  'userProgress',
];

const VALID_MASTERY: ReadonlySet<string> = new Set([
  'new',
  'learning',
  'mastered',
]);

export function createEmptyProgress(): StoredProgress {
  return {
    version: 1,
    mastery: {},
    bookmarks: [],
    updatedAt: Date.now(),
  };
}

export function sanitizeProgress(
  raw: unknown,
  validVerbIds?: ReadonlySet<string>
): StoredProgress {
  const empty = createEmptyProgress();
  if (!raw || typeof raw !== 'object') return empty;

  const obj = raw as Record<string, unknown>;
  const mastery: Record<string, MasteryLevel> = {};

  if (obj.mastery && typeof obj.mastery === 'object') {
    for (const [id, level] of Object.entries(
      obj.mastery as Record<string, unknown>
    )) {
      if (
        typeof level === 'string' &&
        VALID_MASTERY.has(level) &&
        level !== 'new' &&
        (!validVerbIds || validVerbIds.has(id))
      ) {
        mastery[id] = level as MasteryLevel;
      }
    }
  }

  const bookmarkSet = new Set<string>();
  if (Array.isArray(obj.bookmarks)) {
    for (const item of obj.bookmarks) {
      if (typeof item === 'string' && (!validVerbIds || validVerbIds.has(item))) {
        bookmarkSet.add(item);
      }
    }
  }

  return {
    version: 1,
    mastery,
    bookmarks: Array.from(bookmarkSet),
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : Date.now(),
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function loadProgressFromStorage(
  storage: StorageLike | null,
  validVerbIds?: ReadonlySet<string>
): StoredProgress {
  if (!storage) return createEmptyProgress();

  try {
    const currentRaw = storage.getItem(PROGRESS_STORAGE_KEY);
    if (currentRaw) {
      const parsed = JSON.parse(currentRaw);
      return sanitizeProgress(parsed, validVerbIds);
    }

    // Attempt one-time migration from known legacy keys
    for (const key of LEGACY_PROGRESS_KEYS) {
      const legacyRaw = storage.getItem(key);
      if (!legacyRaw) continue;
      try {
        const parsed = JSON.parse(legacyRaw);
        const migrated = sanitizeProgress(parsed, validVerbIds);
        if (
          Object.keys(migrated.mastery).length > 0 ||
          migrated.bookmarks.length > 0
        ) {
          storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        }
      } catch {
        // Ignore malformed legacy entry
      }
    }
  } catch {
    return createEmptyProgress();
  }

  return createEmptyProgress();
}

export function saveProgressToStorage(
  storage: StorageLike | null,
  progress: StoredProgress
): void {
  if (!storage) return;
  try {
    storage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        ...progress,
        version: 1,
        updatedAt: Date.now(),
      })
    );
  } catch {
    // Storage quota or private mode failure
  }
}

export function exportProgressJson(progress: StoredProgress): string {
  return JSON.stringify(
    {
      app: 'Phrasal Verbs Compendium',
      version: 1,
      exportedAt: new Date().toISOString(),
      mastery: progress.mastery,
      bookmarks: progress.bookmarks,
    },
    null,
    2
  );
}

export function parseImportedProgressJson(
  jsonText: string,
  validVerbIds?: ReadonlySet<string>
): { ok: true; progress: StoredProgress } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Backup file must contain a JSON object.' };
    }

    const record = parsed as Record<string, unknown>;
    const hasMastery =
      record.mastery !== undefined &&
      typeof record.mastery === 'object' &&
      record.mastery !== null &&
      !Array.isArray(record.mastery);
    const hasBookmarks = Array.isArray(record.bookmarks);

    if (!hasMastery && !hasBookmarks) {
      return {
        ok: false,
        error: 'Backup file does not contain valid mastery or bookmarks data.',
      };
    }

    const sanitized = sanitizeProgress(record, validVerbIds);
    return { ok: true, progress: sanitized };
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please choose a valid backup.' };
  }
}

export function loadThemeFromStorage(storage: StorageLike | null): ThemeMode {
  if (!storage) return 'dark';
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;

    const legacy = storage.getItem('vesta_userSettings');
    if (legacy) {
      const parsed = JSON.parse(legacy) as { theme?: string };
      if (parsed?.theme === 'light' || parsed?.theme === 'dark') {
        return parsed.theme;
      }
    }
  } catch {
    // ignore
  }
  return 'dark';
}

export function saveThemeToStorage(
  storage: StorageLike | null,
  theme: ThemeMode
): void {
  if (!storage) return;
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}
