import React from 'react';
import { ArrowLeft, Bookmark, Volume2, VolumeX } from 'lucide-react';
import { MasteryLevel, PhrasalVerb } from '../types/phrasal';
import { formatFocusTitle } from '../utils/recall';

interface VerbDetailProps {
  verb: PhrasalVerb;
  mastery: MasteryLevel;
  isBookmarked: boolean;
  onSetMastery: (verbId: string, level: MasteryLevel) => void;
  onToggleBookmark: (verbId: string) => void;
  onSpeak: (text: string, id: string) => void;
  speakingId: string | null;
  speechSupported: boolean;
  onBack?: () => void;
  onSelectFocusUnit?: (focusNumber: number) => void;
}

const MASTERY_STEPS: { level: MasteryLevel; label: string }[] = [
  { level: 'new', label: 'To Learn' },
  { level: 'learning', label: 'Learning' },
  { level: 'mastered', label: 'Mastered' },
];

export const VerbDetail: React.FC<VerbDetailProps> = ({
  verb,
  mastery,
  isBookmarked,
  onSetMastery,
  onToggleBookmark,
  onSpeak,
  speakingId,
  speechSupported,
  onBack,
  onSelectFocusUnit,
}) => {
  const titleSpeechId = `verb-title-${verb.id}`;
  const isSpeakingTitle = speakingId === titleSpeechId;

  return (
    <article className="mx-auto w-full max-w-2xl px-5 pb-12 pt-4 sm:px-8 sm:pt-6">
      {/* Mobile back row */}
      {onBack && (
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] -ml-2 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Verbs</span>
          </button>
        </div>
      )}

      {/* Verb Heading + Audio + Bookmark */}
      <header className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {verb.verb}
          </h1>

          <div className="flex shrink-0 items-center gap-1.5">
            {speechSupported && (
              <button
                type="button"
                onClick={() => onSpeak(verb.verb.toLowerCase(), titleSpeechId)}
                aria-label={`Pronounce ${verb.verb.toLowerCase()}`}
                className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
                  isSpeakingTitle
                    ? 'border-transparent bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isSpeakingTitle ? (
                  <VolumeX className="h-[18px] w-[18px]" />
                ) : (
                  <Volume2 className="h-[18px] w-[18px]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark(verb.id)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark verb'}
              aria-pressed={isBookmarked}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors ${
                isBookmarked
                  ? 'border-[var(--border-strong)] bg-[var(--status-learning-soft)] text-[var(--status-bookmark)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Bookmark
                className={`h-[18px] w-[18px] ${isBookmarked ? 'fill-current' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Quiet unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--text-secondary)]">
          {onSelectFocusUnit ? (
            <button
              type="button"
              onClick={() => onSelectFocusUnit(verb.focusNumber)}
              className="text-left font-medium text-[var(--accent-muted)] underline-offset-4 hover:underline"
            >
              Focus {verb.focusNumber}: {formatFocusTitle(verb.focusTitle)}
            </button>
          ) : (
            <span>
              Focus {verb.focusNumber}: {formatFocusTitle(verb.focusTitle)}
            </span>
          )}
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="tabular-nums">
            {verb.wordCount}-word
          </span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="tabular-nums">
            {verb.meanings.length}{' '}
            {verb.meanings.length === 1 ? 'meaning' : 'meanings'}
          </span>
        </div>

        {/* Mastery Status Selector */}
        <div className="pt-2">
          <div
            role="group"
            aria-label="Mastery status"
            className="inline-grid w-full max-w-sm grid-cols-3 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {MASTERY_STEPS.map((step) => {
              const active = mastery === step.level;
              return (
                <button
                  key={step.level}
                  type="button"
                  onClick={() => onSetMastery(verb.id, step.level)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? step.level === 'mastered'
                        ? 'bg-[var(--status-mastered-soft)] text-[var(--status-mastered)] font-semibold'
                        : step.level === 'learning'
                          ? 'bg-[var(--status-learning-soft)] text-[var(--status-learning)] font-semibold'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Numbered Meanings & Examples */}
      <section aria-label="Meanings and examples" className="divide-y divide-[var(--border-hairline)]">
        {verb.meanings.map((meaning) => (
          <div key={meaning.id} className="py-6 first:pt-6">
            <div className="flex items-baseline gap-3">
              <span className="tabular-nums text-xs font-semibold text-[var(--text-muted)]">
                {String(meaning.meaningNumber).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1 space-y-4">
                <div className="space-y-1.5">
                  {meaning.usageNote && (
                    <p className="text-xs italic text-[var(--text-muted)]">
                      {meaning.usageNote}
                    </p>
                  )}
                  <p className="text-[15.5px] leading-relaxed text-[var(--text-primary)]">
                    {meaning.explanation}
                  </p>
                </div>

                {/* Examples */}
                {meaning.examples.length > 0 && (
                  <ul className="space-y-2.5 pt-1">
                    {meaning.examples.map((example, idx) => {
                      const exId = `${meaning.id}-ex-${idx}`;
                      const isPlaying = speakingId === exId;
                      return (
                        <li
                          key={exId}
                          className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3"
                        >
                          <p className="flex-1 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                            {example}
                          </p>
                          {speechSupported && (
                            <button
                              type="button"
                              onClick={() => onSpeak(example, exId)}
                              aria-label={`Listen to example ${idx + 1} for meaning ${meaning.meaningNumber}`}
                              className={`flex h-9 w-9 min-h-[40px] min-w-[40px] -my-1 -mr-1.5 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                isPlaying
                                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {isPlaying ? (
                                <VolumeX className="h-4 w-4" />
                              ) : (
                                <Volume2 className="h-4 w-4" />
                              )}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ))}
      </section>
    </article>
  );
};
