// Caches the Google Fonts the custom-pack renderers use (card template,
// boards, showcase) in work/fonts/, because headless Chrome takes its
// screenshot before a remote font arrives. Returns a file:// stylesheet URL.

import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { ROOT } from './paths'
const FONT_DIR = join(ROOT, 'work', 'fonts')

const FAMILIES =
	'family=Antonio:wght@200;400;500;600;700&family=Archivo:ital,wght@1,800&family=Archivo+Narrow:ital,wght@0,400;0,700;1,400&family=Barlow+Condensed:ital,wght@0,400;0,500;0,600;0,700;1,500&family=Michroma'

/** The latin subsets of the families above, cached. All are free under the SIL
 *  Open Font License. Cards and boards use Antonio (names, labels, chips),
 *  Archivo Narrow (rules text), Archivo (OR) and Michroma (wide lettering). */
export async function localFontsCss(): Promise<string> {
	const local = join(FONT_DIR, 'fonts-v5.css')
	if (!existsSync(local)) {
		await mkdir(FONT_DIR, { recursive: true })
		const css = await (
			await fetch(
				`https://fonts.googleapis.com/css2?${FAMILIES}&display=block`,
				{
					// a modern UA gets woff2 with per-subset comments
					headers: {
						'User-Agent':
							'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36',
					},
				},
			)
		).text()
		const out: string[] = []
		for (const m of css.matchAll(/\/\* (\S+) \*\/\s*(@font-face \{[^}]*\})/g)) {
			const [, subset, face] = m as unknown as [string, string, string]
			if (subset !== 'latin') continue
			const url = /url\((.*?)\)/.exec(face)![1]!
			const file = url.split('/').pop()!
			if (!existsSync(join(FONT_DIR, file)))
				await writeFile(
					join(FONT_DIR, file),
					Buffer.from(await (await fetch(url)).arrayBuffer()),
				)
			out.push(face.replace(url, file))
		}
		if (out.length === 0) throw new Error('no fonts found in the Google CSS')
		await writeFile(local, out.join('\n'))
	}
	return pathToFileURL(local).href
}
