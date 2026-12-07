import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROGRESS_STORAGE_KEY,
  THEME_STORAGE_KEY,
  exportProgressJson,
  loadProgressFromStorage,
  loadThemeFromStorage,
  parseImportedProgressJson,
  saveProgressToStorage,
  saveThemeToStorage,
  StorageLike,
} from './progressStorage';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

test('migrates legacy localStorage progress into pvc_progress_v1', () => {
  const validIds = new Set(['f1-come-from', 'f1-put-on']);
  const storage = createMemoryStorage({
    phrasal_verbs_progress: JSON.stringify({
      mastery: { 'f1-come-from': 'mastered', 'unknown-id': 'mastered' },
      bookmarks: ['f1-put-on', 'unknown-id'],
    }),
  });

  const loaded = loadProgressFromStorage(storage, validIds);
  assert.deepEqual(loaded.mastery, { 'f1-come-from': 'mastered' });
  assert.deepEqual(loaded.bookmarks, ['f1-put-on']);
  assert.ok(storage.getItem(PROGRESS_STORAGE_KEY) !== null);
});

test('export and import JSON round-trip preserves valid mastery and bookmarks', () => {
  const validIds = new Set(['f1-come-from', 'f1-figure-out']);
  const original = {
    version: 1 as const,
    mastery: { 'f1-come-from': 'mastered' as const, 'f1-figure-out': 'learning' as const },
    bookmarks: ['f1-figure-out'],
    updatedAt: 1000,
  };

  const json = exportProgressJson(original);
  const imported = parseImportedProgressJson(json, validIds);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.deepEqual(imported.progress.mastery, original.mastery);
    assert.deepEqual(imported.progress.bookmarks, original.bookmarks);
  }
});

test('parseImportedProgressJson rejects invalid JSON and malformed payloads', () => {
  assert.equal(parseImportedProgressJson('not json').ok, false);
  assert.equal(parseImportedProgressJson('[]').ok, false);
  assert.equal(parseImportedProgressJson('{"foo":"bar"}').ok, false);
});

test('saves and loads theme with legacy vesta fallback', () => {
  const legacyStorage = createMemoryStorage({
    vesta_userSettings: JSON.stringify({ theme: 'light' }),
  });
  assert.equal(loadThemeFromStorage(legacyStorage), 'light');

  saveThemeToStorage(legacyStorage, 'dark');
  assert.equal(legacyStorage.getItem(THEME_STORAGE_KEY), 'dark');
  assert.equal(loadThemeFromStorage(legacyStorage), 'dark');

  saveProgressToStorage(legacyStorage, {
    version: 1,
    mastery: { 'f1-come-from': 'learning' },
    bookmarks: [],
    updatedAt: 1,
  });
  const loaded = loadProgressFromStorage(legacyStorage);
  assert.equal(loaded.mastery['f1-come-from'], 'learning');
});
