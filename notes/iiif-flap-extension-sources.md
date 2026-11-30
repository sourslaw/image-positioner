# IIIF Flap Hinge Extension Proposal — Basis and Sources

## Important clarification
There is currently no official IIIF or Universal Viewer specification that defines a native "flap hinge movement" extension in the exact form proposed.  
The proposal is a design synthesis intended to be compatible with:
- existing IIIF Presentation patterns,
- IIIF extension mechanisms,
- observed Universal Viewer `Choice` behavior.

## Sources used

### IIIF Presentation API / data model
- Presentation API 4.0 (draft):  
  https://iiif.io/api/presentation/4.0/
- Presentation API 4.0 Data Model:  
  https://iiif.io/api/presentation/4.0/model/
- Presentation API 3.0 (for stable Choice reference):  
  https://iiif.io/api/presentation/3.0/
- Presentation 3 Choice section:  
  https://iiif.io/api/presentation/3.0/#choice
- Presentation 4 Choice class section:  
  https://iiif.io/api/presentation/4.0/model/#Choice

### IIIF Cookbook patterns
- Choice recipe:  
  https://iiif.io/api/cookbook/recipe/0033-choice/
- Choice recipe manifest:  
  https://iiif.io/api/cookbook/recipe/0033-choice/manifest.json
- Simplest Manifest - Single 3D Model (v4):  
  https://iiif.io/api/cookbook/recipe/0608-mvm-3d/

### Universal Viewer references
- UV repository:  
  https://github.com/UniversalViewer/universalviewer

Implementation files examined (from UV source):
- `src/content-handlers/iiif/extensions/uv-openseadragon-extension/ChoiceSwitchDialogue.ts`
- `src/content-handlers/iiif/modules/uv-openseadragoncenterpanel-module/OpenSeadragonCenterPanel.ts`
- `src/content-handlers/iiif/IIIFEvents.ts`
- `src/content-handlers/iiif/extensions/uv-openseadragon-extension/Extension.ts`
- `src/content-handlers/iiif/modules/uv-mediaelementcenterpanel-module/MediaElementCenterPanel.ts`
- `src/test-fixtures/multiple-language-captions-video-manifest.json`

Observed UV behavior from those files:
- Image choices are discovered per canvas via `canvas.getChoices()`.
- Choice options are loaded as stacked items and switched by opacity.
- First choice is default visible option.
- UI labels are taken from choice labels, with fallback naming.
- Caption tracks can be supplied as a `Choice` body in supplementing annotations.

### IIIF 3D discourse and drafting context
- IIIF 3D Community Group:  
  https://iiif.io/community/groups/3d/
- IIIF 3D Technical Specification Group:  
  https://iiif.io/community/groups/3d/tsg/
- IIIF 3D working repository:  
  https://github.com/IIIF/3d
- IIIF/api 3D PR listing:  
  https://github.com/IIIF/api/pulls?q=3d
- IIIF/api 3D issue listing:  
  https://github.com/IIIF/api/issues?q=3d

Specific discussions reviewed:
- https://github.com/IIIF/api/pull/2249
- https://github.com/IIIF/api/pull/2277
- https://github.com/IIIF/api/pull/2347
- https://github.com/IIIF/api/pull/2388
- https://github.com/IIIF/api/issues/2430
- https://github.com/IIIF/api/pull/2436

### Movable books flap implementation reference
- CUBAP fold-flip demo (manifest-driven flap + hinge):  
  https://cubap.github.io/movable-books/demos/fold-flip.html
- Example manifest used by the demo:  
  https://cubap.github.io/movable-books/fixtures/manifests/yale-16301942-flap.json

## What the proposal is based on (method)
1. Use standard IIIF structures for spatial targeting and annotation (`Canvas`, `Annotation`, selectors).
2. Use standard `Choice` for fallback discrete states (e.g., flap closed/open).
3. Introduce custom JSON-LD terms (extension namespace) only for hinge-specific mechanics that IIIF does not natively define.
4. Keep motion data in structured JSON linked from annotation bodies, preserving interoperability and graceful degradation.
5. Align field semantics to proven manifest-driven patterns used in fold-flip demos (hinge points + SVG flap region + interactive angle).

## Confidence / limitations
- Strong confidence in the described UV `Choice` behavior and IIIF structures (source-verified).
- The hinge extension itself is a proposed profile/extension pattern, not ratified standard language.
