function Topbar({ docCount }) {
  return (
    <header
      id="topbar"
      className="flex items-center justify-between px-4"
      style={{
        height: 52,
        minHeight: 52,
        background: "#13131a",
        borderBottom: "0.5px solid #2a2a35",
      }}
    >
      {/* Left: Logo + Title */}
      <div className="flex items-center gap-3">
        {/* Amber square logo with layers SVG */}
        <div
          className="flex items-center justify-center rounded-lg"
          style={{
            width: 34,
            height: 34,
            background: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
        </div>

        <div className="flex flex-col">
          <span
            className="font-semibold leading-tight"
            style={{ fontSize: 15, color: "#f5f5f5" }}
          >
            InfraIQ
          </span>
          <span style={{ fontSize: 11, color: "#888" }}>
            Industrial Knowledge Assistant
          </span>
        </div>
      </div>

      {/* Right: Doc count badge */}
      <div
        className="flex items-center rounded-full px-3 py-1"
        style={{
          background: "rgba(217,119,6,0.12)",
          border: "0.5px solid rgba(217,119,6,0.3)",
        }}
      >
        <span
          className="font-medium"
          style={{ fontSize: 12, color: "#d97706" }}
        >
          {docCount} {docCount === 1 ? "doc" : "docs"} indexed
        </span>
      </div>
    </header>
  );
}

export default Topbar;
