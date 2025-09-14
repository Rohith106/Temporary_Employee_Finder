import React from 'react';

const Pagination = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  itemsPerPage = 10, 
  totalItems = 0,
  showInfo = true,
  size = 'medium' 
}) => {
  const generatePageNumbers = () => {
    const pages = [];
    const delta = 2; // Number of pages to show on each side of current page
    
    // Always show first page
    pages.push(1);
    
    // Calculate range around current page
    const rangeStart = Math.max(2, currentPage - delta);
    const rangeEnd = Math.min(totalPages - 1, currentPage + delta);
    
    // Add ellipsis after first page if needed
    if (rangeStart > 2) {
      pages.push('...');
    }
    
    // Add pages around current page
    for (let i = rangeStart; i <= rangeEnd; i++) {
      pages.push(i);
    }
    
    // Add ellipsis before last page if needed
    if (rangeEnd < totalPages - 1) {
      pages.push('...');
    }
    
    // Always show last page (if there's more than 1 page)
    if (totalPages > 1) {
      pages.push(totalPages);
    }
    
    return pages;
  };

  const handlePageClick = (page) => {
    if (page === '...' || page === currentPage) return;
    onPageChange(page);
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const handleFirstPage = () => {
    onPageChange(1);
  };

  const handleLastPage = () => {
    onPageChange(totalPages);
  };

  // Calculate display info
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  if (totalPages <= 1) {
    return null; // Don't render pagination if there's only one page or no pages
  }

  return (
    <div className={`pagination-container pagination-${size}`}>
      {showInfo && (
        <div className="pagination-info">
          <span>
            Showing {startItem.toLocaleString()} to {endItem.toLocaleString()} of {totalItems.toLocaleString()} results
          </span>
        </div>
      )}
      
      <div className="pagination">
        {/* First Page Button */}
        <button
          className="pagination-btn pagination-first"
          onClick={handleFirstPage}
          disabled={currentPage === 1}
          title="First Page"
        >
          «
        </button>

        {/* Previous Button */}
        <button
          className="pagination-btn pagination-prev"
          onClick={handlePrevious}
          disabled={currentPage === 1}
          title="Previous Page"
        >
          ‹ Previous
        </button>

        {/* Page Numbers */}
        <div className="pagination-pages">
          {generatePageNumbers().map((page, index) => (
            <button
              key={index}
              className={`pagination-btn pagination-page ${
                page === currentPage ? 'active' : ''
              } ${page === '...' ? 'ellipsis' : ''}`}
              onClick={() => handlePageClick(page)}
              disabled={page === '...'}
            >
              {page}
            </button>
          ))}
        </div>

        {/* Next Button */}
        <button
          className="pagination-btn pagination-next"
          onClick={handleNext}
          disabled={currentPage === totalPages}
          title="Next Page"
        >
          Next ›
        </button>

        {/* Last Page Button */}
        <button
          className="pagination-btn pagination-last"
          onClick={handleLastPage}
          disabled={currentPage === totalPages}
          title="Last Page"
        >
          »
        </button>
      </div>

      {/* Quick Jump */}
      <div className="pagination-jump">
        <span>Go to page:</span>
        <input
          type="number"
          min="1"
          max={totalPages}
          value={currentPage}
          onChange={(e) => {
            const page = parseInt(e.target.value);
            if (page >= 1 && page <= totalPages) {
              onPageChange(page);
            }
          }}
          className="pagination-input"
        />
        <span>of {totalPages}</span>
      </div>
    </div>
  );
};

export default Pagination;