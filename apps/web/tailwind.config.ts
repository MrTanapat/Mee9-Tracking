import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/features/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-prompt)", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          DEFAULT: "#3ecf8e",
          dark: "#10b981",
          soft: "#ecfdf5",
        },
      },
    },
  },
  plugins: [],
};

export default config;
