import { useRef, useState } from "react";
import { TopControls } from "./components/TopControls";
import { OverlayControls } from "./components/OverlayControls";
import { CoordinatesPanel } from "./components/CoordinatesPanel";
import { CropModal } from "./components/CropModal";
import { MaskEditorModal } from "./components/MaskEditorModal";
import { useRevocableObjectUrl } from "./hooks/useRevocableObjectUrl";
import { useOverlayTransform } from "./hooks/useOverlayTransform";
import { useCropExport } from "./hooks/useCropExport";
import "cropperjs/dist/cropper.css";

export default function App() {
  const cropperRef = useRef(null);
  const [clampInside, setClampInside] = useState(true);

  const baseImage = useRevocableObjectUrl();
  const overlayImage = useRevocableObjectUrl();
  const processedOverlayImage = useRevocableObjectUrl();
  const activeOverlayUrl = processedOverlayImage.url || overlayImage.url;

  const overlayTransform = useOverlayTransform({
    baseImageUrl: baseImage.url,
    activeOverlayUrl,
    clampInside,
  });

  const cropExport = useCropExport({
    cropperRef,
    processedOverlayImage,
    applyCroppedDimensions: overlayTransform.applyCroppedDimensions,
  });

  const handleBaseFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    baseImage.setFromFile(file);
    overlayTransform.resetBaseMetrics();
  };

  const handleOverlayFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    overlayImage.setFromFile(file);
    cropExport.clearProcessedOverlay();
    cropExport.closeCropEditor();
    overlayTransform.resetOverlayState();
  };

  return (
    <div className="app" onClick={() => overlayTransform.setSelected(false)}>
      <h1>Image-Positioner</h1>

      <TopControls
        clampInside={clampInside}
        onClampInsideChange={setClampInside}
        onBaseFileChange={handleBaseFile}
        onOverlayFileChange={handleOverlayFile}
      />

      <div className="layout">
        <div className="workspace">
          {baseImage.url ? (
            <div className="base-wrap">
              <img
                ref={overlayTransform.baseImgRef}
                src={baseImage.url}
                alt="Base"
                draggable={false}
                onLoad={overlayTransform.updateBaseScale}
              />

              {activeOverlayUrl && overlayTransform.overlay.width > 0 && (
                <div
                  className={`overlay ${overlayTransform.selected ? "selected" : ""}`}
                  ref={overlayTransform.overlayNodeRef}
                  tabIndex={0}
                  role="button"
                  aria-label="Overlay image. Drag to move. Use arrow keys to nudge."
                  style={{
                    width: `${overlayTransform.overlay.width}px`,
                    opacity: overlayTransform.overlayOpacity,
                    transform: `translate(${overlayTransform.overlay.x}px, ${overlayTransform.overlay.y}px)`,
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    overlayTransform.setSelected(true);
                    overlayTransform.overlayNodeRef.current?.focus();
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    overlayTransform.onPointerDown(event);
                  }}
                  onPointerMove={overlayTransform.onPointerMove}
                  onPointerUp={overlayTransform.onPointerUp}
                  onPointerCancel={overlayTransform.onPointerUp}
                  onKeyDown={overlayTransform.onOverlayKeyDown}
                >
                  <img src={activeOverlayUrl} alt="Overlay" draggable={false} />
                </div>
              )}
            </div>
          ) : (
            <div className="placeholder">Upload a base image to start.</div>
          )}

          <OverlayControls
            overlayWidth={overlayTransform.overlay.width}
            sliderMax={overlayTransform.sliderMax}
            overlayOpacity={overlayTransform.overlayOpacity}
            canResizeOverlay={Boolean(
              activeOverlayUrl && baseImage.url && overlayTransform.overlayNatural.width
            )}
            canAdjustOpacity={Boolean(activeOverlayUrl)}
            hasOverlayFile={Boolean(overlayImage.url)}
            hasProcessedOverlay={Boolean(processedOverlayImage.url)}
            hasCroppedOverlayExport={Boolean(cropExport.croppedOverlayExport)}
            isRemovingBackground={cropExport.isRemovingBackground}
            hasMaskEditorData={Boolean(
              cropExport.croppedOverlayExport && cropExport.originalCropImageData
            )}
            exportStatus={cropExport.exportStatus}
            croppedExportSize={cropExport.croppedExportSize}
            onResizeWidth={overlayTransform.onResizeWidth}
            onOpacityChange={overlayTransform.setOverlayOpacity}
            onOpenCropEditor={cropExport.openCropEditor}
            onResetCrop={cropExport.clearProcessedOverlay}
            onRemoveBackground={cropExport.removeBackgroundFromCrop}
            onOpenMaskEditor={cropExport.openMaskEditor}
            onExportJxl={cropExport.exportOverlayJxl}
            onExportPng={cropExport.exportOverlayPng}
          />
        </div>

        <CoordinatesPanel
          coords={overlayTransform.coords}
          baseNatural={overlayTransform.baseNatural}
          scaleX={overlayTransform.scaleX}
          scaleY={overlayTransform.scaleY}
          copied={overlayTransform.copied}
          onCopyJson={overlayTransform.copyJson}
        />
      </div>

      {cropExport.cropEditorOpen && overlayImage.url && (
        <CropModal
          overlayUrl={overlayImage.url}
          cropRotationDeg={cropExport.cropRotationDeg}
          cropperRef={cropperRef}
          onClose={cropExport.closeCropEditor}
          onCropRotationChange={cropExport.onCropRotationChange}
          onApplyCrop={cropExport.applyCrop}
        />
      )}

      {cropExport.maskEditorOpen &&
        cropExport.croppedOverlayExport &&
        cropExport.originalCropImageData && (
          <MaskEditorModal
            originalImageData={cropExport.originalCropImageData}
            currentImageData={cropExport.croppedOverlayExport.imageData}
            onApply={cropExport.applyMaskEdits}
            onClose={cropExport.closeMaskEditor}
          />
        )}
    </div>
  );
}
