import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm paper, warm charcoal ink, rust and mustard.
        // (The old canvas/sand/ice/ember names are kept so pages keep
        // compiling, but the values are deliberately less "template".)
        canvas: "#F5EFE2",
        paper: "#FFFCF3",
        cream: "#EFE6D2",
        sand: "#D9CCAF",
        ink: {
          DEFAULT: "#292420",
          700: "#3D372E",
          600: "#5A5348",
          muted: "#7D7565",
        },
        ember: {
          50: "#FBEEE3",
          100: "#F6DCC6",
          200: "#EDBB98",
          300: "#E09668",
          400: "#D06838",
          500: "#BC4E26",
          600: "#9C3E1D",
          700: "#7D3016",
        },
        ice: {
          50: "#EEF0E8",
          100: "#DEE3D3",
          200: "#BEC8AC",
          300: "#97A883",
          400: "#6F8560",
          500: "#55704B",
          600: "#40573A",
        },
        pine: {
          100: "#DCE8D8",
          500: "#45705A",
          600: "#33573F",
          700: "#22392E",
        },
        amber: {
          50: "#FBF3DE",
          100: "#F6E7BC",
          200: "#EBD28F",
          700: "#7A5A17",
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
        hand: ["Caveat", "'Segoe Print'", "Bradley Hand", "cursive"],
        mono: ["'IBM Plex Mono'", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        xl2: "0.875rem",
      },
      boxShadow: {
        // Flat, printed-paper shadows instead of the usual soft diffusion.
        soft: "0 1px 0 rgba(41,36,32,0.05), 0 3px 8px -3px rgba(41,36,32,0.14)",
        lift: "5px 5px 0 0 rgba(41,36,32,0.9)",
        paper: "3px 3px 0 0 rgba(41,36,32,0.16)",
        hard: "4px 4px 0 0 rgba(41,36,32,0.9)",
        "hard-sm": "2px 2px 0 0 rgba(41,36,32,0.9)",
        innerline: "inset 0 0 0 1px rgba(41,36,32,0.08)",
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
