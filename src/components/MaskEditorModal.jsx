import { useEffect, useMemo, useRef, useState } from "react";

const MAX_VIEWPORT_WIDTH = 1000;
const MAX_VIEWPORT_HEIGHT = 700;

function cloneImageData(imageData) {
  return new ImageData(
    new Uint8ClampedArray(imageData.data),
    imageData.width,
    imageData.height
  );
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function MaskEditorModal({ originalImageData, currentImageData, onApply, onClose }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const workingImageDataRef = useRef(cloneImageData(currentImageData));

  const [mode, setMode] = useState("keep");
  const [brushSize, setBrushSize] = useState(28);
  const [renderTick, setRenderTick] = useState(0);

  const { width, height } = currentImageData;
  const displaySize = useMemo(() => {
    const scale = Math.min(
      1,
      MAX_VIEWPORT_WIDTH / Math.max(1, width),
      MAX_VIEWPORT_HEIGHT / Math.max(1, height)
    );
    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
      scaleX: width / Math.max(1, Math.round(width * scale)),
      scaleY: height / Math.max(1, Math.round(height * scale)),
    };
  }, [width, height]);

  useEffect(() => {
    workingImageDataRef.current = cloneImageData(currentImageData);
    setRenderTick((n) => n + 1);
  }, [currentImageData]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.putImageData(workingImageDataRef.current, 0, 0);
  }, [width, height, renderTick]);

  const applyBrushAt = (centerX, centerY) => {
    const current = workingImageDataRef.current.data;
    const source = originalImageData.data;
    const radius = Math.max(1, Math.round(brushSize / 2));
    const minX = clamp(Math.floor(centerX - radius), 0, width - 1);
    const maxX = clamp(Math.ceil(centerX + radius), 0, width - 1);
    const minY = clamp(Math.floor(centerY - radius), 0, height - 1);
    const maxY = clamp(Math.ceil(centerY + radius), 0, height - 1);
    const radiusSquared = radius * radius;

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const dx = x - centerX;
        const dy = y - centerY;
        if (dx * dx + dy * dy > radiusSquared) continue;
        const index = (y * width + x) * 4;
        if (mode === "keep") {
          current[index] = source[index];
          current[index + 1] = source[index + 1];
          current[index + 2] = source[index + 2];
          current[index + 3] = source[index + 3];
        } else {
          current[index + 3] = 0;
        }
      }
    }
  };

  const getPoint = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const viewportX = event.clientX - rect.left;
    const viewportY = event.clientY - rect.top;
    return {
      x: clamp(Math.round(viewportX * displaySize.scaleX), 0, width - 1),
      y: clamp(Math.round(viewportY * displaySize.scaleY), 0, height - 1),
    };
  };

  const drawStroke = (fromPoint, toPoint) => {
    const dx = toPoint.x - fromPoint.x;
    const dy = toPoint.y - fromPoint.y;
    const distance = Math.hypot(dx, dy);
    const step = Math.max(1, Math.floor(brushSize / 4));
    const segments = Math.max(1, Math.ceil(distance / step));
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      applyBrushAt(fromPoint.x + dx * t, fromPoint.y + dy * t);
    }
  };

  const commitCanvas = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.putImageData(workingImageDataRef.current, 0, 0);
  };

  const onPointerDown = (event) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const point = getPoint(event);
    lastPointRef.current = point;
    applyBrushAt(point.x, point.y);
    commitCanvas();
  };

  const onPointerMove = (event) => {
    if (!drawingRef.current) return;
    const point = getPoint(event);
    const fromPoint = lastPointRef.current || point;
    drawStroke(fromPoint, point);
    lastPointRef.current = point;
    commitCanvas();
  };

  const onPointerUp = (event) => {
    drawingRef.current = false;
    lastPointRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onReset = () => {
    workingImageDataRef.current = cloneImageData(currentImageData);
    setRenderTick((n) => n + 1);
  };

  const applyAndClose = () => {
    onApply(cloneImageData(workingImageDataRef.current));
  };

  return (
    <div className="crop-modal-backdrop" role="dialog" aria-modal="true">
      <div className="crop-modal mask-modal">
        <h2>Refine background mask</h2>
        <div className="mask-editor-controls">
          <div className="mask-mode-toggle">
            <button
              type="button"
              className={mode === "keep" ? "active" : ""}
              onClick={() => setMode("keep")}
            >
              Keep brush
            </button>
            <button
              type="button"
              className={mode === "remove" ? "active" : ""}
              onClick={() => setMode("remove")}
            >
              Remove brush
            </button>
          </div>
          <label htmlFor="brush-size">
            Brush size ({brushSize}px)
            <input
              id="brush-size"
              type="range"
              min={4}
              max={160}
              step={1}
              value={brushSize}
              onChange={(event) => setBrushSize(Number(event.target.value))}
            />
          </label>
        </div>
        <div className="mask-editor-wrap">
          <canvas
            ref={canvasRef}
            className="mask-canvas"
            style={{ width: `${displaySize.width}px`, height: `${displaySize.height}px` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>
        <div className="crop-modal-actions">
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={onReset}>
            Reset edits
          </button>
          <button type="button" onClick={applyAndClose}>
            Apply edits
          </button>
        </div>
      </div>
    </div>
  );
}
