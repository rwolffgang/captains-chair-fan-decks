// What the card and board renderers share: the templates with their fonts and
// token files linked by file URL, and the icons the page recolours.

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { localFontsCss } from './fonts'
import { STCC_DIR, TEMPLATES } from './paths'

const ICONS = join(STCC_DIR, 'icons')

/** A template from templates/, ready to be written anywhere: the Google Fonts
 *  link points at the local copies (headless Chrome would take its screenshot
 *  before the remote ones arrive), tokens.css and tokens.js at templates/. */
export async function loadTemplate(name: string): Promise<string> {
	const at = (file: string) => pathToFileURL(join(TEMPLATES, file)).href
	const fonts = await localFontsCss()
	return (await readFile(join(TEMPLATES, name), 'utf8'))
		.replace(/https:\/\/fonts\.googleapis\.com[^"]*/, () => fonts)
		.replace('href="tokens.css"', () => `href="${at('tokens.css')}"`)
		.replace('src="tokens.js"', () => `src="${at('tokens.js')}"`)
}

/** The SVG source of the icons templates/tokens.js recolours or takes apart. */
export async function iconSources(): Promise<Record<string, string>> {
	const names = [
		'focus/research',
		'focus/influence',
		'focus/military',
		'token/vp',
		'token/away-team',
	]
	const out: Record<string, string> = {}
	for (const name of names)
		out[name] = await readFile(join(ICONS, `${name}.svg`), 'utf8')
	return out
}
