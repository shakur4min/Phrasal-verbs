import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { FocusSection, MasteryLevel } from '../types/phrasal';
import { DEFAULT_FILTERS, DictionaryFilters, countActiveFilters, formatFocusTitle } from '../utils/recall';

interface FilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: DictionaryFilters;
  onChange: (next: DictionaryFilters) => void;
  focusSections: FocusSection[];
  particles: string[];
  matchCount: number;
}

const MASTERY_OPTIONS: { value: MasteryLevel | 'all' | 'bookmarked'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'To Learn' },
  { value: 'learning', label: 'Learning' },
  { value: 'mastered', label: 'Mastered' },
  { value: 'bookmarked', label: 'Bookmarked' },
];

const LENGTH_OPTIONS: { value: number | 'all'; label: string }[] = [
  { value: 'all', label: 'All Lengths' },
  { value: 2, label: '2-Word' },
  { value: 3, label: '3-Word' },
];

export const FilterDrawer: React.FC<FilterDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  onChange,
  focusSections,
  particles,
  matchCount,
}) => {
  const activeCount = countActiveFilters(filters);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Filter phrasal verbs"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="pvc-fade-in fixed inset-0 bg-[var(--scrim)] backdrop-blur-[2px]"
      />

      <div className="pvc-sheet-up relative z-10 flex max-h-[86dvh] w-full max-w-lg flex-col rounded-t-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:rounded-2xl">
        {/* Grab handle on mobile */}
        <div className="flex justify-center pt-3 sm:hidden" aria-hidden="true">
          <div className="h-1 w-9 rounded-full bg-[var(--border-strong)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            Filter Verbs
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="flex h-10 w-10 min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Mastery Status */}
          <div>
            <p className="mb-2.5 text-xs font-medium text-[var(--text-secondary)]">
              Status
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {MASTERY_OPTIONS.map((opt) => {
                const selected = filters.masteryFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChange({ ...filters, masteryFilter: opt.value })
                    }
                    className={`min-h-[40px] rounded-xl border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      selected
                        ? 'border-transparent bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Word Length */}
          <div>
            <p className="mb-2.5 text-xs font-medium text-[var(--text-secondary)]">
              Length
            </p>
            <div className="grid grid-cols-3 gap-2">
              {LENGTH_OPTIONS.map((opt) => {
                const selected = filters.wordCount === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => onChange({ ...filters, wordCount: opt.value })}
                    className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      selected
                        ? 'border-transparent bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focus Unit */}
          <div>
            <label
              htmlFor="filter-focus-unit"
              className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Focus Unit (50 Units)
            </label>
            <select
              id="filter-focus-unit"
              value={filters.focusNumber === 'all' ? 'all' : String(filters.focusNumber)}
              onChange={(e) => {
                const val = e.target.value;
                onChange({
                  ...filters,
                  focusNumber: val === 'all' ? 'all' : Number(val),
                });
              }}
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
            >
              <option value="all">All 50 Focus Units</option>
              {focusSections.map((sec) => (
                <option key={sec.focusNumber} value={String(sec.focusNumber)}>
                  Focus {sec.focusNumber} — {formatFocusTitle(sec.title)}
                </option>
              ))}
            </select>
          </div>

          {/* Particle */}
          <div>
            <label
              htmlFor="filter-particle"
              className="mb-2 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Particle ({particles.length})
            </label>
            <select
              id="filter-particle"
              value={filters.particle}
              onChange={(e) =>
                onChange({ ...filters, particle: e.target.value })
              }
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
            >
              <option value="all">All Particles</option>
              {particles.map((p) => (
                <option key={p} value={p}>
                  {p.toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-3 border-t border-[var(--border-hairline)] px-5 py-4 pb-safe">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_FILTERS)}
              className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              Clear ({activeCount})
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-primary-fg)] whitespace-nowrap transition-opacity hover:opacity-90"
          >
            Show {matchCount} {matchCount === 1 ? 'verb' : 'verbs'}
          </button>
        </div>
      </div>
    </div>
  );
};
