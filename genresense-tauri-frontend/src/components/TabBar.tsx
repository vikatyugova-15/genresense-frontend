// src/components/TabBar.tsx
import type { FC } from 'react';

export type TabId = 'feed' | 'catalog';

interface Tab {
  id: TabId;
  label: string;
  icon: string;
}

const TABS: Tab[] = [
  { id: 'feed', label: 'Лента', icon: '▤' },      // ← сначала Лента (слева)
  { id: 'catalog', label: 'Плитка', icon: '⊞' },  // ← потом Плитка (справа)
];

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export const TabBar: FC<Props> = ({ activeTab, onTabChange }) => {
  return (
    <nav className="tab-bar">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            className={`tab-btn ${isActive ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
            type="button"
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};