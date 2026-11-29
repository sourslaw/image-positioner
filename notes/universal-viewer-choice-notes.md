# Universal Viewer "Choice" Notes

## Summary
Universal Viewer (UV) uses the IIIF/Web Annotation `Choice` construction rather than a UV-specific schema.  
In practice, UV expects IIIF manifests to provide `Choice` in standard places (painting bodies for image alternatives, supplementing annotation bodies for caption alternatives).

## 1) Image Choice on a Canvas (layer switching)

### Expected manifest pattern
Use a painting annotation whose body is a `Choice`:

```json
{
  "type": "Annotation",
  "motivation": "painting",
  "body": {
    "type": "Choice",
    "items": [
      {
        "id": "https://example.org/image-natural/full/max/0/default.jpg",
        "type": "Image",
        "format": "image/jpeg",
        "label": { "en": ["Natural Light"] },
        "service": [{ "id": "https://example.org/image-natural", "type": "ImageService3", "profile": "level1" }]
      },
      {
        "id": "https://example.org/image-xray/full/max/0/default.jpg",
        "type": "Image",
        "format": "image/jpeg",
        "label": { "en": ["X-Ray"] },
        "service": [{ "id": "https://example.org/image-xray", "type": "ImageService3", "profile": "level1" }]
      }
    ]
  },
  "target": "https://example.org/canvas/1"
}
```

### UV behavior (from implementation)
- UV checks for choices via `canvas.getChoices()`.
- UV loads choices in the same canvas position.
- UV shows the first choice by default.
- Switching choices changes opacity of stacked items (selected one visible, others hidden).
- Choice labels are shown in the UI; if missing, UV falls back to generated labels like `Choice 1`.
- If an item has an image service, UV uses service `info.json`; otherwise UV uses `choice.id` directly.

## 2) Choice for caption/subtitle tracks (A/V)

UV also supports `Choice` in supplementing annotations:
- Put an AnnotationPage in `canvas.annotations`.
- Use annotation `motivation: "supplementing"`.
- Set annotation body to `type: "Choice"` with caption items in `items`.

UV flattens the choice items and treats each supported text body as a track (notably `text/vtt` and `text/srt`).

## 3) Practical authoring recommendations

- Use standard IIIF/Web Annotation `Choice` shape (`type`, `items[]`).
- Include clear `label` values on each option.
- Put your preferred default first (UV uses first by default).
- For deep zoom image choices, provide IIIF image `service` metadata.
- Keep choice items aligned/registered when they represent alternatives for the same canvas view.

## 4) References

- IIIF Cookbook recipe 0033 (Choice):  
  https://iiif.io/api/cookbook/recipe/0033-choice/
- Example recipe manifest:  
  https://iiif.io/api/cookbook/recipe/0033-choice/manifest.json
- IIIF Presentation API 3.0 (Choice):  
  https://iiif.io/api/presentation/3.0/#choice
- IIIF Presentation API 4.0 Data Model (Choice class):  
  https://iiif.io/api/presentation/4.0/model/#Choice
- Universal Viewer repository:  
  https://github.com/UniversalViewer/universalviewer
