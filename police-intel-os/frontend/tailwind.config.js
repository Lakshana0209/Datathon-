/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        command: {
          bg: "#0a0e14",
          card: "#121824",
          border: "#1e293b",
          highlight: "#1a2332",
          accent: "#00f0ff",      // Cyan / Electric Blue
          danger: "#ff2a5f",      // Crimson Red
          warning: "#ffb703",     // Amber
          success: "#00e676",     // Emerald Green
          muted: "#64748b"        // Slate Gray
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', 'monospace'],
        sans: ['Inter', 'sans-serif']
      }
    },
  },
  plugins: [],
}
