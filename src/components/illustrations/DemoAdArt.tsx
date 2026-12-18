/**
 * Illustration used as the demo ad's creative: a clean, modern flat cover
 * with a steaming coffee cup. Drawn inline so the demo needs no image hosting
 * and stays crisp at every size.
 */
export function DemoAdArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 200"
      role="img"
      aria-label="Illustration of a steaming cup of coffee on a pine-green background"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <defs>
        <linearGradient id="ad-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#23503D" />
          <stop offset="52%" stopColor="#1B4634" />
          <stop offset="100%" stopColor="#0D2A20" />
        </linearGradient>
        <radialGradient id="ad-glow" cx="82%" cy="18%" r="55%">
          <stop offset="0%" stopColor="#E7AE77" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#E7AE77" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ad-glow-cool" cx="12%" cy="92%" r="55%">
          <stop offset="0%" stopColor="#8AC4DC" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#8AC4DC" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="url(#ad-bg)" />
      <rect width="300" height="200" fill="url(#ad-glow)" />
      <rect width="300" height="200" fill="url(#ad-glow-cool)" />
      <circle cx="236" cy="44" r="64" fill="#FFFFFF" opacity="0.07" />
      <circle cx="52" cy="170" r="80" fill="#FFFFFF" opacity="0.05" />
      <circle cx="236" cy="44" r="24" fill="#E7AE77" opacity="0.92" />
      <circle cx="236" cy="44" r="34" fill="none" stroke="#E7AE77" strokeWidth="2" opacity="0.45" />
      <g transform="translate(128 78)">
        <ellipse cx="22" cy="76" rx="34" ry="7" fill="#0B1F17" opacity="0.35" />
        <rect x="2" y="28" width="40" height="42" rx="12" fill="#F6F4EE" />
        <rect x="2" y="28" width="40" height="10" rx="5" fill="#C4712A" />
        <path d="M42 36 a11 11 0 0 1 0 22" fill="none" stroke="#F6F4EE" strokeWidth="5" strokeLinecap="round" />
        <path d="M14 20 q5 -8 0 -16 M26 20 q5 -8 0 -16" fill="none" stroke="#EAF1E6" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      </g>
      <rect x="22" y="22" width="54" height="6" rx="3" fill="#FFFFFF" opacity="0.18" />
      <rect x="22" y="34" width="34" height="6" rx="3" fill="#FFFFFF" opacity="0.12" />
    </svg>
  );
}
