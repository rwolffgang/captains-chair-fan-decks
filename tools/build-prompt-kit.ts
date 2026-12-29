// Builds a prompt kit for generating custom-pack card art (or whole cards)
// with an image model such as ChatGPT, after `npm run cards -- <pack>`.
//
//   npm run kit -- <pack>             # the Firefly pack
//
// Writes work/<pack>/prompt-kit/ (local only, like everything the
// renderer fetches): a README, every prompt in one file, a few printed cards
// from the fetched STCC data as style reference, and per card a folder with
// its prompts, its exact text, our rendered layout and the likeness still.
// Generated art goes back in as packs/<pack>/override/<art key>.png.

import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { faceX } from './face-target'
import { BUILD_DIR, PACK, PACK_DIR, STCC_DIR, WORK as WORK_DIR } from './paths'
import { DEFAULT_LOOK, styleRefsOf } from './build-prompt-kit-refs'

const WORK = WORK_DIR
const KIT = join(WORK, 'prompt-kit')
const FACES = BUILD_DIR


interface PackCard {
	name: string
	suit: string
	card_number: string
	position_indicator?: string
	glory?: number | null
	species_traits?: string[]
	regular_traits?: string[]
	other_traits?: string[]
	icons?: { type: string; specialty: string }[]
	away_team?: string
	text: Record<string, string>
	flavor?: string
	art?: string
}

/** `[[token]]` → plain words for a prompt. */
const plain = (s: string) =>
	s
		.replace(/\[\[(\d+)vp\]\]/g, '$1 VP')
		.replace(
			/\[\[(res|inf|mil)(\d+)\]\]/g,
			(_, sp: string, n: string) =>
				`${{ res: 'Research', inf: 'Influence', mil: 'Military' }[sp]} ${n}+`,
		)
		.replace(/\[\[([^\]]+)\]\]/g, (_, t: string) => `[${t.toUpperCase()}]`)

const slug = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')

function cardText(c: PackCard): string {
	const traits = [
		...(c.species_traits ?? []),
		...(c.regular_traits ?? []),
		...(c.other_traits ?? []),
	]
	const icons = (c.icons ?? []).map(
		(i) => `${i.specialty} ${i.type.toLowerCase()}`,
	)
	const lines = [
		`Name: ${c.name}`,
		`Suit: ${c.suit.toUpperCase()}`,
		`Traits: ${traits.join(', ') || '—'}`,
		`Skill/focus icons: ${icons.join(', ') || '—'}`,
	]
	for (const [k, label] of [
		['hand', 'Play box (light)'],
		['table', 'Table box (blue)'],
		['goal', 'Endgame box (dark)'],
		['reward', 'Resupply / clean-up box'],
		['cost', 'Dev. cost bar'],
	] as const)
		if (c.text[k]) lines.push(`${label}: ${plain(c.text[k])}`)
	if (c.flavor) lines.push(`Flavor (italic): “${c.flavor}”`)
	lines.push(
		`Footer: ${c.card_number} · ${(c.position_indicator ?? '').toUpperCase()}${
			c.away_team
				? ` · ${c.away_team} away teams`
				: typeof c.glory === 'number' && c.glory !== 0
					? ` · ${c.glory} VP badge`
					: ''
		}`,
	)
	return lines.join('\n')
}

/** Where the subject goes: the card frame covers the top-left (name plates),
 *  the top-right (trait badges) and the bottom 40 % (rules text). */
const PORTRAIT_SUITS = ['Person', 'Captain', 'Ally']


/** How much of the card's bottom the rules text covers: missions and
 *  statuses carry three or four boxes, so their text starts near the middle. */
const textCover = (c: PackCard) => (['Mission', 'Status'].includes(c.suit) ? 55 : 42)

function framing(c: PackCard, faces?: FaceTarget): string {
	const text = textCover(c)
	const zones = `The card frame covers the top-left corner (name plates), the top-right quarter (trait badges) and the bottom ${text} % (rules text); keep important detail out of all three.`
	if (['Person', 'Captain', 'Ally'].includes(c.suit) && faces !== undefined) {
		// paint the face a little smaller and lower than the target: fit-faces
		// can only crop in, which enlarges it and moves it up
		const height = Math.round(faces.height * 100 - 3)
		const centre = Math.round(faces.centre * 100 + 2)
		const x = Math.round(faceX(c) * 100)
		const across =
			x === 50
				? 'centred horizontally'
				: `with the centre of the face about ${x} % from the left edge (the trait badges cover the top right, so keep the head and hair clear of the right ${100 - x - 18} %)`
		return `Framing: a head-and-upper-body portrait like the printed PERSON cards, not a close-up and not a full-body shot. The head sits near the top of the image, with about ${Math.max(4, Math.round(centre - height / 2 - 12))} % background above the hair. The face (brow to chin) is about ${height} % of the image height, ${across}, and the centre of the face about ${centre} % down from the top. Below the chin show the shoulders, the whole upper torso and the arms down to about the waist, filling the lower 60 % of the image. Leave a little room on the sides: the painting is cropped in afterwards to place the face exactly. ${zones} Format: portrait, 1170 × 1635 px (5:7).`
	}
	if (['Person', 'Captain', 'Ally'].includes(c.suit))
		return `Framing: a close chest-up portrait like the printed PERSON cards, not a full-body shot. The face (brow to chin) is about 20 % of the image height, centred horizontally, with the eyes at about 40 % of the image height from the top; the top 22 % is background only, so the head never reaches the top edge. Leave some room around the head and shoulders on every side: the painting is cropped in afterwards to place the face exactly. ${zones} Below the chin show only shoulders, torso and background. Format: portrait, 1170 × 1635 px (5:7).`
	return `Framing: the subject sits in the upper middle of the image, between about ${text > 50 ? 12 : 16} % and ${100 - text - 4} % of its height, and no part of it reaches below ${100 - text - 2} % (the rules text covers everything below), with a margin of background around it on every side (never touching an edge), so the painting can be cropped and repositioned afterwards. ${zones} Format: portrait, 1170 × 1635 px (5:7).`
}

/** Where a portrait's face goes on the card (fractions of its height, as
 *  macOS Vision measures the face box): art.json's `faces` block. fit-faces
 *  uses the same numbers. */
interface FaceTarget {
	centre: number
	height: number
}

interface ArtDirection {
	subject?: string
	/** false: no likeness still (the reference would mislead, e.g. a real
	 *  spacecraft standing in for a fictional one) — design from the text */
	likeness?: boolean
	/** extra direction for this card ("light the face evenly …") */
	notes?: string
	/** more likeness references, attached as likeness.ref<n>.*: paths under
	 *  work/<pack>/, or `override:<key>` for another card's approved painting
	 *  (so every scene shows the flagship the same way) */
	refs?: string[]
	/** what the refs show, for the prompt ("the U.S.S. Voyager") */
	refsShow?: string
}

/** Pack-wide art direction from the manifest's top level. */
interface PackStyle {
	/** the source the deck comes from, for "true to the look of …" */
	universe: string
	/** the colour mood that sets the pack apart from the printed decks */
	palette: string
	/** the rendering style, e.g. a flat cartoon look instead of the printed
	 *  cards' painted one (default DEFAULT_LOOK) */
	look: string
	/** printed cards (STCC card numbers) whose look the art must match
	 *  (default STYLE_REFS) */
	styleRefs: string[]
	/** the pack's own face target (default: the close Firefly framing) */
	faces?: FaceTarget
	/** a suit drawn in its own style (Voyager's CARGO cards are blueprints):
	 *  replaces look and palette for that suit's cards */
	suitLooks?: Record<string, SuitLook>
	/** one background for every PERSON, CAPTAIN and ALLY card, as on the
	 *  printed crews (art.json's `portraitBackground`) */
	portraitBackground?: string
}

/** A suit's own style. `styleRef` is an image of that suit's printed art (a
 *  path under work/<pack>/), attached to each of its cards as style-suit.* */
interface SuitLook {
	look: string
	palette: string
	styleRef?: string
}

/** The look and palette for one card: its suit's own, else the pack's. */
const styleOf = (c: PackCard, style: PackStyle): SuitLook =>
	style.suitLooks?.[c.suit] ?? style

function artPrompt(
	c: PackCard,
	subject: string,
	dir: ArtDirection,
	style: PackStyle,
): string {
	const { look, palette } = styleOf(c, style)
	return [
		`Paint the card illustration for a fan-made "${c.name}" card (${c.suit.toUpperCase()}) in the style of the attached Star Trek: Captain's Chair cards (style-*.jpg): ${look}.`,
		`Subject: ${subject}.`,
		...(style.suitLooks?.[c.suit]?.styleRef !== undefined
			? [`The attached style-suit image shows the art of printed ${c.suit.toUpperCase()} cards: imitate its treatment exactly (how the subject is drawn, the colours, the background pattern and the finish), with this card's own subject. Ignore the card text, icons and frame in it.`]
			: []),
		dir.refs !== undefined
			? `The attached likeness images show ${dir.refsShow ?? 'the subject'} as in the series: copy its shape, proportions, colours and details exactly from them, only repainted in the card style, and do not copy their backgrounds or framing. Design everything else from the description.`
			: dir.likeness === false
			? `There is no likeness reference for this one: design it from the description, true to the look of ${style.universe} — do not borrow real-world spacecraft or stations.`
			: `Use likeness.jpg (a still from the series) for the face, hair, costume and props, but repaint it in the card style — do not copy the photo's background.`,
		...(dir.notes !== undefined ? [`Also: ${dir.notes}`] : []),
		...(style.portraitBackground !== undefined && PORTRAIT_SUITS.includes(c.suit)
			? [`Background: ${style.portraitBackground}. Every PERSON card of this crew has this same background; ignore any setting in the subject or the likeness still.`]
			: []),
		`Palette: ${palette}.`,
		framing(c, style.faces),
		`No text, letters, logos, frames, borders or card elements — art only.`,
	].join('\n\n')
}

function cardPrompt(c: PackCard, subject: string, style: PackStyle): string {
	const { look, palette } = styleOf(c, style)
	return [
		`Make a complete playing card for a fan-made Star Trek: Captain's Chair expansion, matching the printed cards attached as style-*.jpg in layout, typography, colours and finish. layout.jpg shows this card's exact content and arrangement; repaint the art in the style of the attached cards (likeness.jpg is a still from the series for the likeness).`,
		`Art style: ${look}. Art subject: ${subject}. Palette: ${palette}.`,
		`Use exactly this text and nothing else — spell it exactly; square brackets stand for the game's icons (as drawn in layout.jpg and the style cards):`,
		cardText(c),
		`Portrait 1170 × 1635 px. Small print in the right margin: "Fan-made card. Not affiliated with WizKids, CBS or 20th Television."`,
	].join('\n\n')
}

async function main(): Promise<void> {
	const pack = JSON.parse(
		await readFile(join(PACK_DIR, 'pack.json'), 'utf8'),
	) as { title: string; cards: PackCard[] }
	const manifest = JSON.parse(
		await readFile(join(PACK_DIR, 'art.json'), 'utf8'),
	) as { art: Record<string, ArtDirection> } & Partial<
		Pick<PackStyle, 'universe' | 'palette' | 'look' | 'faces' | 'suitLooks' | 'portraitBackground'>
	>
	const arts = manifest.art
	const style: PackStyle = {
		universe: manifest.universe ?? 'the source series',
		palette: manifest.palette ?? 'cinematic, matching the style cards',
		look: manifest.look ?? DEFAULT_LOOK,
		styleRefs: styleRefsOf(PACK),
		faces: manifest.faces,
		suitLooks: manifest.suitLooks,
		portraitBackground: manifest.portraitBackground,
	}
	const credits: Record<string, { file: string }> = existsSync(
		join(WORK, 'art', 'credits.json'),
	)
		? (JSON.parse(
				await readFile(join(WORK, 'art', 'credits.json'), 'utf8'),
			) as Record<string, { file: string }>)
		: {}

	await rm(KIT, { recursive: true, force: true })
	await mkdir(join(KIT, 'style'), { recursive: true })
	for (const [i, number] of style.styleRefs.entries()) {
		const src = join(STCC_DIR, 'img', `${number.replace('/', '-')}.jpg`)
		if (existsSync(src))
			await copyFile(src, join(KIT, 'style', `style-${i + 1}.jpg`))
		else
			console.warn(
				`style reference ${number} is missing from work/stcc/img: run npm run fetch-stcc`,
			)
	}
	if (existsSync(join(FACES, 'template-blank.jpg')))
		await copyFile(
			join(FACES, 'template-blank.jpg'),
			join(KIT, 'template-blank.jpg'),
		)

	const all: string[] = [`# ${pack.title}: image prompts\n`]
	let n = 0
	for (const c of pack.cards) {
		if (c.art === undefined) continue // board missions have no art; Journey missions do
		n++
		const subject = arts[c.art]?.subject ?? c.name
		const dir = join(
			KIT,
			'cards',
			`${c.card_number.slice(4, 6)}-${slug(c.name)}`,
		)
		await mkdir(dir, { recursive: true })
		const face = join(FACES, `${c.card_number.replace('/', '-')}.jpg`)
		if (existsSync(face)) await copyFile(face, join(dir, 'layout.jpg'))
		const direction = arts[c.art] ?? {}
		const still =
			direction.likeness === false ? undefined : credits[c.art]?.file
		if (still !== undefined && existsSync(join(WORK, 'art', still)))
			await copyFile(
				join(WORK, 'art', still),
				join(dir, `likeness.${still.split('.').pop()}`),
			)
		const suitRef = style.suitLooks?.[c.suit]?.styleRef
		if (suitRef !== undefined) {
			if (existsSync(join(WORK, suitRef)))
				await copyFile(join(WORK, suitRef), join(dir, `style-suit.${suitRef.split('.').pop()}`))
			else console.warn(`${c.suit}: style reference ${suitRef} is missing`)
		}
		for (const [i, ref] of (direction.refs ?? []).entries()) {
			const src = ref.startsWith('override:')
				? ['jpg', 'png', 'webp']
						.map((e) => join(PACK_DIR, 'override', `${ref.slice(9)}.${e}`))
						.find((f) => existsSync(f))
				: join(WORK, ref)
			if (src === undefined || !existsSync(src)) {
				console.warn(`${c.art}: reference ${ref} is missing`)
				continue
			}
			await copyFile(src, join(dir, `likeness.ref${i + 1}.${src.split('.').pop()}`))
		}
		const art = artPrompt(c, subject, direction, style)
		const full = cardPrompt(c, subject, style)
		await writeFile(
			join(dir, 'prompt.md'),
			`# ${c.name} (${c.card_number})\n\nAttach: style/*.jpg, style-suit.* (if any), likeness.*, layout.jpg (for the full card).\nSave the art as \`packs/${PACK}/override/${c.art}.png\`.\n\n## A. Art only (recommended)\n\n${art}\n\n## B. Whole card\n\n${full}\n`,
		)
		await writeFile(join(dir, 'card-text.txt'), `${cardText(c)}\n`)
		all.push(
			`## ${c.card_number} ${c.name} — art key \`${c.art}\`\n\n### A. Art only\n\n${art}\n\n### B. Whole card\n\n${full}\n`,
		)
	}
	await writeFile(join(KIT, 'prompts.md'), all.join('\n'))
	await writeFile(
		join(KIT, 'README.md'),
		`# ${pack.title}: prompt kit

Everything here is for your own use with an image model (e.g. ChatGPT). It is
local only and must not be published: the style cards are WizKids/CBS scans
from your fetched STCC data, and the likeness stills belong to their owners.

## Recommended: art only, our frame

1. Open a new ChatGPT image chat.
2. Attach the ${style.styleRefs.length} \`style/style-*.jpg\` printed cards once and say: "These are the
   reference style for every image in this chat."
3. For each card folder in \`cards/\`, attach its \`likeness.*\` and paste
   prompt **A** from its \`prompt.md\`.
4. Save the result as \`packs/${PACK}/override/<art key>.png\` (the key is
   named in each prompt.md), then run \`npm run cards -- <pack>\`. The renderer
   draws our frame, icons and exact rules text over your art.

Image models garble small text, so A keeps every rule exact.

## Alternative: whole cards

Attach \`layout.jpg\` as well and paste prompt **B**. Check every word and
number against \`card-text.txt\` before you use the result. Save a whole card
as \`packs/${PACK}/override/faces/<card number>.jpg\` (\`1MAL01-25.jpg\` …)
and run \`npm run cards -- <pack>\`: it is used instead of the rendered face.

\`template-blank.jpg\` is the empty frame, if you want to design around it.
${n} cards; all prompts are also in \`prompts.md\`.
`,
	)
	console.log(`prompt kit: ${n} cards → ${KIT}`)
}

main().catch((err: unknown) => {
	console.error(err)
	process.exitCode = 1
})
