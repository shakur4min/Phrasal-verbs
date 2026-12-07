import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../utils/progressStorage';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Editorial Calm (Light)' : 'Obsidian Minimal (Dark)'}
      className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px] stroke-[1.8]" />
      ) : (
        <Moon className="h-[18px] w-[18px] stroke-[1.8]" />
      )}
    </button>
  );
};
