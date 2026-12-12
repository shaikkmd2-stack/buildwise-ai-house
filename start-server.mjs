import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const PUBLIC_DIR = path.resolve(__dirname, ".output/public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

// Lazily load SSR handler if available
let ssrHandler = null;
async function getSsrHandler() {
  if (ssrHandler !== null) return ssrHandler;
  try {
    const serverEntryPath = path.resolve(__dirname, ".output/server/index.mjs");
    if (fs.existsSync(serverEntryPath)) {
      const mod = await import(serverEntryPath);
      ssrHandler = mod.default || mod;
    }
  } catch (err) {
    console.warn("Could not load SSR handler, falling back to static server:", err.message);
  }
  return ssrHandler;
}

function resolveStaticFile(reqPath) {
  const cleanPath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, "");

  // 1. Direct path
  let candidate = path.join(PUBLIC_DIR, cleanPath);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  // 2. Trailing index.html (e.g. /about -> /about/index.html)
  candidate = path.join(PUBLIC_DIR, cleanPath, "index.html");
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  // 3. .html extension (e.g. /about -> /about.html)
  candidate = path.join(PUBLIC_DIR, `${cleanPath}.html`);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  return null;
}

function serveStaticFile(filePath, res, reqMethod = "GET") {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const stat = fs.statSync(filePath);

  const headers = {
    "Content-Type": contentType,
    "Content-Length": stat.size,
  };

  if (filePath.includes("/assets/")) {
    headers["Cache-Control"] = "public, max-age=31536000, immutable";
  } else {
    headers["Cache-Control"] = "public, max-age=0, must-revalidate";
  }

  res.writeHead(200, headers);
  if (reqMethod === "HEAD") {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    // Health check endpoint for Cloud Run
    if (pathname === "/_health" || pathname === "/health" || pathname === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    // 1. Check if a static asset/prerendered HTML file exists
    const staticFile = resolveStaticFile(pathname);
    if (staticFile) {
      serveStaticFile(staticFile, res, req.method);
      return;
    }

    // 2. Try SSR Handler
    const handler = await getSsrHandler();
    if (handler && typeof handler.fetch === "function") {
      try {
        const fullUrl = `http://${req.headers.host || "localhost"}${req.url}`;
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
          if (v !== undefined) {
            if (Array.isArray(v)) {
              for (const item of v) headers.append(k, item);
            } else {
              headers.set(k, v);
            }
          }
        }

        const webReq = new Request(fullUrl, {
          method: req.method,
          headers,
          body: req.method !== "GET" && req.method !== "HEAD" ? req : undefined,
          duplex: req.method !== "GET" && req.method !== "HEAD" ? "half" : undefined,
        });

        const webRes = await handler.fetch(webReq, {}, { waitUntil() {} });
        if (webRes && webRes.status < 400) {
          const responseHeaders = {};
          webRes.headers.forEach((val, key) => {
            responseHeaders[key] = val;
          });
          res.writeHead(webRes.status, responseHeaders);
          if (webRes.body) {
            const reader = webRes.body.getReader();
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              res.write(value);
            }
          }
          res.end();
          return;
        }
      } catch (ssrError) {
        console.warn("SSR render error for", pathname, ssrError.message);
      }
    }

    // 3. Fallback to index.html (SPA Fallback)
    const spaFallback = path.join(PUBLIC_DIR, "index.html");
    if (fs.existsSync(spaFallback)) {
      serveStaticFile(spaFallback, res, req.method);
      return;
    }

    // 4. Final 404
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
  } catch (err) {
    console.error("Server error:", err);
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("500 Internal Server Error");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`BUILDWISE AI Production Server listening on http://${HOST}:${PORT}`);
});
