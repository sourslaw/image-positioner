export function TopControls({
  clampInside,
  onClampInsideChange,
  onBaseFileChange,
  onOverlayFileChange,
}) {
  return (
    <div className="controls">
      <label>
        Base Image
        <input type="file" accept="image/*" onChange={onBaseFileChange} />
      </label>

      <label>
        Overlay Image
        <input type="file" accept="image/*" onChange={onOverlayFileChange} />
      </label>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={clampInside}
          onChange={(event) => onClampInsideChange(event.target.checked)}
        />
        Clamp inside base image
      </label>
    </div>
  );
}
