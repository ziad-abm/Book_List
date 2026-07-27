import React, { useState, useEffect, useRef } from "react";
import { DownloadCloud, X, Loader2, CheckCircle2 } from "lucide-react";
import { importBooks, getImportStatus } from "../services/api";

export default function ImportModal({ isOpen, onClose, onImportSuccess }) {
  const [query, setQuery] = useState("Python");
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [jobStatus, setJobStatus] = useState(null);
  const [error, setError] = useState("");
  const dialogRef = useRef(null);
  const pollIntervalRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
      resetState();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  const resetState = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    setLoading(false);
    setJobStatus(null);
    setError("");
  };

  const handleStartImport = async (e) => {
    e.preventDefault();
    if (!query.trim()) {
      setError("Please enter a search keyword (e.g. Python, Tolkien...).");
      return;
    }

    setError("");
    setLoading(true);
    setJobStatus(null);

    try {
      const res = await importBooks(query.trim(), limit);
      const jobId = res.job_id;

      setJobStatus({ id: jobId, status: res.status, result: null });

      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await getImportStatus(jobId);
          setJobStatus({
            id: statusRes.job_id,
            status: statusRes.status,
            result: statusRes.result,
          });

          if (statusRes.status === "finished" || statusRes.status === "failed") {
            clearInterval(pollIntervalRef.current);
            setLoading(false);

            if (statusRes.status === "finished" && statusRes.result) {
              onImportSuccess(statusRes.result);
            }
          }
        } catch (pollErr) {
          console.error("Polling error:", pollErr);
        }
      }, 1000);
    } catch (err) {
      console.error("Import error:", err);
      setError("Failed to launch import task.");
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      onClick={(e) => {
        if (e.target === dialogRef.current && !loading) onClose();
      }}
      onCancel={() => {
        if (!loading) onClose();
      }}
    >
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-icon-wrapper bg-indigo">
            <DownloadCloud size={24} />
          </div>
          <h3>Asynchronous Import via OpenLibrary API</h3>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onClose}
            disabled={loading}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-desc">
            Search for books on <strong>OpenLibrary</strong>. The task will be queued in the <strong>Redis / RQ Worker</strong> queue and executed in the background without blocking Django.
          </p>

          <form onSubmit={handleStartImport} className="import-form">
            <div className="form-group">
              <label htmlFor="import-query-input">
                Search Keywords <span className="req">*</span>
              </label>
              <input
                id="import-query-input"
                type="text"
                className="form-control"
                placeholder="e.g. Python, Science Fiction, Tolkien..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="import-limit-input">Number of books to import</label>
              <select
                id="import-limit-input"
                className="select-input"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                disabled={loading}
              >
                <option value={5}>5 books</option>
                <option value={10}>10 books</option>
                <option value={20}>20 books</option>
              </select>
            </div>

            {error && <p className="error-text mt-2">{error}</p>}

            {!jobStatus && (
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Launching...</span>
                    </>
                  ) : (
                    <>
                      <DownloadCloud size={16} />
                      <span>Start Import</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </form>

          {/* Job Status Live Feedback */}
          {jobStatus && (
            <div className="job-status-card">
              <div className="job-status-header">
                <span className="job-id-text">
                  Job ID: <code>{jobStatus.id.slice(0, 8)}...</code>
                </span>
                <span className={`status-badge status-${jobStatus.status}`}>
                  {jobStatus.status === "queued" && "Queued ⏳"}
                  {(jobStatus.status === "started" || jobStatus.status === "running") && "In Progress 🔄"}
                  {jobStatus.status === "finished" && "Finished ✅"}
                  {jobStatus.status === "failed" && "Failed ❌"}
                </span>
              </div>

              {loading && (
                <div className="job-progress-row">
                  <Loader2 size={18} className="animate-spin text-accent" />
                  <span>Asynchronous processing by RQ worker...</span>
                </div>
              )}

              {jobStatus.status === "finished" && jobStatus.result && (
                <div className="job-result-box">
                  <CheckCircle2 size={20} className="text-success" />
                  <div>
                    <h4>Import Successful!</h4>
                    <p>
                      <strong>{jobStatus.result.imported}</strong> new book(s) imported for query "{jobStatus.result.query}" (Skipped: {jobStatus.result.skipped}).
                    </p>
                  </div>
                </div>
              )}

              {jobStatus.status === "finished" && (
                <div className="modal-footer mt-4">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onClose}
                  >
                    Close & View Books
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
