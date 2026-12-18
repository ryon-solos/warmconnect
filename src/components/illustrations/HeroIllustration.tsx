import { ArrowUpRight, Check, Sparkles } from "lucide-react";

/**
 * Custom WarmConnect scene: a quiet winter street with lit windows,
 * two neighbours carrying a warm kit, and a low winter sun.
 */
export function HeroIllustration() {
  return (
    <div className="group relative mx-auto w-full max-w-[560px] lg:max-w-none">
      <div className="relative rounded-2xl border border-ink/10 bg-gradient-to-br from-white via-cream to-ember-50 p-2.5 shadow-soft transition-shadow duration-500 hover:shadow-lift sm:p-3">
        <div className="relative overflow-hidden rounded-xl border border-sand bg-[#E9F0F3]">
        <svg
          viewBox="0 0 560 600"
          className="block h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.012]"
          role="img"
          aria-label="Illustration of a winter neighbourhood at sunset with two people carrying a box of warm essentials"
        >
          <defs>
            <linearGradient id="wc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DDEAF0" />
              <stop offset="52%" stopColor="#F2EDE4" />
              <stop offset="100%" stopColor="#F8E4D4" />
            </linearGradient>
            <radialGradient id="wc-sun" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FBC08D" stopOpacity="0.95" />
              <stop offset="62%" stopColor="#F6B07E" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F6B07E" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="wc-snow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#EFE8DC" />
            </linearGradient>
            <linearGradient id="wc-coat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2D3F5C" />
              <stop offset="100%" stopColor="#1B2A44" />
            </linearGradient>
            <pattern id="wc-window" width="18" height="22" patternUnits="userSpaceOnUse">
              <rect width="18" height="22" fill="transparent" />
              <rect x="3" y="4" width="11" height="14" rx="1.5" fill="#F6C784" />
            </pattern>
          </defs>

          <rect width="560" height="600" fill="url(#wc-sky)" />
          <circle cx="404" cy="156" r="155" fill="url(#wc-sun)" />
          <circle cx="404" cy="156" r="56" fill="#F5B077" opacity="0.9" />

          {/* distant rooftops */}
          <g opacity="0.55" fill="#C6D6DC">
            <path d="M0 330l70-36 68 36v50H0z" />
            <path d="M430 322l64-32 66 32v60h-130z" />
          </g>

          {/* falling snow */}
          <g fill="#FFFFFF" opacity="0.85">
            <circle cx="66" cy="96" r="2.5" />
            <circle cx="128" cy="148" r="2" />
            <circle cx="214" cy="78" r="2.5" />
            <circle cx="318" cy="122" r="2" />
            <circle cx="472" cy="96" r="3" />
            <circle cx="502" cy="196" r="2" />
            <circle cx="370" cy="60" r="2" />
            <circle cx="256" cy="180" r="1.8" />
            <circle cx="42" cy="212" r="2" />
            <circle cx="520" cy="284" r="2.5" />
          </g>

          {/* left house */}
          <g>
            <path d="M34 288l74-54 72 54v142H34z" fill="#D8E2E6" />
            <path d="M20 292l88-66 88 66-8 12-80-58-80 58z" fill="#2F405C" />
            <path d="M28 288c24-16 70-48 80-58 10 10 54 42 82 58l-5 10c-26-14-66-44-77-52-12 8-51 38-75 52z" fill="#FBF6EC" opacity="0.9" />
            <rect x="48" y="308" width="24" height="30" rx="2" fill="#F6C784" />
            <rect x="86" y="308" width="24" height="30" rx="2" fill="#F6C784" opacity="0.85" />
            <rect x="124" y="308" width="24" height="30" rx="2" fill="#E3BE8D" />
            <rect x="48" y="356" width="24" height="30" rx="2" fill="#E3BE8D" />
            <rect x="86" y="356" width="24" height="30" rx="2" fill="#F6C784" />
            <rect x="124" y="356" width="24" height="30" rx="2" fill="#F6C784" opacity="0.9" />
            <rect x="92" y="400" width="30" height="30" rx="2" fill="#3E5068" />
            <rect x="46" y="422" width="120" height="8" fill="#FBF6EC" opacity="0.7" />
          </g>

          {/* center house */}
          <g>
            <rect x="198" y="238" width="132" height="194" fill="#C4D4DB" />
            <path d="M188 242l76-50 78 50-7 11-71-43-71 43z" fill="#34465F" />
            <path d="M194 240c22-14 62-40 70-46 9 6 50 32 74 46l-4 8c-24-10-60-34-70-40-9 6-45 30-66 40z" fill="#FFFCF6" opacity="0.92" />
            <rect x="214" y="260" width="22" height="26" rx="2" fill="#F6C784" />
            <rect x="252" y="260" width="22" height="26" rx="2" fill="#E9C392" />
            <rect x="290" y="260" width="22" height="26" rx="2" fill="#F6C784" />
            <rect x="214" y="302" width="22" height="26" rx="2" fill="#F6C784" opacity="0.9" />
            <rect x="252" y="302" width="22" height="26" rx="2" fill="#F6C784" />
            <rect x="290" y="302" width="22" height="26" rx="2" fill="#E9C392" />
            <rect x="242" y="366" width="34" height="66" rx="2" fill="#3E5068" />
            <circle cx="269" cy="400" r="2.4" fill="#F6C784" />
            <rect x="206" y="428" width="114" height="8" fill="#FFFCF6" opacity="0.7" />
          </g>

          {/* right houses */}
          <g>
            <rect x="356" y="282" width="92" height="150" fill="#E6DACC" />
            <path d="M348 284l54-38 54 38-6 9-48-31-48 31z" fill="#3B4C63" />
            <rect x="372" y="302" width="20" height="24" rx="2" fill="#F6C784" />
            <rect x="410" y="302" width="20" height="24" rx="2" fill="#E9C392" />
            <rect x="372" y="342" width="20" height="24" rx="2" fill="#F6C784" opacity="0.85" />
            <rect x="410" y="342" width="20" height="24" rx="2" fill="#F6C784" />
            <rect x="386" y="386" width="28" height="46" fill="#475A70" />
          </g>
          <g>
            <rect x="464" y="316" width="78" height="116" fill="#D9E2E5" />
            <path d="M456 318l46-32 46 32-6 8-40-26-40 26z" fill="#34465F" />
            <rect x="480" y="334" width="18" height="20" rx="2" fill="#F6C784" />
            <rect x="512" y="334" width="18" height="20" rx="2" fill="#E9C392" />
            <rect x="480" y="368" width="18" height="20" rx="2" fill="#F6C784" opacity="0.8" />
            <rect x="512" y="368" width="18" height="20" rx="2" fill="#F6C784" />
          </g>

          {/* trees */}
          <g>
            <path d="M160 432l-20-38h40z" fill="#3C5B4D" />
            <path d="M160 404l-26-48h52z" fill="#456857" />
            <path d="M160 380l-30-56h60z" fill="#3C5B4D" />
            <rect x="156" y="430" width="8" height="16" rx="2" fill="#5C4A38" />
            <path d="M510 444l-16-32h32z" fill="#456857" />
            <path d="M510 420l-22-42h44z" fill="#3C5B4D" />
            <rect x="506" y="442" width="8" height="14" rx="2" fill="#5C4A38" />
            <path d="M22 452l-14-28h28z" fill="#456857" opacity="0.8" />
            <path d="M22 430l-18-34h36z" fill="#3C5B4D" opacity="0.75" />
          </g>

          {/* snow ground */}
          <path d="M0 438c64-20 124-18 190 2 76 24 148 12 218-8 58-16 106-14 152 2v166H0z" fill="url(#wc-snow)" />
          <path d="M0 466c96-28 184-14 280 18 92 30 188 18 280-12v128H0z" fill="#F7F1E7" />
          <path d="M0 512c112-24 216-6 318 24 84 24 162 16 242-10v74H0z" fill="#EFE7DA" opacity="0.8" />

          {/* warm glow under streetlamp */}
          <circle cx="56" cy="430" r="70" fill="#F8CF9A" opacity="0.22" />
          <g>
            <rect x="54" y="380" width="4" height="94" rx="2" fill="#3A4B62" />
            <path d="M42 380h28l-5 12H47z" fill="#3A4B62" />
            <circle cx="56" cy="394" r="7" fill="#F8D9AC" />
          </g>

          {/* two neighbours carrying a warm kit */}
          <g>
            {/* adult */}
            <ellipse cx="266" cy="544" rx="50" ry="10" fill="#D9D0C2" opacity="0.7" />
            <path
              d="M238 486c-3-30 3-66 12-76 8-9 25-9 34 0 10 10 16 46 13 76l-10 50h-14l-5-46-5 46h-16z"
              fill="url(#wc-coat)"
            />
            <path d="M248 416c0-12 8-20 19-20s19 8 19 20v10h-38z" fill="#C4712A" />
            <circle cx="267" cy="390" r="23" fill="#B97A5B" />
            <path d="M246 385c0-18 10-28 23-28s23 10 23 28v4c-6-8-15-12-24-12s-17 4-23 12z" fill="#1B2A44" />
            <path d="M247 372c8-8 30-10 40-2" stroke="#FFF7ED" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M250 411c8 5 25 5 33 0" stroke="#F4C9A9" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
            {/* scarf */}
            <path d="M252 416h32v9c0 5-32 5-32 0z" fill="#C4712A" />
            <path d="M276 424l-4 26 9 3 4-27z" fill="#F4804F" />
            {/* arm and box */}
            <path d="M243 445c-8 9-14 20-12 27l13 4c4-8 10-15 16-19z" fill="#243651" />
            <path d="M293 445c8 9 14 20 12 27l-13 4c-4-8-10-15-16-19z" fill="#243651" />
            <rect x="251" y="471" width="62" height="44" rx="5" fill="#F4E4D2" />
            <rect x="251" y="471" width="62" height="10" rx="4" fill="#EBCFB4" />
            <path d="M277 471h10v44h-10z" fill="#C4712A" opacity="0.9" />
            <path d="M268 465h28v6h-28z" fill="#D9B892" />
            <path d="M260 491h44" stroke="#C9A887" strokeWidth="2" opacity="0.6" />
            {/* boots */}
            <path d="M245 532h16v8h-20c-2-5 0-8 4-8z" fill="#2A2F38" />
            <path d="M274 532h16v8h-20c-2-5 0-8 4-8z" fill="#2A2F38" />
          </g>

          <g>
            {/* child */}
            <ellipse cx="337" cy="544" rx="34" ry="8" fill="#D9D0C2" opacity="0.7" />
            <path d="M317 506c-1-20 2-42 8-48 6-6 18-6 24 0 6 7 9 28 8 48l-6 28h-9l-3-24-3 24h-12z" fill="#C4712A" />
            <path d="M321 476c0-10 5-15 14-15s14 5 14 15v5h-28z" fill="#F4C9A9" opacity="0.7" />
            <circle cx="335" cy="445" r="17" fill="#C88A68" />
            <path d="M318 442c0-13 7-20 17-20s17 7 17 20v3c-5-6-11-9-17-9s-12 3-17 9z" fill="#1B2A44" />
            <circle cx="335" cy="417" r="5" fill="#FFF7ED" />
            <path d="M319 489h32" stroke="#8C3B1C" strokeWidth="3" opacity="0.5" />
            {/* arm reaching to adult */}
            <path d="M320 484c-8 2-14 7-17 13l8 6c5-5 10-8 15-9z" fill="#CC4B1B" />
            {/* boots */}
            <path d="M322 532h12v7h-16c-1-4 1-7 4-7z" fill="#2A2F38" />
            <path d="M341 532h12v7h-16c-1-4 1-7 4-7z" fill="#2A2F38" />
          </g>

          {/* foreground snow dots */}
          <g fill="#FFFFFF" opacity="0.9">
            <circle cx="42" cy="544" r="3" />
            <circle cx="122" cy="570" r="2" />
            <circle cx="392" cy="556" r="3" />
            <circle cx="456" cy="586" r="2" />
            <circle cx="212" cy="588" r="2.5" />
          </g>
        </svg>

        {/* floating real UI cards */}
        <div className="absolute left-4 top-4 animate-fade-down sm:left-5 sm:top-5">
          <div className="animate-float rounded-xl border border-white/80 bg-white/95 px-3.5 py-2.5 shadow-soft backdrop-blur transition-colors duration-300 hover:border-ember-200">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
              <Sparkles className="h-3 w-3 text-ember-500" aria-hidden="true" />
              Riverside · this week
            </p>
            <p className="mt-1 text-[13px] font-semibold text-ink">34 warm kits delivered</p>
            <p className="mt-0.5 text-[10px] font-medium text-ink-muted">Sample neighbourhood data</p>
          </div>
        </div>

        <div className="absolute bottom-5 right-4 w-[190px] animate-fade-up [animation-delay:180ms] sm:right-5">
          <div className="animate-float rounded-xl border border-white/80 bg-white p-3.5 shadow-soft [animation-delay:1.4s] transition-colors duration-300 hover:border-pine-200">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-pine-100 to-pine-200 text-pine-700 ring-1 ring-pine-200">
                <Check className="h-4 w-4 animate-check-pop" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold text-ink">Warm kit delivered</p>
                <p className="text-[10px] text-ink-muted">Family of 4 · 2 hrs ago</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-sand pt-2">
              <span className="inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-pine-700">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-pine-500 text-pine-500" aria-hidden="true" />
                Verified demo record
              </span>
              <ArrowUpRight className="h-3 w-3 text-ink-muted transition-transform duration-200 hover:-translate-y-0.5 hover:translate-x-0.5" aria-hidden="true" />
            </div>
          </div>
        </div>
        </div>
        <p className="pt-3 text-center text-[11.5px] font-medium text-ink-muted">
          Illustration: Saturday drop-off at Riverside Hall
        </p>
      </div>
    </div>
  );
}
