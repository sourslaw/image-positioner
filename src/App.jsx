import { useRef, useState } from "react";
import { TopControls } from "./components/TopControls";
import { OverlayControls } from "./components/OverlayControls";
import { CoordinatesPanel } from "./components/CoordinatesPanel";
import { CropModal } from "./components/CropModal";
import { MaskEditorModal } from "./components/MaskEditorModal";
import { PageNav } from "./components/PageNav";
import { useRevocableObjectUrl } from "./hooks/useRevocableObjectUrl";
import { useOverlayTransform } from "./hooks/useOverlayTransform";
import { useCropExport } from "./hooks/useCropExport";
import { PAGE_LABELS } from "./lib/pageLabels";
import { AboutPage } from "./pages/AboutPage";
import { NotesPage } from "./pages/NotesPage";
import { DemoPage } from "./pages/DemoPage";
import "cropperjs/dist/cropper.css";
import { clamp } from "./lib/uiUtils";

export default function App() {
  const cropperRef = useRef(null);
  const [clampInside, setClampInside] = useState(true);
  const [activePage, setActivePage] = useState("viewer");
  const [draggingHingeHandle, setDraggingHingeHandle] = useState(null);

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

  const handleExportHingeMetadata = () => {
    cropExport.exportHingeMetadata({
      baseNatural: overlayTransform.baseNatural,
      scaleX: overlayTransform.scaleX,
      scaleY: overlayTransform.scaleY,
    });
  };

  const updateHingeFromPointer = (event, handle) => {
    const overlayNode = overlayTransform.overlayNodeRef.current;
    if (!overlayNode) return;
    const bounds = overlayNode.getBoundingClientRect();
    const normalizedX = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    const normalizedY = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
    cropExport.updateHingeLine({
      ...cropExport.hingeLineNormalized,
      ...(handle === "start"
        ? { x1: normalizedX, y1: normalizedY }
        : { x2: normalizedX, y2: normalizedY }),
    });
  };

  const getOverlayTransform = () => {
    const baseTranslate = `translate(${overlayTransform.overlay.x}px, ${overlayTransform.overlay.y}px)`;
    if (
      !cropExport.hingePreviewEnabled ||
      !cropExport.hingeLineNormalized ||
      overlayTransform.overlay.width <= 0 ||
      overlayTransform.overlayHeight <= 0
    ) {
      return baseTranslate;
    }

    const { x1, y1, x2, y2 } = cropExport.hingeLineNormalized;
    const midpointX = ((x1 + x2) / 2) * overlayTransform.overlay.width;
    const midpointY = ((y1 + y2) / 2) * overlayTransform.overlayHeight;
    const hingeAxisAngleDeg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const flapAngle = cropExport.hingePreviewAngleDeg;

    return `${baseTranslate} translate(${midpointX}px, ${midpointY}px) rotate(${hingeAxisAngleDeg}deg) rotateX(${-flapAngle}deg) rotate(${-hingeAxisAngleDeg}deg) translate(${-midpointX}px, ${-midpointY}px)`;
  };

  const renderViewer = () => (
    <div className="viewer-page" onClick={() => overlayTransform.setSelected(false)}>
      <TopControls
        clampInside={clampInside}
        onClampInsideChange={setClampInside}
        onBaseFileChange={handleBaseFile}
        onOverlayFileChange={handleOverlayFile}
      />

      <div className="layout">
        <div className="workspace">
          {baseImage.url ? (
            <div
              className={`base-wrap ${cropExport.hingePreviewEnabled ? "hinge-preview-active" : ""}`}
            >
              <img
                ref={overlayTransform.baseImgRef}
                src={baseImage.url}
                alt="Base"
                draggable={false}
                onLoad={overlayTransform.updateBaseScale}
              />

              {activeOverlayUrl && overlayTransform.overlay.width > 0 && (
                <div
                  className={`overlay ${overlayTransform.selected ? "selected" : ""} ${cropExport.hingeLineEditEnabled ? "hinge-editing" : ""}`}
                  ref={overlayTransform.overlayNodeRef}
                  tabIndex={0}
                  role="button"
                  aria-label="Overlay image. Drag to move. Use arrow keys to nudge."
                  style={{
                    width: `${overlayTransform.overlay.width}px`,
                    opacity: overlayTransform.overlayOpacity,
                    transform: getOverlayTransform(),
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    overlayTransform.setSelected(true);
                    overlayTransform.overlayNodeRef.current?.focus();
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    if (cropExport.hingeLineEditEnabled) return;
                    overlayTransform.onPointerDown(event);
                  }}
                  onPointerMove={(event) => {
                    if (!cropExport.hingeLineEditEnabled) {
                      overlayTransform.onPointerMove(event);
                    }
                    if (draggingHingeHandle) {
                      updateHingeFromPointer(event, draggingHingeHandle);
                    }
                  }}
                  onPointerUp={(event) => {
                    if (!cropExport.hingeLineEditEnabled) {
                      overlayTransform.onPointerUp(event);
                    }
                    if (draggingHingeHandle) {
                      setDraggingHingeHandle(null);
                    }
                  }}
                  onPointerCancel={(event) => {
                    if (!cropExport.hingeLineEditEnabled) {
                      overlayTransform.onPointerUp(event);
                    }
                    if (draggingHingeHandle) {
                      setDraggingHingeHandle(null);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (cropExport.hingeLineEditEnabled) return;
                    overlayTransform.onOverlayKeyDown(event);
                  }}
                >
                  {(cropExport.cropHingeHighlightEnabled || cropExport.hingeLineEditEnabled) &&
                    cropExport.hingeLineNormalized && (
                    <svg
                      className="overlay-hinge-line-svg"
                      viewBox="0 0 1 1"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <line
                        className="overlay-hinge-line"
                        x1={cropExport.hingeLineNormalized.x1}
                        y1={cropExport.hingeLineNormalized.y1}
                        x2={cropExport.hingeLineNormalized.x2}
                        y2={cropExport.hingeLineNormalized.y2}
                      />
                      {cropExport.hingeLineEditEnabled && (
                        <>
                          <circle
                            className="overlay-hinge-handle"
                            cx={cropExport.hingeLineNormalized.x1}
                            cy={cropExport.hingeLineNormalized.y1}
                            r={0.03}
                            onPointerDown={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              setDraggingHingeHandle("start");
                              updateHingeFromPointer(event, "start");
                            }}
                          />
                          <circle
                            className="overlay-hinge-handle"
                            cx={cropExport.hingeLineNormalized.x2}
                            cy={cropExport.hingeLineNormalized.y2}
                            r={0.03}
                            onPointerDown={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              setDraggingHingeHandle("end");
                              updateHingeFromPointer(event, "end");
                            }}
                          />
                        </>
                      )}
                    </svg>
                  )}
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
            hingeCoordinates={cropExport.hingeCoordinates}
            hingeLineEditEnabled={cropExport.hingeLineEditEnabled}
            cropHingeHighlightEnabled={cropExport.cropHingeHighlightEnabled}
            hingePreviewEnabled={cropExport.hingePreviewEnabled}
            hingePreviewAngleDeg={cropExport.hingePreviewAngleDeg}
            hasCroppedOverlayExport={Boolean(cropExport.croppedOverlayExport)}
            isRemovingBackground={cropExport.isRemovingBackground}
            hasMaskEditorData={Boolean(
              cropExport.croppedOverlayExport && cropExport.originalCropImageData
            )}
            exportStatus={cropExport.exportStatus}
            croppedExportSize={cropExport.croppedExportSize}
            hingeMetadata={cropExport.hingeMetadata}
            onResizeWidth={overlayTransform.onResizeWidth}
            onOpacityChange={overlayTransform.setOverlayOpacity}
            onOpenCropEditor={cropExport.openCropEditor}
            onResetCrop={cropExport.clearProcessedOverlay}
            onToggleHingeLineEdit={cropExport.toggleHingeLineEdit}
            onCropHingeHighlightToggle={cropExport.onCropHingeHighlightToggle}
            onHingePreviewToggle={cropExport.onHingePreviewToggle}
            onHingePreviewAngleChange={cropExport.onHingePreviewAngleChange}
            onHingeMetadataFieldChange={cropExport.updateHingeMetadataField}
            onExportHingeMetadata={handleExportHingeMetadata}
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

  return (
    <div className="app">
      <h1>Image-Positioner</h1>
      <PageNav pages={PAGE_LABELS} activePage={activePage} onPageChange={setActivePage} />

      <div className="page-content">
        {activePage === "viewer" && renderViewer()}
        {activePage === "about" && <AboutPage />}
        {activePage === "notes" && <NotesPage />}
        {activePage === "demo" && <DemoPage />}
      </div>
    </div>
  );
}
