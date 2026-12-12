import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");

await esbuild({
  entryPoints: [path.join(rootDir, "src", "motion-3d.js")],
  bundle: true,
  minify: true,
  format: "esm",
  target: ["es2020"],
  outfile: path.join(rootDir, "motion-3d.js"),
});

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const file of ["index.html", "styles.css", "script.js", "motion-3d.js"]) {
  fs.copyFileSync(path.join(rootDir, file), path.join(distDir, file));
}

fs.cpSync(path.join(rootDir, "assets"), path.join(distDir, "assets"), {
  recursive: true,
});

const publicAssetsDir = path.join(rootDir, "public", "assets");
if (fs.existsSync(publicAssetsDir)) {
  fs.cpSync(publicAssetsDir, path.join(distDir, "assets"), {
    recursive: true,
  });
}

console.log("Static production bundle created in dist/");

