// Placeholder Scaffold logo — a simple beaver mark.
//
// CYNTHIA: this is your slot. Replace the <svg> below with your hand-drawn
// beaver. Easiest path: drop `beaver.svg` (or .png) into `web/src/assets/` and
// return <img src={beaver} alt="Scaffold" className="brand__logo-img" /> here.
// Keep it readable at ~44px on the maroon sidebar; `currentColor` inherits the
// cream sidebar text color, so line-art in currentColor just works.
export function Logo() {
  return (
    <svg viewBox="0 0 48 48" width="30" height="30" fill="none"
         stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
         aria-hidden="true">
      {/* ears */}
      <circle cx="15" cy="12" r="3.2" />
      <circle cx="33" cy="12" r="3.2" />
      {/* head */}
      <path d="M11 20a13 12 0 0 1 26 0c0 7-5 12-13 12S11 27 11 20Z" />
      {/* eyes */}
      <circle cx="19" cy="19" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="29" cy="19" r="1.4" fill="currentColor" stroke="none" />
      {/* nose */}
      <path d="M22 25h4l-2 2Z" fill="currentColor" stroke="none" />
      {/* two big front teeth */}
      <rect x="21.5" y="28" width="2.4" height="5" rx="0.6" fill="currentColor" stroke="none" />
      <rect x="24.1" y="28" width="2.4" height="5" rx="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
