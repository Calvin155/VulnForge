export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Synthwave CRT — bright cyan / magenta / yellow on deep indigo
        ink: "#0b0a1e",       // deep indigo base
        panel: "#161334",     // terminal panel
        panel2: "#201a4a",    // raised panel
        edge: "#4a3c8c",      // purple border (visible)
        fg: "#f1f3ff",        // primary reading text — near white
        neon: "#2ff0ff",      // electric cyan (accents/headings/buttons)
        neon2: "#17b9d6",     // cyan border
        warn: "#ffd23f",      // bright yellow
        danger: "#ff4f8b",    // hot pink
        cyan: "#2ff0ff",
        magenta: "#ff5fe0",   // magenta
        muted: "#b9bdf0",     // secondary text — light periwinkle, readable
        easyc: "#2ff0ff",     // cyan
        medc: "#ffd23f",      // yellow
        hardc: "#ff5fe0",     // magenta
      },
      fontFamily: {
        mono: ['"Share Tech Mono"', "ui-monospace", "Consolas", "monospace"],
        display: ['"VT323"', '"Share Tech Mono"', "monospace"],
      },
      boxShadow: {
        glow: "0 0 8px rgba(47,240,255,0.4), 0 0 2px rgba(47,240,255,0.7)",
        glowsoft: "0 0 18px rgba(47,240,255,0.14)",
      },
      keyframes: {
        flicker: {
          "0%,19%,21%,23%,25%,54%,56%,100%": { opacity: "0.98" },
          "20%,24%,55%": { opacity: "0.82" },
        },
        blink: { "0%,49%": { opacity: "1" }, "50%,100%": { opacity: "0" } },
        scan: { "0%": { transform: "translateY(0)" }, "100%": { transform: "translateY(100vh)" } },
      },
      animation: {
        flicker: "flicker 6s infinite",
        blink: "blink 1s steps(1) infinite",
        scan: "scan 7s linear infinite",
      },
    },
  },
  plugins: [],
};
