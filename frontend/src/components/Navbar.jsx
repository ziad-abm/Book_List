import React from "react";
import { BookOpen, Plus, Library, DownloadCloud } from "lucide-react";

export default function Navbar({ onOpenAddForm, onOpenImportModal, totalBooks }) {
  return (
    <header className="navbar-container">
      <div className="navbar-brand">
        <div className="brand-icon-wrapper">
          <Library className="brand-icon" size={28} />
        </div>
        <div className="brand-text">
          <h1>Book List</h1>
          <span className="brand-tagline">Library Management System</span>
        </div>
      </div>

      <div className="navbar-actions">
        {totalBooks !== undefined && (
          <div className="books-count-badge">
            <BookOpen size={16} />
            <span>{totalBooks} {totalBooks === 1 ? "book" : "books"}</span>
          </div>
        )}

        <button
          className="btn btn-secondary btn-import"
          onClick={onOpenImportModal}
          title="Import from OpenLibrary API via RQ Worker"
        >
          <DownloadCloud size={17} />
          <span>Import API</span>
        </button>

        <button className="btn btn-primary btn-add" onClick={onOpenAddForm}>
          <Plus size={18} />
          <span>Add Book</span>
        </button>
      </div>
    </header>
  );
}
