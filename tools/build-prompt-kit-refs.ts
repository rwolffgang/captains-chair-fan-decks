import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Printed cards the prompt kit attaches as style references (STCC card
 *  numbers): a PERSON, a SHIP, a LOCATION, a CAPTAIN. A pack can name its
 *  own in `art.json` (`styleRefs`). */
export const STYLE_REFS = ['1PIC08/24', '1PIC02/24', '1SHR23/24', '1PIC01/24']

/** The painted look of the printed cards, which the kit asks for unless a
 *  pack sets its own `look` in `art.json`. */
export const DEFAULT_LOOK =
	'polished painterly digital portrait, crisp detail, soft cinematic rim light, a luminous cosmic sky behind the subject'

const PACKS = resolve(fileURLToPath(new URL('.', import.meta.url)), '..', 'packs')

/** A pack's style references: its `art.json` `styleRefs`, or the defaults. */
export function styleRefsOf(pack: string): string[] {
	const file = join(PACKS, pack, 'art.json')
	if (!existsSync(file)) return STYLE_REFS
	const refs = (JSON.parse(readFileSync(file, 'utf8')) as { styleRefs?: unknown }).styleRefs
	if (refs === undefined) return STYLE_REFS
	if (!Array.isArray(refs) || refs.length === 0 || !refs.every((r) => typeof r === 'string'))
		throw new Error(`packs/${pack}/art.json: styleRefs must be a non-empty list of card numbers`)
	return refs as string[]
}

/** Every style reference any pack uses, for `npm run fetch-stcc`. */
export function allStyleRefs(): string[] {
	const packs = existsSync(PACKS) ? readdirSync(PACKS) : []
	return [...new Set([...STYLE_REFS, ...packs.flatMap(styleRefsOf)])]
}
