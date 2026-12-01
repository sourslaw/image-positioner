# Flap/Hinge Extension for IIIF + Universal Viewer (Draft v0.1)

## 1. Status
- **Draft**: v0.1
- **Purpose**: define an interoperable extension pattern for representing flap geometry and hinge motion in IIIF Presentation manifests, with graceful fallback in clients like Universal Viewer (UV).
- **Scope**: 2D flap movement in Canvas coordinates (not full rigid-body 3D simulation).

---

## 2. Design goals
1. Keep standard IIIF structures unchanged.
2. Use extension terms only for flap-specific mechanics.
3. Support fallback to standard `Choice` closed/open imagery.
4. Enable progressive enhancement in UV via extension-aware plugin logic.

---

## 3. Namespace and context

### 3.1 Namespace
- Prefix: `flap`
- Namespace URI: `https://example.org/ns/flap/v1#` (replace with your controlled URI)

### 3.2 JSON-LD context (minimum)
```json
{
  "@context": {
    "flap": "https://example.org/ns/flap/v1#",
    "hinge": "flap:hinge",
    "p1": "flap:p1",
    "p2": "flap:p2",
    "x": "flap:x",
    "y": "flap:y",
    "pivot": "flap:pivot",
    "side": "flap:side",
    "closedAngleDeg": "flap:closedAngleDeg",
    "angleDeg": "flap:angleDeg",
    "minAngleDeg": "flap:minAngleDeg",
    "maxAngleDeg": "flap:maxAngleDeg",
    "clockwisePositive": "flap:clockwisePositive",
    "motionProfile": "flap:motionProfile",
    "samples": "flap:samples",
    "t": "flap:t",
    "confidence": "flap:confidence",
    "coordinateSystem": "flap:coordinateSystem",
    "appVersion": "flap:appVersion"
  }
}
```

---

## 4. Embedding in IIIF Presentation

### 4.1 Required placement pattern
- Flap extension data **MUST** be attached via Canvas-level annotations (`motivation: "describing"`).
- Flap region target **MUST** reference the relevant Canvas and **SHOULD** use `SvgSelector` for non-rectangular regions.
- Hinge axis annotation **SHOULD** be separate from flap region annotation for clarity.

### 4.2 Recommended resource pattern
- Dense motion series **SHOULD** be an external `Dataset` body (`format: "application/json"`).
- Minimal parameters **MAY** be embedded directly in `TextualBody` JSON when small.

---

## 5. Data model (normative)

## 5.1 Core flap object
The flap movement dataset **MUST** contain:
- `version` (string)
- `coordinateSystem` (string; expected: `canvas-pixel`)
- `canvasId` (string URI)
- `hinge` (object)
- `closedAngleDeg` (number)
- `minAngleDeg` (number)
- `maxAngleDeg` (number)
- `clockwisePositive` (boolean)

The dataset **MAY** contain:
- `motionProfile` (string; e.g., `linear`, `ease-in-out`)
- `samples` (array)
- `confidence` (0..1 number)
- `provenance` object

## 5.2 Hinge object
`hinge` **MUST** contain:
- `p1: {x, y}`
- `p2: {x, y}`

`hinge` **MAY** contain:
- `pivot: {x, y}` (default is midpoint of p1/p2)
- `side` (`left|right|inside|outside`) if needed by client logic

## 5.3 Sample object
Each sample **MUST** contain:
- `t` (number, seconds or normalized timeline)
- `angleDeg` (number)

Each sample **MAY** contain:
- `tx`, `ty`, `scale` (for advanced correction)

## 5.4 Minimum vs recommended payload for viewers
For basic hinge-capable playback, the minimum useful payload is:
- `hinge.p1`
- `hinge.p2`

However, robust viewer interoperability **SHOULD** include:
- flap region geometry/mask (so the client knows exactly what rotates),
- angle semantics (`closedAngleDeg`, `minAngleDeg`, `maxAngleDeg`),
- rotation sign convention (`clockwisePositive`),
- optional `hinge.side` where side semantics are needed.

Rationale:
- With only two hinge points, a client can define a rotation axis.
- Without flap region data, a client may not reliably determine which pixels/object to rotate.
- Without angle/sign constraints, interaction behavior can diverge between clients.

---

## 6. Validation rules (normative)
1. `minAngleDeg <= closedAngleDeg <= maxAngleDeg` **MUST** hold.
2. `minAngleDeg <= angleDeg <= maxAngleDeg` **MUST** hold for all samples.
3. `hinge.p1` and `hinge.p2` **MUST NOT** be identical.
4. If `coordinateSystem = "canvas-pixel"`, points **SHOULD** be valid within canvas bounds.
5. `samples` time values **SHOULD** be monotonic ascending.
6. If `pivot` absent, client **MUST** use midpoint of hinge endpoints.

---

## 7. Universal Viewer processing expectations

## 7.1 Baseline fallback
- A manifest **SHOULD** provide a standard IIIF `Choice` (closed/open or alternatives).
- Non-extension-aware clients **MUST** remain functional via `Choice`.

## 7.2 Extension-aware behavior
A UV flap plugin/extension **SHOULD**:
1. Discover flap describing annotations on current Canvas.
2. Resolve flap region selector + hinge endpoints.
3. Render flap layer and apply rotation around hinge axis.
4. Clamp interactive angle to `[minAngleDeg, maxAngleDeg]`.
5. Respect sign convention from `clockwisePositive`.
6. Expose UI slider or scrubber for `angleDeg`.
7. Fall back to first `Choice` state on parsing/validation failure.

---

## 8. Minimal example

```json
{
  "@context": [
    "http://iiif.io/api/presentation/3/context.json",
    { "flap": "https://example.org/ns/flap/v1#" }
  ],
  "id": "https://example.org/manifest/1",
  "type": "Manifest",
  "label": { "en": ["Flap example (minimal)"] },
  "items": [
    {
      "id": "https://example.org/canvas/1",
      "type": "Canvas",
      "width": 3000,
      "height": 2000,
      "items": [
        {
          "id": "https://example.org/canvas/1/page/1",
          "type": "AnnotationPage",
          "items": [
            {
              "id": "https://example.org/anno/painting/1",
              "type": "Annotation",
              "motivation": "painting",
              "target": "https://example.org/canvas/1",
              "body": {
                "type": "Choice",
                "items": [
                  {
                    "id": "https://example.org/img/flap-closed.jpg",
                    "type": "Image",
                    "format": "image/jpeg",
                    "label": { "en": ["Closed"] }
                  },
                  {
                    "id": "https://example.org/img/flap-open.jpg",
                    "type": "Image",
                    "format": "image/jpeg",
                    "label": { "en": ["Open"] }
                  }
                ]
              }
            }
          ]
        }
      ],
      "annotations": [
        {
          "id": "https://example.org/canvas/1/annopage/flap",
          "type": "AnnotationPage",
          "items": [
            {
              "id": "https://example.org/anno/flap-region",
              "type": "Annotation",
              "motivation": "describing",
              "target": {
                "source": "https://example.org/canvas/1",
                "selector": {
                  "type": "SvgSelector",
                  "value": "<svg><polygon points='120,300 900,280 940,1200 140,1220' /></svg>"
                }
              },
              "body": {
                "type": "Dataset",
                "format": "application/json",
                "profile": "https://example.org/profiles/flap-motion/v1",
                "value": {
                  "version": "1.0",
                  "coordinateSystem": "canvas-pixel",
                  "canvasId": "https://example.org/canvas/1",
                  "hinge": {
                    "p1": { "x": 130, "y": 310 },
                    "p2": { "x": 150, "y": 1210 }
                  },
                  "closedAngleDeg": 0,
                  "minAngleDeg": 0,
                  "maxAngleDeg": 95,
                  "clockwisePositive": true
                }
              }
            }
          ]
        }
      ]
    }
  ]
}
```

---

## 9. Full example (with samples + provenance)

```json
{
  "version": "1.0",
  "coordinateSystem": "canvas-pixel",
  "canvasId": "https://example.org/canvas/1",
  "hinge": {
    "p1": { "x": 130, "y": 310 },
    "p2": { "x": 150, "y": 1210 },
    "pivot": { "x": 140, "y": 760 },
    "side": "right"
  },
  "closedAngleDeg": 0,
  "minAngleDeg": 0,
  "maxAngleDeg": 95,
  "clockwisePositive": true,
  "motionProfile": "ease-in-out",
  "samples": [
    { "t": 0.000, "angleDeg": 0.0 },
    { "t": 0.033, "angleDeg": 5.2 },
    { "t": 0.067, "angleDeg": 11.1 },
    { "t": 0.100, "angleDeg": 18.0 },
    { "t": 0.133, "angleDeg": 26.5 },
    { "t": 0.167, "angleDeg": 36.8 },
    { "t": 0.200, "angleDeg": 49.0 },
    { "t": 0.233, "angleDeg": 62.0 },
    { "t": 0.267, "angleDeg": 76.4 },
    { "t": 0.300, "angleDeg": 90.2 }
  ],
  "confidence": 0.91,
  "provenance": {
    "appVersion": "image-positioner-1.0.0",
    "created": "2026-11-29T20:00:00Z",
    "sourceImageId": "urn:sha256:abc123..."
  }
}
```

---

## 10. Conformance levels (recommended)
- **Level A (Fallback)**: valid IIIF `Choice` alternatives only.
- **Level B (Hinge static)**: Level A + hinge metadata (no samples).
- **Level C (Hinge motion)**: Level B + time-series `samples`.

---

## 11. Next steps
1. Freeze namespace URI and publish JSON schema.
2. Create UV prototype plugin for Level B.
3. Add cookbook-style examples and validation fixtures.
4. Socialize with IIIF 3D/Presentation community for feedback.

---

## 12. Axis-aligned edge mapping (rectangle helper)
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
