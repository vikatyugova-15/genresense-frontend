// src/App.tsx
import { useState } from 'react';
import { TabBar, type TabId } from './components/TabBar';
import GenreListPage from './pages/GenreListPage';
import GenreDetailPage from './pages/GenreDetailPage';
import FeedPage from './pages/FeedPage';

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('catalog');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const handleSelectGenre = (id: number) => {
    setSelectedId(id);
  };

  const handleBack = () => {
    setSelectedId(null);
  };

  const handleTabChange = (tab: TabId) => {
    // При смене вкладки сбрасываем выбранную карточку
    setSelectedId(null);
    setActiveTab(tab);
  };

  // Если выбрана карточка — показываем "Подробнее" поверх всего
  if (selectedId !== null) {
    return <GenreDetailPage genreId={selectedId} onBack={handleBack} />;
  }

  return (
    <div className="app-wrapper">
      <div className="app-content">
        {activeTab === 'catalog' && (
          <GenreListPage onSelectGenre={handleSelectGenre} />
        )}
        {activeTab === 'feed' && (
          <FeedPage onSelectGenre={handleSelectGenre} />
        )}
      </div>
      <TabBar activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  );
}

export default App;