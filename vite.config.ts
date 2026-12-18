import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");

  return {
    // GitHub Pages project sites are served from /<repo-name>/. Set VITE_BASE
    // in CI; local dev and root-hosted deploys keep "/".
    base: env.VITE_BASE || "/",
    plugins: [react()],
    server: {
      host: true,
      port: 5173,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined;
            if (
              id.includes("/recharts/") ||
              id.includes("/d3-") ||
              id.includes("/victory-vendor/") ||
              id.includes("/react-smooth/")
            ) {
              return "charts";
            }
            return "vendor";
          },
        },
      },
    },
  };
});
