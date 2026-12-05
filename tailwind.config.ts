import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-bengali)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-bengali)", "system-ui", "sans-serif"],
        bengali: ["var(--font-bengali)", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "#F5F7F4",
        ink: {
          DEFAULT: "#0F1F1A",
          muted: "#4A5E57",
          subtle: "#6B7E77",
        },
        brand: {
          50: "#EDF8F4",
          100: "#D5EFE5",
          200: "#AEDFCE",
          300: "#7AC6AD",
          400: "#42A688",
          500: "#178667",
          600: "#006A4E",
          700: "#00543E",
          800: "#004231",
          900: "#003225",
          950: "#001F17",
        },
        crimson: {
          50: "#FEF2F3",
          100: "#FDE2E5",
          200: "#FBC9CE",
          500: "#E12D39",
          600: "#C81E2B",
          700: "#A51621",
        },
        gold: {
          50: "#FDF9EE",
          100: "#F9EED2",
          200: "#F2DAA0",
          400: "#E5B243",
          500: "#D4961F",
          600: "#B47A12",
          700: "#8F5E0D",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 31, 26, 0.04), 0 4px 16px -4px rgba(15, 31, 26, 0.06)",
        "card-hover": "0 4px 12px rgba(0, 106, 78, 0.08), 0 12px 28px -8px rgba(15, 31, 26, 0.10)",
        dock: "0 -4px 24px rgba(15, 31, 26, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
