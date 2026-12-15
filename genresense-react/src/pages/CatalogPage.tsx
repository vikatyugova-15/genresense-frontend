// src/pages/CatalogPage.tsx
import { FC, useEffect } from "react";
import { Button, Form, Spinner, Alert } from "react-bootstrap";
import { GenreCard } from "../components/GenreCard";
import { Pagination } from "../components/Pagination";
import { useDispatch, useSelector } from "react-redux";
import { type AppDispatch, type RootState } from "../store";
import { loadGenres, setCurrentPage } from "../store/genresSlice";
import { setFilter } from "../store/filterSlice";
import "./CatalogPage.css";

const PAGE_LIMIT = 20;

export const CatalogPage: FC = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { items, loading, isFallback, error, currentPage, totalPages, total } = useSelector(
    (state: RootState) => state.genres
  );
  const { minFreq, maxFreq } = useSelector((state: RootState) => state.filter);

  // При монтировании загружаем первую страницу
  useEffect(() => {
    dispatch(loadGenres({ min: minFreq, max: maxFreq, page: 1, limit: PAGE_LIMIT }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const handleFilter = () => {
    // По нажатию на лупу — сбрасываем на первую страницу и грузим
    dispatch(setCurrentPage(1));
    dispatch(loadGenres({ min: minFreq, max: maxFreq, page: 1, limit: PAGE_LIMIT }));
  };

  const handlePageChange = (page: number) => {
    dispatch(setCurrentPage(page));
    dispatch(loadGenres({ min: minFreq, max: maxFreq, page, limit: PAGE_LIMIT }));
  };

  if (loading && items.length === 0) {
    return <div className="loader-text" style={{ textAlign: 'center', padding: '40px' }}>Загрузка...</div>;
  }

  return (
    <div className="catalog-container">
      <h2 className="page-title">Жанры</h2>

      {isFallback && (
        <Alert variant="warning" className="mb-3 py-2" style={{ fontSize: '14px' }}>
          Бэкенд недоступен. Показаны демонстрационные данные (гостевой режим).
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      <Form className="filter-panel" onSubmit={(e) => e.preventDefault()}>
        <div className="slider-group">
          <label>От: {minFreq.toFixed(2)}</label>
          <Form.Range
            min="0" max="1" step="0.01" value={minFreq}
            onChange={(e) => dispatch(setFilter({ min: Number(e.target.value), max: maxFreq }))}
          />
        </div>
        <div className="slider-group">
          <label>До: {maxFreq.toFixed(2)}</label>
          <Form.Range
            min="0" max="1" step="0.01" value={maxFreq}
            onChange={(e) => dispatch(setFilter({ min: minFreq, max: Number(e.target.value) }))}
          />
        </div>
        <Button
          variant="primary"
          onClick={handleFilter}
          className="search-btn"
          disabled={loading}
        >
          {loading ? <Spinner animation="border" size="sm" /> : "🔍"}
        </Button>
      </Form>

      <div className="catalog-grid">
        {items.length > 0 ? (
          items.map((genre) => (
            <GenreCard key={genre.id} genre={genre} />
          ))
        ) : (
          !loading && <div className="no-results">Не найдено</div>
        )}
      </div>

      {/* Пагинация */}
      {!isFallback && (
        <>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
          {totalPages > 0 && (
            <div className="text-center mt-2" style={{ color: '#6B7B8D', fontSize: '13px' }}>
              Страница {currentPage} из {totalPages} · Всего записей: {total.toLocaleString('ru-RU')}
            </div>
          )}
        </>
      )}
    </div>
  );
};