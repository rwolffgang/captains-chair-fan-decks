// Downloads what the renderers need from the STCC card database
// (https://periodic-agent.github.io/stcc-strategy/) into work/stcc/:
//
//   work/stcc/icons/<group>/<name>.svg|png   the game icons (from cardface-assets.js)
//   work/stcc/img/<box>/<file>.jpg           a few printed cards, the prompt kit's style references
//
//   npm run fetch-stcc
//
// None of it is committed: it is the game's own material.

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { STCC_DIR } from './paths'
import { allStyleRefs } from './build-prompt-kit-refs'

const RAW = 'https://raw.githubusercontent.com/periodic-agent/stcc-strategy/main/'

async function get(path: string): Promise<Response> {
	for (let attempt = 0; ; attempt++) {
		const res = await fetch(RAW + path)
		if (res.ok) return res
		if (attempt >= 3 || res.status < 500) throw new Error(`${path}: ${res.status}`)
		await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt))
	}
}

async function save(path: string, bytes: Uint8Array | string): Promise<void> {
	await mkdir(dirname(path), { recursive: true })
	await writeFile(path, bytes)
}

async function main(): Promise<void> {
	const js = await (await get('cardface-assets.js')).text()
	const start = js.indexOf('{')
	const end = js.lastIndexOf('}')
	if (!/^\s*(?:const|var|let)\s+CARDFACE\s*=/.test(js) || start < 0 || end < start)
		throw new Error('cardface-assets.js: unexpected format')
	const groups = JSON.parse(js.slice(start, end + 1)) as Record<string, Record<string, string>>
	let icons = 0
	for (const [group, entries] of Object.entries(groups))
		for (const [name, uri] of Object.entries(entries)) {
			const m = /^data:image\/(\w+)(?:\+xml)?;base64,(.*)$/s.exec(uri)
			if (!m) continue
			const ext = m[1] === 'svg' ? 'svg' : (m[1] ?? 'png')
			await save(join(STCC_DIR, 'icons', group, `${name}.${ext}`), Buffer.from(m[2] ?? '', 'base64'))
			icons++
		}

	// The printed cards the prompt kit attaches as style references (the
	// default set and every pack's own `styleRefs`).
	const refs = allStyleRefs()
	let scans = 0
	const boxes = new Set(refs.map((n) => `box${n[0]}`))
	for (const box of boxes) {
		const cards = (await (await get(`${box}.json`)).json()) as { card_number?: string; filename?: string }[]
		for (const c of cards) {
			const number = c.card_number?.replace(/[^\w/]/g, '')
			if (!number || !c.filename || !refs.includes(number)) continue
			const bytes = new Uint8Array(await (await get(`img/${box}/${c.filename}`)).arrayBuffer())
			await save(join(STCC_DIR, 'img', `${number.replace('/', '-')}.jpg`), bytes)
			scans++
		}
	}
	console.log(`work/stcc: ${icons} icons, ${scans}/${refs.length} style cards`)
}

main().catch((err: unknown) => {
	console.error(err)
	process.exit(1)
})
