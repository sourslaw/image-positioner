# Flap Movement + IIIF Presentation 4.0 Notes

## 1) Core flap data to collect

### Where the flap is located
- Flap bounds in base-image coordinates: `top`, `bottom`, `left`, `right` (or corner points).
- Flap size: `width`, `height`.
- On-screen transform state: `x`, `y`, displayed `width` (derived height).
- Scale mapping from screen to base-native coordinates: `scaleX`, `scaleY`.

### Axis the flap hinges on
- Hinge as a 2D line from two endpoints: `(x1, y1)` and `(x2, y2)` in base-native coordinates.
- Direction/side metadata so rotation direction is unambiguous.
- Optional: pivot point, current angle, angle limits.

## 2) Additional useful data
- Coordinate frame metadata (origin convention, base image dimensions, any image rotation).
- Flap mask (binary/alpha) for irregular shapes.
- Full transform state (translation, scale, rotation; optional skew/perspective if relevant).
- Hinge metadata:
  - flap side of hinge
  - closed-angle reference
  - angle sign convention
- Motion constraints (min/max angle, hard stops, collision/clearance limits).
- Calibration (`px -> real units`) if physical measurements matter.
- Confidence and source (auto-detected vs manually corrected).
- Provenance/versioning (app/model version, timestamp, source image hash/id).

## 3) Where this fits in IIIF Presentation 4.0

### Main placement
- `Manifest.items[] -> Canvas`: base image coordinate space.
- `Canvas.annotations[] -> AnnotationPage.items[] -> Annotation`: flap/hinge data as annotations.

### Targeting geometry
- Rectangle: `xywh`.
- Precise region/line: `SvgSelector` (recommended for flap polygons and hinge lines).

### Annotation bodies
- Put descriptive payloads in `body` (JSON/text/resource).
- Keep confidence, limits, provenance in `body`/`metadata`.
- For hinge-specific mechanics not covered in IIIF core, add a custom JSON-LD context/terms.

## 4) Suggested structure for movement/time-series data
- Keep geometry annotations on the canvas (flap region + hinge axis).
- Put temporal motion samples in an external JSON dataset referenced by an annotation body (`type: "Dataset"`, `format: "application/json"`).

## 5) Example IIIF Manifest snippet (conceptual)

```json
{
  "@context": [
    "http://iiif.io/api/presentation/4/context.json",
    { "flap": "https://example.org/ns/flap#" }
  ],
  "id": "https://example.org/iiif/manifest/1",
  "type": "Manifest",
  "items": [
    {
      "id": "https://example.org/iiif/canvas/1",
      "type": "Canvas",
      "width": 3000,
      "height": 2000,
      "annotations": [
        {
          "id": "https://example.org/iiif/canvas/1/annopage/flap",
          "type": "AnnotationPage",
          "items": [
            {
              "id": "https://example.org/iiif/anno/flap-region",
              "type": "Annotation",
              "motivation": "describing",
              "target": {
                "source": "https://example.org/iiif/canvas/1",
                "selector": {
                  "type": "SvgSelector",
                  "value": "<svg><polygon points='120,300 900,280 940,1200 140,1220' /></svg>"
                }
              },
              "body": {
                "type": "TextualBody",
                "format": "application/json",
                "value": "{\"role\":\"flapRegion\",\"confidence\":0.94}"
              }
            },
            {
              "id": "https://example.org/iiif/anno/hinge-axis",
              "type": "Annotation",
              "motivation": "describing",
              "target": {
                "source": "https://example.org/iiif/canvas/1",
                "selector": {
                  "type": "SvgSelector",
                  "value": "<svg><line x1='130' y1='310' x2='150' y2='1210' /></svg>"
                }
              },
              "body": {
                "type": "TextualBody",
                "format": "application/json",
                "value": "{\"role\":\"hingeAxis\",\"flap:side\":\"right\",\"flap:minAngleDeg\":0,\"flap:maxAngleDeg\":95}"
              }
            },
            {
              "id": "https://example.org/iiif/anno/flap-motion-series",
              "type": "Annotation",
              "motivation": "describing",
              "target": "https://example.org/iiif/canvas/1",
              "body": {
                "id": "https://example.org/data/flap-motion-1.json",
                "type": "Dataset",
                "format": "application/json",
                "profile": "https://example.org/profiles/flap-motion/v1"
              }
            }
          ]
        }
      ]
    }
  ]
}
```

## 6) Example external movement dataset

```json
{
  "version": "1.0",
  "coordinateSystem": "canvas-pixel",
  "canvasId": "https://example.org/iiif/canvas/1",
  "hinge": {
    "p1": { "x": 130, "y": 310 },
    "p2": { "x": 150, "y": 1210 },
    "pivot": { "x": 140, "y": 760 },
    "side": "right"
  },
  "constraints": { "minAngleDeg": 0, "maxAngleDeg": 95 },
  "samples": [
    { "t": 0.000, "angleDeg": 0.0, "tx": 0, "ty": 0, "scale": 1.0 },
    { "t": 0.033, "angleDeg": 4.2, "tx": 1, "ty": 0, "scale": 1.0 },
    { "t": 0.067, "angleDeg": 8.5, "tx": 2, "ty": 1, "scale": 1.0 }
  ],
  "provenance": {
    "appVersion": "image-positioner-1.0.0",
    "created": "2026-11-29T19:00:00Z"
  }
}
```

## 7) Non-axis-aligned hinge support (important)
- The hinge is defined by two points (`p1`, `p2`) and is therefore an unconstrained 2D line.
- No x/y axis-alignment is assumed; horizontal, vertical, and angled hinge lines are all valid.
- Viewer implications:
  - rotation should be computed around the arbitrary line `p1 -> p2`,
  - angle sign/direction should follow the declared convention (for example `clockwisePositive`),
  - collision/clearance checks should run after the arbitrary-axis transform (not with axis-aligned assumptions).
- Fallback remains unchanged: non-extension clients can still display static `Choice` states.

## 8) Practical recommendation
- Use standard IIIF Canvas + Annotation structures for spatial data.
- Use a small extension vocabulary (`flap:*`) for hinge mechanics and movement semantics.
- Keep dense time-series in external datasets referenced from annotations.

## 8.1) Axis-aligned edge mapping (rectangle helper)
For a rectangular flap with bounds `left=L`, `top=T`, `right=R`, `bottom=B`:

- left hinge: `(L,T)` -> `(L,B)`
- right hinge: `(R,T)` -> `(R,B)`
- top hinge: `(L,T)` -> `(R,T)`
- bottom hinge: `(L,B)` -> `(R,B)`

If a left hinge is stored as `p1=(x1,y1)`, `p2=(x2,y2)`, then:
- `x1 = x2 = L`
- `y1 = T`
- `y2 = B`

Equivalent other edges from that frame:
- right: `(R,y1)` -> `(R,y2)`
- top: `(x1,y1)` -> `(R,y1)`
- bottom: `(x2,y2)` -> `(R,y2)`

Note: `R` must be known (for example `R = L + flapWidth`).

## 9) Extension-structure fit (does this follow typical IIIF extension patterns?)
Yes, this proposal is aligned with common IIIF extension structure patterns:
- introduces namespaced custom terms (`flap:*`) rather than redefining core IIIF terms,
- keeps standard IIIF resources intact (Manifest/Canvas/Annotation/AnnotationPage),
- stores extension-specific data in annotation bodies/datasets,
- enables graceful fallback via standard IIIF constructions (e.g., `Choice` states),
- supports progressive enhancement in capable clients.

What would make it more mature/standard-like:
- publish a stable extension URI and JSON-LD context URL,
- publish a JSON Schema for validation,
- add implementation notes and cookbook-style examples,
- socialize/register through IIIF extension community pathways.

## 10) Reference extensions and sources

### IIIF extension framework
- Registry of Extensions: https://iiif.io/api/extension/
- Presentation API extension guidance: https://iiif.io/api/presentation/3.0/#46-linked-data-context-and-extensions

### Example IIIF extensions
- navPlace Extension: https://iiif.io/api/extension/navplace/
- Georeference Extension: https://iiif.io/api/extension/georef/
- Text Granularity Extension: https://iiif.io/api/extension/text-granularity/

### Cookbook patterns relevant to this proposal
- Choice recipe: https://iiif.io/api/cookbook/recipe/0033-choice/
- navPlace/geo recipe: https://iiif.io/api/cookbook/recipe/0154-geo-extension/

### Underlying standard model
- W3C Web Annotation Data Model: https://www.w3.org/TR/annotation-model/

## 11) Comparison to CUBAP fold-flip demo (mapping)
Reference demo: https://cubap.github.io/movable-books/demos/fold-flip.html

This demo is strongly compatible with the proposal and can be mapped almost 1:1:

- **Hinge axis (demo)**: two `PointSelector` annotations (`x`,`y` point A and point B)  
  -> **Our extension**: `hinge.p1` and `hinge.p2`.
- **Flap region (demo)**: `SvgSelector` circle annotation  
  -> **Our extension**: flap region selector target (any SVG shape, including circle/polygon/path).
- **Angle slider (demo 0..180)**: interactive runtime state  
  -> **Our extension**: `angleDeg` runtime value with declared bounds (`minAngleDeg`, `maxAngleDeg`) and `closedAngleDeg`.
- **Direction/sign (demo implementation detail)**  
  -> **Our extension**: explicit `clockwisePositive` and optional `hinge.side`.
- **Front/back flap textures (demo painting annotations)**  
  -> **Our extension**: same IIIF painting approach; extension does not replace image delivery.
- **CSS 3D transform + clip-path (demo renderer behavior)**  
  -> **Our extension**: renderer-agnostic; implementation can use CSS, WebGL, canvas, or native APIs.

### Key difference in purpose
- The CUBAP demo is a concrete, manifest-driven implementation pattern.
- Our proposal adds a formal, portable data contract (namespace/profile/validation) so different clients can render the same hinge semantics consistently.
