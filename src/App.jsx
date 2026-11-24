import { useEffect, useMemo, useRef, useState } from "react";
import { Cropper } from "react-cropper";
import "cropperjs/dist/cropper.css";

function clamp(value, min, max) {
  if (Number.isNaN(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export default function App() {
  const baseImgRef = useRef(null);
  const overlayNodeRef = useRef(null);
  const cropperRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const [baseUrl, setBaseUrl] = useState("");
  const [overlayUrl, setOverlayUrl] = useState("");
  const [processedOverlayUrl, setProcessedOverlayUrl] = useState("");
  const [baseNatural, setBaseNatural] = useState({ width: 0, height: 0 });
  const [baseRender, setBaseRender] = useState({ width: 0, height: 0 });
  const [overlayNatural, setOverlayNatural] = useState({ width: 0, height: 0 });
  const [overlay, setOverlay] = useState({ x: 0, y: 0, width: 0 });
  const [overlayOpacity, setOverlayOpacity] = useState(0.7);
  const [clampInside, setClampInside] = useState(true);
  const [selected, setSelected] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cropEditorOpen, setCropEditorOpen] = useState(false);
  const [cropRotationDeg, setCropRotationDeg] = useState(0);
  const activeOverlayUrl = processedOverlayUrl || overlayUrl;

  const overlayAspect =
    overlayNatural.width > 0 && overlayNatural.height > 0
      ? overlayNatural.width / overlayNatural.height
      : 1;

  const overlayHeight = overlay.width > 0 ? overlay.width / overlayAspect : 0;
  const scaleX =
    baseRender.width > 0 ? baseNatural.width / baseRender.width : 1;
  const scaleY =
    baseRender.height > 0 ? baseNatural.height / baseRender.height : 1;

  const clampPosition = (x, y, width, height) => {
    if (!clampInside || baseRender.width <= 0 || baseRender.height <= 0) {
      return { x, y };
    }
    return {
      x: clamp(x, 0, Math.max(0, baseRender.width - width)),
      y: clamp(y, 0, Math.max(0, baseRender.height - height)),
    };
  };

  const updateBaseScale = () => {
    const img = baseImgRef.current;
    if (!img || img.naturalWidth === 0 || img.naturalHeight === 0) return;
    const nextRender = { width: img.clientWidth, height: img.clientHeight };
    if (nextRender.width === 0 || nextRender.height === 0) return;
    setBaseNatural({ width: img.naturalWidth, height: img.naturalHeight });
    setBaseRender(nextRender);
  };

  const setObjectUrl = (file, setter) => {
    const nextUrl = URL.createObjectURL(file);
    setter((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  };

  useEffect(() => {
    return () => {
      if (baseUrl) URL.revokeObjectURL(baseUrl);
    };
  }, [baseUrl]);

  useEffect(() => {
    return () => {
      if (overlayUrl) URL.revokeObjectURL(overlayUrl);
    };
  }, [overlayUrl]);

  useEffect(() => {
    return () => {
      if (processedOverlayUrl) URL.revokeObjectURL(processedOverlayUrl);
    };
  }, [processedOverlayUrl]);

  useEffect(() => {
    const img = baseImgRef.current;
    if (!img) return;
    updateBaseScale();
    const resizeObserver = new ResizeObserver(() => {
      updateBaseScale();
    });
    resizeObserver.observe(img);
    return () => resizeObserver.disconnect();
  }, [baseUrl]);

  useEffect(() => {
    if (!activeOverlayUrl) {
      setOverlayNatural({ width: 0, height: 0 });
      return;
    }
    const img = new Image();
    img.onload = () => {
      setOverlayNatural({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      setOverlayNatural({ width: 0, height: 0 });
    };
    img.src = activeOverlayUrl;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [activeOverlayUrl]);

  useEffect(() => {
    if (!overlayNatural.width || !overlayNatural.height || overlay.width > 0) return;
    if (baseRender.width > 0) {
      const defaultWidth = Math.min(
        Math.max(40, baseRender.width * 0.25),
        baseRender.width
      );
      setOverlay({ x: 0, y: 0, width: defaultWidth });
      return;
    }
    setOverlay({ x: 0, y: 0, width: Math.max(40, overlayNatural.width * 0.2) });
  }, [overlay.width, overlayNatural.width, overlayNatural.height, baseRender.width]);

  useEffect(() => {
    if (
      !clampInside ||
      overlay.width <= 0 ||
      baseRender.width <= 0 ||
      baseRender.height <= 0
    ) {
      return;
    }
    const maxWidthFromHeight = baseRender.height * overlayAspect;
    const maxAllowedWidth = Math.max(
      1,
      Math.min(baseRender.width, maxWidthFromHeight)
    );
    if (overlay.width > maxAllowedWidth) {
      const nextHeight = maxAllowedWidth / overlayAspect;
      const constrained = clampPosition(
        overlay.x,
        overlay.y,
        maxAllowedWidth,
        nextHeight
      );
      setOverlay({ x: constrained.x, y: constrained.y, width: maxAllowedWidth });
    }
  }, [
    clampInside,
    overlay.width,
    overlay.x,
    overlay.y,
    baseRender.width,
    baseRender.height,
    overlayAspect,
  ]);

  useEffect(() => {
    if (!overlay.width) return;
    const constrained = clampPosition(
      overlay.x,
      overlay.y,
      overlay.width,
      overlayHeight
    );
    if (constrained.x !== overlay.x || constrained.y !== overlay.y) {
      setOverlay((prev) => ({ ...prev, ...constrained }));
    }
  }, [
    clampInside,
    baseRender.width,
    baseRender.height,
    overlayHeight,
    overlay.x,
    overlay.y,
    overlay.width,
  ]);

  const coords = useMemo(() => {
    const x1 = Math.round(overlay.x * scaleX);
    const y1 = Math.round(overlay.y * scaleY);
    const x2 = Math.round((overlay.x + overlay.width) * scaleX);
    const y2 = Math.round((overlay.y + overlayHeight) * scaleY);
    const width = Math.round(overlay.width * scaleX);
    const height = Math.round(overlayHeight * scaleY);
    return { x1, y1, x2, y2, width, height };
  }, [overlay.x, overlay.y, overlay.width, overlayHeight, scaleX, scaleY]);

  const handleBaseFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setObjectUrl(file, setBaseUrl);
    setBaseNatural({ width: 0, height: 0 });
    setBaseRender({ width: 0, height: 0 });
  };

  const handleOverlayFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setObjectUrl(file, setOverlayUrl);
    setProcessedOverlayUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setCropEditorOpen(false);
    setCropRotationDeg(0);
    setOverlayNatural({ width: 0, height: 0 });
    setOverlay({ x: 0, y: 0, width: 0 });
    setSelected(false);
  };

  const onPointerDown = (event) => {
    if (!activeOverlayUrl) return;
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: overlay.x,
      originY: overlay.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelected(true);
    overlayNodeRef.current?.focus();
  };

  const onPointerMove = (event) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const nextX = drag.originX + dx;
    const nextY = drag.originY + dy;
    const constrained = clampPosition(nextX, nextY, overlay.width, overlayHeight);
    setOverlay((prev) => ({ ...prev, x: constrained.x, y: constrained.y }));
  };

  const onPointerUp = (event) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== event.pointerId) return;
    dragStateRef.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onResizeWidth = (event) => {
    const nextWidth = Number(event.target.value);
    if (!Number.isFinite(nextWidth) || nextWidth <= 0) return;
    const nextHeight = nextWidth / overlayAspect;
    const constrainedPos = clampPosition(overlay.x, overlay.y, nextWidth, nextHeight);
    setOverlay({ x: constrainedPos.x, y: constrainedPos.y, width: nextWidth });
  };

  const onOverlayKeyDown = (event) => {
    if (!selected) return;
    const map = {
      ArrowLeft: { nx: -1, ny: 0 },
      ArrowRight: { nx: 1, ny: 0 },
      ArrowUp: { nx: 0, ny: -1 },
      ArrowDown: { nx: 0, ny: 1 },
    };
    if (!map[event.key]) return;
    event.preventDefault();
    const nativeStep = event.shiftKey ? 10 : 1;
    const move = map[event.key];
    const dx = (move.nx * nativeStep) / scaleX;
    const dy = (move.ny * nativeStep) / scaleY;
    const nextX = overlay.x + dx;
    const nextY = overlay.y + dy;
    const constrained = clampPosition(nextX, nextY, overlay.width, overlayHeight);
    setOverlay((prev) => ({ ...prev, x: constrained.x, y: constrained.y }));
  };

  const copyJson = async () => {
    const payload = {
      top: coords.y1,
      bottom: coords.y2,
      left: coords.x1,
      right: coords.x2,
      width: coords.width,
      height: coords.height,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (error) {
      console.error("Failed to copy overlay JSON:", error);
      setCopied(false);
      window.alert("Clipboard copy failed. Your browser may block clipboard access.");
    }
  };

  const onCropRotationChange = (event) => {
    const nextRotation = clamp(Number(event.target.value), -180, 180);
    if (!Number.isFinite(nextRotation)) return;
    setCropRotationDeg(nextRotation);
    cropperRef.current?.cropper.rotateTo(nextRotation);
  };

  const applyCrop = () => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    const cropData = cropper.getData(true);
    const outputWidth = Math.max(1, Math.round(cropData.width || 0));
    const outputHeight = Math.max(1, Math.round(cropData.height || 0));
    const canvas = cropper.getCroppedCanvas({
      width: outputWidth,
      height: outputHeight,
      imageSmoothingEnabled: false,
    });
    if (!canvas) {
      window.alert("Failed to create cropped image.");
      return;
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        window.alert("Failed to generate cropped image.");
        return;
      }
      const nextUrl = URL.createObjectURL(blob);
      setProcessedOverlayUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      const nextAspect = canvas.width > 0 && canvas.height > 0
        ? canvas.width / canvas.height
        : 1;
      const nativeScreenWidth =
        baseRender.width > 0 && baseNatural.width > 0
          ? canvas.width / (baseNatural.width / baseRender.width)
          : canvas.width;
      const maxWidthFromHeight =
        baseRender.height > 0 ? baseRender.height * nextAspect : Infinity;
      const maxWidthFromBase =
        baseRender.width > 0 ? baseRender.width : Infinity;
      const maxAllowedWidth = clampInside
        ? Math.max(1, Math.min(maxWidthFromBase, maxWidthFromHeight))
        : Infinity;
      const nextWidth = clamp(nativeScreenWidth, 1, maxAllowedWidth);
      const nextHeight = nextWidth / nextAspect;
      setOverlay((prev) => {
        const constrained = clampPosition(prev.x, prev.y, nextWidth, nextHeight);
        return { ...prev, x: constrained.x, y: constrained.y, width: nextWidth };
      });
      setCropEditorOpen(false);
    }, "image/png");
  };

  const sliderMax = (() => {
    if (baseRender.width <= 0) return Math.max(800, Math.ceil(overlay.width || 40));
    const widthByHeight =
      baseRender.height > 0 ? baseRender.height * overlayAspect : baseRender.width;
    const constrainedMax = clampInside
      ? Math.min(baseRender.width, widthByHeight)
      : baseRender.width * 2;
    return Math.max(40, Math.ceil(constrainedMax), Math.ceil(overlay.width || 40));
  })();

  return (
    <div className="app" onClick={() => setSelected(false)}>
      <h1>Image-Positioner</h1>

      <div className="controls">
        <label>
          Base Image
          <input type="file" accept="image/*" onChange={handleBaseFile} />
        </label>

        <label>
          Overlay Image
          <input type="file" accept="image/*" onChange={handleOverlayFile} />
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={clampInside}
            onChange={(e) => setClampInside(e.target.checked)}
          />
          Clamp inside base image
        </label>
      </div>

      <div className="layout">
        <div className="workspace">
          {baseUrl ? (
            <div className="base-wrap">
              <img
                ref={baseImgRef}
                src={baseUrl}
                alt="Base"
                draggable={false}
                onLoad={updateBaseScale}
              />

              {activeOverlayUrl && overlay.width > 0 && (
                <div
                  className={`overlay ${selected ? "selected" : ""}`}
                  ref={overlayNodeRef}
                  tabIndex={0}
                  role="button"
                  aria-label="Overlay image. Drag to move. Use arrow keys to nudge."
                  style={{
                    width: `${overlay.width}px`,
                    opacity: overlayOpacity,
                    transform: `translate(${overlay.x}px, ${overlay.y}px)`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected(true);
                    overlayNodeRef.current?.focus();
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onPointerDown(e);
                  }}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  onKeyDown={onOverlayKeyDown}
                >
                  <img src={activeOverlayUrl} alt="Overlay" draggable={false} />
                </div>
              )}
            </div>
          ) : (
            <div className="placeholder">Upload a base image to start.</div>
          )}

          <div className="resize-control">
            <label htmlFor="overlay-width">
              Overlay width ({Math.round(overlay.width || 0)} px on screen)
            </label>
            <input
              id="overlay-width"
              type="range"
              min={40}
              max={sliderMax}
              step={1}
              value={overlay.width || 40}
              onChange={onResizeWidth}
              disabled={!activeOverlayUrl || !baseUrl || overlayNatural.width === 0}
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
                setOverlayOpacity(clamp(next / 100, 0, 1));
              }}
              disabled={!activeOverlayUrl}
            />

            <div className="crop-actions">
              <button
                type="button"
                onClick={() => {
                  setCropEditorOpen(true);
                  setCropRotationDeg(0);
                }}
                disabled={!overlayUrl}
              >
                Crop / Rotate overlay
              </button>
              <button
                type="button"
                onClick={() =>
                  setProcessedOverlayUrl((prev) => {
                    if (prev) URL.revokeObjectURL(prev);
                    return "";
                  })
                }
                disabled={!processedOverlayUrl}
              >
                Reset crop
              </button>
            </div>
          </div>
        </div>

        <aside className="panel">
          <h2>Coordinates (native base pixels)</h2>
          <dl>
            <div>
              <dt>Left (x1)</dt>
              <dd>{coords.x1}</dd>
            </div>
            <div>
              <dt>Top (y1)</dt>
              <dd>{coords.y1}</dd>
            </div>
            <div>
              <dt>Right (x2)</dt>
              <dd>{coords.x2}</dd>
            </div>
            <div>
              <dt>Bottom (y2)</dt>
              <dd>{coords.y2}</dd>
            </div>
            <div>
              <dt>Overlay native dimensions</dt>
              <dd>
                {coords.width} × {coords.height}
              </dd>
            </div>
            <div>
              <dt>Base native dimensions</dt>
              <dd>
                {baseNatural.width} × {baseNatural.height}
              </dd>
            </div>
            <div>
              <dt>Scale factor</dt>
              <dd>
                x {scaleX.toFixed(4)} / y {scaleY.toFixed(4)}
              </dd>
            </div>
          </dl>

          <button type="button" onClick={copyJson}>
            Copy JSON
          </button>
          {copied && <p className="copied">Copied!</p>}
        </aside>
      </div>

      {cropEditorOpen && overlayUrl && (
        <div className="crop-modal-backdrop" onClick={() => setCropEditorOpen(false)}>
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
            <label htmlFor="crop-rotation">
              Rotation ({cropRotationDeg.toFixed(1)}°)
            </label>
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
              <button type="button" onClick={() => setCropEditorOpen(false)}>
                Cancel
              </button>
              <button type="button" onClick={applyCrop}>
                Apply crop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
