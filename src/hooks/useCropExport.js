import { useState } from "react";
import { encode as encodeJxl } from "jpegxl/upload";
import { removeBackground } from "@imgly/background-removal";
import { clamp, downloadBlob } from "../lib/uiUtils";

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
    openCropEditor,
    closeCropEditor,
    clearProcessedOverlay,
    onCropRotationChange,
    applyCrop,
    removeBackgroundFromCrop,
    openMaskEditor,
    closeMaskEditor,
    applyMaskEdits,
    exportOverlayPng,
    exportOverlayJxl,
  };
}
