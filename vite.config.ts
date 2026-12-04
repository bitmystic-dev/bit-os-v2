import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const srcAlias = fileURLToPath(new URL("./src", import.meta.url));
export default defineConfig({
  appType: "spa",
  base: "./",
  root: "mobile",
  plugins: [
    {
      name: "bitos-local-font-assets",
      enforce: "pre",
      transform(source, id) {
        const localId = id.replaceAll("\\", "/").split("?")[0];
        if (localId.endsWith("/src/styles.css"))
          return source.replace(
            "@import url('https://fonts.googleapis.com/css2?family=VT323&display=swap');",
            "",
          );
        return null;
      },
    },
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": srcAlias },
    dedupe: ["react", "react-dom", "react/jsx-runtime"],
  },
  server: { host: "0.0.0.0", port: 8081, strictPort: true },
  build: { outDir: "../dist-mobile", emptyOutDir: true },
});
