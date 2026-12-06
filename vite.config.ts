import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Static SPA build → dist/. Vercel auto-detects Vite (framework preset
// "Vite"): build = `npm run build`, output = `dist/`, no vercel.json needed.
//
// React Compiler (babel-plugin-react-compiler, 1.0) auto-memoizes components
// and derived values at build time, so we don't hand-write useMemo /
// useCallback / React.memo. Runs via @vitejs/plugin-react's Babel pass
// (plugin-react v5 still uses Babel; v6+ dropped it and would need a
// different wiring).
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler", { target: "19" }]],
      },
    }),
    tailwindcss(),
  ],
});
