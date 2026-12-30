// Builds a print-shop PDF for a published pack: the card faces imposed as many
// to a sheet as fit at true card size, abutting on a shared cut grid with crop
// marks in the margins. Made for a print service that charges by the sheet, so
// it packs the sheet (A4 portrait fits a 3 × 3 grid of poker-size cards, nine
// to a page); a guillotine cuts straight down the grid lines.
//
//   npm run print                       # every published pack, A4
//   npm run print -- voyager borg       # just these packs
//   npm run print -- voyager --paper=letter
//   npm run print -- voyager --trim=63x88mm
//
// It reads the served records (<pack>.json) and faces (img/<pack>/<filename>),
// so it prints exactly what the site shows. The three board missions have no
// face (filename null, printed on the crew board) and are skipped. Output:
//   print/<pack>-<paper>.pdf
// There is no bleed: the faces fill their frame and cards abut, so each inner
// cut is one straight line shared by both neighbours. The faces' corners are
// rounded and transparent, so a straight cut leaves tiny white corners — round
// them with a corner punch, as print-and-play cards usually are.

import { execFileSync } from 'node:child_process'
import { existsSync, rmSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const PRINT_DIR = join(ROOT, 'print')
const HTML_DIR = join(ROOT, 'work', 'print-html')

const CHROME =
	process.env.CHROME_PATH ??
	[
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
		'/Applications/Chromium.app/Contents/MacOS/Chromium',
		'/usr/bin/google-chrome',
		'/usr/bin/chromium',
		'/usr/bin/chromium-browser',
	].find((p) => existsSync(p))

const args = process.argv.slice(2)
const flag = (name: string): string | undefined =>
	args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const packsWanted = args.filter((a) => !a.startsWith('--'))

/** Paper size in mm. */
const PAPERS: Record<string, { w: number; h: number }> = {
	a4: { w: 210, h: 297 },
	letter: { w: 215.9, h: 279.4 },
}
const PAPER = (flag('paper') ?? 'a4').toLowerCase()
if (!(PAPER in PAPERS)) throw new Error(`--paper: a4 or letter, not ${PAPER}`)

/** Trim (final card) size in mm. Default 2.5 × 3.5 in, the standard "poker"
 *  playing-card size the faces are drawn at (1170 × 1636, same 0.715 ratio). */
function parseTrim(s: string | undefined): { w: number; h: number } {
	if (s === undefined) return { w: 63.5, h: 88.9 }
	const m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)mm$/.exec(s)
	if (m === null) throw new Error(`--trim: e.g. 63.5x88.9mm, not ${s}`)
	return { w: Number(m[1]), h: Number(m[2]) }
}
const TRIM = parseTrim(flag('trim'))

interface Card {
	name: string
	card_number: string
	filename: string | null
}

interface PackMeta {
	pack: string
	title: string
	json: string
}

/** The cut marks and the footer for one sheet, as absolutely-positioned mm. */
function marks(
	paper: { w: number; h: number },
	grid: { cols: number; rows: number; x0: number; y0: number },
	title: string,
	page: number,
	pages: number,
): string {
	const { x0, y0, cols, rows } = grid
	const gw = cols * TRIM.w
	const gh = rows * TRIM.h
	const len = Math.min(5, x0 - 1, y0 - 1) // mark length, kept inside the margin
	const line = (
		x: number,
		y: number,
		w: number,
		h: number,
	): string => `<div class="mk" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm"></div>`
	const out: string[] = []
	for (let c = 0; c <= cols; c++) {
		const x = x0 + c * TRIM.w
		out.push(line(x, y0 - len, 0, len)) // top margin
		out.push(line(x, y0 + gh, 0, len)) // bottom margin
	}
	for (let r = 0; r <= rows; r++) {
		const y = y0 + r * TRIM.h
		out.push(line(x0 - len, y, len, 0)) // left margin
		out.push(line(x0 + gw, y, len, 0)) // right margin
	}
	const foot = `<div class="foot" style="top:${paper.h - y0 / 2}mm">${title} · trim ${TRIM.w} × ${TRIM.h} mm · cut on the marks · page ${page}/${pages} · fan-made, non-commercial</div>`
	return out.join('') + foot
}

function sheet(
	cards: Card[],
	pack: string,
	paper: { w: number; h: number },
	grid: { cols: number; rows: number; x0: number; y0: number },
	title: string,
	page: number,
	pages: number,
): string {
	const { x0, y0, cols } = grid
	const cells = cards
		.map((card, i) => {
			const col = i % cols
			const row = Math.floor(i / cols)
			const x = x0 + col * TRIM.w
			const y = y0 + row * TRIM.h
			const src = pathToFileURL(join(ROOT, 'img', pack, card.filename!)).href
			return `<img class="card" style="left:${x}mm;top:${y}mm;width:${TRIM.w}mm;height:${TRIM.h}mm" src="${src}" alt="">`
		})
		.join('')
	return `<section class="page">${cells}${marks(paper, grid, title, page, pages)}</section>`
}

/** Run headless Chrome to print `html` to `pdf`. */
function printPdf(html: string, pdf: string): void {
	rmSync(pdf, { force: true })
	try {
		execFileSync(
			CHROME!,
			[
				'--headless=new',
				'--disable-gpu',
				'--no-pdf-header-footer',
				'--allow-file-access-from-files',
				'--virtual-time-budget=15000',
				`--user-data-dir=${join(ROOT, 'work', 'chrome-profile-print')}`,
				`--print-to-pdf=${pdf}`,
				pathToFileURL(html).href,
			],
			{ stdio: 'ignore', timeout: 120_000, killSignal: 'SIGKILL' },
		)
	} catch (err) {
		// Chrome often writes the PDF, then fails its own teardown
		if (!existsSync(pdf)) throw err
	}
}

async function renderPack(meta: PackMeta): Promise<void> {
	const paper = PAPERS[PAPER]!
	const cols = Math.floor(paper.w / TRIM.w)
	const rows = Math.floor(paper.h / TRIM.h)
	if (cols < 1 || rows < 1)
		throw new Error(`a card (${TRIM.w} × ${TRIM.h} mm) does not fit ${PAPER}`)
	const perPage = cols * rows
	const x0 = (paper.w - cols * TRIM.w) / 2
	const y0 = (paper.h - rows * TRIM.h) / 2
	const grid = { cols, rows, x0, y0 }

	const records = JSON.parse(
		await readFile(join(ROOT, meta.json), 'utf8'),
	) as Card[]
	const cards = records.filter((c) => c.filename !== null)
	if (cards.length === 0) {
		console.log(`  ${meta.pack}: no faces, skipped`)
		return
	}
	for (const c of cards) {
		const face = join(ROOT, 'img', meta.pack, c.filename!)
		if (!existsSync(face)) throw new Error(`missing face ${face}`)
	}

	const pages: Card[][] = []
	for (let i = 0; i < cards.length; i += perPage)
		pages.push(cards.slice(i, i + perPage))

	const body = pages
		.map((p, i) => sheet(p, meta.pack, paper, grid, meta.title, i + 1, pages.length))
		.join('')
	const doc = `<!doctype html><html><head><meta charset="utf-8"><style>
@page { size: ${paper.w}mm ${paper.h}mm; margin: 0 }
* { margin: 0; padding: 0; box-sizing: border-box }
html, body { background: #fff }
.page { position: relative; width: ${paper.w}mm; height: ${paper.h}mm; overflow: hidden; break-after: page; page-break-after: always }
.page:last-child { break-after: auto; page-break-after: auto }
.card { position: absolute; display: block; object-fit: fill; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.mk { position: absolute; background: #000; outline: 0 }
.mk[style*="width:0mm"] { width: 0.18mm !important }
.mk[style*="height:0mm"] { height: 0.18mm !important }
.foot { position: absolute; left: 0; width: 100%; text-align: center; font: 6pt/1 -apple-system, Arial, sans-serif; color: #000 }
</style></head><body>${body}</body></html>`

	await mkdir(HTML_DIR, { recursive: true })
	await mkdir(PRINT_DIR, { recursive: true })
	const html = join(HTML_DIR, `${meta.pack}-${PAPER}.html`)
	await writeFile(html, doc)
	const pdf = join(PRINT_DIR, `${meta.pack}-${PAPER}.pdf`)
	printPdf(html, pdf)
	console.log(
		`  ${meta.pack}: ${cards.length} cards, ${cols}×${rows}/sheet → print/${meta.pack}-${PAPER}.pdf (${pages.length} page${pages.length === 1 ? '' : 's'})`,
	)
}

async function main(): Promise<void> {
	if (CHROME === undefined)
		throw new Error('Chrome/Chromium not found — set CHROME_PATH')
	const manifest = JSON.parse(
		await readFile(join(ROOT, 'manifest.json'), 'utf8'),
	) as { packs: PackMeta[] }
	const metas = manifest.packs.filter(
		(p) => packsWanted.length === 0 || packsWanted.includes(p.pack),
	)
	if (metas.length === 0)
		throw new Error(`no such pack: ${packsWanted.join(', ')}`)
	console.log(`print PDFs (${PAPER}, trim ${TRIM.w} × ${TRIM.h} mm):`)
	for (const meta of metas) await renderPack(meta)
}

main().catch((err: unknown) => {
	console.error(err)
	process.exit(1)
})
