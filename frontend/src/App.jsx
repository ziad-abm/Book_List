import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, useNavigate, Link, useLocation } from "react-router-dom";
import "./App.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import BookCard from "./components/BookCard";
import BookForm from "./components/BookForm";
import SearchBar from "./components/SearchBar";
import Pagination from "./components/Pagination";
import ConfirmDeleteModal from "./components/ConfirmDeleteModal";
import ImportModal from "./components/ImportModal";
import BookDetailsModal from "./components/BookDetailsModal";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import UserManagementPage from "./pages/UserManagementPage";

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
} from "lucide-react";

function LibraryDashboard({
  addToast,
  showForm,
  setShowForm,
  editingBook,
  setEditingBook,
  fetchTotalBooks,
}) {
  const { user, canCreateBook } = useAuth();
  const navigate = useNavigate();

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
  const [deletingBook, setDeletingBook] = useState(null);
  const [selectedDetailBook, setSelectedDetailBook] = useState(null);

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

      if (fetchTotalBooks) fetchTotalBooks();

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
    addToast,
    fetchTotalBooks,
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

  // Handle Book Selection for Details
  const handleSelectBook = (book) => {
    if (!user) {
      addToast("error", "Please sign in or register to view full book details.");
      navigate("/login");
      return;
    }
    setSelectedDetailBook(book);
  };

  // Handle Create or Update Book
  const handleSaveBook = async (formData, imageFile) => {
    if (!canCreateBook && !editingBook) {
      addToast("error", "Permission denied. Regular users cannot create books.");
      return;
    }

    setSubmitting(true);
    try {
      let savedBook;

      if (editingBook) {
        savedBook = await updateBook(editingBook.id, formData);
        addToast("success", "Book updated successfully.");
      } else {
        savedBook = await createBook(formData);
        addToast("success", "Book created successfully.");
      }

      if (imageFile && savedBook?.id) {
        try {
          await uploadBookImage(savedBook.id, imageFile);
          addToast("success", "Cover image uploaded.");
        } catch (imgErr) {
          console.error("Image upload error:", imgErr);
          addToast("error", "Book was saved but cover image failed to upload.");
        }
      }

      setShowForm(false);
      setEditingBook(null);
      await fetchBooks();
    } catch (err) {
      console.error("Error saving book:", err);
      addToast("error", err.response?.data?.detail || "Failed to save book.");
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
      addToast("success", "Book deleted successfully.");
      setDeletingBook(null);
      await fetchBooks();
    } catch (err) {
      console.error("Error deleting book:", err);
      addToast("error", err.response?.data?.detail || "Failed to delete book.");
    } finally {
      setDeleting(false);
    }
  };

  // Toggle Read Status
  const handleToggleRead = async (book) => {
    if (!user) {
      addToast("error", "Please sign in to update read status.");
      navigate("/login");
      return;
    }
    try {
      const updated = await updateBook(book.id, { is_read: !book.is_read });
      setBooks((prev) =>
        prev.map((b) => (b.id === book.id ? { ...b, is_read: updated.is_read } : b))
      );
      addToast(
        "success",
        `Book marked as ${updated.is_read ? "read" : "unread"}.`
      );
    } catch (err) {
      console.error("Error toggling read state:", err);
      addToast("error", err.response?.data?.detail || "Permission denied.");
    }
  };

  // Standalone Image Upload on Card
  const handleCardImageUpload = async (bookId, file) => {
    try {
      const updatedBook = await uploadBookImage(bookId, file);
      setBooks((prev) =>
        prev.map((b) => (b.id === bookId ? { ...b, image: updatedBook.image } : b))
      );
      addToast("success", "New cover image saved.");
    } catch (err) {
      console.error("Card image upload failed:", err);
      addToast("error", err.response?.data?.detail || "Failed to upload cover image.");
      throw err;
    }
  };

  return (
    <>
      <main className="main-content">
        {/* Unauthenticated Visitor Guidance Bar */}
        {!user && (
          <div className="unauth-banner-bar">
            <span>You are viewing the library collection as a visitor. <strong>Sign in</strong> or <strong>Register</strong> to view full book details.</span>
            <div className="flex gap-2">
              <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-secondary btn-sm">Register</Link>
            </div>
          </div>
        )}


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
                canCreateBook && (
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
                )
              )}
            </div>
          ) : (
            <div className="books-grid">
              {books.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onSelectBook={handleSelectBook}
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

      {/* Book Details Modal */}
      {user && (
        <BookDetailsModal
          isOpen={Boolean(selectedDetailBook)}
          book={selectedDetailBook}
          onClose={() => setSelectedDetailBook(null)}
          onEdit={handleEditClick}
          onDelete={handleDeleteClick}
          onToggleRead={handleToggleRead}
          onBookUpdated={(updatedBook) => {
            setSelectedDetailBook(updatedBook);
            setBooks((prev) =>
              prev.map((b) => (b.id === updatedBook.id ? updatedBook : b))
            );
            fetchBooks();
          }}
        />
      )}


      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingBook)}
        book={deletingBook}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingBook(null)}
        isDeleting={deleting}
      />
    </>
  );
}

function MainApp() {
  const { user, canCreateBook } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Notification Toast system
  const [toasts, setToasts] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);

  // Global Add Form & Import Modal states
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);

  const fetchTotalBooks = useCallback(async () => {
    try {
      const data = await getBooks({ page_size: 1 });
      setTotalBooks(data.total || 0);
    } catch (err) {
      console.error("Error fetching total books count:", err);
    }
  }, []);

  useEffect(() => {
    fetchTotalBooks();
  }, [fetchTotalBooks]);

  const addToast = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleOpenAddForm = () => {
    if (!canCreateBook) {
      navigate("/login");
      addToast("error", "Please sign in as an Author or Admin to add books.");
      return;
    }
    setEditingBook(null);
    setShowForm(true);
    if (location.pathname !== "/") {
      navigate("/");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-layout">
      {/* GLOBAL NAVBAR ALWAYS DISPLAYED ON ALL PAGES */}
      <Navbar
        totalBooks={totalBooks}
        onOpenAddForm={handleOpenAddForm}
        onOpenImportModal={() => setShowImportModal(true)}
      />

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

      <Routes>
        <Route
          path="/"
          element={
            <LibraryDashboard
              addToast={addToast}
              showForm={showForm}
              setShowForm={setShowForm}
              editingBook={editingBook}
              setEditingBook={setEditingBook}
              fetchTotalBooks={fetchTotalBooks}
            />
          }
        />
        <Route path="/dashboard" element={<DashboardPage addToast={addToast} />} />
        <Route path="/users" element={<UserManagementPage addToast={addToast} />} />
        <Route path="/login" element={<LoginPage addToast={addToast} />} />
        <Route path="/register" element={<RegisterPage addToast={addToast} />} />
      </Routes>

      {/* GLOBAL IMPORT API MODAL AVAILABLE ON ALL ROUTES */}
      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportSuccess={(result) => {
          addToast(
            "success",
            `✅ ${result.imported} book(s) imported successfully from OpenLibrary!`
          );
          fetchTotalBooks();
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </BrowserRouter>
  );
}