import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Clean white canvas, forest-green primary, orange accent.
        // Legacy token names are kept so existing pages keep compiling.
        canvas: "#FFFFFF",
        paper: "#FFFFFF",
        cream: "#F7F7F4",
        sand: "#E4E6E2",
        ink: {
          DEFAULT: "#14201B",
          700: "#22302A",
          600: "#4A554F",
          muted: "#6B756F",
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
          50: "#F2F7F4",
          100: "#E3EDE7",
          200: "#C9DCCF",
          500: "#2C5A45",
          600: "#1B4634",
          700: "#14382B",
        },
        amber: {
          50: "#FBF7F0",
          100: "#F5EBDC",
          200: "#EAD7BB",
          600: "#A56B2B",
          700: "#8A5A22",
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
        soft: "0 1px 2px rgba(20,32,27,0.04), 0 10px 30px -18px rgba(20,32,27,0.18)",
        lift: "0 1px 2px rgba(20,32,27,0.04), 0 18px 40px -24px rgba(20,32,27,0.22)",
        paper: "0 1px 2px rgba(20,32,27,0.05)",
        hard: "0 1px 2px rgba(20,32,27,0.05)",
        "hard-sm": "0 1px 2px rgba(20,32,27,0.04)",
        innerline: "inset 0 0 0 1px rgba(20,32,27,0.08)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s ease-out both",
        "fade-in": "fade-in 0.3s ease both",
      },
    },
  },
  plugins: [],
} satisfies Config;
