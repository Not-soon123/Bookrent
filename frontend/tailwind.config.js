export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#1f3a5f", 700: "#2a4a75" },
        sky: { soft: "#eef2f7" },
      },
      borderRadius: { xl: "4px", "2xl": "6px" },
      boxShadow: { sm: "none", lg: "0 1px 3px rgba(0,0,0,.12)" },
      fontFamily: {
        sans: [
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
        serif: ["Georgia", '"Times New Roman"', "serif"],
      },
    },
  },
};
