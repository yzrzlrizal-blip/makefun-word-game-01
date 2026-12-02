// main.ts — hands Letterfall in to make.fun (Node 22, standard library only).
//
// What it does, in order:
//   1. Copies this repo's game/ and screenshots/ into the output directory
//      (MAKEFUN_OUTPUT_DIR when set, otherwise /output).
//   2. Writes output/dossier.json with buildDossier from the vendored house
//      library at ./vendor/makefun-game.ts.
//   3. If the dossier library refuses the input, prints why and exits 1.
//
// Run it locally to check the entry before submitting:
//   mkdir -p /tmp/out && MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
// The run is deterministic: the same files always write the same dossier.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

// The folder this file lives in: game/ and screenshots/ sit beside it.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the gate scores against. Only text_max_bytes changes the dossier's
// bytes; the rest make this program fail exactly where the gate would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy a whole directory tree, creating the destination first. */
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

/** A one-line summary of what is wrong, for the refusal report. */
function describeInput(dir: string): string[] {
  const notes: string[] = [];
  const gameDir = join(dir, "game");
  const shotsDir = join(dir, "screenshots");
  if (!existsSync(join(gameDir, "index.html"))) {
    notes.push("game/index.html is missing");
  } else {
    const bytes = statSync(join(gameDir, "index.html")).size;
    if (bytes > INDEX_HTML_MAX_BYTES) notes.push(`game/index.html is ${bytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }
  if (!existsSync(shotsDir)) {
    notes.push("screenshots/ is missing");
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith(".")).sort();
    if (shots.length === 0) notes.push("screenshots/ holds no image");
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
      notes.push(`screenshots/ holds ${shots.length} images (max ${caps.screenshots?.max ?? DOSSIER_MAX_IMAGES})`);
    }
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      const shotCap = caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
      if (bytes > shotCap) notes.push(`screenshots/${name} is ${bytes} bytes (max ${shotCap})`);
    }
  }
  if (!existsSync(gameDir)) notes.push("game/ is missing");
  return notes;
}

mkdirSync(outputDir, { recursive: true });
copyTree(join(repoRoot, "game"), join(outputDir, "game"));
if (existsSync(join(repoRoot, "screenshots"))) {
  copyTree(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));
}

try {
  writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const notes = describeInput(outputDir);
  const lines = ["main.ts: no dossier.json written: buildDossier refused this entry."];
  for (const note of notes) lines.push(`  - ${note}`);
  lines.push(`  (buildDossier stopped at: ${err.message})`);
  console.error(lines.join("\n"));
  process.exitCode = 1;
}
