// Skala jarak kompak (≈85% dari default Tailwind) supaya padding, gap, dan
// tinggi elemen pas untuk layar HP tanpa mengubah gaya/warna.
const SPACING_SCALE = 0.85;
const spacing = { px: "1px", 0: "0px" };
for (const k of [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96]) {
  spacing[k] = `${Math.round(k * 4 * SPACING_SCALE * 10) / 10}px`;
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [ 
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    spacing,
    extend: {
      // Sudut lebih tegas: kartu & tombol tidak terlalu membulat.
      borderRadius: {
        xl: "10px",
        "2xl": "12px",
        "3xl": "14px",
      },
      // Skala tipografi kompak — layar HP terasa lega, sesuai arah desain
      fontSize: {
        xs: ["11px", { lineHeight: "15px" }],
        sm: ["13px", { lineHeight: "18px" }],
        base: ["14px", { lineHeight: "20px" }],
        lg: ["16px", { lineHeight: "22px" }],
        xl: ["18px", { lineHeight: "24px" }],
        "2xl": ["20px", { lineHeight: "26px" }],
        "3xl": ["24px", { lineHeight: "30px" }],
      },
      colors: {
        saldio: {
          // Light mode (default)
          navy: "#2433A0",
          blue: "#2F45C8",
          sky: "#EDF0FC",
          bg: "#F4F5F7",
          ink: "#15171C",
          muted: "#7D828C",
          soft: "#5C616B",
          border: "#EBECEF",
          green: "#0E8A4E",
          "green-bg": "#E6F4EC",
          red: "#D23B2F",
          "red-bg": "#FDECEC",
          gold: "#B08415",
          "gold-deep": "#8A6A10",
          "gold-bg": "#FBF3DC",
          "gold-ink": "#6B5308",
          // Dark mode overrides — pakai dengan dark: prefix
          // Contoh: dark:bg-saldio-darkBg, dark:text-saldio-darkInk
          "dark-bg": "#0B0C0D",
          "dark-card": "#131416",
          "dark-ink": "#EEEFF1",
          "dark-muted": "#8A8F98",
          "dark-soft": "#B4B8BF",
          "dark-border": "#24262A",
          "dark-sky": "#1C2036",
          "dark-blue": "#8A9BFF",
          "dark-navy": "#1C2036",
          "dark-red": "#F06A5E",
          "dark-red-bg": "#3D1515",
          "dark-green": "#2FBF77",
          "dark-green-bg": "#1A3D2A",
          "dark-gold": "#D4A843",
          "dark-gold-deep": "#B8923E",
          "dark-gold-bg": "#2E2610",
          "dark-gold-ink": "#C4A44A",
          // Alias: dark:bg-saldio-surface → dark-card (#131416)
          "surface": "#131416",
        },
      },
      fontFamily: {
        sans: ["Geist_400Regular"],
        "sans-medium": ["Geist_500Medium"],
        "sans-semibold": ["Geist_600SemiBold"],
        "sans-bold": ["Geist_700Bold"],
        mono: ["GeistMono_400Regular"],
        "mono-medium": ["GeistMono_500Medium"],
        "mono-semibold": ["GeistMono_600SemiBold"],
        "mono-bold": ["GeistMono_700Bold"],
      }, 
    },
  },
  plugins: [],
};
