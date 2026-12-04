import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative asset paths so dist/ also runs from file:// and any sub-path.
  base: "./",
});
