import { packMuscles } from "./scripts/pack-muscles.ts";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/postcss";
const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));
packMuscles(path("./"));
export default defineConfig({
  root: path("./web"),
  plugins: [
    react(),
    {
      name: "stamina-offline",
      apply: "build",
      writeBundle() {
        const dir = path("./dist");
        const files = readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== "sw.js")
          .map((f) =>
            (f.parentPath + "/" + f.name)
              .slice(dir.length)
              .replaceAll("\\", "/"),
          )
          .sort();
        const hash = createHash("sha256");
        const worker = readFileSync(
          path("./scripts/offline-worker.js"),
          "utf8",
        );
        hash.update(worker);
        for (const file of files)
          hash.update(file).update(readFileSync(dir + file));
        writeFileSync(
          dir + "/sw.js",
          worker
            .replace("__FILES__", JSON.stringify(files))
            .replace(
              "__VERSION__",
              JSON.stringify(hash.digest("hex").slice(0, 16)),
            ),
        );
      },
    },
  ],
  resolve: { alias: { "@": path("./") } },
  css: { postcss: { plugins: [tailwindcss()] } },
  server: { watch: { usePolling: true } },
  build: { outDir: path("./dist"), emptyOutDir: true },
});
