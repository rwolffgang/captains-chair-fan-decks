#!/usr/bin/env node
// Publishes the rendered packs (build/) into the served tree, in the folder
// layout of the STCC database (periodic-agent/stcc-strategy):
//
//   manifest.json                      every pack, its counts and showcase copy
//   <pack>.json                        the card records (STCC record shape + filename)
//   img/<pack>/<id>.jpg                card faces, full size
//   img/<pack>/thumb/<id>.jpg          480px previews for the website
//   img/guides/<captain>/<captain>-board-{basic,advanced}.jpg   crew boards
//   img/misc/<pack>-{hero,crew,social}.jpg                      showcase images
//
// Usage: npm run publish [-- pack ...]
// A pack is skipped (with a note) until its faces are rendered (npm run cards).
// Needs macOS `sips` for the previews and the PNG → JPEG conversion.

import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const wanted = args.filter((a) => !a.startsWith('--'))

const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const write = (p, data) => {
	mkdirSync(dirname(p), { recursive: true })
	writeFileSync(p, JSON.stringify(data, null, '\t') + '\n')
}
const slug = (s) =>
	s
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
const sips = (...a) => execFileSync('sips', a, { stdio: 'ignore' })
const jpeg = (src, out, maxSide) => {
	mkdirSync(dirname(out), { recursive: true })
	const size = maxSide ? ['-Z', String(maxSide)] : []
	sips('-s', 'format', 'jpeg', '-s', 'formatOptions', '85', ...size, src, '--out', out)
}
// Strips HTML entities the showcase copy uses (&mdash; …) to plain text.
const plain = (s) => (s ?? '').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&amp;/g, '&')


const previous = existsSync(join(root, 'manifest.json')) ? read(join(root, 'manifest.json')) : { packs: [] }
const packs = new Map(previous.packs.map((p) => [p.pack, p]))

for (const name of readdirSync(join(root, 'packs')).sort()) {
	if (!existsSync(join(root, 'packs', name, 'pack.json'))) continue
	if (wanted.length && !wanted.includes(name)) continue
	const pack = read(join(root, 'packs', name, 'pack.json'))
	const facesMap = join(root, 'build', `${name}.images.json`)
	const facesDir = join(root, 'build', name)
	if (!existsSync(facesMap) || !existsSync(facesDir)) {
		console.log(`- ${name}: no rendered faces yet (npm run cards -- ${name}), skipped`)
		continue
	}
	const faces = read(facesMap)
	const art = existsSync(join(root, 'packs', name, 'art.json')) ? read(join(root, 'packs', name, 'art.json')) : {}
	const show = art.showcase ?? {}

	// Card faces + records.
	rmSync(join(root, 'img', name), { recursive: true, force: true })
	const records = []
	let missing = 0
	for (const card of pack.cards) {
		const { art: _art, ...record } = card
		const face = faces[card.card_number]
		const filename = `${card.id}.jpg`
		if (face && existsSync(join(root, 'build', face))) {
			const src = join(root, 'build', face)
			mkdirSync(join(root, 'img', name), { recursive: true })
			copyFileSync(src, join(root, 'img', name, filename))
			jpeg(src, join(root, 'img', name, 'thumb', filename), 480)
			records.push({ ...record, filename })
		} else {
			if (card.suit !== 'Mission') missing++
			records.push({ ...record, filename: null })
		}
	}
	write(join(root, `${name}.json`), records)

	// Crew boards, under the captain like STCC's img/guides/<captain>/.
	const captain = pack.cards.find((c) => c.suit === 'Captain')
	const captainSlug = slug(captain?.source ?? name)
	const boards = {}
	for (const side of ['basic', 'advanced']) {
		const src = join(facesDir, `board-${side}.jpg`)
		if (!existsSync(src)) continue
		const rel = `img/guides/${captainSlug}/${captainSlug}-board-${side}.jpg`
		mkdirSync(dirname(join(root, rel)), { recursive: true })
		copyFileSync(src, join(root, rel))
		boards[side] = rel
	}

	// Showcase images (PNG renders → JPEG).
	const showcase = {}
	for (const kind of ['hero', 'crew', 'social']) {
		const src = join(facesDir, 'showcase', `${kind}.png`)
		if (!existsSync(src)) continue
		const rel = `img/misc/${name}-${kind}.jpg`
		jpeg(src, join(root, rel))
		showcase[kind] = rel
	}
	const background = join(root, 'packs', name, 'showcase', 'background.jpg')
	if (existsSync(background)) {
		const rel = `img/misc/${name}-background.jpg`
		jpeg(background, join(root, rel), 2000)
		showcase.background = rel
	}

	const order = (n) => Number(/(\d+)\//.exec(n)?.[1] ?? 0)
	const fan = (show.fan ?? []).map((nn) => records.find((r) => order(r.card_number) === Number(nn))?.id).filter(Boolean)
	packs.set(name, {
		pack: name,
		deck: pack.deck,
		title: pack.title,
		universe: show.eyebrow ?? null,
		crew: show.title ?? null,
		captain: captain ? { id: captain.id, name: captain.name, slug: captainSlug } : null,
		subtitle: show.subtitle ?? null,
		pitch: plain(show.pitch) || null,
		accent: show.accent ?? '#8ab4ff',
		accent2: show.accent2 ?? show.accent ?? '#4a6cff',
		cards: records.filter((r) => r.suit !== 'Mission').length,
		missions: records.filter((r) => r.suit === 'Mission').length,
		json: `${name}.json`,
		img: `img/${name}/`,
		boards,
		showcase,
		fan,
	})
	console.log(`✓ ${name}: ${records.length - missing - records.filter((r) => r.suit === 'Mission').length} faces, ${missing} missing, ${Object.keys(boards).length} boards, ${Object.keys(showcase).length} showcase images`)
}

write(join(root, 'manifest.json'), {
	repo: 'rwolffgang/captains-chair-fan-decks',
	baseUrl: 'https://rwolffgang.github.io/captains-chair-fan-decks/',
	updatedAt: new Date().toISOString(),
	packs: [...packs.values()].sort((a, b) => a.pack.localeCompare(b.pack)),
})
