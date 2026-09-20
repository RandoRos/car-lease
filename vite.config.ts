import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Static SPA build → dist/. Vercel auto-detects Vite (framework preset
// "Vite"): build = `npm run build`, output = `dist/`, no vercel.json needed.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
