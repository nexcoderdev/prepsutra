import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-devanagari)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-devanagari)", "system-ui", "sans-serif"],
      },
      colors: {
        // NEXCODER palette: neon aqua on deep ink
        neon: { DEFAULT: "#3cf0ff", 2: "#00b8ff", soft: "#a5f8ff" },
        ink: { 950: "#03050a", 900: "#060a12", 850: "#0a101c", 800: "#0e1626", 700: "#16223a" },
        // legacy "brand" classes now map to the aqua palette
        brand: { 50: "#e9fdff", 100: "#c9f9ff", 500: "#3cf0ff", 600: "#00b8ff", 700: "#0093cc", 900: "#003a52" },
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(60,240,255,0.25), 0 8px 40px -12px rgba(0,184,255,0.45)",
        "glow-sm": "0 0 24px -8px rgba(60,240,255,0.55)",
      },
      keyframes: {
        shimmer: { "0%": { backgroundPosition: "-400px 0" }, "100%": { backgroundPosition: "400px 0" } },
        floaty: { "0%,100%": { transform: "translate3d(0,0,0)" }, "50%": { transform: "translate3d(0,-14px,0)" } },
      },
      animation: { shimmer: "shimmer 1.6s linear infinite", floaty: "floaty 9s ease-in-out infinite" },
    },
  },
  plugins: [],
};

export default config;
