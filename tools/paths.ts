// Where everything lives. Committed sources are in packs/<pack>/; downloads,
// stills and scratch in work/ and renders in build/ (both gitignored);
// `npm run publish` copies the renders into the served img/ tree.

import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')

/** The pack named on the command line (first non-flag argument). */
export const PACK = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'firefly'

/** packs/<pack>/: pack.json, art.json, board.json, override/, showcase/ */
export const PACK_DIR = join(ROOT, 'packs', PACK)
/** work/<pack>/: downloaded art, likeness stills, Chrome/Codex scratch, prompt kit. Never committed. */
export const WORK = join(ROOT, 'work', PACK)
/** build/<pack>/: rendered faces, boards, template-blank, showcase renders. */
export const BUILD_DIR = join(ROOT, 'build', PACK)
/** build/<pack>.images.json: card number → rendered face. */
export const IMAGE_MAP = join(ROOT, 'build', `${PACK}.images.json`)
/** work/stcc/: the STCC game icons and a few printed cards (`npm run fetch-stcc`). */
export const STCC_DIR = join(ROOT, 'work', 'stcc')
export const TEMPLATES = join(ROOT, 'templates')
