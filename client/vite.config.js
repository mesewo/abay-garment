import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory
  const env = loadEnv(mode, process.cwd(), "");
  const apiTarget = env.VITE_API_URL || "http://localhost:5000";
  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, "/");
            if (!normalized.includes("/node_modules/")) return;

            if (
              normalized.includes("/node_modules/react/") ||
              normalized.includes("/node_modules/react-dom/") ||
              normalized.includes("/node_modules/react-router") ||
              normalized.includes("/node_modules/scheduler/")
            ) {
              return "react-vendor";
            }

            if (
              normalized.includes("/node_modules/@reduxjs/") ||
              normalized.includes("/node_modules/react-redux/") ||
              normalized.includes("/node_modules/redux")
            ) {
              return "redux-vendor";
            }

            if (
              normalized.includes("/node_modules/recharts/") ||
              normalized.includes("/node_modules/d3-") ||
              normalized.includes("/node_modules/victory-vendor/")
            ) {
              return "recharts-vendor";
            }

            if (
              normalized.includes("/node_modules/framer-motion/") ||
              normalized.includes("/node_modules/motion-")
            ) {
              return "framer-motion-vendor";
            }
          },
        },
      },
    },
    server: {
      proxy: {
        "/api": {
          target: apiTarget, // Use the env variable here
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
