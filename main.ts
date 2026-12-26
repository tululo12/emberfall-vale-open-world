// Emberfall Vale v4 — entry builder.
// Copies the playable game and its screenshots into the output directory and
// writes the make.fun dossier beside them, byte for byte as the scorer's own
// buildDossier produces it. Safe to run from any working directory, twice,
// or as an unprivileged user: every path hangs off this file's own location
// or MAKEFUN_OUTPUT_DIR, and permission relaxing is best-effort only.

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

const root = dirname(fileURLToPath(import.meta.url));

// Where the entry lands: the grader's directory when it names one, else the
// platform's /output, else a local output/ beside this file so a plain
// `node main.ts` still works on a machine where /output is not writable.
function outputDir(): string {
  const named = process.env.MAKEFUN_OUTPUT_DIR;
  if (named && named.length > 0) return named;
  try {
    mkdirSync('/output', { recursive: true });
    return '/output';
  } catch {
    return join(root, 'output');
  }
}

// Best-effort permission relaxing over the output tree (directories 0755,
// files 0644) so the grader can read everything back whoever ran us.
// Never touches anything outside the output directory, never fatal.
function relax(dir: string): void {
  try {
    chmodSync(dir, 0o755);
  } catch {
    // A directory we cannot chmod is still readable in every known setup.
  }
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of names) {
    const path = join(dir, name);
    try {
      const info = statSync(path);
      if (info.isDirectory()) relax(path);
      else chmodSync(path, 0o644);
    } catch {
      // Skip anything that vanished or refuses; the dossier is what counts.
    }
  }
}

function main(): void {
  const out = outputDir();
  mkdirSync(out, { recursive: true });

  for (const part of ['game', 'screenshots']) {
    const from = join(root, part);
    if (!existsSync(from)) throw new Error(`entry is missing ${part}/ beside main.ts`);
    cpSync(from, join(out, part), { recursive: true, force: true });
  }

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  relax(out);
  console.log(`emberfall-vale: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
}

main();
