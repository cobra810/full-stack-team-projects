/**
 * Deploy only the public part of this repository to Cloudflare Pages.
 *
 * The repo also contains tests, docs, screenshots and tooling that must NOT be
 * published on the website. Rather than rely on an ignore file, this script
 * copies the public files into a clean `.deploy/` staging folder and deploys
 * that, so nothing extra can leak to the live site.
 *
 * Usage:  npm run deploy
 *
 * Needs the CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID environment
 * variables (the token is read from the OpenBot vault, never hard-coded).
 */
import { cpSync, rmSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";

const OUT = ".deploy";
const PUBLIC_FILES = ["index.html", "assets", "data", "functions"];
const PROJECT = "full-stack-projects";

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const p of PUBLIC_FILES) cpSync(p, `${OUT}/${p}`, { recursive: true });

console.log(`Staged public files in ${OUT}/: ${PUBLIC_FILES.join(", ")}`);

// A single command string keeps this working on Windows (npx is a .cmd shim)
// without the child_process args deprecation warning. All values are constant.
execSync(`npx wrangler pages deploy ${OUT} --project-name=${PROJECT} --branch=main`, {
  stdio: "inherit",
});
