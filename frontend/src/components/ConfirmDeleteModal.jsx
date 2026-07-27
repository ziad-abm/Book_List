import React, { useEffect, useRef } from "react";
import { AlertTriangle, Trash2, X, Loader2 } from "lucide-react";

export default function ConfirmDeleteModal({
  isOpen,
  book,
  onConfirm,
  onClose,
  isDeleting = false,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [isOpen]);

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  if (!isOpen || !book) return null;

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      onClick={handleBackdropClick}
      onCancel={onClose}
    >
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-warning-icon">
            <AlertTriangle size={24} />
          </div>
          <h3>Confirm Deletion</h3>
          <button
            className="btn-modal-close"
            onClick={onClose}
            disabled={isDeleting}
            type="button"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p>
            Are you sure you want to delete the book{" "}
            <strong>"{book.title}"</strong> by {book.author}?
          </p>
          <p className="modal-subtext">
            This action is irreversible and will permanently delete the book from your library.
          </p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onConfirm(book.id)}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <>
                <Trash2 size={16} />
                <span>Yes, Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
