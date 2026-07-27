import React, { useState, useRef } from "react";
import {
  Edit3,
  Trash2,
  Upload,
  BookOpen,
  CheckCircle2,
  Clock,
  Tag,
  Loader2,
  Calendar,
  Maximize2,
} from "lucide-react";
import { getImageUrl } from "../services/api";

export default function BookCard({
  book,
  onSelectBook,
  onEdit,
  onDelete,
  onToggleRead,
  onImageUpload,
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef(null);

  const imageUrl = getImageUrl(book.image);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image size must not exceed 5 MB.");
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setUploadError("Invalid image format (Use JPG, PNG, or WEBP).");
      return;
    }

    setUploadError("");
    setIsUploading(true);

    try {
      await onImageUpload(book.id, file);
    } catch (err) {
      console.error(err);
      setUploadError("Failed to upload image.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <article className={`book-card ${book.is_read ? "is-read" : ""}`}>
      {/* Cover Image Area */}
      <div
        className="book-card-cover"
        onClick={() => onSelectBook && onSelectBook(book)}
        title="Click to view details"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Cover of ${book.title}`}
            className="book-cover-img"
            loading="lazy"
          />
        ) : (
          <div className="book-cover-placeholder">
            <BookOpen size={48} className="placeholder-icon" />
            <span className="placeholder-text">{book.title}</span>
          </div>
        )}

        {/* Floating Badges on Cover */}
        <div className="cover-badges" onClick={(e) => e.stopPropagation()}>
          <span
            className={`status-chip ${book.is_read ? "chip-read" : "chip-unread"}`}
            onClick={() => onToggleRead(book)}
            title="Click to toggle status"
            role="button"
            tabIndex={0}
          >
            {book.is_read ? (
              <>
                <CheckCircle2 size={12} /> Read
              </>
            ) : (
              <>
                <Clock size={12} /> Unread
              </>
            )}
          </span>
        </div>

        {/* Upload Image Overlay / Button */}
        <div className="image-upload-trigger" onClick={(e) => e.stopPropagation()}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/jpeg,image/png,image/webp"
            style={{ display: "none" }}
            id={`file-input-${book.id}`}
          />
          <label
            htmlFor={`file-input-${book.id}`}
            className="btn-upload-overlay"
            title="Change cover image"
          >
            {isUploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Upload size={16} />
            )}
            <span>{isUploading ? "Uploading..." : "Cover"}</span>
          </label>
        </div>
      </div>

      {/* Content Area */}
      <div className="book-card-body">
        <div className="book-meta-top">
          <span className="category-tag">
            <Tag size={12} />
            {book.category}
          </span>
          <span className="year-tag">
            <Calendar size={12} />
            {book.year}
          </span>
        </div>

        <h3
          className="book-title clickable-title"
          title={book.title}
          onClick={() => onSelectBook && onSelectBook(book)}
        >
          {book.title}
        </h3>
        <p className="book-author">by <strong>{book.author}</strong></p>

        {book.description && (
          <p
            className="book-description clickable-desc"
            onClick={() => onSelectBook && onSelectBook(book)}
            title="Click to view full description"
          >
            {book.description}
          </p>
        )}

        {uploadError && <p className="upload-error-msg">{uploadError}</p>}

        <div className="book-card-footer">
          <div className="book-price">
            <span className="price-val">
              ${Number(book.price).toFixed(2)}
            </span>
          </div>

          <div className="card-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onSelectBook && onSelectBook(book)}
              title="View full book details"
            >
              <Maximize2 size={15} />
              <span>Details</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onEdit(book)}
              title="Edit book details"
            >
              <Edit3 size={15} />
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(book)}
              title="Delete this book"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
