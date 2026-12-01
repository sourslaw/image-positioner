import { clamp } from "../lib/uiUtils";

export function OverlayControls({
  overlayWidth,
  sliderMax,
  overlayOpacity,
  canResizeOverlay,
  canAdjustOpacity,
  hasOverlayFile,
  hasProcessedOverlay,
  hingeCoordinates,
  hingeLineEditEnabled,
  cropHingeHighlightEnabled,
  hasCroppedOverlayExport,
  isRemovingBackground,
  hasMaskEditorData,
  exportStatus,
  croppedExportSize,
  onResizeWidth,
  onOpacityChange,
  onOpenCropEditor,
  onResetCrop,
  onToggleHingeLineEdit,
  onCropHingeHighlightToggle,
  onRemoveBackground,
  onOpenMaskEditor,
  onExportJxl,
  onExportPng,
}) {
  return (
    <div className="resize-control">
      <label htmlFor="overlay-width">
        Overlay width ({Math.round(overlayWidth || 0)} px on screen)
      </label>
      <input
        id="overlay-width"
        type="range"
        min={40}
        max={sliderMax}
        step={1}
        value={overlayWidth || 40}
        onChange={onResizeWidth}
        disabled={!canResizeOverlay}
      />

      <label htmlFor="overlay-opacity">
        Overlay opacity ({Math.round(overlayOpacity * 100)}%)
      </label>
      <input
        id="overlay-opacity"
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(overlayOpacity * 100)}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          onOpacityChange(clamp(next / 100, 0, 1));
        }}
        disabled={!canAdjustOpacity}
      />

      <div className="crop-actions">
        <button type="button" onClick={onOpenCropEditor} disabled={!hasOverlayFile}>
          Crop / Rotate overlay
        </button>
        <button type="button" onClick={onResetCrop} disabled={!hasProcessedOverlay}>
          Reset crop
        </button>
      </div>
      <button
        type="button"
        onClick={onToggleHingeLineEdit}
        disabled={!hasProcessedOverlay}
      >
        {hingeLineEditEnabled ? "Done moving hinge line" : "Move hinge line"}
      </button>

      <label className="checkbox" htmlFor="hinge-highlight-toggle">
        <input
          id="hinge-highlight-toggle"
          type="checkbox"
          checked={cropHingeHighlightEnabled}
          onChange={onCropHingeHighlightToggle}
          disabled={!hasOverlayFile}
        />
        Highlight hinge line in crop editor
      </label>
      {hingeCoordinates && (
        <p className="export-info">
          Hinge endpoints (crop px): ({hingeCoordinates.x1}, {hingeCoordinates.y1}) → (
          {hingeCoordinates.x2}, {hingeCoordinates.y2})
        </p>
      )}

      <div className="export-actions">
        <button
          type="button"
          onClick={onRemoveBackground}
          disabled={!hasCroppedOverlayExport || isRemovingBackground}
        >
          {isRemovingBackground ? "Removing background..." : "Auto Remove Background"}
        </button>
        <button type="button" onClick={onOpenMaskEditor} disabled={!hasMaskEditorData}>
          Refine Keep/Remove
        </button>
        <button type="button" onClick={onExportJxl} disabled={!hasCroppedOverlayExport}>
          Export as JPEG XL
        </button>
        <button type="button" onClick={onExportPng} disabled={!hasCroppedOverlayExport}>
          Export as PNG
        </button>
      </div>
      {croppedExportSize && (
        <p className="export-info">
          Native export size: {croppedExportSize.width} × {croppedExportSize.height}
        </p>
      )}
      {exportStatus && <p className="export-info">{exportStatus}</p>}
    </div>
  );
}
