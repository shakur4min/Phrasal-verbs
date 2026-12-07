import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCompendiumData } from './parser';
import {
  DEFAULT_FILTERS,
  advanceRecallSession,
  buildRecallQueue,
  computeUnitProgress,
  countActiveFilters,
  getRecallPool,
  ratingToMasteryLevel,
} from './recall';

const { focusSections, allVerbs } = parseCompendiumData();

test('countActiveFilters counts non-default filters accurately', () => {
  assert.equal(countActiveFilters(DEFAULT_FILTERS), 0);
  assert.equal(
    countActiveFilters({
      ...DEFAULT_FILTERS,
      focusNumber: 3,
      masteryFilter: 'bookmarked',
    }),
    2
  );
  assert.equal(
    countActiveFilters({
      focusNumber: 1,
      particle: 'UP',
      wordCount: 3,
      masteryFilter: 'learning',
    }),
    4
  );
});

test('getRecallPool filters by all, focus, bookmarked, and unmastered scopes', () => {
  const sampleId = allVerbs[0].id;
  const mastery = { [sampleId]: 'mastered' as const };
  const bookmarks = [allVerbs[1].id, allVerbs[2].id];

  assert.equal(getRecallPool(allVerbs, { type: 'all' }, mastery, bookmarks).length, allVerbs.length);
  assert.equal(
    getRecallPool(allVerbs, { type: 'focus', focusNumber: 1 }, mastery, bookmarks).length,
    focusSections[0].verbs.length
  );
  assert.equal(
    getRecallPool(allVerbs, { type: 'bookmarked' }, mastery, bookmarks).length,
    2
  );
  assert.equal(
    getRecallPool(allVerbs, { type: 'unmastered' }, mastery, bookmarks).length,
    allVerbs.length - 1
  );
});

test('buildRecallQueue prioritizes learning verbs before new and mastered', () => {
  const subset = allVerbs.slice(0, 6);
  const mastery = {
    [subset[0].id]: 'mastered' as const,
    [subset[4].id]: 'learning' as const,
  };
  const queue = buildRecallQueue(subset, mastery, 7);
  assert.equal(queue.length, subset.length);
  assert.equal(queue[0].id, subset[4].id);
  assert.equal(queue[queue.length - 1].id, subset[0].id);
});

test('advanceRecallSession requeues Again verbs and advances smoothly', () => {
  const subset = allVerbs.slice(0, 5);
  assert.equal(ratingToMasteryLevel('again'), 'learning');
  assert.equal(ratingToMasteryLevel('learning'), 'learning');
  assert.equal(ratingToMasteryLevel('mastered'), 'mastered');

  const afterAgain = advanceRecallSession(subset, 0, 'again');
  assert.equal(afterAgain.nextIndex, 1);
  assert.equal(afterAgain.nextQueue.length, subset.length + 1);
  assert.equal(afterAgain.nextQueue[4].id, subset[0].id);

  const afterEnd = advanceRecallSession(subset, subset.length - 1, 'mastered');
  assert.equal(afterEnd.completedPass, true);
  assert.equal(afterEnd.nextIndex, 0);
});

test('computeUnitProgress summarizes mastery and bookmark stats per unit', () => {
  const unit1 = focusSections[0];
  const mastery = {
    [unit1.verbs[0].id]: 'mastered' as const,
    [unit1.verbs[1].id]: 'mastered' as const,
    [unit1.verbs[2].id]: 'learning' as const,
  };
  const bookmarks = new Set([unit1.verbs[0].id]);
  const summary = computeUnitProgress(unit1, mastery, bookmarks);

  assert.equal(summary.focusNumber, 1);
  assert.equal(summary.total, unit1.verbs.length);
  assert.equal(summary.mastered, 2);
  assert.equal(summary.learning, 1);
  assert.equal(summary.bookmarked, 1);
  assert.equal(summary.percent, Math.round((2 / unit1.verbs.length) * 100));
});
