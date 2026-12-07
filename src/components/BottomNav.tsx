import React from 'react';
import { BookOpen, Brain, Layers } from 'lucide-react';

export type AppTab = 'verbs' | 'recall' | 'units';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'verbs', label: 'Verbs', icon: BookOpen },
  { id: 'recall', label: 'Recall', icon: Brain },
  { id: 'units', label: 'Units', icon: Layers },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-14 max-w-lg grid-cols-3 items-center px-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors duration-150 ${
                isActive
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <Icon
                className={`h-[19px] w-[19px] transition-transform duration-150 ${
                  isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'
                }`}
              />
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
