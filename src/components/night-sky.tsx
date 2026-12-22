/**
 * Decorative night sky: a CSS-only starfield and two floating sky lanterns.
 * Purely presentational, so it is hidden from assistive technology.
 */
export function NightSky() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="sky__stars sky__stars--far" />
      <div className="sky__stars sky__stars--twinkle" />
      <div className="sky__stars sky__stars--twinkle-late" />
      <div className="sky__lantern sky__lantern--left" />
      <div className="sky__lantern sky__lantern--right" />
    </div>
  );
}
