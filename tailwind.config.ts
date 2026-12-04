import type { Config } from "tailwindcss";

/*
 * The whole palette lives here, so every screen shares it.
 *  Brand colours (2026-12-04) taken from blanket.co.nz and hicactus.com:
 *  - `slate` is a cool neutral with a faint navy undertone (paper, hairlines, ink).
 *  - `brand` is Blanket navy, used for actions and the current page (both brands are navy-led).
 *  - `ink` is Cactus midnight; `cactus` is Cactus orange, kept to Cactus's own marks.
 * Existing `slate-*` / `brand-*` classes across the app pick these up automatically.
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        slate: {
          50: "#f5f6f9",
          100: "#eceef3",
          200: "#dfe2ea",
          300: "#c3c8d4",
          400: "#7e859b",
          500: "#525970",
          600: "#3c4258",
          700: "#2b3044",
          800: "#22273a",
          900: "#171b2c",
          950: "#0e1120",
        },
        // Blanket navy (#083d77 is brand-600, straight from blanket.co.nz).
        brand: {
          50: "#eaf0f8",
          100: "#d3e0f0",
          200: "#a9c1e2",
          300: "#7ba0d0",
          400: "#4b7bb8",
          500: "#22599c",
          600: "#083d77",
          700: "#073262",
          800: "#06284f",
          900: "#051e3c",
        },
        // Cactus midnight (#13143e, from hicactus.com) for the sign-in panel and the floating actions bar.
        ink: { 800: "#1d1f52", 900: "#13143e", 950: "#0c0d2a" },
        // Cactus orange, used sparingly: Cactus's own marks and the one highlight on the sign-in panel.
        cactus: { 50: "#f9eee7", 100: "#f2d9ca", 500: "#c8693a", 600: "#b0582c", 700: "#8f4521" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        // One family across the app; `font-serif` stays as an alias so older markup keeps working.
        serif: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        pop: "0 1px 2px rgb(14 17 32 / 0.06), 0 14px 36px -10px rgb(14 17 32 / 0.2)",
        card: "0 1px 0 rgb(14 17 32 / 0.03), 0 1px 3px rgb(14 17 32 / 0.04)",
      },
    },
  },
  plugins: [],
};
export default config;
