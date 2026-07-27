import React, { useEffect, useRef } from "react";
import {
  X,
  BookOpen,
  Calendar,
  Tag,
  CheckCircle2,
  Clock,
  Edit3,
  Trash2,
  DollarSign,
} from "lucide-react";
import { getImageUrl } from "../services/api";

export default function BookDetailsModal({
  isOpen,
  book,
  onClose,
  onEdit,
  onDelete,
  onToggleRead,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  if (!isOpen || !book) return null;

  const imageUrl = getImageUrl(book.image);

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog details-modal-dialog"
      onClick={handleBackdropClick}
      onCancel={onClose}
    >
      <div className="modal-content details-modal-content">
        <div className="modal-header">
          <div className="details-header-title">
            <span className="category-tag-lg">
              <Tag size={14} />
              {book.category}
            </span>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="details-modal-body">
          {/* Left Column: Cover Image & Quick Status */}
          <div className="details-cover-col">
            <div className="details-cover-wrapper">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`Cover of ${book.title}`}
                  className="details-cover-img"
                />
              ) : (
                <div className="details-cover-placeholder">
                  <BookOpen size={64} className="placeholder-icon" />
                  <span className="placeholder-text">{book.title}</span>
                </div>
              )}

              <button
                type="button"
                className={`status-chip-lg ${book.is_read ? "chip-read" : "chip-unread"}`}
                onClick={() => onToggleRead(book)}
                title="Click to toggle read status"
              >
                {book.is_read ? (
                  <>
                    <CheckCircle2 size={15} /> Read
                  </>
                ) : (
                  <>
                    <Clock size={15} /> Unread
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Information & Full Description */}
          <div className="details-info-col">
            <h2 className="details-book-title">{book.title}</h2>
            <p className="details-book-author">by <strong>{book.author}</strong></p>

            <div className="details-meta-row">
              <span className="meta-item">
                <Calendar size={15} />
                <strong>Published:</strong> {book.year}
              </span>
              <span className="meta-item price-item">
                <DollarSign size={15} />
                <strong>Price:</strong> ${Number(book.price).toFixed(2)}
              </span>
            </div>

            <div className="details-description-box">
              <h3>Description</h3>
              <p className="details-description-text">
                {book.description || "No description provided for this book."}
              </p>
            </div>
          </div>
        </div>

        <div className="modal-footer details-modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Close
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose();
              onEdit(book);
            }}
          >
            <Edit3 size={16} />
            <span>Edit Book</span>
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              onClose();
              onDelete(book);
            }}
          >
            <Trash2 size={16} />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
