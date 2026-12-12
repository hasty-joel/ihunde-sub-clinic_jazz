import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const motionEntry = path.join(__dirname, "src", "motion-3d.js");
const motionOut = path.join(__dirname, "motion-3d.js");

let motionBundleText = "";
try {
  const result = await esbuild({
    entryPoints: [motionEntry],
    bundle: true,
    minify: true,
    format: "esm",
    target: ["es2020"],
    write: false,
  });
  motionBundleText = result.outputFiles?.[0]?.text || "";
  if (motionBundleText) {
    try {
      fs.writeFileSync(motionOut, motionBundleText, "utf8");
    } catch {
      // Ignore read-only filesystem errors; the in-memory bundle is still served.
    }
  }
} catch (error) {
  console.error("Failed to bundle motion-3d.js on startup:", error);
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.disable("x-powered-by");

app.use("/assets", express.static(path.join(__dirname, "public", "assets")));
app.use("/assets", express.static(path.join(__dirname, "assets")));

app.get(["/", "/index.html"], (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/styles.css", (_req, res) => {
  res.sendFile(path.join(__dirname, "styles.css"));
});

app.get("/script.js", (_req, res) => {
  res.sendFile(path.join(__dirname, "script.js"));
});

app.get("/motion-3d.js", (_req, res) => {
  if (motionBundleText) {
    res.type("application/javascript; charset=utf-8");
    return res.send(motionBundleText);
  }
  if (fs.existsSync(motionOut)) {
    res.type("application/javascript; charset=utf-8");
    return res.sendFile(motionOut);
  }
  return res.status(404).type("application/javascript; charset=utf-8").send("// motion bundle unavailable");
});

app.get("/favicon.ico", (_req, res) => {
  res.type("image/svg+xml");
  res.sendFile(path.join(__dirname, "assets", "favicon.svg"));
});

app.use((req, res, next) => {
  if (req.method === "GET") {
    return res.sendFile(path.join(__dirname, "index.html"));
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
