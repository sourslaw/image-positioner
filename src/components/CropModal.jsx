import { Cropper } from "react-cropper";

export function CropModal({
  overlayUrl,
  cropRotationDeg,
  cropperRef,
  onClose,
  onCropRotationChange,
  onApplyCrop,
}) {
  if (!overlayUrl) return null;

  return (
    <div className="crop-modal-backdrop" onClick={onClose}>
      <div className="crop-modal" onClick={(event) => event.stopPropagation()}>
        <h2>Crop and rotate overlay</h2>
        <div className="cropper-wrap">
          <Cropper
            src={overlayUrl}
            style={{ height: "100%", width: "100%" }}
            initialAspectRatio={1}
            guides
            viewMode={1}
            background={false}
            responsive
            autoCropArea={0.9}
            checkOrientation={false}
            ref={cropperRef}
          />
        </div>
        <label htmlFor="crop-rotation">Rotation ({cropRotationDeg.toFixed(1)}°)</label>
        <input
          id="crop-rotation"
          type="range"
          min={-180}
          max={180}
          step={0.1}
          value={cropRotationDeg}
          onChange={onCropRotationChange}
        />
        <div className="crop-modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={onApplyCrop}>
            Apply crop
          </button>
        </div>
      </div>
    </div>
  );
}
