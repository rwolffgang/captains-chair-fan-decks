// Renders showcase images of a fan-made custom pack: a hero banner, the full
// crew and a portrait social post, built from the rendered faces in
// build/<pack>/ over a painted background.
//
//   npm run showcase -- <pack> --background   # paint background variants with Codex
//   npm run showcase -- <pack>                # render the three images
//
// The deck's copy, colours, fanned cards and background prompt are the
// `showcase` block of packs/<pack>/art.json. The backgrounds are
// committed with the art sources; the renders show the faces (so the STCC
// icons) and stay local (gitignored), like the faces:
//   packs/<pack>/showcase/background-<n>.png   Codex variants
//   packs/<pack>/showcase/background.png       the one you picked (wins)
//   build/<pack>/showcase/{hero,crew,social}.png

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { localFontsCss } from './fonts'
import { BUILD_DIR, PACK, PACK_DIR, WORK } from './paths'

const ARGS = process.argv.slice(2)
const PAINT = ARGS.includes('--background')
const VARIANTS = Number(
	ARGS.find((a) => a.startsWith('--variants='))?.split('=')[1] ?? 3,
)

const FACES = BUILD_DIR
const OUT = join(BUILD_DIR, 'showcase')
/** packs/<pack>/showcase/: the painted backgrounds (committed) */
const BG_DIR = join(PACK_DIR, 'showcase')
const CODEX =
	process.env.CODEX ??
	'/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex'
const CHROME =
	process.env.CHROME_PATH ??
	[
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
		'/Applications/Chromium.app/Contents/MacOS/Chromium',
		'/usr/bin/google-chrome',
		'/usr/bin/chromium',
	].find((p) => existsSync(p))

interface Showcase {
	/** small caps line above the title, e.g. "Firefly" */
	eyebrow: string
	/** the big title, usually the flagship */
	title: string
	/** the captain line under it */
	subtitle: string
	/** two sentences of theme; HTML entities allowed */
	pitch: string
	/** seven card numbers ("01"…), left to right; the middle one is the hero */
	fan: string[]
	/** title gradient and highlights */
	accent: string
	/** second colour of the rule under the subtitle */
	accent2: string
	/** "r,g,b" of the dark tint behind the text */
	shade: string
	/** optional extra chip, e.g. "47.8% vs. the box decks" */
	stat?: string
	/** the Codex prompt for the background (no people, text or logos) */
	background: string
}

interface PackCard {
	name: string
	suit: string
	card_number: string
}

const esc = (s: string): string => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')

function rgba(hex: string, a: number): string {
	const n = parseInt(hex.slice(1), 16)
	return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

// ---------------------------------------------------------------- background

function paintBackgrounds(sc: Showcase, look?: string): void {
	// A pack with its own `look` (a cartoon deck) gets that style and the kit's
	// style cards as references, instead of the printed cards' painted look.
	const styleDir = join(WORK, 'prompt-kit', 'style')
	const styles =
		look !== undefined && existsSync(styleDir)
			? readdirSync(styleDir)
					.filter((f) => /^style-\d+\.jpg$/.test(f))
					.sort()
					.map((f) => join(styleDir, f))
			: []
	const style =
		look === undefined
			? 'Painterly sci-fi card-game art style'
			: `Art style: ${look}${styles.length > 0 ? `. The attached images are printed cards whose look you must match (only their style: no people, text or card frames)` : ''}`
	const prompt = `Use your image generation tool to create exactly one wide 16:9 cinematic background, with no people, no text and no logos: ${sc.background}. ${style}. A darker vignette at the edges and a calmer, darker lower half where cards will be laid over it.`
	for (let i = 1; i <= VARIANTS; i++) {
		const name = `background-${i}.png`
		console.log(`== painting ${name}`)
		try {
			// the prompt goes in on stdin: `-i` takes several files and would swallow it
			execFileSync(
				CODEX,
				[
					'exec',
					'--skip-git-repo-check',
					'-s',
					'workspace-write',
					'-C',
					BG_DIR,
					...styles.flatMap((f) => ['-i', f]),
				],
				{
					input: `${prompt} Save it as the PNG file ${name} in the current directory. Do not do anything else.`,
					stdio: ['pipe', 'ignore', 'ignore'],
					timeout: 15 * 60_000,
				},
			)
		} catch {
			console.log('   codex failed')
		}
		console.log(existsSync(join(BG_DIR, name)) ? '   saved' : '   NO IMAGE')
	}
	console.log(
		`Pick one: cp ${join(BG_DIR, 'background-N.png')} ${join(BG_DIR, 'background.png')}`,
	)
}

async function backgroundCss(): Promise<string> {
	const files = existsSync(BG_DIR) ? await readdir(BG_DIR) : []
	const pick =
		files.find((f) => /^background\.(png|jpe?g)$/.test(f)) ??
		files.filter((f) => /^background-\d+\.(png|jpe?g)$/.test(f)).sort()[0]
	if (pick === undefined) {
		console.log('no background yet: run with --background (using a gradient)')
		return 'radial-gradient(circle at 70% 30%, #334, #0b0b12 65%)'
	}
	return `url(${pathToFileURL(join(BG_DIR, pick)).href})`
}

// ------------------------------------------------------------------- layouts

const RATIO = 1636 / 1170

function page(
	w: number,
	h: number,
	fonts: string,
	sc: Showcase,
	bg: string,
	body: string,
	extra = '',
): string {
	return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${fonts}"><style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:${w}px;height:${h}px;overflow:hidden;background:#000;font-family:'Barlow Condensed',sans-serif;color:#fff;--a:${sc.accent};--b:${sc.accent2}}
.stage{position:absolute;inset:0;overflow:hidden}
.bg{position:absolute;inset:-2%;background:${bg} center/cover no-repeat;filter:saturate(1.1)}
.vig{position:absolute;inset:0;background:radial-gradient(ellipse at 60% 45%,transparent 40%,rgba(0,0,0,.75) 100%)}
.card{position:absolute;border-radius:2.2%/1.6%;background:center/cover no-repeat;box-shadow:0 30px 60px rgba(0,0,0,.65),0 8px 18px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.12)}
.card::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(125deg,rgba(255,255,255,.28) 0%,rgba(255,255,255,0) 28%,rgba(255,255,255,0) 70%,rgba(255,255,255,.08) 100%)}
.eyebrow{font-family:Antonio;font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:var(--a)}
.title{font-family:Antonio;font-weight:700;text-transform:uppercase;line-height:.88;letter-spacing:.01em;background:linear-gradient(180deg,#fff 30%,var(--a) 130%);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 6px 24px rgba(0,0,0,.6))}
.rule{height:4px;border-radius:2px;background:linear-gradient(90deg,var(--a),var(--b) 60%,transparent)}
.chip{display:inline-flex;align-items:center;gap:10px;padding:8px 18px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);font-family:Antonio;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.chip b{color:var(--a);font-weight:700}
.wm{position:absolute;font-family:Antonio;letter-spacing:.3em;text-transform:uppercase;color:rgba(255,255,255,.55)}
${extra}</style></head><body><div class="stage">${body}</div></body></html>`
}

function fan(
	sc: Showcase,
	face: (n: string) => string,
	cx: number,
	cy: number,
	cw: number,
	spread: number,
	step: number,
	lift: number,
): string {
	const ch = cw * RATIO
	const mid = (sc.fan.length - 1) / 2
	return sc.fan
		.map((num, i) => {
			const k = i - mid
			const x = cx + k * step - cw / 2
			const y = cy - ch / 2 + Math.abs(k) ** 1.6 * lift
			const glow = k === 0 ? `,0 0 70px ${rgba(sc.accent, 0.55)}` : ''
			return `<div class="card" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${cw}px;height:${ch.toFixed(0)}px;background-image:url(${face(num)});transform:rotate(${(k * (spread / mid)).toFixed(1)}deg) scale(${k === 0 ? 1.12 : 1});transform-origin:50% 120%;z-index:${100 - Math.abs(k) * 10};box-shadow:0 30px 60px rgba(0,0,0,.65),0 8px 18px rgba(0,0,0,.5)${glow}"></div>`
		})
		.join('')
}

function hero(
	sc: Showcase,
	fonts: string,
	bg: string,
	face: (n: string) => string,
	count: number,
	missions: string[],
): string {
	const chips = [
		`<span class="chip"><b>${count}</b> cards</span>`,
		`<span class="chip"><b>${missions.length}</b> mission${missions.length === 1 ? '' : 's'}</span>`,
		...(sc.stat === undefined
			? []
			: [
					`<span class="chip">${sc.stat.replace(/^(\S+)/, '<b>$1</b>')}</span>`,
				]),
	].join('')
	const ms = missions
		.map(
			(m, i) =>
				`<li><span>${String(i + 1).padStart(2, '0')}</span>${esc(m)}</li>`,
		)
		.join('')
	const body = `<div class="bg"></div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(${sc.shade},.92) 0%,rgba(${sc.shade},.7) 34%,rgba(${sc.shade},.05) 62%)"></div>
<div class="vig"></div>
<div style="position:absolute;left:110px;top:150px;width:720px;z-index:200">
  <div class="eyebrow" style="font-size:24px">Fan-made crew deck · ${esc(sc.eyebrow)}</div>
  <div class="title" style="font-size:${titleSize(sc.title, 190)}px;margin-top:22px;white-space:nowrap">${esc(sc.title)}</div>
  <div style="font-family:Antonio;font-size:40px;letter-spacing:.06em;text-transform:uppercase;margin-top:18px;color:#eee">${esc(sc.subtitle)}</div>
  <div class="rule" style="width:520px;margin:34px 0 30px"></div>
  <p style="font-size:33px;line-height:1.28;color:rgba(255,255,255,.88);font-weight:500;max-width:640px">${sc.pitch}</p>
  <div style="display:flex;gap:14px;margin-top:40px;font-size:22px">${chips}</div>
  <ul class="ms">${ms}</ul>
</div>
${fan(sc, face, 1340, 590, 290, 14, 96, 18)}
<div class="wm" style="right:60px;bottom:40px;font-size:20px;z-index:300">Ready Room · fan expansion</div>`
	const extra = `.ms{list-style:none;margin-top:42px;display:flex;flex-direction:column;gap:10px}
.ms li{font-family:Antonio;font-size:28px;letter-spacing:.06em;text-transform:uppercase;color:#f4f4f4;display:flex;gap:18px;align-items:baseline}
.ms li span{color:var(--a);font-size:22px;opacity:.9}
.ms::before{content:'Missions';font-family:Antonio;font-size:18px;letter-spacing:.32em;text-transform:uppercase;color:rgba(255,255,255,.55);margin-bottom:4px}`
	return page(1920, 1080, fonts, sc, bg, body, extra)
}

/** The hero's title column is 720 px wide: titles longer than eight
 * characters shrink so they stay on one line. */
function titleSize(title: string, base: number): number {
	return title.length <= 8 ? base : Math.round((base * 8) / title.length)
}

function crew(
	sc: Showcase,
	fonts: string,
	bg: string,
	faces: string[],
): string {
	const w = 2400
	const gap = 22
	// three rows, the longer ones first (25 → 9, 8, 8)
	const base = Math.floor(faces.length / 3)
	const sizes = [0, 1, 2].map((r) => base + (r < faces.length % 3 ? 1 : 0))
	// 228 px cards for a 25-card deck; a bigger deck (the Hive's 32) gets
	// smaller ones, so its longest row still fits with 80 px either side
	const cw = Math.min(228, Math.floor((w - 160 - (sizes[0] - 1) * gap) / sizes[0]))
	const ch = cw * RATIO
	const rows = sizes.map((n, r) => {
		const start = sizes.slice(0, r).reduce((a, b) => a + b, 0)
		return faces.slice(start, start + n)
	})
	const cards = rows.flatMap((row, r) => {
		const x0 = (w - (row.length * cw + (row.length - 1) * gap)) / 2
		return row.map(
			(f, i) =>
				`<div class="card" style="left:${(x0 + i * (cw + gap)).toFixed(0)}px;top:${(300 + r * (ch + gap + 6)).toFixed(0)}px;width:${cw}px;height:${ch.toFixed(0)}px;background-image:url(${f})"></div>`,
		)
	})
	const body = `<div class="bg"></div>
<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.78) 0%,rgba(0,0,0,.35) 22%,rgba(0,0,0,.55) 100%)"></div>
<div class="vig"></div>
<div style="position:absolute;left:0;right:0;top:70px;text-align:center">
  <div class="eyebrow" style="font-size:24px">Fan-made crew deck · ${esc(sc.eyebrow)} · the full crew</div>
  <div class="title" style="font-size:132px;margin-top:14px">${esc(sc.title)}</div>
</div>
${cards.join('')}
<div class="wm" style="left:0;right:0;text-align:center;bottom:34px;font-size:20px">${faces.length} cards · ${esc(sc.subtitle)} · Ready Room fan expansion</div>`
	return page(w, 1500, fonts, sc, bg, body)
}

function social(
	sc: Showcase,
	fonts: string,
	bg: string,
	face: (n: string) => string,
): string {
	const body = `<div class="bg"></div>
<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.8) 0%,rgba(0,0,0,.25) 28%,rgba(0,0,0,.2) 62%,rgba(0,0,0,.85) 100%)"></div>
<div class="vig"></div>
<div style="position:absolute;left:0;right:0;top:70px;text-align:center;z-index:200">
  <div class="eyebrow" style="font-size:22px">Fan-made crew deck · ${esc(sc.eyebrow)}</div>
  <div class="title" style="font-size:150px;margin-top:14px">${esc(sc.title)}</div>
</div>
${fan(sc, face, 540, 700, 300, 14, 78, 14)}
<div style="position:absolute;left:80px;right:80px;bottom:70px;text-align:center;z-index:200">
  <p style="font-size:30px;line-height:1.28;color:rgba(255,255,255,.9);font-weight:500">${sc.pitch}</p>
  <div class="wm" style="position:static;margin-top:22px;font-size:18px">Ready Room · fan expansion</div>
</div>`
	return page(1080, 1350, fonts, sc, bg, body)
}

function shoot(html: string, png: string, w: number, h: number): void {
	rmSync(png, { force: true })
	try {
		execFileSync(
			CHROME!,
			[
				'--headless=new',
				'--disable-gpu',
				'--hide-scrollbars',
				'--allow-file-access-from-files',
				'--force-device-scale-factor=1',
				`--window-size=${w},${h}`,
				'--virtual-time-budget=8000',
				`--user-data-dir=${join(OUT, 'chrome-profile')}`,
				`--screenshot=${png}`,
				pathToFileURL(html).href,
			],
			{ stdio: 'ignore', timeout: 60_000, killSignal: 'SIGKILL' },
		)
	} catch (err) {
		// Chrome often writes the screenshot, then fails its own teardown
		if (!existsSync(png)) throw err
	}
	console.log(png)
}

async function main(): Promise<void> {
	const manifest = JSON.parse(
		await readFile(join(PACK_DIR, 'art.json'), 'utf8'),
	) as { showcase?: Showcase; look?: string }
	const sc = manifest.showcase
	if (sc === undefined)
		throw new Error(`packs/${PACK}/art.json has no "showcase" block`)
	await mkdir(OUT, { recursive: true })
	if (PAINT) {
		await mkdir(BG_DIR, { recursive: true })
		paintBackgrounds(sc, manifest.look)
		return
	}
	if (CHROME === undefined)
		throw new Error('Chrome/Chromium not found — set CHROME_PATH')

	const pack = JSON.parse(
		await readFile(join(PACK_DIR, 'pack.json'), 'utf8'),
	) as { deck: string; cards: PackCard[] }
	const numbered = pack.cards.filter((c) => /\/\d+$/.test(c.card_number))
	// the printed total (`/28`), not the count: a two-sided card (25A, 25B)
	// is one number with two faces
	const total = Number(numbered[0]?.card_number.split('/')[1] ?? 0)
	const face = (n: string): string => {
		const f = join(FACES, `1${pack.deck}${n}-${total}.jpg`)
		if (!existsSync(f))
			throw new Error(`${f} missing — run npm run cards -- ${PACK}`)
		return pathToFileURL(f).href
	}
	const faces = numbered.map((c) =>
		face(c.card_number.slice(1 + pack.deck.length).split('/')[0]),
	)
	// the crew board's missions (1JAN/M1); a Journey's mission cards are deck cards
	const missions = pack.cards
		.filter((c) => c.suit === 'Mission' && /\/M\d+$/.test(c.card_number))
		.map((c) => c.name)
	const fonts = await localFontsCss()
	const bg = await backgroundCss()

	const jobs: [string, string, number, number][] = [
		['hero', hero(sc, fonts, bg, face, total, missions), 1920, 1080],
		['crew', crew(sc, fonts, bg, faces), 2400, 1500],
		['social', social(sc, fonts, bg, face), 1080, 1350],
	]
	for (const [name, html, w, h] of jobs) {
		const file = join(OUT, `${name}.html`)
		await writeFile(file, html)
		shoot(file, join(OUT, `${name}.png`), w, h)
	}
}

main().catch((err: unknown) => {
	console.error(err)
	process.exit(1)
})
