# Making a deck

The playbook behind the Firefly (MAL) and Stargate Atlantis (SHP) decks, from
research to published card graphics. Throughout, `<CODE>` is the three-letter
deck code and `<pack>` the pack name (`MAL` / `firefly`).

1. Research the source.
2. Design the deck within the existing rules.
3. Write the pack: names, card text, flavor, missions, the crew board.
4. Play-test and balance it.
5. Collect art sources and render the faces.
6. Paint the art with Codex (or ChatGPT), review, iterate.
7. Crew boards and showcase images.
8. Publish.

## 0. Ground rules

- **No new rules.** Use only the game's suits, traits, keywords and trigger
  types. Prefer card patterns that already exist on published cards. If a card
  needs a rule the game doesn't have, redesign the card.
- **Words:** write card text and flavor yourself. At most a short catchphrase
  from the source, never song lyrics, and never another game's tagline.
  Firefly's "find a crew, find a job, keep flying" belongs to _Firefly: The
  Game_, so those cards became _Signing On_, _Take the Job_ and _Into the
  Black_.
- **Character art comes from the source:** stills from the series or film are
  the likeness references, not convention or actor photos. Free Commons photos
  are fine for props, places and flags.
- **Stills never go in git.** Downloads and likenesses live in `work/<pack>/`,
  which is gitignored; only our painted art (`packs/<pack>/override/`) and
  renders are published.
- **Never get past a bot check.** If a site shows a "verify you're human" or
  Cloudflare page, stop and use another route (§5).
- **Balance is best effort.** Say so wherever the deck is shown (§4).

## 1. Research

Write a brief covering:

- **The crew:** role, defining skills, 2–3 signature episode moments per
  character (these become abilities), species (mostly HUMAN), and which
  existing traits fit.
- **Ships**, **allies/antagonists**, **locations**, **items/jobs**, and the
  **recurring themes**. The themes drive the deck's engine.
- **Pitfalls:** misremembered facts (the train-job cargo was Pescaline D, not
  "Pax"), taglines owned by other products, copyrighted lyrics.
- **Image leads** per subject, verified later in §5.

Firefly's trait mapping, as an example of reusing traits: Mal HUMAN SHADY,
River TELEPATH AUGMENT, Simon DOCTOR, Wash PILOT, Kaylee ENGINEER, Jayne and
Zoe SECURITY, Book SPY, Inara AMBASSADOR COMMUNICATION, Badger BUSINESS SHADY,
Vera WEAPON.

## 2. Design

Pick a published crew deck as the template and copy its structure:

| Slot          | Count | Notes                                                                                                                                |
| ------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------ |
| CAPTAIN       | 1     | Away Teams 4–6, one table ability and often an ENDGAME                                                                               |
| DEPLOYED SHIP | 1     | the flagship: Play (deploy + warp OR beam), warp / beam / promote activations                                                        |
| DEVELOPMENT   | 8     | the deck's power cards, each with a development cost (2–5 dilithium, often + latinum, an INCIDENT, a log)                           |
| RESERVE       | 4–5   | mid-game cards, including the crew's INCIDENT                                                                                        |
| AVAILABLE     | 10    | the starting deck: its own Utilize / Recruit / Analyze-style directives, a Red Alert-style INCIDENT, a starting LOCATION, 3–4 PERSONs |

The first-box decks have 24–26 cards; ours have 25.

Lessons from MAL and SHP:

- **Give the deck one engine and one risk.** MAL pays for jobs with INCIDENTs,
  and its crew turns them into tempo: Reynolds gains dilithium, Book gains
  glory on returns, Miranda scores them. The Burn is the risk.
- **Don't park the engine's safety valve in Development.** A Development card
  often enters a game only after the Reserve has run out, around turn 15, if
  at all. MAL's first version kept its INCIDENT-return crew there and won 37 %;
  moving one of them to the Reserve brought it to 48 %.
- **Keep the starting deck self-sufficient.** Available cards shouldn't
  discard CARGO or WEAPONs the starting deck doesn't contain.
- **Watch loops.** Activations and reactions exhaust the card, so a refund
  ("after your ship warps, gain 1 dilithium") fires once per turn.
- **Missions dismiss the beamed cards they need.** Pair them against an
  endgame that rewards keeping crew aboard: a deliberate tension.
- **Tracks:** take each track's multipliers from the published boards' patterns.
  The Advanced side drops the 0-step ×1 badge and shifts the values.

## 3. Write the pack

Make `packs/<pack>/` with:

**`pack.json`**: `{ pack, deck, title, cards }`, each card in the STCC record
shape:

- `id` (`<pack>-<name-slug>`), `name`, `suit`, `source` (the captain's
  surname), `game_box` (`"<Series> (fan-made)"`), `card_number`
  (`1<CODE>NN/TT`, e.g. `1MAL01/25`; missions `1<CODE>/M1`…`M3`)
- `glory` (the printed VP), `position_indicator` (`Captain`, `Deployed`,
  `Development`, `Reserve`, `Available`)
- `species_traits` / `regular_traits` / `other_traits`, `icons`, `away_team`
- `text`: `cost` / `hand` / `table` / `goal` / `reward`, written with STCC
  `[[tokens]]` (`[[dilithium]]`, `[[person]]`, `[[incident]]` …)
- our own `flavor` (one line) and `art` (the art key in `art.json`)
- missions: `suit: "Mission"`, `vp`, `text.goal`, `text.reward`

**`board.json`**: both sides of the crew board, BASIC (one mission, 0 VP) and
ADVANCED (three missions), with the three tracks' multipliers. Copy an
existing pack's file and change it.

**`art.json`**: see §5.

The trait names the renderer knows are in `tools/traits.ts` (species and
gameplay traits get their own colours; everything else is a regular trait).

## 4. Play-test and balance

The decks were balanced in Ready Room, which plays them with a computer
opponent: Normal vs Normal over every pairing with the published crews, both
seat orders, a few hundred games. MAL wins 47.8 % and SHP 47.5 % there. Aim for
45–55 %, and look at _why_ a deck loses (a dead starting hand, an engine card
that arrives too late), not only the number.

That is a sanity check, not playtesting. Put the "may not be perfectly
balanced" note (README, site) next to any deck you publish, and take feedback
from people's games as it comes. The arena figure goes in `art.json` as the
showcase `stat`.

## 5. Art sources and faces

**`packs/<pack>/art.json`:**

```json
{
	"universe": "the Firefly series",
	"palette": "Firefly's space-western mood — dusty amber, rust and teal …",
	"look": "flat 2D TV-animation style, clean even outlines, flat cel colours …",
	"styleRefs": ["3FRE24/25", "3FRE14/25", "3FRE02/25", "3FRE25/25"],
	"art": {
		"<key>": {
			"source": "tmdb:<id>.jpg | commons:File:… | enwiki:File:… | file:likeness/x.jpg",
			"crop": [0.3, 0.0, 0.85, 1.0],
			"position": "50% 25%",
			"size": "200% auto",
			"subject": "art direction for the prompt",
			"notes": "extra direction, e.g. lighting",
			"likeness": false
		}
	},
	"showcase": { "…": "see §7" }
}
```

- `look` (optional) is the rendering style the prompts ask for. Without it
  the kit asks for the printed cards' painted look ("polished painterly
  digital portrait, crisp detail, soft cinematic rim light …"). Set it for a
  deck that should look different, such as a cartoon deck.
- `styleRefs` (optional) are the printed cards (STCC card numbers) the kit
  attaches as style references, `style-1.jpg` onwards. The default is a
  PERSON, a SHIP, a LOCATION and a CAPTAIN from the core box. Pick cards that
  show the `look`, such as box 3's Lower Decks cards for a cartoon deck.
  `npm run fetch-stcc` downloads every pack's references, so run it again
  after changing them.
- `faces` (optional) is where portraits put the face on the card, as macOS
  Vision measures it: `{ "centre": 0.25, "height": 0.2, "centreSlack": 0.03,
  "heightSlack": 0.025 }`. The kit asks PERSON, CAPTAIN and ALLY paintings for
  a head-and-upper-body shot a little smaller and lower than that, and
  fit-faces crops them to it. Without it, both use the close Firefly framing
  (centre 0.38, height 0.245). Voyager's numbers come from the publisher's
  preview cards of Janeway and Seven.
- `suitLooks` (optional) gives one suit its own `look` and `palette`, e.g.
  Voyager's CARGO cards, which are pale-blue line drawings on a dark panel
  wall instead of paintings.
- A suit look can carry `styleRef`, an image of that suit's printed art (a
  path under `work/<pack>/`). The kit copies it into each card folder of that
  suit as `style-suit.*`, Codex gets it, and the prompt says to imitate its
  treatment with the card's own subject. **INCIDENT cards always imitate the
  printed ones:** a film still turned into a red hologram (white glowing
  outlines, a grainy pale fill, dark areas dropped out) in front of the same
  wall of angular dark-red panels with a faint hexagon grid. The Borg pack's
  `suitLooks.Incident` has the wording and `work/borg/reference/incident-style.jpg`
  the reference, cropped from the publisher's preview; copy both into a new
  pack. Its DIRECTIVES are amber-gold holograms (We Are the Borg).
- `portraitBackground` (optional) is one background for every PERSON,
  CAPTAIN and ALLY painting, as on the printed crews (Voyager's: a blue
  starfield with a violet-magenta glow behind the head). Leave the setting
  out of those cards' subjects.
- `crop` pre-crops the download (fractions), so the likeness shows just the
  face.
- `position` and `size` place the photo in the art window of an unpainted face.
- `likeness: false` paints the card from its description alone. Use it when
  the only reference would mislead: MAL's shuttle and skyplex copied the NASA
  photos they were given.

Where images come from:

| Source                             | Use                                     | Notes                                                                                                                                                                                                |
| ---------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TMDB** (`image.tmdb.org`)        | series and film stills, promo portraits | The image CDN is open. Useful pages: `/tv/<id>/images/backdrops`, `/tv/<id>/season/1/episode/N/images/backdrops`, `/movie/<id>/images/backdrops`. Make contact sheets of `w300` thumbnails, pick, then fetch `original`. |
| **Wikipedia** (`enwiki:`)          | small in-character stills               | Usually too small for art; fine as a likeness.                                                                                                                                                       |
| **Wikimedia Commons** (`commons:`) | props, places, flags, space imagery     | Freely licensed; the credit is printed on the card. Never for crew portraits.                                                                                                                        |
| **Fandom wikis, IMDb**             | —                                       | Behind bot checks. Don't script them; save an image by hand if you must.                                                                                                                             |

Stills you save yourself go in `work/<pack>/likeness/` and are referenced as
`file:likeness/<key>.jpg`.

**Character likenesses need a label.** Stills without captions don't say who
they show, so don't pick a character out of one by their face. Use stills that
name who they show: the image on the character's Wikipedia article, or a
captioned group photo ("from left to right: …"). With no labeled still, paint
the character from a description (`likeness: false`), as SHP did for Zelenka
and Todd. Unlabeled stills are fine for ships, places and props.

```bash
npm run fetch-stcc          # once: the game icons and the style references
npm run cards -- <pack>     # fetch art into work/<pack>/art/, render faces into build/<pack>/
```

Check every face on a contact sheet. Fix crops and positions, then re-run.
`--force` re-downloads the sources; `--only=01,05` renders just those cards.

### What the template draws

`templates/card-template.html` follows the printed cards' measurements. All
sizes are CSS px at half the 1170 × 1636 face:

| Part | Size |
| ---- | ---- |
| Name and suit bars | 42.5 high, from 24 and 71.5 down; text 31, starting 29 from the left edge |
| Skill tabs | 95 × 71, the first 133 down |
| Trait icons | 66.5, one every 56.5, 28 from the right edge; ribbons 42 wide |
| Rules strips | 22 from the right edge, 7 apart, ending 66 above the bottom; left stripe 21.5 |
| Rules text | 27.5 on lines of 36.5, with 9 more between two operations |
| Footer band | 59.5 high; number and position plates 24.5 |

- **Fonts** (all SIL Open Font License, cached in `work/fonts/`): Antonio for
  names, labels and chips, Archivo Narrow for the rules text, Archivo for OR,
  Michroma for the wide digits.
- **Text conventions:** "may" and "Requires" come out in italics by themselves;
  put `_…_` around a card name you want in italics. A count stays on the line
  of its icon.
- **Long text** shrinks until the strips are at most 420 px high, and a long name
  until it clears the traits.
- **The footer band** depends on `position_indicator`; the captain's card names
  no position. A card with a Focus icon gets the coloured corner, and "?" as its
  value when `glory` is null.
- **The crew portrait** in the footer is the captain cut out of
  `override/<captain's art key>` with macOS Vision (`tools/portrait.swift`,
  macOS 14+), kept in `work/<pack>/portrait.png`. To use your own cut-out, save it
  as `override/portrait.png` (560 × 512, transparent). Without either, the footer
  has no portrait.
- **Ours, not the print's:** the flavor line, the "Fan-made card" credit on the
  right edge, and the band drawings. Don't add the publisher's copyright line or
  logos.

## 6. Painted art with Codex

```bash
npm run kit -- <pack>                     # work/<pack>/prompt-kit/
PACK=<pack> npm run art -- 01 02 03       # paint those cards, one at a time
npm run cards -- <pack>                   # re-render with the painted art
```

- **The kit:** per card, prompt A (art only, recommended), prompt B (whole
  card), the card text, the rendered layout and the likeness, plus the printed
  cards named by `styleRefs` (four by default) as style references. It works
  by hand in ChatGPT too (see its README): save the result as
  `packs/<pack>/override/<key>.png`.
- **`codex-art.sh`** runs the Codex CLI bundled with the ChatGPT app (`codex
  exec` with OpenAI's image generation, signed in with your ChatGPT account;
  about 30k tokens per card). Set `CODEX` if it lives elsewhere. Logs go to
  `work/<pack>/codex-logs/`.
- **Size and crop room:** the image tool paints at about 1.6 MP (1060 × 1484
  for 5:7), whatever the prompt asks, and offers no size setting. `codex-art.sh`
  keeps that painting untouched in `work/<pack>/raw/<key>.png` and saves
  `override/<key>.jpg` as a master at twice the card's resolution (2340 px
  wide, Lanczos, about 1 MB). Flat and painted styles both upscale cleanly, and
  a crop of up to 2× still covers the 1170 × 1635 card at full resolution. The
  prompts ask for a little room around the subject for that crop. A painting
  made by hand in ChatGPT gets the same treatment:
  `magick in.png -filter Lanczos -resize 2340x3270^ -unsharp 0x1+0.6+0.02 -quality 92 override/<key>.jpg`.
- **If Codex points at another provider** in `~/.codex/config.toml`, park that
  file and set `model_provider = "openai"` while you paint.
- **Order:** paint three cards, review, adjust, then run the rest.
- **Match a previewed crew's proportions.** When the publisher has shown
  cards of the crew, measure them instead of guessing: run
  `swift tools/faces.swift preview.png` on a screenshot of a card (the
  columns are width, height, face top, chin, centre, height, x). Voyager's
  Janeway and Seven gave a face centred 25 % down and 20 % tall: a
  head-and-upper-body shot, much wider than the Firefly framing. Put the
  numbers in `art.json`'s `faces`, with a tight slack (0.03), and copy the
  shared portrait background (`portraitBackground`) and any suit drawn in its
  own style (`suitLooks`) from the previews too.
- **Fixing a finished portrait in two Codex passes** keeps the likeness: give
  it the painting with `-i` and ask for the same painting zoomed out ("the
  camera pulled back; same face, hair, clothing and style; face about 17 % of
  the height, centred about 25 % down; fill the new area with natural painted
  content, never mirror or repeat"), then, if needed, the same painting with
  only the background replaced. Codex tends to pull back further than asked
  (Janeway came back to the hips); fit-faces crops in on that.
- **Keep faces clear of the trait badges.** They hang from the top right,
  so a portrait with three traits puts the face 47 % across and one with four
  or more 40 % across (`tools/face-target.ts`). The kit asks for that and
  fit-faces checks it (`across` in its report). Voyager's Torres, Tuvok and
  Kim were painted centred and had badges over their faces.
- **Every scene with the flagship gets the flagship as a reference.** A card's
  `refs` in `art.json` attaches more likeness images (`likeness.ref<n>.*`):
  paths under `work/<pack>/`, or `override:<key>` for another card's approved
  painting; `refsShow` says what they show. Voyager's scenes use
  `override:voyager` plus the series still. Without it, *Far from Every
  Port* painted a ship that wasn't Voyager. A ship with no series still needs
  one too: the Delta Flyer from its description alone came out generic.
- **A small nudge is a crop, not a repaint.** "Move the face up a little"
  means trimming a few percent off the top of the master (`magick … -gravity
  south -crop 94%x94%+0+0`), which also enlarges the face a little.
- **Journey missions** (Mission cards with a position, e.g. Voyager's
  Rewards) are deck cards: they are in the kit, render and publish like any
  other card. Board missions (`1JAN/M1`) have no `art`; `npm run cards --
  <pack> --missions` draws them for an overview only, and they are never
  published.
- **Painted art fills the whole card** behind the text boxes, like the print.
- **Look at every rendered card yourself before showing it.** Render
  (`npm run cards -- <pack> --missions`), make a contact sheet of the cards,
  not the bare paintings, and read it: is the subject (a face, a ship, the
  object) hidden behind the rules text, the name plates or the trait badges?
  Is it cut off by the card's edge? fit-faces only measures faces; ships,
  objects and scenes need your eyes. Fix what you find before the user sees
  it. Missions and statuses carry three or four text boxes, so their text
  starts at about 45 % of the height, not 60 %: the kit now asks scenes to
  stay above that (`textCover` in `tools/build-prompt-kit.ts`), but Voyager's
  Delta Flyer, The Void and Endgame were painted before and had their ships
  under the text.
- **A scene that sits too low moves up, it isn't repainted.** Shift the master
  up (`magick … -virtual-pixel mirror -distort SRT "0,0 1 0 0,-<px>"`). The
  strip this fills at the bottom lies under the rules text; check that it is
  plain background there. Don't scale a scene down with a mirror fill: the
  mirrored edges show copies of the ship at the sides.

Art direction learned the hard way:

- **Character cards:** chest-up portrait, face centred, eyes about 40 % down,
  the face about 20 % of the height (a little smaller than on the card, so
  fit-faces can crop in to place it), the top 22 % background only. Keep the face out of the top-left (name
  plates), the top-right quarter (trait badges) and the bottom 40 % (rules
  text). The kit adds this for PERSON, CAPTAIN and ALLY cards. Don't write
  "standing" in a subject: it invites full-body shots.
- **Face size and height are measurable; check them.** Judge them on the
  rendered cards, not the bare paintings: a face that looks fine on its own can
  sit too low and small once the frame and rules text are on top. Faces that
  match the Firefly cards have the face box (brow to chin) centred at about
  38 % of the height and about 24 % of the height tall. After painting, run
  `npm run fit-faces -- <pack> --check` (macOS Vision, via `tools/faces.swift`).
  Without `--check` it crops in on faces that are too small or too low, then
  re-render.
- **Never mirror, stretch or clone-fill a painting to reframe it.** An earlier
  fit-faces shrank Babylon 5's paintings and filled the edges with mirror
  images: doubled hands, mirrored uniforms, symmetric backgrounds. That's not
  acceptable. fit-faces now only crops: up to 2× on a 2× master, up to 1.45× on a card-sized painting. A face that's too large,
  or too near the top to move up, is reported as "repaint wider". **Faces too
  low or too large:** give Codex the painting with `-i` and ask for the same
  painting re-framed as a slightly wider shot ("as if the camera pulled back;
  same person, clothing, setting and style; face about 23 % of the height,
  centred about 41 % down; fill the new area with natural painted content,
  never mirror or repeat parts of the image"). Then crop with fit-faces.
- **Likeness stills:** solo shots only. A face that's small, turned away or
  looking down comes back the same way. Pick a front-facing still and add
  `notes` ("faces the viewer, well lit and in sharp focus"). Don't ask for the
  face "large": that wording gave Babylon 5 its close-ups.
- **Moderation:** masked or suited figures can be refused (Kosh's encounter
  suit, twice). Describe an original figure instead, without the character's
  or the series' name and without likeness stills (Kosh went through as "a
  serene alien diplomat in a sealed environment suit"), or paint it by hand in
  ChatGPT. Until a card is painted, leave its `source` out of `art.json`: the face
  then renders with an ART placeholder, and `npm run publish` never publishes a
  face rendered from a still.
- **Usage limit:** a ChatGPT Plus account stopped after about 20 paintings and
  reset some 3.5 hours later. Paint the characters first.
- **Stale headless Chrome** holding `work/<pack>/chrome-profile` can make the
  renderer hang (it retries with a second and third profile): `pkill -9 -f "<pack>/chrome-profile"`.
- **Lighting:** hats and dark scenes shadow the eyes. Ask for an even key
  light in `notes`.
- **Real-world stand-ins** (NASA craft for fictional ships) get copied
  literally. Use `likeness: false` with a detailed description.
- **Before regenerating,** keep the old art as `<key>.v1.png` outside the
  pack (or rely on git). Only `<key>.png|jpg|webp` is used.

A whole finished face can go in `packs/<pack>/override/faces/1<CODE>NN-TT.jpg`;
it replaces the rendered one. To keep the repo small, convert finished art to
JPEG (`sips -s format jpeg -s formatOptions 92 x.png --out x.jpg`).

## 7. Crew boards and showcase images

```bash
npm run showcase -- <pack> --background   # Codex paints 3 background variants into packs/<pack>/showcase/
cp packs/<pack>/showcase/background-2.png packs/<pack>/showcase/background.png
npm run showcase -- <pack>                # build/<pack>/showcase/{hero,crew,social}.png
npm run boards -- <pack>                  # build/<pack>/board-{basic,advanced}.jpg + print PDFs
```

**Showcase** settings are the `showcase` block of `art.json`: `eyebrow` (the
series), `title` (usually the flagship), `subtitle` (the captain line),
`pitch` (two sentences of theme, HTML entities allowed), `fan` (seven card
numbers, left to right; put the captain in the middle and the flagship on the
far left), `accent` and `accent2` (title gradient, chips; also the site's
colours), `shade` (`"r,g,b"` tint behind the text), `stat` (the balance figure)
and `background` (the Codex prompt: a scene from the series' world with no
people, text or logos). Commit the background you picked as `background.jpg`;
the variants `background-1` and `background-2` are also the board art (Basic,
Advanced), so keep those too.

**Crew boards** come from `board.json` (tracks, missions) and the pack
(mission names and text). The art is `override/board-basic.*` /
`board-advanced.*` if you made one, else the showcase backgrounds. The optional
`boards` block of `art.json` sets `position` (CSS background-position, one
value or `{ "basic", "advanced" }`), `accent` and `captain` (the name plate,
when the captain's surname isn't the right word: the Hive's says QUEEN). A
board with a `collective` block (the Hive) has one track from 0 to its `max`
instead of the three Specialties: it runs over the three bands, 14 spaces a
row, with the starting space lit and each bonus (a drone, Glory, an action) as
its token on its space. Such a crew has only a Basic side. For printing:
`work/<pack>/print/board-<side>.pdf` at 11 in wide (fits US Letter;
`--width=10.6in` for A4). Print at 100 %.

Both sides share a mission's record in `pack.json`. A reward sentence that
starts "With the Journey," is printed on the Advanced side only, because the
Basic side plays without a Journey.

`templates/board-template.html` follows the published boards at 1500 × 1167:

| Part | Size (px) |
| ---- | --------- |
| Corners | radius 84 |
| Missions | 382 wide at 195, 600 and 1005 across, 52 down (Basic: one, 705 wide, 112 down) |
| Mission text | 20.6 on lines of 26.7; boxes 10 apart; titles 28 |
| Name plate | 387 to 452 down |
| Tracks | three bands of 225 from 452 down; step 0 at 130 across, a step every 82.5 |
| Slots | 85.5 to 1415.5 across, notched every 83; the Basic side mirrors the Advanced one, because one cut goes through both |

Trait icons come from the STCC set. One we drew ourselves goes in
`templates/icons/trait/<name>.svg` (with the white ring) and
`templates/icons/traitChip/<name>.svg` (without it, for chips in the text), and
its name in `OWN_TRAITS` in `templates/tokens.js`. Voyager's compass for JOURNEY
is one. A trait on a board mission (`traits` in `board.json`) shows as its icon
beside the VP.

The inline icons, chips and glyphs of the rules text are the same on cards and
boards: `templates/tokens.js` and `templates/tokens.css`.

Review all of it. Titles over eight characters shrink to stay on one line, so
a short `title` still reads best; a long pitch wraps into the chips. The
background variant you didn't pick still ends up on a board, so check both
boards, or delete the rejected variants so both sides use `background.jpg`
(Babylon 5's variants had X-wing-like fighters).

## 8. Publish

```bash
npm run publish        # build/ → img/<pack>/, img/guides/, img/misc/, <pack>.json, manifest.json
npm run serve          # check the site on http://localhost:8092
```

Then add the deck to the README table, commit and push: GitHub Pages
redeploys the site and the CDN within a minute or two. Check `git status`
first: nothing from `work/` or `build/` should be staged.

## Checklist for a new crew

- [ ] Research brief, with the pitfalls (facts, taglines, lyrics)
- [ ] Deck design: slots, engine, risk, starting-deck sanity, loops
- [ ] `pack.json`, `board.json`, `art.json` (`universe`, `palette`, a source + subject per card; `look` and `styleRefs` for a deck that shouldn't look painted)
- [ ] Balance run, figure in `showcase.stat`
- [ ] Faces rendered and reviewed; crops fixed
- [ ] Prompt kit; first three painted and reviewed; the rest painted
- [ ] Every rendered card looked at: no face, ship or object behind the text, plates or badges
- [ ] `showcase` block; background painted and picked; hero, crew and social reviewed
- [ ] Crew boards rendered (both sides), print PDF checked
- [ ] `npm run publish`, site checked, README table updated, pushed
