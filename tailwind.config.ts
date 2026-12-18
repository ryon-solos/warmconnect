import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm ivory canvas, forest-green primary, ember-orange accent and a few
        // supporting hues for badges, data and decorative moments.
        canvas: "#FFFCF6",
        paper: "#FFFFFF",
        cream: "#F6F1E7",
        sand: "#E2DDD1",
        ink: {
          DEFAULT: "#14201B",
          700: "#22302A",
          600: "#44514A",
          muted: "#5C6761",
        },
        ember: {
          50: "#FDF5EC",
          100: "#FAE8D6",
          200: "#F3D0AC",
          300: "#E7AE77",
          400: "#D68C45",
          500: "#C4712A",
          600: "#A75D20",
          700: "#85491B",
          800: "#6E3A13",
        },
        ice: {
          50: "#F1F5F2",
          100: "#E1EAE5",
          200: "#C2D6CB",
          300: "#97B8A7",
          400: "#659180",
          500: "#3E6B57",
          600: "#23503D",
        },
        pine: {
          50: "#F1F7F3",
          100: "#DDEDE3",
          200: "#BEDCC9",
          300: "#8DB9A1",
          400: "#5C9178",
          500: "#2C5A45",
          600: "#1B4634",
          700: "#14382B",
          800: "#0D2A20",
          900: "#081F17",
        },
        amber: {
          50: "#FBF7F0",
          100: "#F5EBDC",
          200: "#EAD7BB",
          600: "#A56B2B",
          700: "#8A5A22",
        },
        sky: {
          50: "#EFF7FB",
          100: "#DCEEF7",
          200: "#B9DCEB",
          300: "#8AC4DC",
          400: "#55A5C4",
          500: "#2F83A6",
          600: "#216884",
          700: "#1B536A",
        },
        berry: {
          50: "#FBF1F4",
          100: "#F6E0E6",
          200: "#ECC2CE",
          300: "#DE97AA",
          400: "#C96A83",
          500: "#AF4A66",
          600: "#923851",
          700: "#762B41",
        },
        gold: {
          50: "#FFFAEB",
          100: "#FDF0C8",
          200: "#FADF8E",
          300: "#F5C94F",
          400: "#EDB325",
          500: "#D49616",
          600: "#AE7010",
          700: "#8A5510",
        },
      },
      fontFamily: {
        sans: [
          "'Source Sans 3 Variable'",
          "'Source Sans 3'",
          "Avenir Next",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        display: ["'Fraunces Variable'", "Fraunces", "Georgia", "serif"],
        hand: ["'Source Sans 3 Variable'", "'Source Sans 3'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        xl2: "0.875rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(20,32,27,0.05), 0 12px 30px -18px rgba(20,32,27,0.22)",
        lift: "0 2px 4px rgba(20,32,27,0.05), 0 24px 48px -24px rgba(20,32,27,0.3)",
        paper: "0 1px 2px rgba(20,32,27,0.06)",
        hard: "0 1px 2px rgba(20,32,27,0.05)",
        "hard-sm": "0 1px 2px rgba(20,32,27,0.04)",
        innerline: "inset 0 0 0 1px rgba(20,32,27,0.08)",
        "glow-ember": "0 0 0 1px rgba(196,113,42,0.1), 0 14px 32px -16px rgba(196,113,42,0.4)",
        "glow-pine": "0 0 0 1px rgba(27,70,52,0.1), 0 14px 32px -16px rgba(27,70,52,0.38)",
        button:
          "inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 0 rgba(8,31,23,0.62), 0 8px 18px -8px rgba(20,56,43,0.55)",
        "button-hover":
          "inset 0 1px 0 rgba(255,255,255,0.26), 0 3px 0 rgba(8,31,23,0.55), 0 14px 26px -10px rgba(20,56,43,0.5)",
        "button-ember":
          "inset 0 1px 0 rgba(255,255,255,0.28), 0 2px 0 rgba(74,35,10,0.68), 0 8px 18px -8px rgba(167,93,32,0.62)",
        "button-ember-hover":
          "inset 0 1px 0 rgba(255,255,255,0.32), 0 3px 0 rgba(74,35,10,0.6), 0 14px 26px -10px rgba(167,93,32,0.56)",
        "button-danger":
          "inset 0 1px 0 rgba(255,255,255,0.24), 0 2px 0 rgba(96,20,14,0.6), 0 8px 18px -8px rgba(180,35,24,0.5)",
        "button-outline":
          "inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(20,32,27,0.08), 0 2px 0 #D8D2C4",
        "button-outline-hover":
          "inset 0 1px 0 rgba(255,255,255,0.95), 0 2px 4px rgba(20,32,27,0.08), 0 4px 0 #D2CBBB, 0 12px 20px -12px rgba(20,32,27,0.24)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "slide-in-left": {
          "0%": { opacity: "0", transform: "translateX(-18px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "toast-in": {
          "0%": { opacity: "0", transform: "translateY(14px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        pop: {
          "0%": { opacity: "0", transform: "scale(0.72)" },
          "60%": { opacity: "1", transform: "scale(1.08)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.55", transform: "scale(1.14)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-7px) rotate(0.6deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        sheen: {
          "0%": { transform: "translateX(-130%) skewX(-12deg)" },
          "100%": { transform: "translateX(230%) skewX(-12deg)" },
        },
        "fade-down": {
          "0%": { opacity: "0", transform: "translateY(-10px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "slide-in-right": {
          "0%": { opacity: "0", transform: "translateX(18px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-4deg)" },
          "50%": { transform: "rotate(4deg)" },
        },
        bob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        "pulse-ring": {
          "0%": { opacity: "0.55", transform: "scale(1)" },
          "70%, 100%": { opacity: "0", transform: "scale(2.2)" },
        },
        "toast-timer": {
          "0%": { width: "100%" },
          "100%": { width: "0%" },
        },
        "check-pop": {
          "0%": { opacity: "0", transform: "scale(0.4) rotate(-18deg)" },
          "65%": { opacity: "1", transform: "scale(1.16) rotate(4deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(0deg)" },
        },
        "gradient-pan": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.35s ease-out both",
        "fade-down": "fade-down 0.38s cubic-bezier(0.22, 1, 0.36, 1) both",
        "scale-in": "scale-in 0.38s cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-in-left": "slide-in-left 0.34s cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-in-right": "slide-in-right 0.34s cubic-bezier(0.22, 1, 0.36, 1) both",
        "toast-in": "toast-in 0.42s cubic-bezier(0.22, 1, 0.36, 1) both",
        pop: "pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "check-pop": "check-pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "pulse-soft": "pulse-soft 2.4s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
        float: "float 6s ease-in-out infinite",
        bob: "bob 3.2s ease-in-out infinite",
        wiggle: "wiggle 0.45s ease-in-out",
        shimmer: "shimmer 2.6s linear infinite",
        sheen: "sheen 0.85s ease-out",
        "toast-timer": "toast-timer 5.2s linear forwards",
        "gradient-pan": "gradient-pan 8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
