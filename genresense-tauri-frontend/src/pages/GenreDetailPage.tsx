import { useState, useEffect } from 'react';
import { apiClient, DEFAULT_IMAGE, DEFAULT_VIDEO, type Genre } from '../api/client';

interface Props { genreId: number; onBack: () => void; }

export default function GenreDetailPage({ genreId, onBack }: Props) {
  const [genre, setGenre] = useState<Genre | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true); setError(null);
    apiClient.fetchGenreById(genreId).then(setGenre).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [genreId]);

  if (loading) return <div className="loader-text">Загрузка...</div>;
  if (error) return (
    <div className="detail-container">
      <button className="back-btn" onClick={onBack}>← Назад</button>
      <p style={{ color: '#c00' }}>{error}</p>
    </div>
  );
  if (!genre) return (
    <div className="detail-container">
      <button className="back-btn" onClick={onBack}>← Назад</button>
      <p>Жанр не найден</p>
    </div>
  );

  return (
    <div className="detail-container">
      <button className="back-btn" onClick={onBack}>← Назад к списку</button>
      <h2 className="detail-title">{genre.title}</h2>
      <div className="detail-id">ID: {genre.id}</div>
      <img className="detail-image" src={genre.image_url || DEFAULT_IMAGE} alt={genre.title}
        onError={(e) => { const t = e.currentTarget; if (!t.src.includes('default.jpg')) t.src = DEFAULT_IMAGE; }} />
      <div className="detail-section">
        <h3>Описание</h3>
        <p className="detail-desc">{genre.description}</p>
      </div>
      <div className="detail-stats">
        <div><strong>Частота маркеров:</strong> {(genre.frequency * 100).toFixed(2)}%</div>
        <div><strong>Средняя длина:</strong> {genre.avg_length} симв.</div>
        <div><strong>Создан:</strong> {new Date(genre.created_at).toLocaleString('ru-RU')}</div>
        <div><strong>Автор ID:</strong> {genre.creator_id}</div>
        <div><strong>Лайков:</strong> {genre.likes_count}</div>
      </div>
      <div className="detail-section">
        <h3>Медиа</h3>
        <video className="detail-video" src={genre.video_url || DEFAULT_VIDEO} controls muted loop
          onError={(e) => { const t = e.currentTarget; if (!t.src.includes('default.mp4')) t.src = DEFAULT_VIDEO; }} />
      </div>
    </div>
  );
}