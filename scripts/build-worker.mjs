import { execSync } from "node:child_process";

// Workers Builds runs npm run build before wrangler deploy. Reuse that Next
// output and leave local and Vercel builds on the normal Next.js path.
if (process.env.WORKERS_CI === "1") {
  execSync("opennextjs-cloudflare build --skipNextBuild", { stdio: "inherit" });
}
