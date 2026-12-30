// The inline tokens of the rules text: `[[ship]]`, `[[research]]`, `[[mil6]]` …
// become icons, chips and glyphs, the same on cards and crew boards
// (templates/tokens.css styles them). A classic script: the templates load it
// before their own and use its constants. The renderers inject
// `window.ICON_BASE`, `window.ICON_SVG` (the source of the icons recoloured
// here) and `window.TRAIT_GROUP` (trait → species | other | variable).

const ICONS = window.ICON_BASE ?? '../../public/stcc/icons'
const TRAIT_GROUP = window.TRAIT_GROUP ?? {}

const SVG = window.ICON_SVG ?? {}

/** The name and suit bars, by suit (the Captain's is light, with dark text). */
const BAR = {
	person: '#bd982e',
	ally: '#7a2a92',
	ship: '#4d4d4f',
	cargo: '#004a8b',
	location: '#017f40',
	encounter: '#cb9ac7',
	incident: '#c63427',
	captain: '#f6f7fc',
	directive: '#64603b',
	mission: '#000000',
	status: '#3a4152',
}
/** Suit chips in the text (Captain and Directive have their own colour). */
const CHIP = { ...BAR, captain: '#64603b', directive: '#8b8c8f' }
/** Where a chip's pill starts behind its icon (em): under the middle of
 *  the round icons, at the edge of the square ones. */
const PILL_START = {
	person: 0,
	ally: 0,
	captain: 0.25,
	cargo: 0.35,
	directive: 0.5,
	encounter: 0.35,
	incident: 0.35,
	location: 0.6,
	ship: 0.25,
}
const SUITS = Object.keys(BAR)
const TRAIT_COLOR = {
	regular: '#339acc',
	species: '#fc9b14',
	other: '#c53325',
	variable: '#fabaac',
}
const SPEC = {
	res: 'research',
	inf: 'influence',
	mil: 'military',
	wild: 'any',
}
/** Per specialty: the edge of its glyph, and the skill tab from its
 *  bright middle to its dark rim. */
const SPEC_COLOR = {
	research: { edge: '#0b7fa8', tab: ['#35b4e6', '#0a6ea6', '#07507c'] },
	influence: { edge: '#b9ad1e', tab: ['#e6de10', '#b3a805', '#8c8300'] },
	military: { edge: '#b8203c', tab: ['#d8232c', '#a90f18', '#7a060c'] },
}
const RES = {
	dilithium: 'token/dilithium.svg',
	latinum: 'token/latinum.svg',
	glory: 'token/glory-token.svg',
	drone: 'token/borg-drone.svg',
	collective: 'token/borg-collective.svg',
}

/** Trait icons we drew ourselves (templates/icons/): the game's set has none. */
const OWN_ICONS = new URL('icons', document.currentScript.src).href
const OWN_TRAITS = ['journey']
/** The file of a trait's icon; `group`: trait (with its white ring) | traitChip. */
const traitIcon = (group, name) => {
	const file = traitFile(name.toLowerCase())
	return OWN_TRAITS.includes(file)
		? `${OWN_ICONS}/${group}/${file}.svg`
		: `${ICONS}/${group}/${file}.png`
}
const image = (url, cls) => `<img class="${cls ?? ''}" src="${url}" alt="">`
const icon = (src, cls) => image(`${ICONS}/${src}`, cls ?? 'ic')
const esc = (s) =>
	String(s)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
const traitGroup = (name) =>
	TRAIT_GROUP[name.replace(/['’]/g, '')] ?? 'regular'
const traitFile = (name) => name.replace(/['’]/g, '').replace(/\s+/g, '-')

/** The paths of an injected icon, without its <svg> wrapper. */
const paths = (name) =>
	[...(SVG[name] ?? '').matchAll(/<path[^>]*>/g)].map((m) => m[0])
const isWhite = (p) => /255,\s*255,\s*255/.test(p)
const measure = (inner) => {
	const probe = document.createElementNS(
		'http://www.w3.org/2000/svg',
		'svg',
	)
	probe.innerHTML = `<g>${inner}</g>`
	document.body.append(probe)
	const b = probe.firstChild.getBBox()
	probe.remove()
	return b
}
/** A specialty's glyph out of its Focus icon: the white drawing (`fg`),
 *  and the shape behind it that edges it (`bg`), with their box. */
const GLYPH = {}
for (const spec of ['research', 'influence', 'military']) {
	const all = paths(`focus/${spec}`).slice(2)
	if (all.length === 0) continue
	const fg = all.filter(isWhite).join('')
	const bg = all.filter((p) => !isWhite(p)).join('')
	GLYPH[spec] = { fg, bg, box: measure(fg + bg), ink: measure(fg) }
}
const viewBox = (b, pad = 0) =>
	`${b.x - pad} ${b.y - pad} ${b.width + 2 * pad} ${b.height + 2 * pad}`
/** The glyph placed inside another SVG: centred on x/y, `h` tall. */
const placed = (spec, x, y, h, stroke) => {
	const g = GLYPH[spec]
	if (!g) return ''
	const k = h / g.ink.height
	return `<g transform="translate(${x} ${y}) scale(${k}) translate(${-(g.ink.x + g.ink.width / 2)} ${-(g.ink.y + g.ink.height / 2)})" stroke="${stroke}" stroke-width="${7 / k}" stroke-linejoin="round" style="paint-order:stroke">${g.fg}</g>`
}

/** A specialty in the text. "Any" keeps the game's three-colour chip. */
const specGlyph = (spec) => {
	const g = GLYPH[spec]
	if (!g) return icon(`skillChip/${spec}.png`, 'spec any')
	return `<svg class="spec" viewBox="${viewBox(g.box)}"><g fill="${SPEC_COLOR[spec].edge}">${g.bg.replace(/fill="[^"]*"/g, '')}</g>${g.fg}</svg>`
}

/** "Requires" and a specialty level: a black tag with a wide digit. */
const reqTag = (spec, n) => {
	const g = GLYPH[spec]
	const w = 104 + 40 * String(n).length
	if (spec === 'collective')
		return `<svg class="req" viewBox="0 0 ${w} 68"><rect y="8" width="${w}" height="52" fill="#000"/><circle cx="38" cy="34" r="33" fill="#000"/><image href="${ICONS}/${RES.collective}" x="12" y="8" width="52" height="52"/><text x="${76 + (w - 86) / 2}" y="47.5" text-anchor="middle">${n}</text></svg>`
	const mark = g
		? `<svg x="14" y="10" width="48" height="48" viewBox="${viewBox(g.box)}"><g fill="${SPEC_COLOR[spec].edge}">${g.bg.replace(/fill="[^"]*"/g, '')}</g>${g.fg}</svg>`
		: ''
	return `<svg class="req" viewBox="0 0 ${w} 68"><rect y="8" width="${w}" height="52" fill="#000"/><path d="M38 0 L72 34 L38 68 L4 34 Z" fill="#000"/>${mark}<text x="${76 + (w - 86) / 2}" y="47.5" text-anchor="middle">${n}</text></svg>`
}

/** One `[[token]]` → inline HTML (the STCC text's vocabulary). */
function token(raw) {
	const name = raw.trim().toLowerCase()
	if (RES[name]) return icon(RES[name])
	if (name === 'action') return icon('token/action.svg')
	if (name === 'away team') return icon('token/away-team.svg')
	if (['research', 'influence', 'military'].includes(name))
		return specGlyph(name)
	if (SUITS.includes(name))
		return `<span class="chip suit" style="--c:${CHIP[name]};--s:${PILL_START[name] ?? 0.3}em">${icon(`suit/${name}.svg`, '')}${esc(name)}</span>`
	let m = /^(-?\d+)vp$/.exec(name)
	if (m)
		return `<span class="vpc">${vpArt(m[1])}<b>${m[1]}</b></span>`
	m = /^(res|inf|mil|wild)-(skill|focus)$/.exec(name)
	if (m)
		return m[2] === 'skill'
			? specGlyph(SPEC[m[1]])
			: icon(`focus/${SPEC[m[1]]}.svg`)
	m = /^(res|inf|mil)(\d+)$/.exec(name)
	if (m) return reqTag(SPEC[m[1]], m[2])
	m = /^col(\d+)$/.exec(name)
	if (m) return reqTag('collective', m[1])
	const group = traitGroup(name)
	return `<span class="chip${group === 'variable' ? ' dark' : ''}" style="background:${TRAIT_COLOR[group]}">${image(traitIcon('traitChip', name))}${esc(name)}</span>`
}

/** Card text → HTML. The print sets "may" and "Requires" in italics and OR
 *  in a heavy oblique; `_…_` marks other italics (names). */
function rich(text) {
	return esc(text)
		.replace(/(^|[^\w[])_([^_]+)_(?!\w)/g, '$1<em>$2</em>')
		.replace(/\bmay\b|\bRequires\b/g, '<em>$&</em>')
		.replace(/\bOR\b/g, '<b class="or">OR</b>')
		.replace(
			/(\d+\+? )?\[\[([^\]]+)\]\]([,.;:)]*)/g,
			(_, count, t, stop) =>
				`<span class="nw">${count ?? ''}${token(t)}${stop}</span>`,
		)
}

/** The VP arrowhead on its oval; amber when the card costs VP. */
function vpArt(vp) {
	let art = paths('token/vp').join('')
	if (!art) return icon('token/vp.svg', '')
	if (String(vp).startsWith('-'))
		art = art
			.replaceAll('rgb(20,132,182)', '#d9622b')
			.replaceAll('rgb(141,204,233)', '#f6bf8c')
			.replaceAll('rgb(226,244,253)', '#fdf0d5')
	else art = art.replaceAll('rgb(141,204,233)', '#bfe2f1')
	return `<svg viewBox="0 0 26.084 26.042">${art}</svg>`
}

/** Resolves once these fonts are in (or have failed). `document.fonts.ready`
 *  alone settles at once while the page has no text that needs them. */
const loadFonts = (fonts) =>
	document.fonts.ready.then(() =>
		Promise.allSettled(fonts.map((f) => document.fonts.load(f))),
	)
