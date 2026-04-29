/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        bg: {
          primary: "#0f0f13",
          sidebar: "#13131a",
          topbar: "#13131a",
          card: "#16161d",
        },
        accent: {
          DEFAULT: "#d97706",
          hover: "#e5880a",
          dim: "rgba(217,119,6,0.12)",
        },
        txt: {
          primary: "#f5f5f5",
          secondary: "#cccccc",
          muted: "#888888",
        },
        border: {
          DEFAULT: "#2a2a35",
        },
        green: {
          badge: "#22c55e",
        },
      },
      borderWidth: {
        thin: "0.5px",
      },
    },
  },
  plugins: [],
};
