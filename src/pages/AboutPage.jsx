export function AboutPage() {
  return (
    <section className="info-page">
      <h2>About</h2>
      <p>
        Image-Positioner is a browser-based tool for overlay alignment, crop refinement, and
        transparent export workflows.
      </p>
      <ul>
        <li>Align and scale an overlay against a base image.</li>
        <li>Crop/rotate overlays at native dimensions.</li>
        <li>Use auto + manual background removal before export.</li>
        <li>Export transparent PNG or JPEG XL output.</li>
      </ul>
    </section>
  );
}
