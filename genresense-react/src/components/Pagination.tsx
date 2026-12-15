// src/components/Pagination.tsx
import { FC } from 'react';
import { Pagination as BSPagination } from 'react-bootstrap';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: FC<PaginationProps> = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) {
    return null;
  }

  // Показываем не больше 7 номеров страниц, чтобы не загромождать UI
  const getVisiblePages = (): number[] => {
    const pages: number[] = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 3);
      let end = Math.min(totalPages, start + maxVisible - 1);
      if (end - start < maxVisible - 1) {
        start = Math.max(1, end - maxVisible + 1);
      }
      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  };

  const visiblePages = getVisiblePages();

  return (
    <div className="d-flex justify-content-center mt-4">
      <BSPagination>
        <BSPagination.First
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
        />
        <BSPagination.Prev
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        />

        {visiblePages[0] > 1 && (
          <>
            <BSPagination.Item onClick={() => onPageChange(1)}>1</BSPagination.Item>
            {visiblePages[0] > 2 && <BSPagination.Ellipsis disabled />}
          </>
        )}

        {visiblePages.map((number) => (
          <BSPagination.Item
            key={number}
            active={number === currentPage}
            onClick={() => onPageChange(number)}
          >
            {number}
          </BSPagination.Item>
        ))}

        {visiblePages[visiblePages.length - 1] < totalPages && (
          <>
            {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
              <BSPagination.Ellipsis disabled />
            )}
            <BSPagination.Item onClick={() => onPageChange(totalPages)}>
              {totalPages}
            </BSPagination.Item>
          </>
        )}

        <BSPagination.Next
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        />
        <BSPagination.Last
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
        />
      </BSPagination>
    </div>
  );
};