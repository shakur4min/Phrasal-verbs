import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FocusSection, MasteryLevel, PhrasalVerb } from '../types/phrasal';
import {
  RecallMode,
  RecallRating,
  RecallScope,
  advanceRecallSession,
  buildRecallQueue,
  formatFocusTitle,
  getRecallPool,
  ratingToMasteryLevel,
} from '../utils/recall';
import { ThemeMode } from '../utils/progressStorage';
import { ThemeToggle } from './ThemeToggle';

interface RecallViewProps {
  allVerbs: PhrasalVerb[];
  focusSections: FocusSection[];
  scope: RecallScope;
  onScopeChange: (scope: RecallScope) => void;
  mastery: Record<string, MasteryLevel>;
  bookmarks: string[];
  onSetMastery: (verbId: string, level: MasteryLevel) => void;
  onToggleBookmark: (verbId: string) => void;
  onSpeak: (text: string, id: string) => void;
  speakingId: string | null;
  speechSupported: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

function scopeToValue(scope: RecallScope): string {
  if (scope.type === 'focus') return `focus:${scope.focusNumber}`;
  return scope.type;
}

function valueToScope(value: string): RecallScope {
  if (value.startsWith('focus:')) {
    const num = Number(value.slice(6));
    if (Number.isInteger(num) && num >= 1 && num <= 50) {
      return { type: 'focus', focusNumber: num };
    }
  }
  if (value === 'bookmarked') return { type: 'bookmarked' };
  if (value === 'unmastered') return { type: 'unmastered' };
  return { type: 'all' };
}

export const RecallView: React.FC<RecallViewProps> = ({
  allVerbs,
  focusSections,
  scope,
  onScopeChange,
  mastery,
  bookmarks,
  onSetMastery,
  onToggleBookmark,
  onSpeak,
  speakingId,
  speechSupported,
  theme,
  onToggleTheme,
}) => {
  const [mode, setMode] = useState<RecallMode>('write');
  const [showUnitTag, setShowUnitTag] = useState(true);
  const [seed, setSeed] = useState(1);
  const [queue, setQueue] = useState<PhrasalVerb[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [completedPass, setCompletedPass] = useState(false);

  // User recall form fields
  const [meaningInput, setMeaningInput] = useState('');
  const [usageInput, setUsageInput] = useState('');
  const [exampleInput, setExampleInput] = useState('');

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const unmasteredCount = useMemo(
    () => allVerbs.filter((v) => (mastery[v.id] ?? 'new') !== 'mastered').length,
    [allVerbs, mastery]
  );

  // Rebuild queue only when scope or shuffle seed explicitly changes
  const scopeKey = scopeToValue(scope);
  useEffect(() => {
    const pool = getRecallPool(allVerbs, scope, mastery, bookmarks);
    const nextQueue = buildRecallQueue(pool, mastery, seed);
    setQueue(nextQueue);
    setCurrentIndex(0);
    setRevealed(false);
    setCompletedPass(false);
    setMeaningInput('');
    setUsageInput('');
    setExampleInput('');
    // Intentionally scoped to scopeKey & seed so rating a verb mid-session does not reshuffle the active queue
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey, seed, allVerbs]);

  const currentVerb = queue[currentIndex] ?? null;

  const hasWrittenAny =
    meaningInput.trim().length > 0 ||
    usageInput.trim().length > 0 ||
    exampleInput.trim().length > 0;

  const handleReveal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setRevealed(true);
  };

  const handleRate = (rating: RecallRating) => {
    if (!currentVerb) return;
    onSetMastery(currentVerb.id, ratingToMasteryLevel(rating));

    const result = advanceRecallSession(queue, currentIndex, rating);
    setQueue(result.nextQueue);
    setCurrentIndex(result.nextIndex);
    setRevealed(false);
    setMeaningInput('');
    setUsageInput('');
    setExampleInput('');

    if (result.completedPass) {
      setCompletedPass(true);
    }
  };

  const handleShuffle = () => {
    setSeed((prev) => prev + 1);
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <h1 className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
            Recall
          </h1>

          {/* Simple Mode Pill Toggle */}
          <div
            role="tablist"
            aria-label="Recall mode"
            className="inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'write'}
              onClick={() => setMode('write')}
              className={`min-h-[34px] rounded-[10px] px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                mode === 'write'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Write &amp; Check
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'mental'}
              onClick={() => setMode('mental')}
              className={`min-h-[34px] rounded-[10px] px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                mode === 'mental'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Quick Mental
            </button>
          </div>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      {/* Main Content */}
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-24 pt-4 sm:px-6 sm:pt-6">
        {/* 1 Minimal Scope Selector Bar */}
        <div className="mb-6 flex items-center gap-2">
          <label htmlFor="recall-scope-select" className="sr-only">
            Choose recall verb pool
          </label>
          <select
            id="recall-scope-select"
            value={scopeKey}
            onChange={(e) => onScopeChange(valueToScope(e.target.value))}
            className="min-h-[44px] min-w-0 w-full flex-1 truncate rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            <option value="all">All Verbs ({allVerbs.length})</option>
            <option value="unmastered">
              Unmastered &amp; Learning ({unmasteredCount})
            </option>
            <option value="bookmarked">Bookmarked ({bookmarks.length})</option>
            <optgroup label="Specific Focus Unit">
              {focusSections.map((sec) => (
                <option key={sec.focusNumber} value={`focus:${sec.focusNumber}`}>
                  Focus {sec.focusNumber} — {formatFocusTitle(sec.title)} ({sec.verbs.length})
                </option>
              ))}
            </optgroup>
          </select>

          {queue.length > 0 && (
            <span className="tabular-nums shrink-0 px-1.5 text-xs text-[var(--text-muted)]">
              {currentIndex + 1} / {queue.length}
            </span>
          )}

          <button
            type="button"
            onClick={handleShuffle}
            aria-label="Shuffle recall queue"
            title="Shuffle queue"
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Shuffle className="h-4 w-4" />
          </button>
        </div>

        {/* Empty Pool State */}
        {!currentVerb ? (
          <div className="my-auto flex flex-col items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-16 text-center">
            <p className="text-base font-medium text-[var(--text-primary)]">
              {scope.type === 'bookmarked'
                ? 'No bookmarked verbs yet'
                : scope.type === 'unmastered'
                  ? 'Every verb is mastered'
                  : 'No verbs in this pool'}
            </p>
            <p className="mt-1.5 max-w-sm text-sm text-[var(--text-secondary)]">
              {scope.type === 'bookmarked'
                ? 'Bookmark verbs from the dictionary to practice them here.'
                : 'Switch to All Verbs or pick a Focus Unit to keep practicing.'}
            </p>
            <button
              type="button"
              onClick={() => onScopeChange({ type: 'all' })}
              className="mt-5 min-h-[44px] rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-[var(--accent-primary-fg)] transition-opacity hover:opacity-90"
            >
              Practice All Verbs
            </button>
          </div>
        ) : completedPass ? (
          <div className="my-auto flex flex-col items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-16 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--status-mastered-soft)] text-[var(--status-mastered)]">
              <Check className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Session complete
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[var(--text-secondary)]">
              You reviewed all verbs in this pool. Start another shuffled pass or switch pools above.
            </p>
            <button
              type="button"
              onClick={handleShuffle}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-[var(--accent-primary-fg)] transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Start New Pass</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col space-y-6">
            {/* Spoiler-Free Prompt Card */}
            <section
              aria-label="Prompt verb"
              className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-10 text-center sm:py-12"
            >
              <div className="mb-3 flex items-center gap-3 text-xs text-[var(--text-muted)]">
                {showUnitTag && (
                  <span className="tabular-nums">Focus {currentVerb.focusNumber}</span>
                )}
                <button
                  type="button"
                  onClick={() => setShowUnitTag((v) => !v)}
                  className="text-[11px] text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-secondary)] hover:underline"
                >
                  {showUnitTag ? 'Hide unit' : 'Show unit'}
                </button>
              </div>

              <h2 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {currentVerb.verb}
              </h2>

              <div className="mt-5 flex items-center gap-2">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      onSpeak(currentVerb.verb.toLowerCase(), `recall-${currentVerb.id}`)
                    }
                    aria-label={`Pronounce ${currentVerb.verb.toLowerCase()}`}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                      speakingId === `recall-${currentVerb.id}`
                        ? 'border-transparent bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {speakingId === `recall-${currentVerb.id}` ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                    <span>Listen</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleBookmark(currentVerb.id)}
                  aria-label={
                    bookmarkSet.has(currentVerb.id)
                      ? 'Remove bookmark'
                      : 'Bookmark verb'
                  }
                  aria-pressed={bookmarkSet.has(currentVerb.id)}
                  className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
                    bookmarkSet.has(currentVerb.id)
                      ? 'border-[var(--border-strong)] bg-[var(--status-learning-soft)] text-[var(--status-bookmark)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${bookmarkSet.has(currentVerb.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>
            </section>

            {/* Pre-Reveal Input / Mental Trigger */}
            {!revealed ? (
              mode === 'write' ? (
                <form onSubmit={handleReveal} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="recall-meaning"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Meaning
                    </label>
                    <input
                      id="recall-meaning"
                      type="text"
                      dir="auto"
                      value={meaningInput}
                      onChange={(e) => setMeaningInput(e.target.value)}
                      placeholder="Short meaning (English or فارسی)..."
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="recall-usage"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Explanation / Usage
                    </label>
                    <textarea
                      id="recall-usage"
                      dir="auto"
                      rows={2}
                      value={usageInput}
                      onChange={(e) => setUsageInput(e.target.value)}
                      placeholder="When and how is it used?"
                      className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="recall-example"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Example Sentence
                    </label>
                    <textarea
                      id="recall-example"
                      dir="auto"
                      rows={2}
                      value={exampleInput}
                      onChange={(e) => setExampleInput(e.target.value)}
                      placeholder="Write your own sentence using this verb..."
                      className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[48px] w-full rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-medium text-[var(--accent-primary-fg)] transition-opacity hover:opacity-90"
                  >
                    Check / Reveal
                  </button>
                </form>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleReveal()}
                    className="min-h-[48px] w-full rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-medium text-[var(--accent-primary-fg)] transition-opacity hover:opacity-90"
                  >
                    Reveal Answer
                  </button>
                </div>
              )
            ) : (
              /* Revealed Comparison & Self-Assessment */
              <div className="pvc-fade-in space-y-6">
                <div
                  className={`grid gap-4 ${
                    mode === 'write' && hasWrittenAny ? 'md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {/* User's Written Answers (when in Write & Check mode and non-empty) */}
                  {mode === 'write' && hasWrittenAny && (
                    <section
                      aria-label="Your written answers"
                      className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
                    >
                      <h3 className="text-xs font-semibold text-[var(--text-muted)]">
                        Your Notes
                      </h3>
                      <div className="space-y-3.5 text-sm">
                        <div>
                          <p className="text-xs text-[var(--text-muted)]">Meaning</p>
                          <p
                            dir="auto"
                            className="mt-1 leading-relaxed text-[var(--text-primary)]"
                          >
                            {meaningInput.trim() || '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--text-muted)]">
                            Explanation / Usage
                          </p>
                          <p
                            dir="auto"
                            className="mt-1 leading-relaxed text-[var(--text-primary)]"
                          >
                            {usageInput.trim() || '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[var(--text-muted)]">
                            Example Sentence
                          </p>
                          <p
                            dir="auto"
                            className="mt-1 leading-relaxed text-[var(--text-primary)]"
                          >
                            {exampleInput.trim() || '—'}
                          </p>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Official Definitions & Examples */}
                  <section
                    aria-label="Official definitions and examples"
                    className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
                  >
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-semibold text-[var(--text-muted)] whitespace-nowrap">
                        Official Definitions
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        Focus {currentVerb.focusNumber}: {formatFocusTitle(currentVerb.focusTitle)}
                      </p>
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {currentVerb.meanings.map((meaning) => (
                        <div key={meaning.id} className="space-y-2.5 py-4 first:pt-1 last:pb-0">
                          <div className="flex items-baseline gap-2.5">
                            <span className="tabular-nums text-xs font-semibold text-[var(--text-muted)]">
                              {String(meaning.meaningNumber).padStart(2, '0')}
                            </span>
                            <div className="space-y-1">
                              {meaning.usageNote && (
                                <p className="text-xs italic text-[var(--text-muted)]">
                                  {meaning.usageNote}
                                </p>
                              )}
                              <p className="text-[14.5px] leading-relaxed text-[var(--text-primary)]">
                                {meaning.explanation}
                              </p>
                            </div>
                          </div>

                          <ul className="space-y-1.5 pl-6">
                            {meaning.examples.map((ex, idx) => {
                              const exSpeechId = `recall-${meaning.id}-ex-${idx}`;
                              const playing = speakingId === exSpeechId;
                              return (
                                <li
                                  key={exSpeechId}
                                  className="flex items-start justify-between gap-2 text-[13.5px] leading-relaxed text-[var(--text-secondary)]"
                                >
                                  <span>{ex}</span>
                                  {speechSupported && (
                                    <button
                                      type="button"
                                      onClick={() => onSpeak(ex, exSpeechId)}
                                      aria-label={`Listen to example ${idx + 1}`}
                                      className={`flex h-8 w-8 min-h-[36px] min-w-[36px] -my-1 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                        playing
                                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                                      }`}
                                    >
                                      {playing ? (
                                        <VolumeX className="h-3.5 w-3.5" />
                                      ) : (
                                        <Volume2 className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* 3 Self-Rating Buttons */}
                <div className="space-y-2">
                  <p className="text-center text-xs text-[var(--text-muted)]">
                    How well did you recall this verb?
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleRate('again')}
                      className="min-h-[48px] rounded-xl border border-[var(--border-hairline)] bg-[var(--danger-soft)] px-3 py-3 text-sm font-medium text-[var(--danger)] transition-opacity hover:opacity-85"
                    >
                      Again
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('learning')}
                      className="min-h-[48px] rounded-xl border border-[var(--border-hairline)] bg-[var(--status-learning-soft)] px-3 py-3 text-sm font-medium text-[var(--status-learning)] transition-opacity hover:opacity-85"
                    >
                      Learning
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate('mastered')}
                      className="min-h-[48px] rounded-xl border border-[var(--border-hairline)] bg-[var(--status-mastered-soft)] px-3 py-3 text-sm font-medium text-[var(--status-mastered)] transition-opacity hover:opacity-85"
                    >
                      Mastered
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
