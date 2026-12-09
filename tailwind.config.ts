import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FAF7F1",
        cream: "#F4EFE6",
        sand: "#EAE3D6",
        ink: {
          DEFAULT: "#14213D",
          700: "#23334F",
          600: "#3A4A63",
          muted: "#67748A",
        },
        ember: {
          50: "#FFF4ED",
          100: "#FFE6D6",
          200: "#FFC9AC",
          300: "#FBA77D",
          400: "#F4804F",
          500: "#E8632F",
          600: "#CC4B1B",
          700: "#A53B16",
        },
        ice: {
          50: "#F1F6F9",
          100: "#E3EDF3",
          200: "#C8DCE8",
          300: "#9FC3D6",
          400: "#6C9DB8",
          500: "#4A7E9B",
          600: "#37647D",
        },
        pine: {
          100: "#Dcebe1",
          500: "#3C7A5D",
          600: "#2E6249",
          700: "#244D3A",
        },
        amber: {
          50: "#FBF4E4",
          100: "#F6E7C4",
          200: "#EBD49B",
          700: "#7A5A17",
        },
      },
      fontFamily: {
        sans: ["'Inter Variable'", "Inter", "system-ui", "sans-serif"],
        display: ["'Fraunces Variable'", "Fraunces", "Georgia", "serif"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(20, 33, 61, 0.04), 0 8px 24px -12px rgba(20, 33, 61, 0.12)",
        lift: "0 2px 4px rgba(20, 33, 61, 0.05), 0 18px 40px -18px rgba(20, 33, 61, 0.22)",
        innerline: "inset 0 0 0 1px rgba(20, 33, 61, 0.06)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "snow": {
          "0%": { transform: "translateY(-10px)", opacity: "0" },
          "10%": { opacity: "0.9" },
          "100%": { transform: "translateY(430px)", opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.5s ease both",
        snow: "snow 9s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
