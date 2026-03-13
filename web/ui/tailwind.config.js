module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#f4f6f9", // light background
        primary: "#FF9000", // Bitcoin orange accent
        secondary: "#0f0f0f", // Darker text for readability
      },
    },
  },
  plugins: [],
};