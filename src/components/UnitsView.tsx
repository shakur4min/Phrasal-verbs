import React, { useMemo, useRef, useState } from 'react';
import {
  Brain,
  ChevronRight,
  Download,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { FocusSection, MasteryLevel, PhrasalVerb } from '../types/phrasal';
import { calculateProgressStats } from '../utils/parser';
import {
  StoredProgress,
  ThemeMode,
  exportProgressJson,
  parseImportedProgressJson,
} from '../utils/progressStorage';
import { computeUnitProgress, formatFocusTitle } from '../utils/recall';
import { ThemeToggle } from './ThemeToggle';

interface UnitsViewProps {
  allVerbs: PhrasalVerb[];
  focusSections: FocusSection[];
  progress: StoredProgress;
  onBrowseUnit: (focusNumber: number) => void;
  onRecallUnit: (focusNumber: number) => void;
  onImportProgress: (next: StoredProgress) => void;
  onResetProgress: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const UnitsView: React.FC<UnitsViewProps> = ({
  allVerbs,
  focusSections,
  progress,
  onBrowseUnit,
  onRecallUnit,
  onImportProgress,
  onResetProgress,
  theme,
  onToggleTheme,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const bookmarkSet = useMemo(
    () => new Set(progress.bookmarks),
    [progress.bookmarks]
  );

  const validVerbIds = useMemo(
    () => new Set(allVerbs.map((v) => v.id)),
    [allVerbs]
  );

  const stats = useMemo(
    () => calculateProgressStats(allVerbs, progress.mastery, progress.bookmarks),
    [allVerbs, progress.mastery, progress.bookmarks]
  );

  const unitSummaries = useMemo(
    () =>
      focusSections.map((section) =>
        computeUnitProgress(section, progress.mastery, bookmarkSet)
      ),
    [focusSections, progress.mastery, bookmarkSet]
  );

  const learningPercent =
    stats.totalVerbs > 0
      ? Math.round((stats.learningCount / stats.totalVerbs) * 100)
      : 0;

  const handleExport = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `phrasal-verbs-progress-${today}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', text: 'Progress exported as JSON.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedProgressJson(content, validVerbIds);
      if (result.ok) {
        onImportProgress(result.progress);
        setFeedback({
          type: 'success',
          text: `Imported ${Object.keys(result.progress.mastery).length} statuses and ${result.progress.bookmarks.length} bookmarks.`,
        });
      } else {
        setFeedback({ type: 'error', text: result.error });
      }
    };
    reader.onerror = () => {
      setFeedback({ type: 'error', text: 'Could not read the selected file.' });
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = () => {
    onResetProgress();
    setConfirmResetOpen(false);
    setFeedback({ type: 'success', text: 'All saved progress has been reset.' });
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <h1 className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            Units &amp; Progress
          </h1>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 pb-24 pt-5 sm:px-6 sm:pt-7">
        {/* Compact Minimal Mastery Summary */}
        <section
          aria-label="Mastery summary"
          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex items-baseline justify-between gap-4">
            <div className="grid flex-1 grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Mastered</p>
                <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
                  {stats.masteredCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Learning</p>
                <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
                  {stats.learningCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Bookmarked</p>
                <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
                  {stats.bookmarkedCount}
                </p>
              </div>
            </div>

            <div className="hidden text-right sm:block">
              <p className="tabular-nums text-sm font-medium text-[var(--text-primary)]">
                {stats.masteryPercentage}%
              </p>
              <p className="tabular-nums text-xs text-[var(--text-muted)]">
                of {stats.totalVerbs} verbs
              </p>
            </div>
          </div>

          {/* Thin Progress Bar */}
          <div className="mt-4 space-y-1.5">
            <div
              role="progressbar"
              aria-label="Overall mastery progress"
              aria-valuenow={stats.masteryPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
              className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
            >
              {stats.masteredCount > 0 && (
                <div
                  className="h-full min-w-[4px] bg-[var(--status-mastered)] transition-all duration-300"
                  style={{ width: `${stats.masteryPercentage}%` }}
                />
              )}
              {stats.learningCount > 0 && (
                <div
                  className="h-full min-w-[4px] bg-[var(--status-learning)] opacity-60 transition-all duration-300"
                  style={{
                    width: `${Math.min(learningPercent, 100 - stats.masteryPercentage)}%`,
                  }}
                />
              )}
            </div>
            <p className="tabular-nums text-xs text-[var(--text-muted)] sm:hidden">
              {stats.masteredCount} of {stats.totalVerbs} mastered · 50 Focus units
            </p>
          </div>
        </section>

        {/* All 50 Focus Units */}
        <section aria-label="50 Focus Units" className="space-y-3">
          <div className="flex items-baseline justify-between px-0.5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              50 Focus Units
            </h2>
            <span className="tabular-nums text-xs text-[var(--text-muted)]">
              {stats.totalVerbs} verbs · {stats.totalMeanings} meanings
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {unitSummaries.map((unit) => (
              <div
                key={unit.focusNumber}
                className="flex items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 transition-colors hover:border-[var(--border-strong)]"
              >
                <button
                  type="button"
                  onClick={() => onBrowseUnit(unit.focusNumber)}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-surface-hover)]"
                >
                  <span className="tabular-nums w-6 shrink-0 text-xs font-semibold text-[var(--text-muted)]">
                    {String(unit.focusNumber).padStart(2, '0')}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="line-clamp-2 text-[13.5px] font-medium leading-snug text-[var(--text-primary)]">
                      {formatFocusTitle(unit.title)}
                    </p>
                    <div className="flex items-center gap-2.5">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        {unit.mastered > 0 && (
                          <div
                            className="h-full min-w-[4px] rounded-full bg-[var(--status-mastered)]"
                            style={{ width: `${unit.percent}%` }}
                          />
                        )}
                      </div>
                      <span className="tabular-nums shrink-0 text-[11px] text-[var(--text-muted)]">
                        {unit.mastered}/{unit.total}
                      </span>
                    </div>
                  </div>

                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] opacity-50" />
                </button>

                <button
                  type="button"
                  onClick={() => onRecallUnit(unit.focusNumber)}
                  aria-label={`Start Recall for Focus ${unit.focusNumber}`}
                  title={`Recall Focus ${unit.focusNumber}`}
                  className="flex h-11 min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <Brain className="h-3.5 w-3.5" />
                  <span>Recall</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal Settings Footer */}
        <footer
          aria-label="Progress backup and reset"
          className="space-y-4 border-t border-[var(--border-hairline)] pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Data &amp; Backup
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Stored offline on this device.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--danger)] whitespace-nowrap transition-colors hover:bg-[var(--danger-soft)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Progress</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Import progress JSON file"
              />
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className={`rounded-xl border border-[var(--border-hairline)] px-4 py-2.5 text-xs ${
                feedback.type === 'error'
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </footer>
      </div>

      {/* Inline Reset Confirmation Dialog */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setConfirmResetOpen(false)}
            className="pvc-fade-in fixed inset-0 bg-[var(--scrim)] backdrop-blur-[2px]"
          />
          <div className="pvc-sheet-up relative z-10 w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <h2
              id="reset-dialog-title"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              Reset all progress?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              This will clear all mastered statuses, learning markers, and bookmarks stored on this device. Export a JSON backup first if you want to keep a copy.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="min-h-[44px] rounded-xl bg-[var(--danger)] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
