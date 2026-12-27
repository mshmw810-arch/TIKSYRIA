import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  server: {
    watch: {
      // Atomic-save temp folders (e.g. `.Logo.tsx.1234.abcd.tmpdir`) crash the
      // file watcher on Windows with EBUSY, and the local npm cache is not source.
      ignored: ["**/.*.tmpdir/**", "**/*.tmp", "**/.npm-cache/**", "**/.tmp/**"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
