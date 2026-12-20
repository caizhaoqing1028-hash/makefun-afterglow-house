// Afterglow House hands itself in (Node 22, standard library only). The game is game/: static files
// a desktop browser opens offline, three.js vendored as game/vendor/three.module.min.js, and the
// rest our own modules, one rule of the house per file. This program copies game/ and the four
// screenshots to /output and writes /output/dossier.json, the summary the judge reads, with the
// kit's own make.fun library (vendor/makefun-game.ts, unchanged). Both runs write the same bytes.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The gate's caps for this bounty: 4 screenshots of at most 256 KiB, game/ within 993 entries and 48 MiB. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copies the house and its screenshots beside the dossier. */
function handIn(): void {
  mkdirSync(output, { recursive: true });
  cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });
  mkdirSync(join(output, 'screenshots'), { recursive: true });
  if (existsSync(join(root, 'screenshots'))) cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });
}

/** Lists what is over a cap, so a refusal says which file to shrink (buildDossier names only the first). */
function overCaps(): string[] {
  const notes: string[] = [];
  const shots = join(output, 'screenshots');
  const names = existsSync(shots) ? readdirSync(shots).filter((n) => !n.startsWith('.')).sort() : [];
  if (names.length < 3 || names.length > 4) notes.push(`screenshots/ holds ${names.length} images; the gate wants 3 or 4`);
  for (const name of names) {
    const bytes = statSync(join(shots, name)).size;
    if (bytes > CAPS.screenshots!.max_bytes!) notes.push(`screenshots/${name} is ${bytes} bytes, over 262144`);
  }
  return notes;
}

handIn();
try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(['main.ts: no dossier.json written:', ...overCaps().map((n) => `  ${n}`), `  (${err.message})`].join('\n'));
  process.exitCode = 1;
}
