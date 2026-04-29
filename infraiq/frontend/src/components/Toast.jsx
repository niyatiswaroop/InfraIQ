import { useEffect, useState } from "react";

function Toast({ toast, onDismiss }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLeaving(true);
    }, 2600);
    const removeTimer = setTimeout(() => {
      onDismiss(toast.id);
    }, 3000);
    return () => {
      clearTimeout(timer);
      clearTimeout(removeTimer);
    };
  }, [toast.id, onDismiss]);

  const isError = toast.type === "error";

  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-4 py-2.5 shadow-xl ${
        leaving ? "animate-toast-out" : "animate-toast-in"
      }`}
      style={{
        background: isError ? "#7f1d1d" : "#14532d",
        border: `0.5px solid ${isError ? "#991b1b" : "#166534"}`,
        minWidth: 260,
        maxWidth: 380,
      }}
    >
      {/* Icon */}
      <span style={{ fontSize: 14 }}>
        {isError ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#86efac" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        )}
      </span>
      <span
        className="text-sm"
        style={{ color: isError ? "#fecaca" : "#bbf7d0" }}
      >
        {toast.message}
      </span>
    </div>
  );
}

export default Toast;
