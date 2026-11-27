// Bargain Beacon — the hand-in program (Node 22, standard library only).
//
// It takes the static site in app/ and the screenshots in screenshots/ from
// this repository and hands them to the grader: both folders are copied into
// the output directory, and /output/dossier.json is written with buildDossier
// from the kit's vendored make.fun library (vendor/makefun-frontend.ts, left
// exactly as the kit shipped it — the scorer rebuilds the dossier with its
// own copy and the two must match byte for byte).
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });

// The whole site, as plain files: app/index.html plus its scripts, styles
// and deal data. No build step, no network at run time.
cpSync(join(repoRoot, "app"), join(outDir, "app"), { recursive: true });

// The screenshots, if they are there yet. The gate refuses more than four,
// or any one over 256 KiB, so buildDossier is told the same limits and
// refuses a bad set here instead of at grading time.
const shotsDir = join(outDir, "screenshots");
mkdirSync(shotsDir, { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), shotsDir, { recursive: true });
}

// The dossier the judge reads: the first load's files and bytes, the site's
// source, and the screenshots. Capped at 160 KiB of text, four screenshots,
// 993 app files and 16 MiB of app files — the scorer's own caps.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
