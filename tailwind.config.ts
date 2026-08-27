import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        text: "var(--text)",
        "text-muted": "var(--text-muted)",
        "text-faint": "var(--text-faint)",
        brand: {
          900: "var(--brand-900)",
          700: "var(--brand-700)",
          600: "var(--brand-600)",
          100: "var(--brand-100)",
          50: "var(--brand-50)",
          solid: "var(--brand-solid)",
          "solid-hover": "var(--brand-solid-hover)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar-bg)",
          2: "var(--sidebar-bg-2)",
        },
        violet: {
          600: "var(--violet-600)",
          500: "var(--violet-500)",
          100: "var(--violet-100)",
        },
        ok: { 600: "var(--ok-600)", 100: "var(--ok-100)" },
        warn: { 600: "var(--warn-600)", 100: "var(--warn-100)" },
        crit: { 600: "var(--crit-600)", 100: "var(--crit-100)" },
        neutral2: { 600: "var(--neutral2-600)", 100: "var(--neutral2-100)" },
      },
      borderRadius: {
        md: "10px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(28,45,120,0.06), 0 6px 20px -8px rgba(28,45,120,0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
