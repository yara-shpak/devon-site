// Генератор статичного сайту ПрАТ «Девон».
//   node build.mjs            — зібрати сайт у dist/
//   node build.mjs --watch    — перезбирати при змінах у src/ і assets/
//   node build.mjs --serve    — віддавати dist/ на http://localhost:4321
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
const args = new Set(process.argv.slice(2));
const PORT = Number(process.env.PORT) || 4321;

const isJunk = (name) => name.startsWith("._") || name === ".DS_Store";

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (isJunk(entry.name)) continue;
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

async function build() {
  const t0 = Date.now();
  const stamp = "?t=" + t0; // скидає кеш модулів у режимі --watch
  const { renderSite } = await import(pathToFileURL(path.join(ROOT, "src/site.mjs")).href + stamp);

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  copyDir(path.join(ROOT, "assets"), path.join(DIST, "assets"));

  const files = await renderSite({ root: ROOT, stamp });
  for (const [rel, html] of files) {
    const out = path.join(DIST, rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
  }
  console.log(`✓ ${files.length} сторінок зібрано за ${Date.now() - t0} мс → dist/`);
}

function watch() {
  let timer = null;
  const run = () => {
    clearTimeout(timer);
    timer = setTimeout(() => build().catch((e) => console.error("✗", e)), 120);
  };
  for (const dir of ["src", "assets"]) {
    fs.watch(path.join(ROOT, dir), { recursive: true }, (_e, file) => {
      if (file && isJunk(path.basename(file))) return;
      run();
    });
  }
  console.log("… стежу за змінами в src/ і assets/");
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".json": "application/json",
};

function serve() {
  http
    .createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const file = path.join(DIST, path.normalize(p).replace(/^(\.\.[/\\])+/, ""));
      if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("404");
      }
      res.writeHead(200, {
        "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      fs.createReadStream(file).pipe(res);
    })
    .listen(PORT, () => console.log(`→ http://localhost:${PORT}`));
}

await build();
if (args.has("--watch")) watch();
if (args.has("--serve")) serve();
