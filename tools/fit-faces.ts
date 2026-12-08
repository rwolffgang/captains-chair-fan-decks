// Measures the faces in a pack's painted art and moves them to where the
// Firefly deck has them, so they sit clear of the name plates and rules text.
//
//   npm run fit-faces -- <pack> --check   # report only
//   npm run fit-faces -- <pack>           # rewrite the overrides
//   npm run fit-faces -- <pack> sheridan delenn   # only these keys
//
// Faces are found with macOS Vision (tools/faces.swift, run with
// `swift`), so this needs a Mac with the Xcode command-line tools. On the
// Firefly paintings the face box (brow to chin, without hair) has its centre
// at about 41 % of the height and is about 23 % of the height tall. A painting
// whose face is taller than 27 % or whose centre is more than 5 % off (the
// spread of the Firefly paintings) is scaled about the face (down to 78 % at
// most) and moved so the face centre is at 41 %; the edges that open up are
// mirrored. Images with no face, or only a
// small one (a crowd, a bystander), are left alone. Re-render the faces
// afterwards; git keeps the previous paintings.

import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PACK, PACK_DIR, ROOT } from './paths'

const args = process.argv.slice(2)
const KEYS = args.filter((a) => !a.startsWith('--')).slice(1)
const CHECK = args.includes('--check')
const OVERRIDE = join(PACK_DIR, 'override')

/** Where the Firefly deck has its faces, as fractions of the image height. */
const TARGET_CENTRE = 0.41
const TARGET_HEIGHT = 0.235
const MAX_HEIGHT = 0.27
const CENTRE_SLACK = 0.05
const MIN_SCALE = 0.78
/** Smaller faces are crowds or bystanders, not the card's subject. */
const SUBJECT_HEIGHT = 0.12

const files = readdirSync(OVERRIDE)
	.filter((f) => /^[a-z0-9-]+\.png$/.test(f) && !f.startsWith('board-'))
	.filter((f) => KEYS.length === 0 || KEYS.includes(f.replace(/\.png$/, '')))
	.sort()

const out = execFileSync(
	'swift',
	[join(ROOT, 'tools', 'faces.swift'), ...files],
	{ cwd: OVERRIDE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
)

let changed = 0
for (const line of out.trim().split('\n')) {
	const [file = '', ...rest] = line.split(' ')
	if (rest[0] === 'none') continue
	const [w = 0, h = 0, , bottom = 0, cy = 0, fh = 0, cx = 0] = rest.map(Number)
	if (fh < SUBJECT_HEIGHT) continue
	const ok = fh <= MAX_HEIGHT && Math.abs(cy - TARGET_CENTRE) <= CENTRE_SLACK
	const scale = Math.max(MIN_SCALE, Math.min(1, TARGET_HEIGHT / fh))
	const report = `${file.padEnd(22)} centre ${cy.toFixed(2)}  height ${fh.toFixed(2)}  chin ${bottom.toFixed(2)}`
	if (ok) {
		console.log(`${report}  ok`)
		continue
	}
	console.log(
		`${report}  → scale ${scale.toFixed(2)}, centre ${TARGET_CENTRE}${CHECK ? ' (--check)' : ''}`,
	)
	if (CHECK) continue
	const px = cx * w
	const py = cy * h
	const path = join(OVERRIDE, file)
	execFileSync('magick', [
		path,
		'-virtual-pixel',
		'Mirror',
		'-filter',
		'Lanczos',
		'-distort',
		'SRT',
		`${px.toFixed(1)},${py.toFixed(1)} ${scale.toFixed(4)} 0 ${px.toFixed(1)},${(TARGET_CENTRE * h).toFixed(1)}`,
		path,
	])
	changed++
}
if (!CHECK) {
	console.log(
		`${changed} painting(s) refitted. Re-render: npm run cards -- ${PACK}`,
	)
}
