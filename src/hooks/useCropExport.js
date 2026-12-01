import { useState } from "react";
import { encode as encodeJxl } from "jpegxl/upload";
import { removeBackground } from "@imgly/background-removal";
import { clamp, downloadBlob } from "../lib/uiUtils";

const DEFAULT_HINGE_LINE = { x1: 0, y1: 0.5, x2: 1, y2: 0.5 };
const DEFAULT_HINGE_METADATA = {
  closedAngleDeg: 0,
  minAngleDeg: 0,
  maxAngleDeg: 180,
  clockwisePositive: true,
  pivotX: "",
  pivotY: "",
  confidence: "",
  sourceType: "manual",
};

export function useCropExport({
  cropperRef,
  processedOverlayImage,
  applyCroppedDimensions,
}) {
  const [cropEditorOpen, setCropEditorOpen] = useState(false);
  const [cropRotationDeg, setCropRotationDeg] = useState(0);
  const [croppedOverlayExport, setCroppedOverlayExport] = useState(null);
  const [originalCropImageData, setOriginalCropImageData] = useState(null);
  const [maskEditorOpen, setMaskEditorOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState("");
  const [isRemovingBackground, setIsRemovingBackground] = useState(false);
  const [cropHingeHighlightEnabled, setCropHingeHighlightEnabled] = useState(false);
  const [hingeLineNormalized, setHingeLineNormalized] = useState(DEFAULT_HINGE_LINE);
  const [hingeCoordinates, setHingeCoordinates] = useState(null);
  const [hingeLineEditEnabled, setHingeLineEditEnabled] = useState(false);
  const [hingeMetadata, setHingeMetadata] = useState(DEFAULT_HINGE_METADATA);
  const [hingePreviewEnabled, setHingePreviewEnabled] = useState(false);
  const [hingePreviewAngleDeg, setHingePreviewAngleDeg] = useState(0);

  const getImageDataFromBlob = (blob) =>
    new Promise((resolve, reject) => {
      const blobUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          const context = canvas.getContext("2d");
          if (!context) {
            reject(new Error("Could not read output image."));
            return;
          }
          context.drawImage(image, 0, 0);
          const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
          resolve(imageData);
        } catch (error) {
          reject(error);
        } finally {
          URL.revokeObjectURL(blobUrl);
        }
      };
      image.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        reject(new Error("Could not load output image."));
      };
      image.src = blobUrl;
    });

  const getPngBlobFromImageData = (imageData) =>
    new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      canvas.width = imageData.width;
      canvas.height = imageData.height;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Could not create export canvas."));
        return;
      }
      context.putImageData(imageData, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not encode PNG."));
          return;
        }
        resolve(blob);
      }, "image/png");
    });

  const clearProcessedOverlay = () => {
    processedOverlayImage.clear();
    setCroppedOverlayExport(null);
    setOriginalCropImageData(null);
    setMaskEditorOpen(false);
    setExportStatus("");
    setHingeCoordinates(null);
    setHingeLineEditEnabled(false);
    setHingePreviewEnabled(false);
    setHingePreviewAngleDeg(0);
  };

  const openCropEditor = () => {
    setCropEditorOpen(true);
    setCropRotationDeg(0);
  };

  const closeCropEditor = () => {
    setCropEditorOpen(false);
  };

  const onCropRotationChange = (event) => {
    const nextRotation = clamp(Number(event.target.value), -180, 180);
    if (!Number.isFinite(nextRotation)) return;
    setCropRotationDeg(nextRotation);
    cropperRef.current?.cropper.rotateTo(nextRotation);
  };

  const onCropHingeHighlightToggle = (event) => {
    setCropHingeHighlightEnabled(Boolean(event.target.checked));
  };

  const updateHingeLine = (nextLine) => {
    const appliedHingeLine =
      nextLine &&
      Number.isFinite(nextLine.x1) &&
      Number.isFinite(nextLine.y1) &&
      Number.isFinite(nextLine.x2) &&
      Number.isFinite(nextLine.y2)
        ? {
            x1: clamp(nextLine.x1, 0, 1),
            y1: clamp(nextLine.y1, 0, 1),
            x2: clamp(nextLine.x2, 0, 1),
            y2: clamp(nextLine.y2, 0, 1),
          }
        : DEFAULT_HINGE_LINE;
    setHingeLineNormalized(appliedHingeLine);
    if (croppedOverlayExport?.width && croppedOverlayExport?.height) {
      setHingeCoordinates({
        x1: Math.round(appliedHingeLine.x1 * (croppedOverlayExport.width - 1)),
        y1: Math.round(appliedHingeLine.y1 * (croppedOverlayExport.height - 1)),
        x2: Math.round(appliedHingeLine.x2 * (croppedOverlayExport.width - 1)),
        y2: Math.round(appliedHingeLine.y2 * (croppedOverlayExport.height - 1)),
      });
    } else {
      setHingeCoordinates(null);
    }
  };

  const toggleHingeLineEdit = () => {
    setHingeLineEditEnabled((prev) => !prev);
  };

  const updateHingeMetadataField = (field, value) => {
    setHingeMetadata((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const onHingePreviewToggle = (event) => {
    setHingePreviewEnabled(Boolean(event.target.checked));
  };

  const onHingePreviewAngleChange = (event) => {
    const nextAngle = Number(event.target.value);
    if (!Number.isFinite(nextAngle)) return;
    setHingePreviewAngleDeg(clamp(nextAngle, 0, 180));
  };

  const exportHingeMetadata = ({ baseNatural, scaleX, scaleY }) => {
    if (!croppedOverlayExport || !hingeCoordinates) return;
    const width = croppedOverlayExport.width;
    const height = croppedOverlayExport.height;
    const areaPx2 = width * height;
    const payload = {
      version: "1.0",
      coordinateFrame: {
        origin: "top-left",
        xAxis: "right-positive",
        yAxis: "down-positive",
        canvasWidth: baseNatural?.width ?? 0,
        canvasHeight: baseNatural?.height ?? 0,
        scaleX: Number(scaleX ?? 1),
        scaleY: Number(scaleY ?? 1),
      },
      flap: {
        regionType: "crop-rectangle",
        width,
        height,
        areaPx2,
      },
      hinge: {
        p1: { x: hingeCoordinates.x1, y: hingeCoordinates.y1 },
        p2: { x: hingeCoordinates.x2, y: hingeCoordinates.y2 },
        closedAngleDeg: Number(hingeMetadata.closedAngleDeg),
        minAngleDeg: Number(hingeMetadata.minAngleDeg),
        maxAngleDeg: Number(hingeMetadata.maxAngleDeg),
        clockwisePositive: Boolean(hingeMetadata.clockwisePositive),
      },
      quality: {
        sourceType: hingeMetadata.sourceType,
        confidence:
          hingeMetadata.confidence === "" ? null : Number(hingeMetadata.confidence),
      },
      provenance: {
        createdAt: new Date().toISOString(),
      },
    };

    if (hingeMetadata.pivotX !== "" && hingeMetadata.pivotY !== "") {
      payload.hinge.pivot = {
        x: Number(hingeMetadata.pivotX),
        y: Number(hingeMetadata.pivotY),
      };
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    downloadBlob(blob, "hinge-metadata.json");
    setExportStatus("Exported hinge-metadata.json");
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
      const context = canvas.getContext("2d");
      if (!context) {
        window.alert("Failed to read cropped image.");
        return;
      }
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const nextUrl = URL.createObjectURL(blob);
      processedOverlayImage.setUrl(nextUrl);
      setCroppedOverlayExport({
        pngBlob: blob,
        imageData,
        width: canvas.width,
        height: canvas.height,
      });
      setOriginalCropImageData(
        new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height)
      );
      setHingeCoordinates({
        x1: Math.round(hingeLineNormalized.x1 * (canvas.width - 1)),
        y1: Math.round(hingeLineNormalized.y1 * (canvas.height - 1)),
        x2: Math.round(hingeLineNormalized.x2 * (canvas.width - 1)),
        y2: Math.round(hingeLineNormalized.y2 * (canvas.height - 1)),
      });
      setExportStatus("");
      applyCroppedDimensions(canvas.width, canvas.height);
      setCropEditorOpen(false);
    }, "image/png");
  };

  const exportOverlayPng = () => {
    if (!croppedOverlayExport) return;
    downloadBlob(croppedOverlayExport.pngBlob, "overlay-cropped.png");
    setExportStatus("Exported overlay-cropped.png");
  };

  const exportOverlayJxl = async () => {
    if (!croppedOverlayExport) return;
    try {
      setExportStatus("Encoding JPEG XL...");
      let bytes;
      try {
        ({ bytes } = await encodeJxl(croppedOverlayExport.pngBlob, {
          fidelity: "exact",
        }));
      } catch (blobError) {
        console.warn("JPEG XL blob encode failed, retrying with pixel input:", blobError);
        ({ bytes } = await encodeJxl(
          {
            data: new Uint8ClampedArray(croppedOverlayExport.imageData.data),
            width: croppedOverlayExport.width,
            height: croppedOverlayExport.height,
            colorSpace: "srgb",
            transferFunction: "srgb",
            bitDepth: 8,
            sampleFormat: "uint",
            alphaPremultiplied: false,
          },
          { fidelity: "exact" }
        ));
      }
      const blob = new Blob([bytes], { type: "image/jxl" });
      downloadBlob(blob, "overlay-cropped.jxl");
      setExportStatus("Exported overlay-cropped.jxl");
    } catch (error) {
      console.error("JPEG XL export failed:", error);
      const message =
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : String(error);
      setExportStatus(`JPEG XL export failed: ${message}`);
      window.alert(`JPEG XL export failed: ${message}`);
    }
  };

  const removeBackgroundFromCrop = async () => {
    if (!croppedOverlayExport || isRemovingBackground) return;
    try {
      setIsRemovingBackground(true);
      setExportStatus("Removing background...");
      const resultBlob = await removeBackground(croppedOverlayExport.pngBlob, {
        output: { format: "image/png", type: "foreground" },
      });
      const imageData = await getImageDataFromBlob(resultBlob);
      processedOverlayImage.setUrl(URL.createObjectURL(resultBlob));
      setCroppedOverlayExport({
        pngBlob: resultBlob,
        imageData,
        width: imageData.width,
        height: imageData.height,
      });
      setExportStatus("Background removed. Review and export if it looks good.");
    } catch (error) {
      console.error("Background removal failed:", error);
      const message =
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : String(error);
      setExportStatus(`Background removal failed: ${message}`);
      window.alert(`Background removal failed: ${message}`);
    } finally {
      setIsRemovingBackground(false);
    }
  };

  const openMaskEditor = () => {
    if (!croppedOverlayExport || !originalCropImageData) return;
    setMaskEditorOpen(true);
  };

  const closeMaskEditor = () => {
    setMaskEditorOpen(false);
  };

  const applyMaskEdits = async (nextImageData) => {
    try {
      const pngBlob = await getPngBlobFromImageData(nextImageData);
      processedOverlayImage.setUrl(URL.createObjectURL(pngBlob));
      setCroppedOverlayExport({
        pngBlob,
        imageData: nextImageData,
        width: nextImageData.width,
        height: nextImageData.height,
      });
      setMaskEditorOpen(false);
      setExportStatus("Applied mask edits.");
    } catch (error) {
      console.error("Applying mask edits failed:", error);
      const message =
        error && typeof error === "object" && "message" in error
          ? String(error.message)
          : String(error);
      setExportStatus(`Mask edit failed: ${message}`);
      window.alert(`Mask edit failed: ${message}`);
    }
  };

  const croppedExportSize = croppedOverlayExport
    ? { width: croppedOverlayExport.width, height: croppedOverlayExport.height }
    : null;

  return {
    cropEditorOpen,
    cropRotationDeg,
    croppedOverlayExport,
    originalCropImageData,
    maskEditorOpen,
    exportStatus,
    isRemovingBackground,
    croppedExportSize,
    cropHingeHighlightEnabled,
    hingeLineNormalized,
    hingeCoordinates,
    hingeLineEditEnabled,
    hingeMetadata,
    hingePreviewEnabled,
    hingePreviewAngleDeg,
    openCropEditor,
    closeCropEditor,
    clearProcessedOverlay,
    onCropRotationChange,
    onCropHingeHighlightToggle,
    toggleHingeLineEdit,
    updateHingeLine,
    updateHingeMetadataField,
    onHingePreviewToggle,
    onHingePreviewAngleChange,
    exportHingeMetadata,
    applyCrop,
    removeBackgroundFromCrop,
    openMaskEditor,
    closeMaskEditor,
    applyMaskEdits,
    exportOverlayPng,
    exportOverlayJxl,
  };
}
