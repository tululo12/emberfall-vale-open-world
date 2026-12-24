// Emberfall Vale hand-in: copy game/ + screenshots/ to the output
// directory and write the kit dossier beside them. Runs from any cwd
// (the grader starts at /), so every path hangs off this file.
import { buildDossier } from "./vendor/makefun-game.ts";
import {
  chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || join(root, "out");

function relax(dir: string): void {
  // The collector reads outputs as another user: folders 0755, files
  // 0644, best-effort so a read-only corner never fails the hand-in.
  try { chmodSync(dir, 0o755); } catch { /* keep going */ }
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    try {
      if (statSync(p).isDirectory()) relax(p);
      else chmodSync(p, 0o644);
    } catch { /* keep going */ }
  }
}

mkdirSync(out, { recursive: true });
for (const part of ["game", "screenshots"]) {
  const src = join(root, part);
  if (!existsSync(src)) throw new Error("missing " + part + "/ beside main.ts");
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(root, {
  text_max_bytes: 1572864,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, "dossier.json"), dossier);
relax(out);
console.log("Emberfall Vale hand-in written to " + out +
  " (dossier " + dossier.length + " bytes)");
