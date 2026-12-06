export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#173B68", 700: "#102C50" },
        paper: "#F7F5EF",
        ink: "#202A36",
        gold: { DEFAULT: "#C89A42", soft: "#F4E9CF" },
        sky: { soft: "#E8EEF5" },
      },
      borderRadius: { DEFAULT: "10px", xl: "14px", "2xl": "20px" },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.04), 0 6px 18px -6px rgba(16,24,40,.10)",
        pop: "0 14px 34px -10px rgba(16,24,40,.22)",
      },
      fontFamily: {
        sans: ["Figtree", "system-ui", '"Segoe UI"', "Roboto", "sans-serif"],
        display: ['"Bricolage Grotesque"', "Figtree", "system-ui", "sans-serif"],
      },
      keyframes: {
        pageIn: { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "none" } },
        toastIn: { from: { opacity: 0, transform: "translateX(12px)" }, to: { opacity: 1, transform: "none" } },
      },
      animation: { page: "pageIn .3s ease-out", toast: "toastIn .25s ease-out" },
    },
  },
};
