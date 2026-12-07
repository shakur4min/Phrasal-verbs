import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppTab, BottomNav } from './components/BottomNav';
import { RecallView } from './components/RecallView';
import { UnitsView } from './components/UnitsView';
import { VerbsView } from './components/VerbsView';
import { useSpeech } from './hooks/useSpeech';
import { MasteryLevel } from './types/phrasal';
import { parseCompendiumData } from './utils/parser';
import {
  StoredProgress,
  ThemeMode,
  createEmptyProgress,
  loadProgressFromStorage,
  loadThemeFromStorage,
  saveProgressToStorage,
  saveThemeToStorage,
} from './utils/progressStorage';
import { DEFAULT_FILTERS, DictionaryFilters, RecallScope } from './utils/recall';

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export default function App() {
  // Parse the intact 404-verb, 50-Focus compendium dataset once
  const compendium = useMemo(() => parseCompendiumData(), []);
  const validVerbIds = useMemo(
    () => new Set(compendium.allVerbs.map((v) => v.id)),
    [compendium.allVerbs]
  );

  const [activeTab, setActiveTab] = useState<AppTab>('verbs');
  const [theme, setTheme] = useState<ThemeMode>(() =>
    loadThemeFromStorage(getBrowserStorage())
  );
  const [progress, setProgress] = useState<StoredProgress>(() =>
    loadProgressFromStorage(getBrowserStorage(), validVerbIds)
  );
  const [dictionaryFilters, setDictionaryFilters] =
    useState<DictionaryFilters>(DEFAULT_FILTERS);
  const [recallScope, setRecallScope] = useState<RecallScope>({ type: 'all' });

  const { speak, stop, speakingId, isSupported: speechSupported } = useSpeech();

  // Sync dual-theme class & meta theme-color with zero layout shift
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#09090B' : '#FAF9F6');
    }
    saveThemeToStorage(getBrowserStorage(), theme);
  }, [theme]);

  // Persist progress changes
  useEffect(() => {
    saveProgressToStorage(getBrowserStorage(), progress);
  }, [progress]);

  // Stop any playing speech when changing tabs
  useEffect(() => {
    stop();
  }, [activeTab, stop]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleSetMastery = useCallback((verbId: string, level: MasteryLevel) => {
    setProgress((prev) => {
      const nextMastery = { ...prev.mastery };
      if (level === 'new') {
        delete nextMastery[verbId];
      } else {
        nextMastery[verbId] = level;
      }
      return {
        ...prev,
        mastery: nextMastery,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const handleToggleBookmark = useCallback((verbId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(verbId);
      const nextBookmarks = exists
        ? prev.bookmarks.filter((id) => id !== verbId)
        : [...prev.bookmarks, verbId];
      return {
        ...prev,
        bookmarks: nextBookmarks,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const handleBrowseUnit = useCallback((focusNumber: number) => {
    setDictionaryFilters({ ...DEFAULT_FILTERS, focusNumber });
    setActiveTab('verbs');
    window.scrollTo({ top: 0 });
  }, []);

  const handleRecallUnit = useCallback((focusNumber: number) => {
    setRecallScope({ type: 'focus', focusNumber });
    setActiveTab('recall');
    window.scrollTo({ top: 0 });
  }, []);

  const handleImportProgress = useCallback((next: StoredProgress) => {
    setProgress(next);
  }, []);

  const handleResetProgress = useCallback(() => {
    setProgress(createEmptyProgress());
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <main className="flex flex-1 flex-col">
        {activeTab === 'verbs' && (
          <VerbsView
            allVerbs={compendium.allVerbs}
            focusSections={compendium.focusSections}
            particles={compendium.particles}
            filters={dictionaryFilters}
            onFiltersChange={setDictionaryFilters}
            mastery={progress.mastery}
            bookmarks={progress.bookmarks}
            onSetMastery={handleSetMastery}
            onToggleBookmark={handleToggleBookmark}
            onSpeak={speak}
            speakingId={speakingId}
            speechSupported={speechSupported}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
        )}

        {activeTab === 'recall' && (
          <RecallView
            allVerbs={compendium.allVerbs}
            focusSections={compendium.focusSections}
            scope={recallScope}
            onScopeChange={setRecallScope}
            mastery={progress.mastery}
            bookmarks={progress.bookmarks}
            onSetMastery={handleSetMastery}
            onToggleBookmark={handleToggleBookmark}
            onSpeak={speak}
            speakingId={speakingId}
            speechSupported={speechSupported}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
        )}

        {activeTab === 'units' && (
          <UnitsView
            allVerbs={compendium.allVerbs}
            focusSections={compendium.focusSections}
            progress={progress}
            onBrowseUnit={handleBrowseUnit}
            onRecallUnit={handleRecallUnit}
            onImportProgress={handleImportProgress}
            onResetProgress={handleResetProgress}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}
