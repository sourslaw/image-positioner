export function CoordinatesPanel({
  coords,
  baseNatural,
  scaleX,
  scaleY,
  copied,
  onCopyJson,
}) {
  return (
    <aside className="panel">
      <h2>Coordinates (native base pixels)</h2>
      <dl>
        <div>
          <dt>Left (x1)</dt>
          <dd>{coords.x1}</dd>
        </div>
        <div>
          <dt>Top (y1)</dt>
          <dd>{coords.y1}</dd>
        </div>
        <div>
          <dt>Right (x2)</dt>
          <dd>{coords.x2}</dd>
        </div>
        <div>
          <dt>Bottom (y2)</dt>
          <dd>{coords.y2}</dd>
        </div>
        <div>
          <dt>Overlay native dimensions</dt>
          <dd>
            {coords.width} × {coords.height}
          </dd>
        </div>
        <div>
          <dt>Base native dimensions</dt>
          <dd>
            {baseNatural.width} × {baseNatural.height}
          </dd>
        </div>
        <div>
          <dt>Scale factor</dt>
          <dd>
            x {scaleX.toFixed(4)} / y {scaleY.toFixed(4)}
          </dd>
        </div>
      </dl>

      <button type="button" onClick={onCopyJson}>
        Copy JSON
      </button>
      {copied && <p className="copied">Copied!</p>}
    </aside>
  );
}
