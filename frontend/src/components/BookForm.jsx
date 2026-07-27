import React, { useState, useEffect } from "react";
import { PlusCircle, Save, X, BookPlus, Loader2 } from "lucide-react";

export default function BookForm({
  editingBook,
  onSave,
  onCancel,
  isSubmitting = false,
}) {
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    category: "",
    year: new Date().getFullYear(),
    price: "",
    description: "",
    is_read: false,
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editingBook) {
      setFormData({
        title: editingBook.title || "",
        author: editingBook.author || "",
        category: editingBook.category || "",
        year: editingBook.year || new Date().getFullYear(),
        price: editingBook.price !== undefined ? editingBook.price : "",
        description: editingBook.description || "",
        is_read: Boolean(editingBook.is_read),
      });
      setSelectedImage(null);
    } else {
      setFormData({
        title: "",
        author: "",
        category: "",
        year: new Date().getFullYear(),
        price: "",
        description: "",
        is_read: false,
      });
      setSelectedImage(null);
    }
    setErrors({});
  }, [editingBook]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          image: "Image size must not exceed 5 MB.",
        }));
        return;
      }
      setSelectedImage(file);
      setErrors((prev) => ({ ...prev, image: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Book title is required.";
    }
    if (!formData.author.trim()) {
      newErrors.author = "Author is required.";
    }
    if (!formData.category.trim()) {
      newErrors.category = "Category is required.";
    }

    const yearNum = parseInt(formData.year, 10);
    if (isNaN(yearNum) || yearNum <= 0 || yearNum > 2100) {
      newErrors.year = "Enter a valid year.";
    }

    const priceNum = parseFloat(formData.price);
    if (isNaN(priceNum) || priceNum < 0) {
      newErrors.price = "Enter a valid price (e.g. 19.99).";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const payload = {
      title: formData.title.trim(),
      author: formData.author.trim(),
      category: formData.category.trim(),
      year: parseInt(formData.year, 10),
      price: parseFloat(formData.price),
      description: formData.description.trim(),
      is_read: formData.is_read,
    };

    onSave(payload, selectedImage);
  };

  return (
    <div className="book-form-card" id="book-form-section">
      <div className="form-header">
        <div className="form-title-group">
          <BookPlus className="form-header-icon" size={24} />
          <h2>{editingBook ? "Edit Book" : "Add New Book"}</h2>
        </div>
        {onCancel && (
          <button
            type="button"
            className="btn-close-form"
            onClick={onCancel}
            title="Close form"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="book-form">
        <div className="form-grid">
          {/* Title */}
          <div className="form-group col-span-2">
            <label htmlFor="input-title">
              Book Title <span className="req">*</span>
            </label>
            <input
              id="input-title"
              type="text"
              name="title"
              className={`form-control ${errors.title ? "is-invalid" : ""}`}
              placeholder="e.g. The Great Gatsby"
              value={formData.title}
              onChange={handleChange}
            />
            {errors.title && <span className="error-text">{errors.title}</span>}
          </div>

          {/* Author */}
          <div className="form-group">
            <label htmlFor="input-author">
              Author <span className="req">*</span>
            </label>
            <input
              id="input-author"
              type="text"
              name="author"
              className={`form-control ${errors.author ? "is-invalid" : ""}`}
              placeholder="e.g. F. Scott Fitzgerald"
              value={formData.author}
              onChange={handleChange}
            />
            {errors.author && <span className="error-text">{errors.author}</span>}
          </div>

          {/* Category */}
          <div className="form-group">
            <label htmlFor="input-category">
              Category <span className="req">*</span>
            </label>
            <input
              id="input-category"
              type="text"
              name="category"
              className={`form-control ${errors.category ? "is-invalid" : ""}`}
              placeholder="e.g. Fiction, Sci-Fi, Programming..."
              value={formData.category}
              onChange={handleChange}
            />
            {errors.category && (
              <span className="error-text">{errors.category}</span>
            )}
          </div>

          {/* Year */}
          <div className="form-group">
            <label htmlFor="input-year">
              Publication Year <span className="req">*</span>
            </label>
            <input
              id="input-year"
              type="number"
              name="year"
              className={`form-control ${errors.year ? "is-invalid" : ""}`}
              placeholder="e.g. 1925"
              value={formData.year}
              onChange={handleChange}
            />
            {errors.year && <span className="error-text">{errors.year}</span>}
          </div>

          {/* Price */}
          <div className="form-group">
            <label htmlFor="input-price">
              Price ($) <span className="req">*</span>
            </label>
            <input
              id="input-price"
              type="number"
              step="0.01"
              name="price"
              className={`form-control ${errors.price ? "is-invalid" : ""}`}
              placeholder="e.g. 14.90"
              value={formData.price}
              onChange={handleChange}
            />
            {errors.price && <span className="error-text">{errors.price}</span>}
          </div>

          {/* Cover Image */}
          <div className="form-group col-span-2">
            <label htmlFor="input-image">
              Cover Image {editingBook ? "(Optional - Replace)" : "(Optional)"}
            </label>
            <div className="file-input-wrapper">
              <input
                id="input-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="file-control"
              />
              {selectedImage && (
                <span className="selected-filename">
                  📷 {selectedImage.name} ({Math.round(selectedImage.size / 1024)} KB)
                </span>
              )}
            </div>
            {errors.image && <span className="error-text">{errors.image}</span>}
          </div>

          {/* Description */}
          <div className="form-group col-span-2">
            <label htmlFor="input-description">Description</label>
            <textarea
              id="input-description"
              name="description"
              rows={3}
              className="form-control"
              placeholder="Summary or notes about the book..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          {/* Read Checkbox */}
          <div className="form-group col-span-2 checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="is_read"
                checked={formData.is_read}
                onChange={handleChange}
                className="checkbox-input"
              />
              <span>Mark this book as <strong>already read</strong> ✅</span>
            </label>
          </div>
        </div>

        <div className="form-footer">
          {editingBook && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : editingBook ? (
              <>
                <Save size={18} />
                <span>Save Changes</span>
              </>
            ) : (
              <>
                <PlusCircle size={18} />
                <span>Create Book</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
