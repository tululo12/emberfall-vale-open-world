// Emberfall Vale — entry point for the make.fun grader.
// Copies the game, its screenshots and shots.json into the output
// directory, then writes dossier.json with the vendored library so the
// scorer sees exactly the tree that was submitted.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve everything from this file's own directory: the grader may run
// with any working directory (including /), so cwd is never trusted.
const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const src = join(root, name);
  if (existsSync(src)) {
    cpSync(src, join(outDir, name), { recursive: true, force: true });
  }
}
const shotsSrc = join(root, 'shots.json');
if (existsSync(shotsSrc)) {
  cpSync(shotsSrc, join(outDir, 'shots.json'), { force: true });
}

// The dossier must equal what the scorer rebuilds from game/ and
// screenshots/, so it is produced by the same vendored function with
// the campaign caps from the library header.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Relax permissions below the output root so the scorer (which may run
// as another user, e.g. nobody) can read every copied file. The root
// itself is left untouched, and failures here never fail the entry.
function relax(dir: string): void {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry);
    try {
      const st = statSync(path);
      if (st.isDirectory()) {
        chmodSync(path, 0o755);
        relax(path);
      } else {
        chmodSync(path, 0o644);
      }
    } catch {
      // best effort only
    }
  }
}
try {
  relax(outDir);
} catch {
  // best effort only
}

console.log('Emberfall Vale: game, screenshots, shots.json and dossier.json written to ' + outDir);
