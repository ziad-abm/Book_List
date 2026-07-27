import React, { useState, useEffect, useCallback } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import BookCard from "./components/BookCard";
import BookForm from "./components/BookForm";
import SearchBar from "./components/SearchBar";
import Pagination from "./components/Pagination";
import ConfirmDeleteModal from "./components/ConfirmDeleteModal";
import ImportModal from "./components/ImportModal";
import BookDetailsModal from "./components/BookDetailsModal";

import {
  getBooks,
  createBook,
  updateBook,
  deleteBook,
  uploadBookImage,
} from "./services/api";

import {
  CheckCircle,
  AlertCircle,
  X,
  BookOpen,
  Plus,
  BookmarkCheck,
  Tag,
  TrendingUp,
} from "lucide-react";

function App() {
  // Books & Pagination state
  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 8,
    total: 0,
    pages: 0,
  });

  // Filter & Search states
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [year, setYear] = useState("");
  const [isRead, setIsRead] = useState("");
  const [ordering, setOrdering] = useState("-created_at");

  // Dynamic list of categories for filter dropdown
  const [categories, setCategories] = useState([]);

  // UI States
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [deletingBook, setDeletingBook] = useState(null);
  const [selectedDetailBook, setSelectedDetailBook] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Notification Toast system
  const [toasts, setToasts] = useState([]);

  const addToast = (type, message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);

    // Auto remove after 4 seconds
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Fetch books from API
  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.pageSize,
        ordering,
      };

      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (year) params.year = parseInt(year, 10);
      if (isRead !== "") params.is_read = isRead === "true";

      const data = await getBooks(params);

      setBooks(data.items || []);
      setPagination((prev) => ({
        ...prev,
        page: data.page,
        pageSize: data.page_size,
        total: data.total,
        pages: data.pages,
      }));

      // Update category list dynamically
      if (data.items) {
        const uniqueCats = Array.from(
          new Set(data.items.map((b) => b.category).filter(Boolean))
        );
        setCategories((prev) => Array.from(new Set([...prev, ...uniqueCats])));
      }
    } catch (err) {
      console.error("Error fetching books:", err);
      addToast("error", "❌ Failed to load books.");
    } finally {
      setLoading(false);
    }
  }, [
    pagination.page,
    pagination.pageSize,
    search,
    category,
    year,
    isRead,
    ordering,
  ]);

  // Load books on state changes
  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  // Reset pagination page when search or filters change
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [search, category, year, isRead, ordering]);

  // Reset filters handler
  const handleResetFilters = () => {
    setSearch("");
    setCategory("");
    setYear("");
    setIsRead("");
    setOrdering("-created_at");
  };

  // Handle Create or Update Book
  const handleSaveBook = async (formData, imageFile) => {
    setSubmitting(true);
    try {
      let savedBook;

      if (editingBook) {
        savedBook = await updateBook(editingBook.id, formData);
        addToast("success", "✅ Book updated successfully.");
      } else {
        savedBook = await createBook(formData);
        addToast("success", "✅ Book created successfully.");
      }

      if (imageFile && savedBook?.id) {
        try {
          await uploadBookImage(savedBook.id, imageFile);
          addToast("success", "✅ Cover image uploaded.");
        } catch (imgErr) {
          console.error("Image upload error:", imgErr);
          addToast("error", "❌ Book was saved but cover image failed to upload.");
        }
      }

      setShowForm(false);
      setEditingBook(null);
      await fetchBooks();
    } catch (err) {
      console.error("Error saving book:", err);
      addToast("error", "❌ Failed to save book.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Edit Trigger
  const handleEditClick = (book) => {
    setEditingBook(book);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle Delete Trigger
  const handleDeleteClick = (book) => {
    setDeletingBook(book);
  };

  // Confirm Delete
  const handleConfirmDelete = async (bookId) => {
    setDeleting(true);
    try {
      await deleteBook(bookId);
      addToast("success", "✅ Book deleted successfully.");
      setDeletingBook(null);
      await fetchBooks();
    } catch (err) {
      console.error("Error deleting book:", err);
      addToast("error", "❌ Failed to delete book.");
    } finally {
      setDeleting(false);
    }
  };

  // Toggle Read Status quickly
  const handleToggleRead = async (book) => {
    try {
      const updated = await updateBook(book.id, { is_read: !book.is_read });
      setBooks((prev) =>
        prev.map((b) => (b.id === book.id ? { ...b, is_read: updated.is_read } : b))
      );
      addToast(
        "success",
        `✅ Book marked as ${updated.is_read ? "read" : "unread"}.`
      );
    } catch (err) {
      console.error("Error toggling read state:", err);
      addToast("error", "❌ Failed to update status.");
    }
  };

  // Standalone Image Upload on Card
  const handleCardImageUpload = async (bookId, file) => {
    try {
      const updatedBook = await uploadBookImage(bookId, file);
      setBooks((prev) =>
        prev.map((b) => (b.id === bookId ? { ...b, image: updatedBook.image } : b))
      );
      addToast("success", "✅ New cover image saved.");
    } catch (err) {
      console.error("Card image upload failed:", err);
      addToast("error", "❌ Failed to upload cover image.");
      throw err;
    }
  };

  // Calculate quick stats
  const totalReadCount = books.filter((b) => b.is_read).length;
  const totalPriceSum = books.reduce((acc, b) => acc + Number(b.price || 0), 0);

  return (
    <div className="app-layout">
      {/* Toast Notifications Overlay */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type}`}
            role="alert"
          >
            {toast.type === "success" ? (
              <CheckCircle className="toast-icon" size={18} />
            ) : (
              <AlertCircle className="toast-icon" size={18} />
            )}
            <span className="toast-message">{toast.message}</span>
            <button
              className="toast-close"
              onClick={() => removeToast(toast.id)}
              aria-label="Close notification"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Main Top Navigation */}
      <Navbar
        totalBooks={pagination.total}
        onOpenAddForm={() => {
          setEditingBook(null);
          setShowForm(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenImportModal={() => setShowImportModal(true)}
      />

      <main className="main-content">
        {/* Quick Stats Header Banner */}
        <section className="stats-banner">
          <div className="stat-card">
            <div className="stat-icon-bg bg-blue">
              <BookOpen size={22} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Total Books</span>
              <span className="stat-value">{pagination.total}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-bg bg-emerald">
              <BookmarkCheck size={22} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Read Books</span>
              <span className="stat-value">{totalReadCount}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-bg bg-purple">
              <Tag size={22} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Categories</span>
              <span className="stat-value">{categories.length || 1}</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-bg bg-amber">
              <TrendingUp size={22} />
            </div>
            <div className="stat-info">
              <span className="stat-label">Page Value</span>
              <span className="stat-value">${totalPriceSum.toFixed(2)}</span>
            </div>
          </div>
        </section>

        {/* Form Section */}
        {showForm && (
          <section className="form-section-wrapper">
            <BookForm
              editingBook={editingBook}
              onSave={handleSaveBook}
              onCancel={() => {
                setShowForm(false);
                setEditingBook(null);
              }}
              isSubmitting={submitting}
            />
          </section>
        )}

        {/* Search, Filter & Sort Controls */}
        <SearchBar
          search={search}
          setSearch={setSearch}
          category={category}
          setCategory={setCategory}
          year={year}
          setYear={setYear}
          isRead={isRead}
          setIsRead={setIsRead}
          ordering={ordering}
          setOrdering={setOrdering}
          categories={categories}
          onResetFilters={handleResetFilters}
        />

        {/* Books Grid */}
        <section className="books-grid-section">
          {loading ? (
            <div className="skeleton-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="book-card-skeleton">
                  <div className="skeleton-cover animate-pulse" />
                  <div className="skeleton-body">
                    <div className="skeleton-line title animate-pulse" />
                    <div className="skeleton-line author animate-pulse" />
                    <div className="skeleton-line desc animate-pulse" />
                    <div className="skeleton-line footer animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="empty-state-card">
              <BookOpen size={64} className="empty-icon" />
              <h3>No Books Found</h3>
              <p>
                {search || category || year || isRead
                  ? "No books match your current search or filter criteria."
                  : "Your library is currently empty."}
              </p>
              {search || category || year || isRead ? (
                <button
                  className="btn btn-secondary mt-4"
                  onClick={handleResetFilters}
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  className="btn btn-primary mt-4"
                  onClick={() => {
                    setEditingBook(null);
                    setShowForm(true);
                  }}
                >
                  <Plus size={18} />
                  <span>Add First Book</span>
                </button>
              )}
            </div>
          ) : (
            <div className="books-grid">
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onSelectBook={(selectedBook) => setSelectedDetailBook(selectedBook)}
                  onEdit={handleEditClick}
                  onDelete={handleDeleteClick}
                  onToggleRead={handleToggleRead}
                  onImageUpload={handleCardImageUpload}
                />
              ))}
            </div>
          )}
        </section>

        {/* Pagination Controls */}
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.pages}
          totalItems={pagination.total}
          pageSize={pagination.pageSize}
          onPageChange={(newPage) =>
            setPagination((prev) => ({ ...prev, page: newPage }))
          }
          onPageSizeChange={(newSize) =>
            setPagination((prev) => ({ ...prev, pageSize: newSize, page: 1 }))
          }
        />
      </main>

      {/* Book Details Page-in-Page Modal */}
      <BookDetailsModal
        isOpen={Boolean(selectedDetailBook)}
        book={selectedDetailBook}
        onClose={() => setSelectedDetailBook(null)}
        onEdit={handleEditClick}
        onDelete={handleDeleteClick}
        onToggleRead={handleToggleRead}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingBook)}
        book={deletingBook}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingBook(null)}
        isDeleting={deleting}
      />

      {/* Asynchronous Import Modal */}
      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportSuccess={(result) => {
          addToast(
            "success",
            `✅ ${result.imported} book(s) imported successfully!`
          );
          fetchBooks();
        }}
      />
    </div>
  );
}

export default App;