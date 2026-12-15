import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient, DEFAULT_IMAGE, BACKEND_URL, type Genre } from '../api/client';

interface Props { onSelectGenre: (id: number) => void; }
const LIMIT = 20;

interface ClipResult extends Genre {
  score: number;
}

export default function GenreListPage({ onSelectGenre }: Props) {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [minFreq, setMinFreq] = useState(0);
  const [maxFreq, setMaxFreq] = useState(1);
  const [appliedMin, setAppliedMin] = useState(0);
  const [appliedMax, setAppliedMax] = useState(1);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [searchLoading, setSearchLoading] = useState(false);
  const [searchStatus, setSearchStatus] = useState('');
  const [searchResults, setSearchResults] = useState<Genre[] | null>(null);
  const [searchScores, setSearchScores] = useState<Map<number, number>>(new Map());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const d = await apiClient.fetchGenres(appliedMin, appliedMax, page, LIMIT);
      setGenres(d.items); setTotal(d.total);
    } catch (e) {
      setError(`Бэкенд недоступен (${apiClient.BACKEND_URL}). Проверьте uvicorn на 0.0.0.0:8000`);
      console.error(e);
    } finally { setLoading(false); }
  }, [appliedMin, appliedMax, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setSearchResults(null); setSearchScores(new Map()); }, [appliedMin, appliedMax, page]);

  const handleSearch = () => {
    setAppliedMin(minFreq);
    setAppliedMax(maxFreq);
    setPage(1);
  };

  const resetSearch = () => {
    setSearchResults(null);
    setSearchScores(new Map());
    setSearchStatus('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setSearchStatus(`Файл выбран: ${file.name}. Нажмите "Найти похожие".`);
    }
  };

  const runClipSearch = async () => {
    if (!selectedFile) { setSearchStatus('Сначала выберите файл'); return; }
    setSearchLoading(true);
    setSearchStatus('Отправка изображения на бэкенд...');
    setSearchResults(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('threshold', '0.05');
      formData.append('top_k', '5');

      const response = await fetch(`${BACKEND_URL}/clip-search`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      console.log('CLIP results:', data);

      const results: ClipResult[] = data.results || [];

      // Строим карточки ПРЯМО из ответа бэкенда (без поиска по текущей странице)
      const matchedGenres: Genre[] = results.map(r => ({
        id: r.id,
        title: r.title,
        description: r.description,
        short_desc_en: r.short_desc_en,
        image_url: r.image_url,
        video_url: r.video_url,
        frequency: r.frequency,
        avg_length: r.avg_length,
        created_at: r.created_at,
        formed_at: r.formed_at ?? null,
        creator_id: r.creator_id,
        likes_count: r.likes_count,
      }));
      setSearchScores(new Map(results.map(r => [r.id, r.score])));
      setSearchResults(matchedGenres);
      setSearchStatus(
        matchedGenres.length
          ? `Найдено ${matchedGenres.length} карточек (порог=${data.threshold}, TopK=${data.top_k})`
          : 'Нет результатов'
      );
    } catch (err) {
      console.error('CLIP error:', err);
      setSearchStatus('Ошибка: ' + (err as Error).message);
    } finally {
      setSearchLoading(false);
    }
  };

  const displayed = searchResults ?? genres;

  return (
    <div className="catalog-container">
      <h2 className="page-title">Жанры</h2>
      {error && <div style={{ color: '#c00', marginBottom: 12, fontSize: 13 }}>{error}</div>}

      <div className="filter-panel">
        <div className="slider-group">
          <label>От: {minFreq.toFixed(2)}</label>
          <input type="range" min="0" max="1" step="0.01" value={minFreq}
            onChange={(e) => setMinFreq(+e.target.value)} />
        </div>
        <div className="slider-group">
          <label>До: {maxFreq.toFixed(2)}</label>
          <input type="range" min="0" max="1" step="0.01" value={maxFreq}
            onChange={(e) => setMaxFreq(+e.target.value)} />
        </div>
        <button className="search-btn" onClick={handleSearch} disabled={loading}>🔍</button>
      </div>

      <div className="clip-panel">
        <h3>🔍 Поиск похожих по изображению (CLIP)</h3>
        <p className="clip-hint">
          Порог схожести: <strong>0.05</strong>, максимум результатов: <strong>5</strong>
          <br />
          <span style={{ fontSize: '11px', color: '#888' }}>
            CLIP-модель на бэкенде (Python + PyTorch).
            <br />
            Изображение → эмбеддинг → сравнение с short_desc_en → топ по убыванию сходства.
          </span>
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          disabled={searchLoading}
        />
        {selectedFile && (
          <div style={{ marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <p style={{ fontSize: '12px', color: '#6B7B8D', margin: 0 }}>
              Файл: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
            </p>
            <button className="clip-reset" onClick={resetSearch} style={{ margin: 0, padding: '4px 8px', fontSize: '12px' }}>
              ✕ Сбросить
            </button>
          </div>
        )}
        {selectedFile && !searchLoading && (
          <button className="search-btn" onClick={runClipSearch} style={{ marginTop: '10px', width: 'auto', padding: '8px 16px' }}>
            🔍 Найти похожие
          </button>
        )}
        {searchLoading && <p className="clip-status" style={{ marginTop: '10px' }}>{searchStatus}</p>}
        {searchResults && !searchLoading && (
          <div style={{ marginTop: '10px' }}>
            <p className="clip-status">{searchStatus}</p>
            <button className="clip-reset" onClick={resetSearch}>✕ Сбросить поиск</button>
          </div>
        )}
      </div>

      {loading ? <div className="loader-text">Загрузка...</div> :
        displayed.length === 0 ? <div className="no-results">Не найдено</div> :
        <div className="catalog-grid">
          {displayed.map((g) => {
            const score = searchScores.get(g.id);
            return (
              <div key={g.id} className="genre-card" onClick={() => onSelectGenre(g.id)}>
                <div className="genre-card-image-wrap">
                  <img className="genre-card-image" src={g.image_url || DEFAULT_IMAGE} alt={g.title}
                    onError={(e) => { const t = e.currentTarget; if (!t.src.includes('default.jpg')) t.src = DEFAULT_IMAGE; }} />
                </div>
                <div className="genre-card-body">
                  <div className="genre-card-title">{g.title}</div>
                  <div className="genre-card-desc">{g.description}</div>
                  {g.short_desc_en && (
                    <div style={{ fontSize: '10px', color: '#1A3B6B', fontStyle: 'italic', marginBottom: '4px' }}>
                      EN: {g.short_desc_en}
                    </div>
                  )}
                  <div className="genre-card-footer">
                    <div className="genre-card-meta">
                      <span>Частота: {(g.frequency * 100).toFixed(0)}%</span>
                      <span>Длина: {g.avg_length}</span>
                    </div>
                    <span className={`genre-likes${score !== undefined ? ' liked' : ''}`}>
                      {score !== undefined ? `♥ ${(score * 100).toFixed(1)}%` : `♡ ${g.likes_count}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>}

      {!searchResults && (
        <>
          <div className="pagination">
            <button onClick={() => setPage(1)} disabled={page === 1}>«</button>
            <button onClick={() => setPage(page - 1)} disabled={page === 1}>‹</button>
            {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
              let p = Math.max(1, Math.min(page - 3, totalPages - 6)) + i;
              if (p > totalPages) return null;
              return <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>;
            })}
            <button onClick={() => setPage(page + 1)} disabled={page >= totalPages}>›</button>
            <button onClick={() => setPage(totalPages)} disabled={page >= totalPages}>»</button>
          </div>
          <div className="pagination-info">
            Страница {page} из {totalPages} · Всего записей: {total.toLocaleString('ru-RU')}
            {' · '}Фильтр: [{appliedMin.toFixed(2)} — {appliedMax.toFixed(2)}]
          </div>
        </>
      )}
    </div>
  );
}