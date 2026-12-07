import { FocusSection, MasteryLevel, PhrasalVerb } from '../types/phrasal';

export type RecallMode = 'write' | 'mental';
export type RecallRating = 'again' | 'learning' | 'mastered';

export type RecallScope =
  | { type: 'all' }
  | { type: 'focus'; focusNumber: number }
  | { type: 'bookmarked' }
  | { type: 'unmastered' };

export interface DictionaryFilters {
  focusNumber: number | 'all';
  particle: string | 'all';
  wordCount: number | 'all';
  masteryFilter: MasteryLevel | 'all' | 'bookmarked';
}

export const DEFAULT_FILTERS: DictionaryFilters = {
  focusNumber: 'all',
  particle: 'all',
  wordCount: 'all',
  masteryFilter: 'all',
};

export function countActiveFilters(filters: DictionaryFilters): number {
  let count = 0;
  if (filters.focusNumber !== 'all') count++;
  if (filters.particle !== 'all') count++;
  if (filters.wordCount !== 'all') count++;
  if (filters.masteryFilter !== 'all') count++;
  return count;
}

export function getRecallPool(
  allVerbs: PhrasalVerb[],
  scope: RecallScope,
  mastery: Record<string, MasteryLevel>,
  bookmarks: string[]
): PhrasalVerb[] {
  const bookmarkSet = new Set(bookmarks);
  switch (scope.type) {
    case 'all':
      return allVerbs;
    case 'focus':
      return allVerbs.filter((v) => v.focusNumber === scope.focusNumber);
    case 'bookmarked':
      return allVerbs.filter((v) => bookmarkSet.has(v.id));
    case 'unmastered':
      return allVerbs.filter((v) => (mastery[v.id] ?? 'new') !== 'mastered');
  }
}

export function buildRecallQueue(
  pool: PhrasalVerb[],
  mastery: Record<string, MasteryLevel>,
  seed: number = 1
): PhrasalVerb[] {
  if (pool.length <= 1) return [...pool];

  // Deterministic LCG shuffle so sessions are predictable in tests and varied across resets
  let state = (seed * 1664525 + 1013904223) >>> 0;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };

  // Partition softly: learning -> new -> mastered, shuffle within each bucket
  const buckets: [PhrasalVerb[], PhrasalVerb[], PhrasalVerb[]] = [[], [], []];
  for (const verb of pool) {
    const level = mastery[verb.id] ?? 'new';
    if (level === 'learning') buckets[0].push(verb);
    else if (level === 'new') buckets[1].push(verb);
    else buckets[2].push(verb);
  }

  for (const bucket of buckets) {
    for (let i = bucket.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [bucket[i], bucket[j]] = [bucket[j], bucket[i]];
    }
  }

  return [...buckets[0], ...buckets[1], ...buckets[2]];
}

export function ratingToMasteryLevel(rating: RecallRating): MasteryLevel {
  if (rating === 'mastered') return 'mastered';
  return 'learning';
}

export function advanceRecallSession(
  queue: PhrasalVerb[],
  currentIndex: number,
  rating: RecallRating
): { nextQueue: PhrasalVerb[]; nextIndex: number; completedPass: boolean } {
  if (queue.length === 0) {
    return { nextQueue: [], nextIndex: 0, completedPass: false };
  }

  const nextQueue = [...queue];
  const currentVerb = nextQueue[currentIndex];

  // If rated "Again", schedule this verb again 3 cards ahead (if more than 1 verb exists)
  if (rating === 'again' && currentVerb && nextQueue.length > 1) {
    const insertAt = Math.min(currentIndex + 4, nextQueue.length);
    nextQueue.splice(insertAt, 0, currentVerb);
  }

  const nextIndex = currentIndex + 1;
  if (nextIndex >= nextQueue.length) {
    return { nextQueue, nextIndex: 0, completedPass: true };
  }

  return { nextQueue, nextIndex, completedPass: false };
}

export interface UnitProgressSummary {
  focusNumber: number;
  title: string;
  total: number;
  mastered: number;
  learning: number;
  bookmarked: number;
  percent: number;
}

export function computeUnitProgress(
  section: FocusSection,
  mastery: Record<string, MasteryLevel>,
  bookmarks: ReadonlySet<string>
): UnitProgressSummary {
  let mastered = 0;
  let learning = 0;
  let bookmarked = 0;

  for (const verb of section.verbs) {
    const status = mastery[verb.id] ?? 'new';
    if (status === 'mastered') mastered++;
    else if (status === 'learning') learning++;
    if (bookmarks.has(verb.id)) bookmarked++;
  }

  const total = section.verbs.length;
  const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;

  return {
    focusNumber: section.focusNumber,
    title: section.title,
    total,
    mastered,
    learning,
    bookmarked,
    percent,
  };
}

export function formatVerbTitle(verb: string): string {
  return verb
    .toLowerCase()
    .split(/\s+/)
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function formatFocusTitle(title: string): string {
  if (!title) return '';
  return title[0].toUpperCase() + title.slice(1);
}
