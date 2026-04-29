import { useRef, useState } from "react";
import axios from "axios";

const API_BASE = "/api";

function Sidebar({ documents, onUploadSuccess, onDeleteDocument, showToast }) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  async function uploadFile(file) {
    const isSupported =
      file.name.toLowerCase().endsWith(".pdf") ||
      file.name.toLowerCase().endsWith(".docx");

    if (!isSupported) {
      showToast("error", "Only PDF and DOCX files are supported.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setIsUploading(true);
      setUploadProgress(10);

      // Simulate progress since we can't get real progress from chunking/embedding
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 85) return prev;
          return prev + Math.random() * 8;
        });
      }, 500);

      const response = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 180000,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const data = response.data;
      onUploadSuccess({
        filename: data.filename,
        chunks: data.chunksStored || 0,
        pages: data.pages || 0,
      });
      showToast(
        "success",
        `${data.filename} uploaded — ${data.chunksStored} chunks indexed.`
      );

      // Reset after brief delay to show 100%
      setTimeout(() => {
        setUploadProgress(0);
        setIsUploading(false);
      }, 600);
    } catch (error) {
      setUploadProgress(0);
      setIsUploading(false);
      const msg =
        error.response?.data?.error ||
        error.message ||
        "Upload failed.";
      showToast("error", msg);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragActive(true);
  }

  function handleDragLeave() {
    setIsDragActive(false);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = "";
  }

  return (
    <aside
      id="sidebar"
      className="flex flex-col overflow-hidden"
      style={{
        width: 240,
        minWidth: 240,
        background: "#13131a",
        borderRight: "0.5px solid #2a2a35",
      }}
    >
      {/* Upload section */}
      <div className="p-4">
        <label
          className="mb-3 block font-medium tracking-widest"
          style={{ fontSize: 10, color: "#888", textTransform: "uppercase" }}
        >
          Upload Documents
        </label>

        {/* Drop zone */}
        <div
          className={`upload-zone flex flex-col items-center justify-center p-5 text-center ${
            isDragActive ? "drag-active" : ""
          }`}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          {/* Upload icon */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#d97706"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ marginBottom: 8 }}
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>

          <span style={{ fontSize: 12, color: "#ccc" }}>
            <span style={{ color: "#d97706" }}>Click to upload</span> or drag &amp; drop
          </span>
          <span style={{ fontSize: 11, color: "#888", marginTop: 4 }}>
            PDF, DOCX supported
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx"
          onChange={handleFileChange}
        />

        {/* Progress bar */}
        {isUploading && (
          <div
            className="mt-3 overflow-hidden rounded-full"
            style={{ height: 4, background: "#2a2a35" }}
          >
            <div
              className="progress-bar progress-bar-striped"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Divider */}
      <div style={{ height: "0.5px", background: "#2a2a35" }} />

      {/* Indexed documents section */}
      <div className="flex flex-1 flex-col overflow-hidden p-4">
        <label
          className="mb-3 block font-medium tracking-widest"
          style={{ fontSize: 10, color: "#888", textTransform: "uppercase" }}
        >
          Indexed Documents
        </label>

        <div className="flex-1 overflow-y-auto">
          {documents.length === 0 ? (
            <p style={{ fontSize: 12, color: "#888" }}>
              No documents uploaded yet.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {documents.map((doc, i) => (
                <DocumentItem
                  key={`${doc.filename}-${i}`}
                  doc={doc}
                  onDelete={onDeleteDocument}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}

function DocumentItem({ doc, onDelete }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const filename =
    typeof doc === "string" ? doc : doc.filename || "Unknown";
  const chunks = typeof doc === "object" ? doc.chunks ?? doc.chunksStored : null;
  const pages = typeof doc === "object" ? doc.pages : null;
  const isPdf = filename.toLowerCase().endsWith(".pdf");

  async function handleDelete(e) {
    e.stopPropagation();
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onDelete(filename);
    } catch {
      setIsDeleting(false);
    }
  }

  return (
    <li
      className="group flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors"
      style={{ cursor: "default", opacity: isDeleting ? 0.4 : 1, transition: "opacity 0.3s" }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.background = "rgba(217,119,6,0.05)")
      }
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {/* PDF / Doc icon */}
      <div className="mt-0.5 flex-shrink-0">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#d97706"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          {isPdf && <line x1="16" y1="13" x2="8" y2="13" />}
          {isPdf && <line x1="16" y1="17" x2="8" y2="17" />}
        </svg>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className="truncate font-medium"
          style={{ fontSize: 12, color: "#f5f5f5", maxWidth: "100%" }}
          title={filename}
        >
          {filename}
        </p>

        {(chunks !== null || pages !== null) && (
          <p style={{ fontSize: 11, color: "#888", marginTop: 2 }}>
            {chunks !== null && `${chunks} chunks`}
            {chunks !== null && pages !== null && " · "}
            {pages !== null && `${pages} pages`}
          </p>
        )}

        {/* Indexed badge */}
        <span
          className="mt-1 inline-block rounded-full px-1.5 py-0.5 font-medium"
          style={{
            fontSize: 9,
            color: "#22c55e",
            background: "rgba(34,197,94,0.1)",
            border: "0.5px solid rgba(34,197,94,0.25)",
          }}
        >
          indexed
        </span>
      </div>

      {/* Delete button — visible on hover */}
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        title={`Delete ${filename}`}
        className="mt-0.5 flex-shrink-0 rounded p-1 transition-colors"
        style={{
          opacity: 0,
          background: "transparent",
          border: "none",
          cursor: isDeleting ? "not-allowed" : "pointer",
          transition: "opacity 0.15s, background 0.15s",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(239,68,68,0.15)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "transparent";
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#ef4444"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </button>
    </li>
  );
}

export default Sidebar;
