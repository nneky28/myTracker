import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F7F1",
        forest: "#234C3B",
        sage: "#A9BCA8",
        ink: "#202B25",
        muted: "#7E8980",
        line: "#E7EAE2"
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"]
      },
      boxShadow: {
        soft: "0 10px 35px rgba(31, 55, 41, 0.06)"
      }
    }
  },
  plugins: []
};

export default config;
