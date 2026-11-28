import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base keeps the built app portable on any static host or subpath.
// Routing is hash-based, so no server-side rewrite rules are required.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
