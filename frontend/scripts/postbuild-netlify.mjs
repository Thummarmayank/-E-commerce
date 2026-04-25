import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const normalizeBaseUrl = (value = "") =>
  value
    .trim()
    .replace(/^(https?:\/\/)-/, "$1")
    .replace(/\/$/, "");

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, "..");
const distDir = path.join(frontendRoot, "dist");
const redirectsPath = path.join(distDir, "_redirects");

const proxyTarget = normalizeBaseUrl(process.env.NETLIFY_API_PROXY_TARGET || process.env.VITE_API_BASE_URL);
const isNetlifyBuild = String(process.env.NETLIFY || "").toLowerCase() === "true";

if (isNetlifyBuild && !proxyTarget) {
  console.error("Netlify build failed: set NETLIFY_API_PROXY_TARGET (preferred) or VITE_API_BASE_URL to your backend /api URL.");
  process.exit(1);
}

const redirectRules = [];

if (proxyTarget) {
  redirectRules.push(`/api/* ${proxyTarget}/:splat 200`);
}

redirectRules.push("/* /index.html 200");

await mkdir(distDir, { recursive: true });
await writeFile(redirectsPath, `${redirectRules.join("\n")}\n`, "utf8");

console.log(`[postbuild-netlify] Wrote ${redirectsPath}`);
if (proxyTarget) {
  console.log(`[postbuild-netlify] Proxying /api/* to ${proxyTarget}`);
}
