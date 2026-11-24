# Image-Positioner

Single-page React app (Vite) for placing an overlay image on top of a base image while reading out overlay edges in the base image's true native pixel coordinates.

## Features

- Base and overlay image upload (`image/*`)
- Native pointer-event drag (`onPointerDown`/`Move`/`Up` with pointer capture)
- Overlay resize slider with aspect-ratio lock
- Overlay opacity slider for easier alignment
- Overlay crop + rotation editor powered by react-cropper
- Cropped output preserves native crop pixel dimensions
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
```

Open the Vite URL shown in terminal.
