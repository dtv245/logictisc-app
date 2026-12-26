interface MapZoomControlsProps {
  /** Bản đồ nhỏ: nút căn giữa chỉ còn biểu tượng. */
  compact?: boolean;
  handleRecenter: () => void;
  handleZoomIn: () => void;
  handleZoomOut: () => void;
  recenterLabel: string;
  zoomInLabel: string;
  zoomOutLabel: string;
}

/** Nút căn giữa và phóng to/thu nhỏ. */
export const MapZoomControls = ({
  compact = false,
  handleRecenter,
  handleZoomIn,
  handleZoomOut,
  recenterLabel,
  zoomInLabel,
  zoomOutLabel,
}: MapZoomControlsProps) => (
  <div
    className="tms-mapbox-controls"
    style={{
      position: "absolute",
      top: 12,
      right: 12,
      zIndex: 10,
      display: "flex",
      flexDirection: "column",
      gap: 8,
    }}
  >
    <button
      type="button"
      onClick={handleRecenter}
      data-testid="mapbox-recenter-btn"
      aria-label={recenterLabel}
      style={{
        minHeight: 40,
        padding: "0 12px",
        borderRadius: 8,
        border: "1px solid #cbd5e1",
        background: "#ffffff",
        color: "#0f172a",
        fontWeight: 600,
        fontSize: 13,
        cursor: "pointer",
        boxShadow: "0 2px 6px rgba(15,23,42,0.12)",
      }}
    >
      ⌖{compact ? null : ` ${recenterLabel}`}
    </button>

    <div
      style={{
        display: "flex",
        flexDirection: "column",
        borderRadius: 8,
        overflow: "hidden",
        border: "1px solid #cbd5e1",
        background: "#ffffff",
        boxShadow: "0 2px 6px rgba(15,23,42,0.12)",
      }}
    >
      <button
        type="button"
        onClick={handleZoomIn}
        data-testid="mapbox-zoom-in-btn"
        aria-label={zoomInLabel}
        title={zoomInLabel}
        style={{
          minWidth: 40,
          minHeight: 40,
          border: "none",
          borderBottom: "1px solid #e2e8f0",
          background: "#ffffff",
          color: "#0f172a",
          fontSize: 18,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        +
      </button>
      <button
        type="button"
        onClick={handleZoomOut}
        data-testid="mapbox-zoom-out-btn"
        aria-label={zoomOutLabel}
        title={zoomOutLabel}
        style={{
          minWidth: 40,
          minHeight: 40,
          border: "none",
          background: "#ffffff",
          color: "#0f172a",
          fontSize: 18,
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        −
      </button>
    </div>
  </div>
);
