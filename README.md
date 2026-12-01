# Image-Positioner

Single-page React app (Vite) for placing an overlay image on top of a base image while reading out overlay edges in the base image's true native pixel coordinates.

## Features

- In-app page navigation: `Viewer`, `About`, `Notes`, `Demo`
- Base and overlay image upload (`image/*`)
- Native pointer-event drag (`onPointerDown`/`Move`/`Up` with pointer capture)
- Overlay resize slider with aspect-ratio lock
- Overlay opacity slider for easier alignment
- Overlay crop + rotation editor powered by react-cropper
- Main-view hinge line editor toggle under crop controls (drag endpoints directly on overlay) with endpoint coordinates output
- CSS hinge-motion preview toggle + angle slider for flap-like open/close feel
- Hinge metadata panel (angles/pivot/direction/confidence/source) with JSON export
- Cropped output preserves native crop pixel dimensions
- One-click auto background removal on the cropped overlay (IMG.LY in-browser model)
- Keep/Remove brush correction panel for manual mask refinement after auto-removal
- Post-crop overlay export options:
  - Export as PNG (transparent background preserved)
  - Export as JPEG XL (lossless encode, transparent background preserved)
- Optional boundary clamping (enabled by default)
- Keyboard precision nudge:
  - Arrow keys = 1 native pixel
  - Shift + Arrow = 10 native pixels
- Coordinate panel:
  - `top`, `bottom`, `left`, `right`
  - overlay native `width`, `height`
  - base native dimensions + current scale factors
- Copy JSON payload to clipboard

## Run

```bash
npm install
npm run dev
npm run lint
```

Open the Vite URL shown in terminal.

## Background removal note

Auto background removal uses `@imgly/background-removal` (AGPL-3.0).

## Code organization

- `src/App.jsx` keeps app-level state and wires feature flows.
- `src/components/` contains presentational UI sections:
  - `TopControls.jsx`
  - `OverlayControls.jsx`
  - `CoordinatesPanel.jsx`
  - `CropModal.jsx`
  - `PageNav.jsx`
- `src/pages/` contains page-level content blocks used by app navigation:
  - `AboutPage.jsx`
  - `NotesPage.jsx`
  - `DemoPage.jsx`
- `src/hooks/useRevocableObjectUrl.js` centralizes object URL lifecycle/revocation.
- `src/hooks/useOverlayTransform.js` owns overlay movement, sizing, constraints, and coordinate math.
- `src/hooks/useCropExport.js` owns crop modal state plus PNG/JPEG XL export behavior.
- `src/lib/uiUtils.js` contains shared pure helpers (`clamp`, `downloadBlob`).
