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
        // Themeable palette: channels come from CSS variables (globals.css, html[data-theme]) so every utility
        // (text-neon, bg-ink-950/70, border-white/10 …) follows the chosen theme, alpha modifiers included.
        neon: { DEFAULT: "rgb(var(--c-neon) / <alpha-value>)", 2: "rgb(var(--c-neon-2) / <alpha-value>)", soft: "rgb(var(--c-neon-soft) / <alpha-value>)" },
        ink: {
          950: "rgb(var(--c-ink-950) / <alpha-value>)",
          900: "rgb(var(--c-ink-900) / <alpha-value>)",
          850: "rgb(var(--c-ink-850) / <alpha-value>)",
          800: "rgb(var(--c-ink-800) / <alpha-value>)",
          700: "rgb(var(--c-ink-700) / <alpha-value>)",
        },
        // "white" is the foreground colour: white on dark themes, near-black on light ones
        white: "rgb(var(--c-fg) / <alpha-value>)",
        slate: {
          100: "rgb(var(--c-s100) / <alpha-value>)",
          200: "rgb(var(--c-s200) / <alpha-value>)",
          300: "rgb(var(--c-s300) / <alpha-value>)",
          400: "rgb(var(--c-s400) / <alpha-value>)",
          500: "rgb(var(--c-s500) / <alpha-value>)",
        },
        // legacy "brand" classes now map to the aqua palette
        brand: { 50: "#e9fdff", 100: "#c9f9ff", 500: "#3cf0ff", 600: "#00b8ff", 700: "#0093cc", 900: "#003a52" },
      },
      boxShadow: {
        glow: "0 0 0 1px rgb(var(--c-neon) / 0.25), 0 8px 40px -12px rgb(var(--c-neon-2) / 0.45)",
        "glow-sm": "0 0 24px -8px rgb(var(--c-neon) / 0.55)",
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
