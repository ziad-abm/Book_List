import React, { useState, useEffect, useMemo } from "react";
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
import AIAssistantWidget from "./components/AIAssistantWidget";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import UserManagementPage from "./pages/UserManagementPage";

import AIAssistantPage from "./pages/AIAssistantPage";


import { useDebounce } from "./hooks/common/useDebounce";
import { useBooks } from "./hooks/books/useBooks";
import { useCreateBook } from "./hooks/books/useCreateBook";
import { useUpdateBook } from "./hooks/books/useUpdateBook";
import { useDeleteBook } from "./hooks/books/useDeleteBook";
import { useUploadBookImage } from "./hooks/books/useUploadBookImage";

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
}) {
  const { user, canCreateBook } = useAuth();
  const navigate = useNavigate();

  // Books & Pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Filter & Search states
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [year, setYear] = useState("");
  const [isRead, setIsRead] = useState("");
  const [ordering, setOrdering] = useState("-created_at");

  // Debounced search term for API queries
  const debouncedSearch = useDebounce(search, 400);

  // Dynamic list of categories for filter dropdown
  const [categories, setCategories] = useState([]);

  // UI States for Modals
  const [deletingBook, setDeletingBook] = useState(null);
  const [selectedDetailBook, setSelectedDetailBook] = useState(null);

  // Construct API params object
  const params = useMemo(() => {
    const p = {
      page,
      page_size: pageSize,
      ordering,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (category) p.category = category;
    if (year) p.year = parseInt(year, 10);
    if (isRead !== "") p.is_read = isRead === "true";
    return p;
  }, [page, pageSize, ordering, debouncedSearch, category, year, isRead]);

  // TanStack Query for books list
  const { data: booksData, isLoading: loading, isError } = useBooks(params);

  // TanStack Mutations
  const createBookMutation = useCreateBook();
  const updateBookMutation = useUpdateBook();
  const deleteBookMutation = useDeleteBook();
  const uploadImageMutation = useUploadBookImage();

  const books = booksData?.items || [];
  const totalItems = booksData?.total || 0;
  const totalPages = booksData?.pages || 0;

  // Extract categories dynamically
  useEffect(() => {
    if (booksData?.items) {
      const uniqueCats = Array.from(
        new Set(booksData.items.map((b) => b.category).filter(Boolean))
      );
      setCategories((prev) => Array.from(new Set([...prev, ...uniqueCats])));
    }
  }, [booksData]);

  // Reset page to 1 when search or filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, year, isRead, ordering]);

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

    try {
      let savedBook;

      if (editingBook) {
        savedBook = await updateBookMutation.mutateAsync({
          id: editingBook.id,
          bookData: formData,
        });
        addToast("success", "Book updated successfully.");
      } else {
        savedBook = await createBookMutation.mutateAsync(formData);
        addToast("success", "Book created successfully.");
      }

      if (imageFile && savedBook?.id) {
        try {
          await uploadImageMutation.mutateAsync({
            id: savedBook.id,
            file: imageFile,
          });
          addToast("success", "Cover image uploaded.");
        } catch (imgErr) {
          console.error("Image upload error:", imgErr);
          addToast("error", "Book was saved but cover image failed to upload.");
        }
      }

      setShowForm(false);
      setEditingBook(null);
    } catch (err) {
      console.error("Error saving book:", err);
      addToast("error", err.response?.data?.detail || "Failed to save book.");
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
    try {
      await deleteBookMutation.mutateAsync(bookId);
      addToast("success", "Book deleted successfully.");
      setDeletingBook(null);
    } catch (err) {
      console.error("Error deleting book:", err);
      addToast("error", err.response?.data?.detail || "Failed to delete book.");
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
      const updated = await updateBookMutation.mutateAsync({
        id: book.id,
        bookData: { is_read: !book.is_read },
      });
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
      await uploadImageMutation.mutateAsync({ id: bookId, file });
      addToast("success", "New cover image saved.");
    } catch (err) {
      console.error("Card image upload failed:", err);
      addToast("error", err.response?.data?.detail || "Failed to upload cover image.");
      throw err;
    }
  };

  const isSubmitting = createBookMutation.isPending || updateBookMutation.isPending;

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
              isSubmitting={isSubmitting}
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
          ) : isError ? (
            <div className="empty-state-card">
              <BookOpen size={64} className="empty-icon text-rose-400" />
              <h3>Failed to Load Books</h3>
              <p>There was an error communicating with the server. Please try again.</p>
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
          currentPage={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={(newPage) => setPage(newPage)}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(1);
          }}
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
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingBook)}
        book={deletingBook}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingBook(null)}
        isDeleting={deleteBookMutation.isPending}
      />
    </>
  );
}

function MainApp() {
  const { canCreateBook } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Notification Toast system
  const [toasts, setToasts] = useState([]);

  // Global Add Form & Import Modal states
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);

  // TanStack Query for Navbar total count badge
  const { data: totalBooksData } = useBooks({ page_size: 1 });
  const totalBooks = totalBooksData?.total || 0;

  const addToast = (type, message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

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
            />
          }
        />
        <Route path="/dashboard" element={<DashboardPage addToast={addToast} />} />
        <Route path="/users" element={<UserManagementPage addToast={addToast} />} />
        <Route path="/assistant" element={<AIAssistantPage />} />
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
        }}
      />

      {/* FLOATING BOTTOM-RIGHT AI ASSISTANT WIDGET */}
      <AIAssistantWidget />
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