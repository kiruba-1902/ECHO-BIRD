import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const srcPath = decodeURIComponent(
  new URL("./src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")
);

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
  },
  resolve: {
    alias: {
      "@": srcPath,
    },
  },
});
