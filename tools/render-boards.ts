// Renders both sides of a fan-made custom pack's crew board with the board
// template (templates/board-template.html) and headless Chrome, laid out
// like the printed boards.
//
//   npm run boards -- <pack>               # 11 in wide print
//   npm run boards -- <pack> --width=280mm # another print size
//
// The tracks and missions come from packs/<pack>/board.json, the
// mission names and text from packs/<pack>/pack.json, the captain from
// the pack. The art across the top is, per side, the first that exists:
//   packs/<pack>/override/board-<basic|advanced>.<png|jpg|webp>
//   packs/<pack>/showcase/background-<1|2>.png   (Basic 1, Advanced 2)
// Its position and the frame lines' colour come from the `boards` block of
// packs/<pack>/art.json (falling back to `showcase.accent`).
// The boards are written to build/<pack>/board-<side>.jpg and listed
// in build/<pack>.images.json as `1<CODE>/BOARD-<SIDE>`, where the
// app's "Printed board" button finds them. For printing, each side also goes
// to work/<pack>/print/board-<side>.pdf (one page at the printed
// width, 11 in by default, the height at the boards' ratio) and .png (4500 px,
// on white). Like the faces they carry the STCC icons, so they stay local
// (gitignored).

import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { GAMEPLAY_TRAITS, SPECIES_TRAITS } from './traits'
import { iconSources, loadTemplate } from './template'
import { BUILD_DIR, IMAGE_MAP as MAP, PACK, PACK_DIR, STCC_DIR, WORK as WORK_DIR } from './paths'

/** Printed width of a board: the scans' 1500:1167 is US Letter landscape. */
const PRINT_WIDTH =
	process.argv.find((a) => a.startsWith('--width='))?.slice(8) ?? '11in'

const ICONS = join(STCC_DIR, 'icons')
const WORK = WORK_DIR
const HTML_DIR = join(WORK, 'html')
const OUT_DIR = BUILD_DIR
const IMAGE_MAP = MAP
const PRINT_DIR = join(WORK, 'print')

const CHROME =
	process.env.CHROME_PATH ??
	[
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
		'/Applications/Chromium.app/Contents/MacOS/Chromium',
		'/usr/bin/google-chrome',
		'/usr/bin/chromium',
	].find((p) => existsSync(p))

type Side = 'BASIC' | 'ADVANCED'

interface BoardDef {
	deck: string
	side: Side
	tracks: {
		specialty: string
		multipliers: { step: number; value: number }[]
	}[]
	missions: { index: number; cardId: string; vp: number; traits?: string[] }[]
	/** a crew with one Collective track instead of the three (BQN) */
	collective?: {
		start: number
		max: number
		multipliers: { step: number; value: number }[]
		bonuses: { at: number; effect: { k: string; res?: string } }[]
	}
}

/** What a Collective bonus gives, as the icon key the template draws. */
function bonusIcon(effect: { k: string; res?: string }): string {
	if (effect.k === 'DRONE') return 'drone'
	if (effect.k === 'GAIN_ACTION') return 'action'
	if (effect.k === 'GAIN_RESOURCE' && effect.res === 'GLO') return 'glory'
	if (effect.k === 'GAIN_RESOURCE' && effect.res === 'DIL') return 'dilithium'
	if (effect.k === 'GAIN_RESOURCE' && effect.res === 'LAT') return 'latinum'
	throw new Error(`no board icon for a Collective bonus ${JSON.stringify(effect)}`)
}

interface PackCard {
	name: string
	suit: string
	card_number: string
	text: Record<string, string>
}

interface BoardsSpec {
	/** CSS background-position of the art, per side or for both */
	position?: string | Partial<Record<'basic' | 'advanced', string>>
	/** colour of the frame lines over the art */
	accent?: string
	/** the name plate, when the captain's surname isn't the right word */
	captain?: string
}

const traitKey = (id: string): string => id.toLowerCase().replace(/_/g, ' ')

/** A mission's reward as one side prints it. Both sides share the pack's record,
 *  but the Basic side plays without a Journey: it leaves out the sentence that
 *  starts "With the Journey,". */
const rewardOn = (side: Side, reward: string): string =>
	side === 'BASIC' ? reward.replace(/\s*With the Journey,[^.]*\./, '') : reward

async function artFor(side: Side): Promise<string | null> {
	const key = side.toLowerCase()
	const override = join(PACK_DIR, 'override')
	if (existsSync(override)) {
		const hit = (await readdir(override)).find((f) =>
			new RegExp(`^board-${key}\\.(png|jpe?g|webp)$`, 'i').test(f),
		)
		if (hit !== undefined) return pathToFileURL(join(override, hit)).href
	}
	const showcase = join(PACK_DIR, 'showcase')
	const files = existsSync(showcase) ? await readdir(showcase) : []
	const n = side === 'BASIC' ? 1 : 2
	const hit =
		files.find((f) => new RegExp(`^background-${n}\\.(png|jpe?g)$`).test(f)) ??
		files.find((f) => /^background\.(png|jpe?g)$/.test(f))
	return hit === undefined ? null : pathToFileURL(join(showcase, hit)).href
}

/** Run headless Chrome on `html` until it has written `out`. */
function chrome(html: string, out: string, args: string[]): void {
	rmSync(out, { force: true })
	try {
		execFileSync(
			CHROME!,
			[
				'--headless=new',
				'--disable-gpu',
				'--hide-scrollbars',
				'--allow-file-access-from-files',
				'--virtual-time-budget=8000',
				`--user-data-dir=${join(WORK, 'chrome-profile')}`,
				...args,
				pathToFileURL(html).href,
			],
			{ stdio: 'ignore', timeout: 90_000, killSignal: 'SIGKILL' },
		)
	} catch (err) {
		// Chrome often writes its output, then fails its own teardown
		if (!existsSync(out)) throw err
	}
}

/** A screenshot at `scale` × 1500 × 1167 px. */
function shoot(html: string, png: string, scale = 1): void {
	chrome(html, png, [
		`--force-device-scale-factor=${scale}`,
		'--window-size=1500,1167',
		`--screenshot=${png}`,
	])
}

/** `11in` / `280mm` → [width, height] in that unit, at the boards' ratio. */
function printSize(width: string): [string, string] {
	const m = /^(\d+(?:\.\d+)?)(in|mm|cm)$/.exec(width)
	if (m === null) throw new Error(`--width=${width}: use e.g. 11in or 280mm`)
	const w = Number(m[1])
	return [`${w}${m[2]}`, `${((w * 1167) / 1500).toFixed(3)}${m[2]}`]
}

/** A PDF page at the printed size holding the high-resolution render. (The
 *  board printed straight to PDF keeps text as vector, but macOS Preview draws
 *  boxes behind its white text; an image prints the same everywhere.) */
function printPage(png: string, width: string): string {
	const [w, h] = printSize(width)
	return `<!doctype html><html><head><style>@page{size:${w} ${h};margin:0}html,body{margin:0;background:#fff}img{display:block;width:${w};height:${h}}</style></head><body><img src="${pathToFileURL(png).href}"></body></html>`
}

/** PNG → JPEG with macOS `sips` when available, like the faces; else PNG. */
function compress(png: string): string {
	const jpg = png.replace(/\.png$/, '.jpg')
	try {
		execFileSync(
			'sips',
			['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', png, '--out', jpg],
			{ stdio: 'ignore' },
		)
		rmSync(png, { force: true })
		return jpg
	} catch {
		return png
	}
}

async function main(): Promise<void> {
	if (CHROME === undefined)
		throw new Error('Chrome/Chromium not found — set CHROME_PATH')
	if (!existsSync(join(ICONS, 'focus', 'research.svg')))
		throw new Error('STCC icons missing — run `npm run fetch-stcc` first')

	const pack = JSON.parse(
		await readFile(join(PACK_DIR, 'pack.json'), 'utf8'),
	) as { deck: string; cards: PackCard[] }
	const manifest = JSON.parse(
		await readFile(join(PACK_DIR, 'art.json'), 'utf8'),
	) as { boards?: BoardsSpec; showcase?: { accent?: string } }
	const boards = JSON.parse(
		await readFile(
			join(PACK_DIR, 'board.json'),
			'utf8',
		),
	) as BoardDef[]

	const captain = pack.cards.find((c) => c.suit === 'Captain')
	if (captain === undefined) throw new Error(`${PACK} has no Captain`)
	const surname = captain.name.split(/\s+/).pop()!.toUpperCase()
	const byNumber = new Map(pack.cards.map((c) => [c.card_number, c]))

	const traitGroup: Record<string, string> = {}
	for (const t of SPECIES_TRAITS) traitGroup[traitKey(t)] = 'species'
	for (const t of GAMEPLAY_TRAITS)
		traitGroup[traitKey(t)] = t === 'WILDCARD' ? 'variable' : 'other'

	const spec = manifest.boards ?? {}
	const plate = spec.captain ?? surname
	const accent = spec.accent ?? manifest.showcase?.accent ?? '#f29a3a'
	const position = (side: Side): string =>
		typeof spec.position === 'string'
			? spec.position
			: (spec.position?.[side === 'BASIC' ? 'basic' : 'advanced'] ?? '50% 30%')

	const template = await loadTemplate('board-template.html')
	const icons = await iconSources()
	await mkdir(HTML_DIR, { recursive: true })
	await mkdir(OUT_DIR, { recursive: true })
	const images = existsSync(IMAGE_MAP)
		? (JSON.parse(await readFile(IMAGE_MAP, 'utf8')) as Record<string, string>)
		: {}

	for (const board of boards) {
		const missions = [...board.missions]
			.sort((a, b) => a.index - b.index)
			.map((m) => {
				const card = byNumber.get(m.cardId)
				if (card === undefined)
					throw new Error(`${m.cardId} is not in packs/${PACK}/pack.json`)
				return {
					title: card.name,
					vp: m.vp,
					traits: m.traits ?? [],
					goal: card.text.goal ?? '',
					reward: rewardOn(board.side, card.text.reward ?? ''),
				}
			})
		const data = {
			side: board.side,
			captain: plate,
			art: await artFor(board.side),
			artPosition: position(board.side),
			accent,
			missions,
			tracks: board.tracks.map((t) => ({
				specialty: t.specialty,
				multipliers: Object.fromEntries(
					t.multipliers.map((m) => [m.step, m.value]),
				),
			})),
			collective:
				board.collective === undefined
					? null
					: {
							start: board.collective.start,
							max: board.collective.max,
							multipliers: Object.fromEntries(
								board.collective.multipliers.map((m) => [m.step, m.value]),
							),
							bonuses: Object.fromEntries(
								board.collective.bonuses.map((b) => [b.at, bonusIcon(b.effect)]),
							),
						},
		}
		const name = `board-${board.side.toLowerCase()}`
		const inject = `<script>window.ICON_BASE=${JSON.stringify(pathToFileURL(ICONS).href)};window.ICON_SVG=${JSON.stringify(icons)};window.TRAIT_GROUP=${JSON.stringify(traitGroup)};window.BOARD=${JSON.stringify(data)}</script>`
		const html = join(HTML_DIR, `${name}.html`)
		await writeFile(html, template.replace('<body>', () => `<body>${inject}`))
		const png = join(OUT_DIR, `${name}.png`)
		shoot(html, png)
		const file = compress(png)
		images[`1${pack.deck}/BOARD-${board.side}`] =
			`${PACK}/${file.split('/').pop()}`

		// for printing: a 4500 px PNG on white (≈410 dpi at 11 in) and a PDF
		// page at the printed size holding it
		await mkdir(PRINT_DIR, { recursive: true })
		const big = join(PRINT_DIR, `${name}.png`)
		const whiteHtml = join(HTML_DIR, `${name}.white.html`)
		await writeFile(
			whiteHtml,
			template.replace(
				'<body>',
				() =>
					`<style>html,body{background:#fff!important}</style><body>${inject}`,
			),
		)
		shoot(whiteHtml, big, 3)
		const pageHtml = join(HTML_DIR, `${name}.print.html`)
		await writeFile(pageHtml, printPage(big, PRINT_WIDTH))
		const pdf = join(PRINT_DIR, `${name}.pdf`)
		chrome(pageHtml, pdf, ['--no-pdf-header-footer', `--print-to-pdf=${pdf}`])
		console.log(`  ${board.side} → ${file}, print/${name}.pdf + .png`)
	}
	await writeFile(IMAGE_MAP, `${JSON.stringify(images, null, '\t')}\n`)
}

main().catch((err: unknown) => {
	console.error(err)
	process.exit(1)
})
