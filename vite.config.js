import { defineConfig } from "vite";
export default defineConfig({
  build: {
    rollupOptions: {
      input: ["index.html", "p.html", "visit.html"],
      output: {
        manualChunks(id) {
          if (
            id.includes("/recharts/") ||
            id.includes("/d3-") ||
            id.includes("/victory-vendor/")
          )
            return "charts";
          if (id.includes("/qrcode/") || id.includes("/papaparse/"))
            return "exchange";
          if (id.includes("/react-dom/") || id.includes("/react/"))
            return "react";
        },
      },
    },
  },
});
