// Measures the faces in a pack's painted art and crops in on them so they sit
// where the Firefly deck has them on the card, clear of the name plates and
// rules text.
//
//   npm run fit-faces -- <pack> --check   # report only
//   npm run fit-faces -- <pack>           # rewrite the overrides
//   npm run fit-faces -- <pack> sheridan delenn   # only these keys
//
// Faces are found with macOS Vision (tools/faces.swift, run with `swift`), so
// this needs a Mac with the Xcode command-line tools. On the rendered cards a
// face box (brow to chin, without hair) centred at about 38 % of the height
// and about 24 % of the height tall matches the Firefly deck.
//
// This only ever crops and enlarges. It never shrinks a painting or fills
// edges with mirrored or stretched copies of it: that gives doubled hands,
// mirrored uniforms and symmetric backgrounds, which are not acceptable. A
// face that is already too large, or too close to the top edge to be moved up,
// is reported as "repaint wider": have Codex re-frame the painting as a wider
// shot (docs/making-a-deck.md, "Faces too low or too large"), then run this
// again. Images with no face, or only a small one (a crowd, a bystander), are
// left alone. Re-render the faces afterwards; git keeps the previous paintings.

import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { faceX } from './face-target'
import { PACK, PACK_DIR, ROOT } from './paths'

const args = process.argv.slice(2)
const KEYS = args.filter((a) => !a.startsWith('--')).slice(1)
const CHECK = args.includes('--check')
const OVERRIDE = join(PACK_DIR, 'override')

/** A pack's own target, art.json's `faces` block (e.g. Voyager, measured on
 *  the publisher's preview cards). */
const faces = (
	JSON.parse(readFileSync(join(PACK_DIR, 'art.json'), 'utf8')) as {
		faces?: { centre: number; height: number; centreSlack?: number; heightSlack?: number }
	}
).faces
/** Where a face sits on the Firefly cards, as fractions of the image height. */
const TARGET_CENTRE = faces?.centre ?? 0.38
const TARGET_HEIGHT = faces?.height ?? 0.245
/** The spread of the Firefly paintings: inside it a painting is left alone. */
const CENTRE_SLACK = faces?.centreSlack ?? 0.08
const HEIGHT_SLACK = faces?.heightSlack ?? 0.045
/** Width of the rendered card (585 CSS px at 2×): a crop narrower than this is upscaled. */
const CARD_WIDTH = 1170
/** How far a painting may be cropped in. A card-sized painting allows 1.45×
 *  (beyond that the crop gets visibly soft); a 2× master from codex-art.sh
 *  allows 2×, which still covers the card at full resolution. */
const maxZoom = (width: number): number =>
	Math.max(1.45, Math.min(2, width / CARD_WIDTH))
/** Smaller faces are crowds or bystanders, not the card's subject. */
const SUBJECT_HEIGHT = 0.12

/** Where each portrait's face goes across the card (art key → fraction). */
const ACROSS = new Map(
	(
		JSON.parse(readFileSync(join(PACK_DIR, 'pack.json'), 'utf8')) as {
			cards: ({ art?: string } & Parameters<typeof faceX>[0])[]
		}
	).cards
		.filter((c) => c.art !== undefined)
		.map((c) => [c.art as string, faceX(c)]),
)
/** How far off across a face may be before it is cropped or repainted. */
const ACROSS_SLACK = 0.04

const IMAGE = /^([a-z0-9-]+)\.(png|jpe?g|webp)$/
const files = readdirSync(OVERRIDE)
	.filter((f) => IMAGE.test(f) && !f.startsWith('board-'))
	.filter((f) => KEYS.length === 0 || KEYS.includes(f.replace(IMAGE, '$1')))
	.sort()

const out = execFileSync(
	'swift',
	[join(ROOT, 'tools', 'faces.swift'), ...files],
	{ cwd: OVERRIDE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
)

let changed = 0
let repaint = 0
for (const line of out.trim().split('\n')) {
	const [file = '', ...rest] = line.split(' ')
	if (rest[0] === 'none') continue
	const [w = 0, h = 0, , bottom = 0, cy = 0, fh = 0, cx = 0] = rest.map(Number)
	if (fh < SUBJECT_HEIGHT) continue
	const tx = ACROSS.get(file.replace(IMAGE, '$1')) ?? 0.5
	const report = `${file.padEnd(22)} centre ${cy.toFixed(2)}  height ${fh.toFixed(2)}  chin ${bottom.toFixed(2)}  across ${cx.toFixed(2)}/${tx.toFixed(2)}`
	if (
		Math.abs(cy - TARGET_CENTRE) <= CENTRE_SLACK &&
		Math.abs(fh - TARGET_HEIGHT) <= HEIGHT_SLACK &&
		Math.abs(cx - tx) <= ACROSS_SLACK
	) {
		console.log(`${report}  ok`)
		continue
	}
	// The crop, as a fraction of the image: enlarge the face to the target
	// height (never shrink), then place it at the target centre if the
	// painting reaches that far up.
	const zoom = Math.min(maxZoom(w), Math.max(1, TARGET_HEIGHT / fh))
	const ch = 1 / zoom
	const top = Math.min(Math.max(cy - TARGET_CENTRE * ch, 0), 1 - ch)
	const left = Math.min(Math.max(cx - tx * ch, 0), 1 - ch)
	const centre = (cy - top) / ch
	const height = fh / ch
	const across = (cx - left) / ch
	if (
		height > TARGET_HEIGHT + HEIGHT_SLACK ||
		Math.abs(centre - TARGET_CENTRE) > CENTRE_SLACK ||
		Math.abs(across - tx) > ACROSS_SLACK
	) {
		console.log(`${report}  → repaint wider (a crop gets it to centre ${centre.toFixed(2)}, height ${height.toFixed(2)})`)
		repaint++
		if (zoom === 1) continue
	} else {
		console.log(`${report}  → crop ${zoom.toFixed(2)}×${CHECK ? ' (--check)' : ''}`)
	}
	if (CHECK || zoom === 1) continue
	const path = join(OVERRIDE, file)
	const [cw, chPx] = [Math.round(w * ch), Math.round(h * ch)]
	execFileSync('magick', [
		path,
		'-crop',
		`${cw}x${chPx}+${Math.round(left * w)}+${Math.round(top * h)}`,
		'+repage',
		'-filter',
		'Lanczos',
		'-resize',
		`${w}x${h}!`,
		...(file.endsWith('.png') ? [] : ['-quality', '92']),
		path,
	])
	changed++
}
if (!CHECK) {
	console.log(`${changed} painting(s) cropped. Re-render: npm run cards -- ${PACK}`)
}
if (repaint) console.log(`${repaint} painting(s) need a wider repaint; see docs/making-a-deck.md.`)
