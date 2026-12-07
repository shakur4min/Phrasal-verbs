import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { FocusSection, MasteryLevel, PhrasalVerb } from '../types/phrasal';
import { filterPhrasalVerbs } from '../utils/parser';
import {
  DEFAULT_FILTERS,
  DictionaryFilters,
  countActiveFilters,
  formatFocusTitle,
} from '../utils/recall';
import { ThemeMode } from '../utils/progressStorage';
import { FilterDrawer } from './FilterDrawer';
import { ThemeToggle } from './ThemeToggle';
import { VerbDetail } from './VerbDetail';

interface VerbsViewProps {
  allVerbs: PhrasalVerb[];
  focusSections: FocusSection[];
  particles: string[];
  filters: DictionaryFilters;
  onFiltersChange: (next: DictionaryFilters) => void;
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

const PAGE_SIZE = 50;

export const VerbsView: React.FC<VerbsViewProps> = ({
  allVerbs,
  focusSections,
  particles,
  filters,
  onFiltersChange,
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
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedVerbId, setSelectedVerbId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);
  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  // Debounce search for locked 60fps typing
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 110);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filteredVerbs = useMemo(() => {
    return filterPhrasalVerbs(allVerbs, {
      searchQuery: debouncedQuery,
      focusNumber: filters.focusNumber,
      particle: filters.particle,
      wordCount: filters.wordCount,
      masteryFilter: filters.masteryFilter,
      masteryMap: mastery,
      bookmarks,
    });
  }, [allVerbs, debouncedQuery, filters, mastery, bookmarks]);

  // Reset pagination when query or filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [debouncedQuery, filters]);

  // Lightweight incremental rendering via IntersectionObserver
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || visibleCount >= filteredVerbs.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredVerbs.length));
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, filteredVerbs.length]);

  // Escape closes mobile verb detail sheet
  useEffect(() => {
    if (!mobileDetailOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDetailOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDetailOpen]);

  const displayedVerbs = useMemo(
    () => filteredVerbs.slice(0, visibleCount),
    [filteredVerbs, visibleCount]
  );

  // Desktop pane defaults to first matching verb if none selected
  const activeVerb = useMemo(() => {
    if (selectedVerbId) {
      const found = allVerbs.find((v) => v.id === selectedVerbId);
      if (found) return found;
    }
    return filteredVerbs[0] ?? null;
  }, [allVerbs, filteredVerbs, selectedVerbId]);

  const activeFocusLabel = useMemo(() => {
    if (filters.focusNumber === 'all') return null;
    const sec = focusSections.find((s) => s.focusNumber === filters.focusNumber);
    return sec
      ? `Focus ${sec.focusNumber}: ${formatFocusTitle(sec.title)}`
      : `Focus ${filters.focusNumber}`;
  }, [filters.focusNumber, focusSections]);

  const handleOpenVerb = (verb: PhrasalVerb) => {
    setSelectedVerbId(verb.id);
    setMobileDetailOpen(true);
  };

  const handleSelectFocusFromDetail = (focusNumber: number) => {
    onFiltersChange({ ...DEFAULT_FILTERS, focusNumber });
    setMobileDetailOpen(false);
  };

  const clearAll = () => {
    setSearchInput('');
    setDebouncedQuery('');
    onFiltersChange(DEFAULT_FILTERS);
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Compact Sticky Top Bar: Search + Filter Icon + Theme Toggle */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search 404 phrasal verbs, meanings, examples..."
              aria-label="Search phrasal verbs"
              className="h-10 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedQuery('');
                }}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            aria-label={
              activeFilterCount > 0
                ? `Open filters (${activeFilterCount} active)`
                : 'Open filters'
            }
            className={`relative flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
              activeFilterCount > 0
                ? 'border-[var(--border-strong)] bg-[var(--accent-muted-soft)] text-[var(--accent-muted)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" />
            {activeFilterCount > 0 && (
              <span
                aria-hidden="true"
                className="tabular-nums absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-semibold text-[var(--accent-primary-fg)]"
              >
                {activeFilterCount}
              </span>
            )}
          </button>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </header>

      {/* Main Content: Single column on mobile, spacious master-detail on desktop */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col lg:grid lg:grid-cols-[380px_1fr] lg:items-start">
        {/* Left / Primary Verb List */}
        <section
          aria-label="Phrasal verbs list"
          className="w-full pb-20 lg:sticky lg:top-14 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:border-r lg:border-[var(--border-hairline)] lg:pb-8"
        >
          {/* Subtle result summary bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-2.5 text-xs text-[var(--text-muted)] sm:px-5">
            <span className="truncate tabular-nums">
              {filteredVerbs.length} {filteredVerbs.length === 1 ? 'verb' : 'verbs'}
              {activeFocusLabel ? ` · ${activeFocusLabel}` : ''}
              {filters.particle !== 'all' ? ` · ${filters.particle.toLowerCase()}` : ''}
              {filters.wordCount !== 'all' ? ` · ${filters.wordCount}-word` : ''}
              {filters.masteryFilter !== 'all' ? ` · ${filters.masteryFilter === 'new' ? 'to learn' : filters.masteryFilter}` : ''}
            </span>
            {(activeFilterCount > 0 || debouncedQuery) && (
              <button
                type="button"
                onClick={clearAll}
                className="shrink-0 font-medium text-[var(--accent-muted)] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {filteredVerbs.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No matching phrasal verbs
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Try a different keyword or clear active filters.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                Clear search &amp; filters
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[var(--border-hairline)]">
                {displayedVerbs.map((verb) => {
                  const status = mastery[verb.id] ?? 'new';
                  const bookmarked = bookmarkSet.has(verb.id);
                  const isSelectedDesktop = activeVerb?.id === verb.id;

                  const dotColor =
                    status === 'mastered'
                      ? 'bg-[var(--status-mastered)]'
                      : status === 'learning'
                        ? 'bg-[var(--status-learning)]'
                        : 'bg-[var(--status-new)]';

                  return (
                    <li key={verb.id}>
                      <button
                        type="button"
                        onClick={() => handleOpenVerb(verb)}
                        className={`flex min-h-[58px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-100 sm:px-5 ${
                          isSelectedDesktop
                            ? 'lg:bg-[var(--bg-surface)]'
                            : 'hover:bg-[var(--bg-surface-hover)]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[15px] font-medium tracking-tight text-[var(--text-primary)]">
                                {verb.verb}
                              </span>
                              <span className="sr-only">
                                {status === 'new' ? 'To learn' : status}
                              </span>
                            </div>
                            <p className="truncate text-xs text-[var(--text-muted)] tabular-nums">
                              {verb.meanings.length}{' '}
                              {verb.meanings.length === 1 ? 'meaning' : 'meanings'} · Focus{' '}
                              {verb.focusNumber}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 text-[var(--text-muted)]">
                          {bookmarked && (
                            <Bookmark
                              aria-label="Bookmarked"
                              className="h-3.5 w-3.5 fill-current text-[var(--status-bookmark)]"
                            />
                          )}
                          <ChevronRight className="h-4 w-4 opacity-50 lg:hidden" />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {visibleCount < filteredVerbs.length && (
                <div ref={loadMoreRef} className="px-4 py-6 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(prev + PAGE_SIZE, filteredVerbs.length)
                      )
                    }
                    className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    Load more ({filteredVerbs.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Desktop Spacious Detail Reading Pane */}
        <section
          aria-label="Selected phrasal verb detail"
          className="hidden pb-20 lg:block"
        >
          {activeVerb ? (
            <VerbDetail
              verb={activeVerb}
              mastery={mastery[activeVerb.id] ?? 'new'}
              isBookmarked={bookmarkSet.has(activeVerb.id)}
              onSetMastery={onSetMastery}
              onToggleBookmark={onToggleBookmark}
              onSpeak={onSpeak}
              speakingId={speakingId}
              speechSupported={speechSupported}
              onSelectFocusUnit={handleSelectFocusFromDetail}
            />
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[var(--text-muted)]">
              Select a phrasal verb to inspect its meanings and examples.
            </div>
          )}
        </section>
      </div>

      {/* Mobile Full-Screen Verb Detail Sheet */}
      {mobileDetailOpen && activeVerb && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeVerb.verb} details`}
          className="pvc-fade-in fixed inset-0 z-40 overflow-y-auto bg-[var(--bg-canvas)] lg:hidden"
        >
          <VerbDetail
            verb={activeVerb}
            mastery={mastery[activeVerb.id] ?? 'new'}
            isBookmarked={bookmarkSet.has(activeVerb.id)}
            onSetMastery={onSetMastery}
            onToggleBookmark={onToggleBookmark}
            onSpeak={onSpeak}
            speakingId={speakingId}
            speechSupported={speechSupported}
            onBack={() => setMobileDetailOpen(false)}
            onSelectFocusUnit={handleSelectFocusFromDetail}
          />
        </div>
      )}

      {/* Slide-up Filter Drawer */}
      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onChange={onFiltersChange}
        focusSections={focusSections}
        particles={particles}
        matchCount={filteredVerbs.length}
      />
    </div>
  );
};
