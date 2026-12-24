// Emberfall Vale hand-in: copy game/ and screenshots/ to the output
// directory and write dossier.json with the kit's buildDossier, byte for
// byte as the gate rebuilds it. Runs twice with identical output.
import { cpSync, mkdirSync, readdirSync, statSync, chmodSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) copyTree(src, dst);
    else cpSync(src, dst);
  }
}

// The grader collects /output as another user, so every directory we make
// stays traversable (0755) and every file readable (0644). The output root
// itself is never chmodded: it belongs to the grader, not to us.
function relaxInside(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    try {
      if (statSync(path).isDirectory()) {
        chmodSync(path, 0o755);
        relaxInside(path);
      } else {
        chmodSync(path, 0o644);
      }
    } catch {
      // A permission we cannot relax must never fail the hand-in.
    }
  }
}

mkdirSync(out, { recursive: true });
copyTree(join(root, "game"), join(out, "game"));
copyTree(join(root, "screenshots"), join(out, "screenshots"));
cpSync(join(root, "shots.json"), join(out, "shots.json"));
writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
relaxInside(out);
console.log("Emberfall Vale handed in: game/, screenshots/ and dossier.json written.");
