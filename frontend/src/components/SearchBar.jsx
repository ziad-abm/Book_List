import React from "react";
import { Search, ArrowUpDown, X, RotateCcw } from "lucide-react";

export default function SearchBar({
  search,
  setSearch,
  category,
  setCategory,
  year,
  setYear,
  isRead,
  setIsRead,
  ordering,
  setOrdering,
  categories = [],
  onResetFilters,
}) {
  const hasActiveFilters =
    search || category || year || isRead !== "" || ordering !== "-created_at";

  return (
    <div className="search-bar-card">
      <div className="search-row-main">
        {/* Main Search Input */}
        <div className="search-input-wrapper">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search by title, author, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="clear-input-btn"
              onClick={() => setSearch("")}
              title="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Ordering Dropdown */}
        <div className="filter-group ordering-group">
          <ArrowUpDown size={16} className="filter-group-icon" />
          <select
            className="select-input"
            value={ordering}
            onChange={(e) => setOrdering(e.target.value)}
          >
            <option value="-created_at">Newest Added</option>
            <option value="title">Title ↑ (A-Z)</option>
            <option value="-title">Title ↓ (Z-A)</option>
            <option value="price">Price ↑ (Low to High)</option>
            <option value="-price">Price ↓ (High to Low)</option>
            <option value="year">Year ↑ (Oldest)</option>
            <option value="-year">Year ↓ (Newest)</option>
          </select>
        </div>
      </div>

      {/* Filters secondary bar */}
      <div className="filters-row-secondary">
        <div className="filter-item">
          <label htmlFor="category-select">Category:</label>
          <select
            id="category-select"
            className="select-input select-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="status-select">Status:</label>
          <select
            id="status-select"
            className="select-input select-sm"
            value={isRead}
            onChange={(e) => setIsRead(e.target.value)}
          >
            <option value="">All Books</option>
            <option value="true">Read ✅</option>
            <option value="false">Unread 📖</option>
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="year-input">Year:</label>
          <input
            id="year-input"
            type="number"
            className="number-input input-sm"
            placeholder="e.g. 2024"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-ghost btn-sm reset-btn"
            onClick={onResetFilters}
          >
            <RotateCcw size={14} />
            <span>Reset Filters</span>
          </button>
        )}
      </div>
    </div>
  );
}
