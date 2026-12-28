import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readdirSync, writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
execFileSync(process.execPath, [require.resolve("next/dist/bin/next"), "build"], {
  env: { ...process.env, PAGES_EXPORT: "1", NEXT_BUILD_DIR: ".next" },
  stdio: "inherit",
});

// Keep manifests at stable URLs revalidatable. Only versioned directories
// can safely use the same year-long cache as the Next server.
const versioned = readdirSync("out/showroom", { withFileTypes: true })
  .filter(entry => entry.isDirectory() && /-[a-f0-9]{8,}(?:-|$)/.test(entry.name))
  .map(entry => `/showroom/${entry.name}/*`);
const rules = ["/_next/static/*", ...versioned].map(path =>
  `${path}\n  Cache-Control: public, max-age=31536000, immutable\n`);
writeFileSync("out/_headers", rules.join(""));
