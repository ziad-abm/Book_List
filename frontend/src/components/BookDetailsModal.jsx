import React, { useState, useEffect, useRef, useMemo } from "react";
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
  User,
  ChevronLeft,
  ChevronRight,
  Plus,
  Save,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { getImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useBook } from "../hooks/books/useBook";
import { useUploadBookImage } from "../hooks/books/useUploadBookImage";
import { useDeleteBookImage } from "../hooks/books/useDeleteBookImage";

export default function BookDetailsModal({
  isOpen,
  book: initialBook,
  onClose,
  onEdit,
  onDelete,
  onToggleRead,
  onBookUpdated,
}) {
  const fileInputRef = useRef(null);
  const { canModifyBook } = useAuth();

  const { data: fetchedBook } = useBook(initialBook?.id);
  const book = fetchedBook || initialBook;

  const uploadImageMutation = useUploadBookImage();
  const deleteImageMutation = useDeleteBookImage();

  const [activeIndex, setActiveIndex] = useState(0);
  const [pendingPhotoFile, setPendingPhotoFile] = useState(null);
  const [pendingPhotoPreview, setPendingPhotoPreview] = useState(null);

  useEffect(() => {
    setActiveIndex(0);
    setPendingPhotoFile(null);
    setPendingPhotoPreview(null);
  }, [initialBook?.id]);

  // Clean up object URL when pending photo changes or modal unmounts
  useEffect(() => {
    return () => {
      if (pendingPhotoPreview) {
        URL.revokeObjectURL(pendingPhotoPreview);
      }
    };
  }, [pendingPhotoPreview]);

  const isEditable = book ? canModifyBook(book) : false;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      if (pendingPhotoFile && !window.confirm("You have an unsaved photo. Discard changes?")) {
        return;
      }
      onClose();
    }
  };

  // Build unique gallery list of images
  const gallery = useMemo(() => {
    if (!book) return [];
    const list = [];

    if (book.image) {
      list.push({ id: "primary", url: book.image, isPrimary: true });
    }

    if (book.images && Array.isArray(book.images)) {
      book.images.forEach((imgObj) => {
        if (imgObj.image_url) {
          const fullUrl = imgObj.image_url;
          if (!list.some((item) => item.url === fullUrl)) {
            list.push({ id: imgObj.id, url: fullUrl, isPrimary: false });
          }
        }
      });
    }

    return list;
  }, [book]);

  // Adjust active index if gallery bounds change
  useEffect(() => {
    if (activeIndex >= gallery.length && gallery.length > 0) {
      setActiveIndex(gallery.length - 1);
    }
  }, [gallery.length, activeIndex]);

  if (!isOpen || !book) return null;

  const currentImgObj = gallery[activeIndex] || null;
  const currentImageUrl = pendingPhotoPreview || (currentImgObj ? getImageUrl(currentImgObj.url) : null);

  const handlePrevImage = () => {
    if (pendingPhotoFile) return;
    setActiveIndex((prev) => (prev === 0 ? gallery.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    if (pendingPhotoFile) return;
    setActiveIndex((prev) => (prev === gallery.length - 1 ? 0 : prev + 1));
  };

  const handleChoosePhotoClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must not exceed 5 MB.");
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      alert("Invalid image format (Use JPG, PNG, or WEBP).");
      return;
    }

    if (pendingPhotoPreview) {
      URL.revokeObjectURL(pendingPhotoPreview);
    }

    setPendingPhotoFile(file);
    setPendingPhotoPreview(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleCancelPendingPhoto = () => {
    if (pendingPhotoPreview) {
      URL.revokeObjectURL(pendingPhotoPreview);
    }
    setPendingPhotoFile(null);
    setPendingPhotoPreview(null);
  };

  const handleSavePendingPhoto = async () => {
    if (!pendingPhotoFile) return;

    try {
      const updatedBook = await uploadImageMutation.mutateAsync({
        id: book.id,
        file: pendingPhotoFile,
      });
      if (onBookUpdated) onBookUpdated(updatedBook);

      if (pendingPhotoPreview) {
        URL.revokeObjectURL(pendingPhotoPreview);
      }
      setPendingPhotoFile(null);
      setPendingPhotoPreview(null);

      // Set active index to new image
      setActiveIndex(updatedBook.images ? updatedBook.images.length : 0);
    } catch (err) {
      console.error("Gallery upload error:", err);
      alert(err.response?.data?.detail || "Failed to save photo.");
    }
  };

  const handleDeleteCurrentImage = async () => {
    if (!currentImgObj || currentImgObj.id === "primary") {
      alert("Primary cover image can be replaced by selecting a new photo.");
      return;
    }

    if (!window.confirm("Are you sure you want to delete this photo from the book gallery?")) {
      return;
    }

    try {
      const updatedBook = await deleteImageMutation.mutateAsync({
        bookId: book.id,
        imageId: currentImgObj.id,
      });
      if (onBookUpdated) onBookUpdated(updatedBook);
    } catch (err) {
      console.error("Gallery delete error:", err);
      alert(err.response?.data?.detail || "Failed to delete gallery image.");
    }
  };

  const uploading = uploadImageMutation.isPending;
  const deletingImage = deleteImageMutation.isPending;

  return (
    <div className="custom-modal-backdrop" onClick={handleBackdropClick}>
      <div className="modal-content details-modal-content" onClick={(e) => e.stopPropagation()}>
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
          {/* Left Column: Multi-Image Gallery & Thumbnails */}
          <div className="details-cover-col">
            <div className="details-gallery-wrapper">
              {/* Main Active Image Display */}
              <div className="main-gallery-view">
                {currentImageUrl ? (
                  <img
                    src={currentImageUrl}
                    alt={`Photo ${activeIndex + 1} of ${book.title}`}
                    className="details-cover-img"
                  />
                ) : (
                  <div className="details-cover-placeholder">
                    <BookOpen size={64} className="placeholder-icon" />
                    <span className="placeholder-text">{book.title}</span>
                  </div>
                )}

                {/* Gallery Carousel Arrows */}
                {gallery.length > 1 && !pendingPhotoFile && (
                  <>
                    <button
                      type="button"
                      className="gallery-nav-btn btn-prev"
                      onClick={handlePrevImage}
                      title="Previous Image"
                    >
                      <ChevronLeft size={22} />
                    </button>
                    <button
                      type="button"
                      className="gallery-nav-btn btn-next"
                      onClick={handleNextImage}
                      title="Next Image"
                    >
                      <ChevronRight size={22} />
                    </button>
                  </>
                )}

                {/* Gallery Image Counter Badge */}
                {gallery.length > 0 && !pendingPhotoFile && (
                  <span className="gallery-counter-badge">
                    <ImageIcon size={13} />
                    {activeIndex + 1} / {gallery.length}
                  </span>
                )}

                {/* Pending Photo Unsaved Badge */}
                {pendingPhotoFile && (
                  <span className="gallery-counter-badge pending-badge">
                    <span>New Photo Selected</span>
                  </span>
                )}

                {/* Author/Admin Image Management Actions */}
                {isEditable && (
                  <div className="gallery-admin-overlay-actions">
                    {!pendingPhotoFile ? (
                      <>
                        <button
                          type="button"
                          className="btn-gallery-action btn-add-img"
                          onClick={handleChoosePhotoClick}
                          title="Add Photo to Gallery"
                        >
                          <Plus size={16} />
                          <span>Add Photo</span>
                        </button>

                        {currentImgObj && !currentImgObj.isPrimary && (
                          <button
                            type="button"
                            className="btn-gallery-action btn-del-img"
                            onClick={handleDeleteCurrentImage}
                            disabled={deletingImage}
                            title="Delete this photo"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </>
                    ) : (
                      <div className="pending-photo-actions-row">
                        <button
                          type="button"
                          className="btn-gallery-action btn-save-photo"
                          onClick={handleSavePendingPhoto}
                          disabled={uploading}
                          title="Save Photo"
                        >
                          {uploading ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Save size={16} />
                          )}
                          <span>{uploading ? "Saving..." : "Save Photo"}</span>
                        </button>
                        <button
                          type="button"
                          className="btn-gallery-action btn-cancel-photo"
                          onClick={handleCancelPendingPhoto}
                          disabled={uploading}
                          title="Cancel selection"
                        >
                          <X size={15} />
                          <span>Cancel</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden-file-input"
                  onChange={handleFileChange}
                />
              </div>

              {/* Thumbnail Strip */}
              {gallery.length > 1 && !pendingPhotoFile && (
                <div className="gallery-thumbnails-strip">
                  {gallery.map((imgObj, idx) => (
                    <button
                      key={imgObj.id + idx}
                      type="button"
                      className={`thumbnail-btn ${idx === activeIndex ? "active" : ""}`}
                      onClick={() => setActiveIndex(idx)}
                    >
                      <img
                        src={getImageUrl(imgObj.url)}
                        alt={`Thumbnail ${idx + 1}`}
                        className="thumbnail-img"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Read / Unread Status Badge */}
              <button
                type="button"
                className={`status-chip-lg mt-3 ${book.is_read ? "chip-read" : "chip-unread"}`}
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
              {book.owner_username && (
                <span className="meta-item">
                  <User size={15} />
                  <strong>Added By:</strong> {book.owner_username}
                </span>
              )}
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
          {isEditable && (
            <>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
