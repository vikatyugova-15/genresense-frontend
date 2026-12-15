// src/pages/FeedPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { apiClient, DEFAULT_VIDEO, type Genre } from '../api/client';

interface Props {
  onSelectGenre: (id: number) => void;
}

export default function FeedPage({ onSelectGenre }: Props) {
  const [genre, setGenre] = useState<Genre | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState(0);   // номер карточки в ленте
  const [liked, setLiked] = useState(false);

  const loadNext = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // id=0 → бэкенд отдаёт СЛЕДУЮЩУЮ карточку из Redis-ленты
      const g = await apiClient.fetchGenreById(0);
      setGenre(g);
      setLiked(false);
      setPosition((p) => p + 1);
    } catch (e) {
      setError('Не удалось загрузить карточку. Проверьте Redis и бэкенд.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNext();
  }, [loadNext]);

  const handleLike = () => {
    // Гостевой режим: лайк не сохраняется на сервере
    alert('Войдите, чтобы ставить лайки!');
  };

  const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const t = e.currentTarget;
    if (!t.src.includes('default.mp4')) t.src = DEFAULT_VIDEO;
  };

  if (loading && !genre) {
    return (
      <div className="feed-page">
        <div className="feed-loading">Загрузка…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="feed-page">
        <div className="feed-error">{error}</div>
        <button className="feed-next-btn" onClick={loadNext}>↻ Повторить</button>
      </div>
    );
  }

  if (!genre) return null;

  return (
    <div className="feed-page">
      {/* Полноэкранное видео */}
      <video
        className="feed-video"
        src={genre.video_url || DEFAULT_VIDEO}
        onError={handleVideoError}
        autoPlay
        loop
        muted
        playsInline
      />

      {/* Затемняющий градиент сверху и снизу */}
      <div className="feed-overlay" />

      {/* Счётчик позиции в ленте */}
      <div className="feed-counter">
        Карточка {position} · лента из Redis
      </div>

      {/* Нижняя левая часть: название + описание */}
      <div className="feed-bottom">
        <div
          className="feed-title"
          onClick={() => onSelectGenre(genre.id)}
          title="Открыть «Подробнее»"
        >
          {genre.title}
        </div>
        <div className="feed-desc">{genre.description}</div>
        {genre.short_desc_en && (
          <div className="feed-en">EN: {genre.short_desc_en}</div>
        )}
        <div className="feed-meta">
          Частота: {(genre.frequency * 100).toFixed(0)}% · Длина: {genre.avg_length}
        </div>
      </div>

      {/* Правая колонка действий: лайк + подробнее + следующая */}
      <div className="feed-actions">
        <button className="feed-action" onClick={handleLike} title="Лайк (гостевой режим)">
          <span className={`feed-heart ${liked ? 'on' : ''}`}>♥</span>
          <span className="feed-action-label">{genre.likes_count}</span>
        </button>

        <button
          className="feed-action"
          onClick={() => onSelectGenre(genre.id)}
          title="Подробнее"
        >
          <span className="feed-action-icon">ℹ</span>
          <span className="feed-action-label">Подробнее</span>
        </button>

        <button className="feed-action" onClick={loadNext} disabled={loading} title="Следующая">
          <span className="feed-action-icon">↓</span>
          <span className="feed-action-label">{loading ? '…' : 'Ещё'}</span>
        </button>
      </div>
    </div>
  );
}