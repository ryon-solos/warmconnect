/**
 * Illustration used as the demo ad's creative: a warm, hand-drawn city
 * scene with a coffee cup. Drawn inline so the demo needs no image hosting
 * and stays crisp at every size.
 */
export function DemoAdArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 200"
      role="img"
      aria-label="Illustration of a snowy street at dusk with a steaming cup of coffee"
      preserveAspectRatio="xMidYMax slice"
      className={className}
    >
      <defs>
        <linearGradient id="ad-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F3B33" />
          <stop offset="60%" stopColor="#2E5748" />
          <stop offset="100%" stopColor="#3E6B55" />
        </linearGradient>
        <linearGradient id="ad-glow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6C88F" />
          <stop offset="100%" stopColor="#E79056" />
        </linearGradient>
        <radialGradient id="ad-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F7D7A8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F7D7A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="300" height="200" fill="url(#ad-sky)" />
      <circle cx="238" cy="48" r="54" fill="url(#ad-halo)" />
      <circle cx="238" cy="48" r="18" fill="#F3C68C" opacity="0.9" />
      {[
        [30, 24], [72, 44], [118, 20], [150, 60], [190, 30], [276, 76], [42, 76], [100, 92],
        [206, 88], [266, 116], [126, 104], [58, 118], [270, 40], [176, 66],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.2} fill="#EAF1E6" opacity="0.55" />
      ))}
      <path d="M0 122 L26 122 L26 100 L72 100 L72 92 L100 92 L128 92 L128 100 L150 100 L150 84 L196 84 L196 100 L210 100 L210 108 L248 108 L248 116 L300 116 L300 200 L0 200 Z" fill="#173326" opacity="0.82" />
      <rect x="86" y="104" width="8" height="9" fill="#F0C48A" opacity="0.9" />
      <rect x="100" y="104" width="8" height="9" fill="#8FB39A" opacity="0.5" />
      <rect x="162" y="94" width="8" height="9" fill="#F0C48A" opacity="0.9" />
      <rect x="176" y="94" width="8" height="9" fill="#8FB39A" opacity="0.5" />
      <rect x="36" y="108" width="7" height="8" fill="#8FB39A" opacity="0.45" />
      <rect x="220" y="118" width="8" height="9" fill="#F0C48A" opacity="0.8" />
      <path d="M0 172 Q75 158 150 172 T300 168 L300 200 L0 200 Z" fill="#E9EEE4" opacity="0.2" />
      <g transform="translate(136 118)">
        <ellipse cx="22" cy="44" rx="30" ry="6" fill="#0F1F18" opacity="0.35" />
        <path d="M4 14 h36 v18 a14 14 0 0 1 -14 14 h-8 a14 14 0 0 1 -14 -14 z" fill="#F6EEDF" />
        <path d="M4 14 h36 v5 h-36 z" fill="#E79056" opacity="0.9" />
        <path d="M40 18 a9 9 0 0 1 0 18" fill="none" stroke="#F6EEDF" strokeWidth="4" strokeLinecap="round" />
        <path d="M14 8 q4 -6 0 -10 M24 8 q4 -6 0 -10 M34 8 q4 -6 0 -10" fill="none" stroke="#EAF1E6" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
        <circle cx="48" cy="44" r="4" fill="url(#ad-glow)" />
      </g>
    </svg>
  );
}
