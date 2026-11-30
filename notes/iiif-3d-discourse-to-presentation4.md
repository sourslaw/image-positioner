# IIIF 3D Discourse -> Presentation API 4.0 Notes

## Scope
This note summarizes public IIIF community/specification discourse related to 3D, and where that work appears in the Presentation API 4.0 draft.

## Key conclusion
There is a clear lineage from IIIF 3D community and TSG work into Presentation API 4.0 draft structures, especially around `Scene`, 3D placement/orientation/scaling, Cameras/Lights/Audio emitters, and transform behavior.

## Main evidence sources

### 1) IIIF 3D group and TSG goals
- IIIF 3D Community Group: https://iiif.io/community/groups/3d/
- IIIF 3D Technical Specification Group (TSG): https://iiif.io/community/groups/3d/tsg/

These pages explicitly describe goals that include:
- interoperable 3D display,
- 3D annotation,
- combining 3D with image/audio/video,
- positioning, orientation, scale, and initial/custom views.

### 2) IIIF/3d working repository
- Repository: https://github.com/IIIF/3d
- Notable repository statement: this repo tracks discussions/tasks for the 3D TSG and includes draft manifests and demos aligned with Presentation API evolution.

### 3) Presentation API 4.0 draft and model
- Intro/spec draft: https://iiif.io/api/presentation/4.0/
- Data model draft: https://iiif.io/api/presentation/4.0/model/
- Preview branch used during drafting: https://preview.iiif.io/api/prezi-4/presentation/4.0/

Key incorporated structures seen in the draft:
- `Scene` as a 3D container class (infinite x/y/z space),
- 3D content handling and scene-local/global coordinate discussion,
- 3D-specific scene components:
  - Cameras (`PerspectiveCamera`, `OrthographicCamera`)
  - Lights (`AmbientLight`, `DirectionalLight`, `ImageBasedLight`, `PointLight`, `SpotLight`)
  - Audio Emitters (`AmbientAudio`, `PointAudio`, `SpotAudio`)
- transforms:
  - `RotateTransform`, `ScaleTransform`, `TranslateTransform`
- selectors relevant to 3D targeting:
  - `PointSelector`, `WktSelector`, `AnimationSelector`
- cross-cutting scaling concepts:
  - `spatialScale`, `temporalScale`.

### 4) Related PR/issue history in IIIF/api
- 3D pre-alpha branch setup:
  - PR #2249: https://github.com/IIIF/api/pull/2249
  - PR #2277: https://github.com/IIIF/api/pull/2277
- scale-related model additions:
  - PR #2347 ("Prezi 4 scale"): https://github.com/IIIF/api/pull/2347
- scene + audio use case:
  - PR #2388 ("Add Use Case 7: Scene with Audio"): https://github.com/IIIF/api/pull/2388
- camera/lookAt clarification discussion:
  - Issue #2430: https://github.com/IIIF/api/issues/2430
  - PR #2436: https://github.com/IIIF/api/pull/2436
- broader 3D PR listing in `IIIF/api`:
  - https://github.com/IIIF/api/pulls?q=3d

## Community discourse themes reflected in the draft
1. **3D as first-class presentation target**  
   Reflected by `Scene` and 3D-capable painting/annotation patterns.

2. **Placement, orientation, scale**  
   Reflected by transform classes and scale properties.

3. **View and interaction semantics**  
   Reflected by camera resources and ongoing issue/PR discussion (e.g., `lookAt` behavior nuances).

4. **Rich multimodal scenes**  
   Reflected by support for lights and audio emitters in scenes.

5. **Interoperable targeting of 3D subparts/events**  
   Reflected by 3D-friendly selectors (`PointSelector`, `WktSelector`) and animation selector.

## Cookbook implementation signal
- IIIF Cookbook v4 3D recipe:
  - "Simplest Manifest - Single 3D Model": https://iiif.io/api/cookbook/recipe/0608-mvm-3d/

This recipe demonstrates practical usage of the Presentation 4 model for 3D content.

## Caution on status
- Presentation 4.0 is currently marked draft on the published page at the time of this note.
- Some details may still evolve before stable final release.
