// The showcase site: reads manifest.json and each <pack>.json (the same files
// the CDN serves) and renders a home page and one page per deck (<pack>/).

const app = document.getElementById('app')
const nav = document.getElementById('nav')
const lightbox = document.getElementById('lightbox')
const BASE = new URL('.', document.baseURI).href

const esc = (s) =>
	String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// [[latinum]] → a small token pill; the card faces show the real icons.
const TOKEN_WORDS = { '1vp': '1 VP', '2vp': '2 VP', '3vp': '3 VP', 'away team': 'Away Team' }
const rich = (s) =>
	esc(s).replace(/\[\[([^\]]+)\]\]/g, (_, t) => `<span class="tok">${esc(TOKEN_WORDS[t] ?? t)}</span>`)

const SUIT_ORDER = ['Captain', 'Ship', 'Person', 'Ally', 'Location', 'Cargo', 'Directive', 'Incident', 'Encounter']
// 25A and 25B are the two sides of card 25
const number = (c) => Number(/(\d+)[A-Z]?\//.exec(c.card_number)?.[1] ?? 0)

// Four-point sparkles, the mark that is becoming the usual sign for AI-made content.
const SPARKLES = `<svg class="sparkles" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2.5c.5 4.3 2.7 6.5 7 7-4.3.5-6.5 2.7-7 7-.5-4.3-2.7-6.5-7-7 4.3-.5 6.5-2.7 7-7Z"/><path d="M18.5 13.5c.3 2.2 1.3 3.2 3.5 3.5-2.2.3-3.2 1.3-3.5 3.5-.3-2.2-1.3-3.2-3.5-3.5 2.2-.3 3.2-1.3 3.5-3.5Z"/><path d="M18 1.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3Z"/></svg>`

const NOTES = `<div class="notes">
	<aside class="note"><b>A note on balance</b>These decks are fan-made and may not be perfectly balanced. They use only the game's own rules, and a computer opponent has played each one many times against the published crews, where it wins close to half its games. That is a sanity check, not playtesting, so a deck can still feel too strong or too weak at your table. <a href="https://github.com/rwolffgang/captains-chair-fan-decks/issues">Tell us how it plays.</a></aside>
	<aside class="note ai"><b>${SPARKLES}AI-generated art</b>The artwork on these cards, the crew boards and the backgrounds was generated with AI (ChatGPT's image generation), guided by stills from the series. The portraits are AI interpretations of the characters, not photographs or official art, and may contain inaccuracies. The card layout, rules text and deck designs are our own work.</aside>
</div>`

// Alternate faces for printed cards: same rules, new art.
const EXTRAS = [
	{
		id: 'santa-claus',
		name: 'Santa Claus',
		src: 'img/extras/santa-claus.jpg',
		thumb: 'img/extras/thumb/santa-claus.jpg',
		meta: 'Incident · a holiday face for Red Alert (1INC04/6), same rules',
	},
]

let manifest
const packs = new Map()

async function json(path) {
	const res = await fetch(new URL(path, BASE))
	if (!res.ok) throw new Error(`${path}: ${res.status}`)
	return res.json()
}

async function loadPack(name) {
	if (!packs.has(name)) packs.set(name, json(`${name}.json`))
	return packs.get(name)
}

function setAccent(p) {
	const root = document.documentElement.style
	root.setProperty('--accent', p?.accent ?? '#8ab4ff')
	root.setProperty('--accent2', p?.accent2 ?? '#4a6cff')
}

function renderNav(current) {
	nav.innerHTML = [
		`<a href="./" ${!current ? 'aria-current="page"' : ''}>All decks</a>`,
		...manifest.packs.map(
			(p) =>
				`<a href="${p.pack}/" style="--nav-accent:${p.accent}" ${current === p.pack ? 'aria-current="page"' : ''}>${esc(p.crew ?? p.pack)}</a>`,
		),
	].join('')
}

// ---------- home ----------

function renderHome() {
	setAccent(null)
	renderNav(null)
	document.title = "Captain's Chair Fan Decks"
	const tiles = manifest.packs
		.map(
			(p) => `
		<a class="deck-tile" href="${p.pack}/" style="--tile-accent:${p.accent}">
			${p.showcase.hero ? `<img src="${p.showcase.hero}" alt="" loading="lazy" />` : ''}
			<div class="body">
				<p class="eyebrow">${esc(p.universe ?? '')}</p>
				<h3>${esc(p.crew ?? p.title)}</h3>
				<p class="meta">${esc(p.subtitle ?? '')} · ${p.cards} cards · deck ${esc(p.deck)}</p>
				<p>${esc(p.pitch ?? '')}</p>
			</div>
		</a>`,
		)
		.join('')

	gallery = EXTRAS.map((x) => ({ id: x.id, src: x.src, title: x.name, meta: x.meta }))
	const extras = EXTRAS.map(
		(x, i) => `
		<button class="card" data-open="${i}" data-suit="Incident">
			<div class="face"><img src="${x.thumb}" alt="${esc(x.name)}" loading="lazy" width="480" height="671" /></div>
			<div class="cap"><b>${esc(x.name)}</b><span>Red Alert</span></div>
		</button>`,
	).join('')

	const sample = manifest.packs[0]
	const firstCard = sample ? `img/${sample.pack}/${sample.captain?.id ?? sample.pack}.jpg` : ''
	app.innerHTML = `
		<section class="home-hero">
			<div class="wrap">
				<p class="eyebrow">Fan expansion</p>
				<h1>New crews for the <span>Captain's Chair</span></h1>
				<p class="lede">
					Fan-made crew decks for <i>Star Trek: Captain's Chair</i>, built on the game's own rules: the same suits,
					traits and keywords, a full 25-card deck and a two-sided crew board for each captain.
				</p>
			</div>
		</section>

		<section class="section" style="padding-top:0">
			<div class="wrap">
				<h2>The decks</h2>
				<div class="decks">${tiles}</div>
			</div>
		</section>

		<section class="section extras" style="padding-top:0">
			<div class="wrap">
				<h2>Holiday card</h2>
				<p class="lede">A new face for a card from the box, with the same rules: shuffle it in for the holidays.</p>
				<div class="grid">${extras}</div>
				${NOTES}
			</div>
		</section>`
}

// ---------- deck page ----------

let gallery = [] // what the lightbox steps through on this page
let galleryIndex = 0

async function renderDeck(name) {
	const p = manifest.packs.find((x) => x.pack === name)
	if (!p) return renderHome()
	setAccent(p)
	renderNav(name)
	document.title = `${p.crew ?? p.pack} · Captain's Chair Fan Decks`
	app.innerHTML = `<p class="loading">Loading ${esc(p.crew)}…</p>`

	const records = await loadPack(name)
	const cards = records.filter((c) => c.filename).sort((a, b) => number(a) - number(b) || a.card_number.localeCompare(b.card_number))
	const missions = records.filter((c) => c.suit === 'Mission')
	const byId = new Map(cards.map((c) => [c.id, c]))
	const fan = p.fan.map((id) => byId.get(id)).filter(Boolean)
	const suits = SUIT_ORDER.filter((s) => cards.some((c) => c.suit === s)).concat(
		[...new Set(cards.map((c) => c.suit))].filter((s) => !SUIT_ORDER.includes(s)),
	)

	gallery = [
		...cards.map((c) => ({
			src: `img/${name}/${c.filename}`,
			title: c.name,
			meta: `${c.card_number} · ${c.suit}${c.position_indicator && c.position_indicator !== c.suit ? ` · starts ${c.position_indicator}` : ''}`,
			flavor: c.flavor,
			id: c.id,
		})),
		...Object.entries(p.boards).map(([side, src]) => ({
			src,
			title: `Crew board, ${side}`,
			meta: `${p.subtitle ?? ''}`,
			id: `board-${side}`,
		})),
	]
	const open = (id) => gallery.findIndex((g) => g.id === id)

	const fanHtml = fan
		.map((c, i) => {
			const mid = (fan.length - 1) / 2
			const r = (i - mid) * 7
			const x = (i - mid) * 22
			const y = (i - mid) ** 2 * 4
			return `<button style="--r:${r}deg;--x:${x}%;--y:${y}px;z-index:${10 - Math.abs(Math.round(i - mid))}" data-open="${open(c.id)}" aria-label="${esc(c.name)}"><img src="img/${name}/thumb/${c.filename}" alt="" /></button>`
		})
		.join('')

	const grid = cards
		.map(
			(c) => `
		<button class="card" data-open="${open(c.id)}" data-suit="${esc(c.suit)}">
			<div class="face"><img src="img/${name}/thumb/${c.filename}" alt="${esc(c.name)}" loading="lazy" width="480" height="671" /></div>
			<div class="cap"><b>${esc(c.name)}</b><span>${esc(c.card_number.split('/')[0].replace(/^\d[A-Z]+/, '#'))}</span></div>
		</button>`,
		)
		.join('')

	const missionHtml = missions
		.map(
			(m) => `
		<article class="mission">
			<header><h3>${esc(m.name)}</h3><span class="vp">${m.vp ?? ''} VP</span></header>
			<p>${rich(m.text?.goal)}</p>
			<p>${rich(m.text?.reward)}</p>
		</article>`,
		)
		.join('')

	const boardHtml = Object.entries(p.boards)
		.map(
			([side, src]) =>
				`<button data-open="${open(`board-${side}`)}"><img src="${src}" alt="${esc(p.subtitle ?? '')} crew board, ${side} side" loading="lazy" />${side} side</button>`,
		)
		.join('')

	const printPdf = { a4: `print/${name}-a4.pdf`, letter: `print/${name}-letter.pdf` }

	app.innerHTML = `
		<section class="deck-hero">
			${p.showcase.background ? `<img class="bg" src="${p.showcase.background}" alt="" />` : ''}
			<div class="wrap">
				<div>
					<p class="eyebrow">${esc(p.universe ?? '')} · Deck ${esc(p.deck)}</p>
					<h1>${esc(p.crew ?? p.pack)}</h1>
					<p class="subtitle">${esc(p.subtitle ?? '')}</p>
					<p class="pitch">${esc(p.pitch ?? '')}</p>
					<div class="actions">
						<button class="btn primary" data-scroll="cards">See all ${cards.length} cards</button>
						${Object.keys(p.boards).length ? '<button class="btn" data-scroll="boards">Crew board</button>' : ''}
						<button class="btn" data-scroll="assets">Print &amp; play</button>
					</div>
				</div>
				<div class="fan" aria-hidden="false">${fanHtml}</div>
			</div>
		</section>

		<section class="section" id="cards">
			<div class="wrap">
				<h2>The cards</h2>
				<div class="filters" role="group" aria-label="Filter by suit">
					<button class="chip" aria-pressed="true" data-suit="">All<small>${cards.length}</small></button>
					${suits.map((s) => `<button class="chip" aria-pressed="false" data-suit="${esc(s)}">${esc(s)}<small>${cards.filter((c) => c.suit === s).length}</small></button>`).join('')}
				</div>
				<div class="grid">${grid}</div>
				${NOTES}
			</div>
		</section>

		${
			missions.length
				? `<section class="section" id="missions"><div class="wrap"><h2>Missions</h2><div class="missions">${missionHtml}</div></div></section>`
				: ''
		}

		${boardHtml ? `<section class="section" id="boards"><div class="wrap"><h2>Crew board</h2><div class="boards">${boardHtml}</div></div></section>` : ''}

		<section class="section" id="assets">
			<div class="wrap">
				<h2>Print &amp; play</h2>
				<p class="lede" style="margin-bottom:18px">All ${cards.length} card faces imposed for a print service: true poker size (63.5 × 88.9 mm), packed nine to a sheet with crop marks, ready to print and cut.</p>
				<div class="assets"><a class="asset" href="${printPdf.a4}" download><b>Print this deck — A4 (PDF)</b><code>210 × 297 mm</code></a><a class="asset" href="${printPdf.letter}" download><b>Print this deck — US Letter (PDF)</b><code>8.5 × 11 in</code></a></div>
			</div>
		</section>`

	app.querySelectorAll('.chip').forEach((chip) =>
		chip.addEventListener('click', () => {
			const suit = chip.dataset.suit
			app.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)))
			app.querySelectorAll('.grid .card').forEach((c) => {
				c.hidden = Boolean(suit) && c.dataset.suit !== suit
			})
		}),
	)
}

// ---------- lightbox ----------

function show(i) {
	galleryIndex = (i + gallery.length) % gallery.length
	const g = gallery[galleryIndex]
	const img = lightbox.querySelector('img')
	img.src = g.src
	img.alt = g.title
	lightbox.querySelector('figcaption').innerHTML =
		`<b>${esc(g.title)}</b>${esc(g.meta)}${g.flavor ? `<i>“${esc(g.flavor)}”</i>` : ''}`
	if (!lightbox.open) lightbox.showModal()
}

app.addEventListener('click', (e) => {
	const target = e.target.closest('[data-open]')
	if (target) return show(Number(target.dataset.open))
	const scroll = e.target.closest('[data-scroll]')
	if (scroll) document.getElementById(scroll.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' })
})
lightbox.querySelector('.lb-close').addEventListener('click', () => lightbox.close())
lightbox.querySelector('.lb-prev').addEventListener('click', () => show(galleryIndex - 1))
lightbox.querySelector('.lb-next').addEventListener('click', () => show(galleryIndex + 1))
lightbox.addEventListener('click', (e) => {
	if (e.target === lightbox) lightbox.close()
})
document.addEventListener('keydown', (e) => {
	if (!lightbox.open) return
	if (e.key === 'ArrowLeft') show(galleryIndex - 1)
	if (e.key === 'ArrowRight') show(galleryIndex + 1)
})

// ---------- routing ----------

// Each deck has its own page, <pack>/index.html (tools/publish.mjs), so a
// shared link previews that deck; it names its deck in <meta name="deck">.
// An old #/<pack> link moves to that page.
const deckPage = document.querySelector('meta[name="deck"]')?.content

async function route() {
	const hashed = location.hash.replace(/^#\/?/, '')
	if (hashed && manifest.packs.some((p) => p.pack === hashed)) {
		location.replace(new URL(`${hashed}/`, document.baseURI))
		return
	}
	const name = deckPage
	if (lightbox.open) lightbox.close()
	try {
		if (name && manifest.packs.some((p) => p.pack === name)) await renderDeck(name)
		else renderHome()
		window.scrollTo(0, 0)
	} catch (err) {
		app.innerHTML = `<p class="loading">Could not load the deck: ${esc(err.message)}</p>`
	}
}

try {
	manifest = await json('manifest.json')
	window.addEventListener('hashchange', route)
	await route()
} catch (err) {
	app.innerHTML = `<p class="loading">Could not load the decks: ${esc(err.message)}</p>`
}
