
/** @type {import('tailwindcss').Config} */

module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "../../packages/core/src/**/*.{js,jsx,ts,tsx}"
  ],

  presets: [
    require("nativewind/preset")
  ],

  theme: {
    extend: {
      colors: {
        sumi: "#242424",
        washi: "#F4F0E8",
        stone: "#D7D0C5",
        shu: "#B83A32",
        indigo: "#343F59",
        muted: "#77736D",
        border: "#D9D3C9"
      },

      fontFamily: {
        display: ["Shippori Mincho"],
        body: ["Inter"],
        japanese: ["Noto Sans JP"]
      },

      borderRadius: {
        brand: "4px"
      }
    }
  },

  plugins: []
};
