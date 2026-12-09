import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gemini: {
          bg: "#0D0D0D",
          surface: "#1E1F20",
          surfaceHover: "#282A2C",
          textPrimary: "#E8EAED",
          textSecondary: "#9AA0A6",
          textMuted: "#80868B",
          border: "rgba(255, 255, 255, 0.08)",
          blue: "#1A73E8",
          blueHover: "#1B66C9",
          blueActive: "#1557A6",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        dropdown: "0 4px 20px rgba(0, 0, 0, 0.6)",
      },
    },
  },
  plugins: [],
};

export default config;
