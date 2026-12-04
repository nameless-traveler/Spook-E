/** Fixed background layers: fog, grain and vignette. Purely decorative. */
export function Atmosphere() {
  return (
    <div className="atmosphere" aria-hidden="true">
      <div className="fog-layer three" />
      <div className="fog-layer two" />
      <div className="fog-layer one" />
      <div className="grain" />
      <div className="vignette" />
    </div>
  );
}
