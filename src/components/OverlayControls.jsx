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
  hingePreviewEnabled,
  hingePreviewAngleDeg,
  hasCroppedOverlayExport,
  isRemovingBackground,
  hasMaskEditorData,
  exportStatus,
  croppedExportSize,
  hingeMetadata,
  onResizeWidth,
  onOpacityChange,
  onOpenCropEditor,
  onResetCrop,
  onToggleHingeLineEdit,
  onCropHingeHighlightToggle,
  onHingePreviewToggle,
  onHingePreviewAngleChange,
  onHingeMetadataFieldChange,
  onExportHingeMetadata,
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
      <label className="checkbox" htmlFor="hinge-preview-toggle">
        <input
          id="hinge-preview-toggle"
          type="checkbox"
          checked={hingePreviewEnabled}
          onChange={onHingePreviewToggle}
          disabled={!hasProcessedOverlay}
        />
        Preview hinge movement
      </label>
      {hingePreviewEnabled && (
        <>
          <label htmlFor="hinge-preview-angle">
            Hinge preview angle ({Math.round(hingePreviewAngleDeg)}°)
          </label>
          <input
            id="hinge-preview-angle"
            type="range"
            min={0}
            max={180}
            step={1}
            value={hingePreviewAngleDeg}
            onChange={onHingePreviewAngleChange}
            disabled={!hasProcessedOverlay}
          />
        </>
      )}
      {hingeCoordinates && (
        <p className="export-info">
          Hinge endpoints (crop px): ({hingeCoordinates.x1}, {hingeCoordinates.y1}) → (
          {hingeCoordinates.x2}, {hingeCoordinates.y2})
        </p>
      )}

      <details className="hinge-metadata">
        <summary>Hinge metadata</summary>
        <div className="hinge-metadata-grid">
          <label htmlFor="closed-angle">
            Closed angle (deg)
            <input
              id="closed-angle"
              type="number"
              value={hingeMetadata.closedAngleDeg}
              onChange={(event) => onHingeMetadataFieldChange("closedAngleDeg", event.target.value)}
            />
          </label>
          <label htmlFor="min-angle">
            Min angle (deg)
            <input
              id="min-angle"
              type="number"
              value={hingeMetadata.minAngleDeg}
              onChange={(event) => onHingeMetadataFieldChange("minAngleDeg", event.target.value)}
            />
          </label>
          <label htmlFor="max-angle">
            Max angle (deg)
            <input
              id="max-angle"
              type="number"
              value={hingeMetadata.maxAngleDeg}
              onChange={(event) => onHingeMetadataFieldChange("maxAngleDeg", event.target.value)}
            />
          </label>
          <label htmlFor="pivot-x">
            Pivot x (optional)
            <input
              id="pivot-x"
              type="number"
              value={hingeMetadata.pivotX}
              onChange={(event) => onHingeMetadataFieldChange("pivotX", event.target.value)}
            />
          </label>
          <label htmlFor="pivot-y">
            Pivot y (optional)
            <input
              id="pivot-y"
              type="number"
              value={hingeMetadata.pivotY}
              onChange={(event) => onHingeMetadataFieldChange("pivotY", event.target.value)}
            />
          </label>
          <label htmlFor="confidence">
            Confidence (0-1)
            <input
              id="confidence"
              type="number"
              min={0}
              max={1}
              step={0.01}
              value={hingeMetadata.confidence}
              onChange={(event) => onHingeMetadataFieldChange("confidence", event.target.value)}
            />
          </label>
          <label htmlFor="source-type">
            Source type
            <select
              id="source-type"
              value={hingeMetadata.sourceType}
              onChange={(event) => onHingeMetadataFieldChange("sourceType", event.target.value)}
            >
              <option value="manual">Manual</option>
              <option value="auto">Auto</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </label>
          <label className="checkbox" htmlFor="clockwise-positive">
            <input
              id="clockwise-positive"
              type="checkbox"
              checked={hingeMetadata.clockwisePositive}
              onChange={(event) =>
                onHingeMetadataFieldChange("clockwisePositive", event.target.checked)
              }
            />
            Clockwise positive
          </label>
        </div>
        <button type="button" onClick={onExportHingeMetadata} disabled={!hingeCoordinates}>
          Export hinge metadata JSON
        </button>
      </details>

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
