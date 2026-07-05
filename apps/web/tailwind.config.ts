import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        accede: {
          DEFAULT: "#ACCEDE",
          dim: "#7FA8A6",
          glow: "rgba(172, 206, 222, 0.18)",
          dark: "#5FA6A3",
        },
        surface: {
          primary: "var(--bg-primary)",
          elevated: "var(--bg-elevated)",
          "elevated-2": "var(--bg-elevated-2)",
        },
        content: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          tertiary: "var(--text-tertiary)",
        },
        border: {
          subtle: "var(--border-subtle)",
          strong: "var(--border-strong)",
        },
        semantic: {
          success: "#5FD9A0",
          warning: "#E8B95F",
          error: "#E86C6C",
          info: "#7FA9E8",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        sm: "8px",
        md: "10px",
        lg: "16px",
        xl: "20px",
        card: "16px",
        button: "12px",
      },
      boxShadow: {
        card: "0 20px 60px rgba(0, 0, 0, 0.35)",
        glow: "0 0 24px rgba(172, 206, 222, 0.15)",
      },
      animation: {
        shimmer: "shimmer 2s ease-in-out infinite",
      },
      keyframes: {
        shimmer: {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "0.8" },
        },
      },
      transitionTimingFunction: {
        premium: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      maxWidth: {
        content: "1280px",
      },
    },
  },
  plugins: [],
};

export default config;
