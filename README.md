# Captain's Chair Fan Decks

Fan-made crew decks for the board game _Star Trek: Captain's Chair_: the card
graphics, the crew boards, a showcase site and the scripts that make them.

**Site:** https://rwolffgang.github.io/captains-chair-fan-decks/

| Deck | Crew                                 | Captain                | Cards |
| ---- | ------------------------------------ | ---------------------- | ----- |
| MAL  | Serenity (_Firefly_)                 | Malcolm Reynolds       | 25    |
| SHP  | Atlantis (_Stargate Atlantis_)       | Lt. Col. John Sheppard | 25    |
| SHE  | Babylon 5 (_Babylon 5_)              | Captain John Sheridan  | 25    |
| ADA  | Galactica (_Battlestar Galactica_)   | Commander William Adama | 25   |
| ACA  | Academy (_Star Trek_, a learning deck) | Academy Commandant    | 25    |
| BQN  | The Borg (_Star Trek_, house rules)  | Borg Queen             | 32    |
| JAN  | Voyager (_Star Trek: Voyager_)       | Captain Kathryn Janeway | 29    |

The Borg (BQN) is the exception to "only the game's rules": it plays with
drones instead of actions, one Collective track instead of the three
Specialties and an Assimilated pile instead of a Log. Those are our own house
rules, made after the publisher's preview of an official deck that isn't out
yet; they are written up, and played, in Ready Room. Two-player games only, and
the Borg always go second.

## A note on balance

These decks are fan-made and **may not be perfectly balanced**. They use only
the game's existing rules (suits, traits, keywords, triggers), and each one has
been played many times by a computer opponent against the published crews,
where it wins close to half its games. That is a sanity check, not
playtesting: a computer opponent doesn't play like people do, so a deck can
still feel too strong or too weak at your table. Feedback is welcome in the
[issues](https://github.com/rwolffgang/captains-chair-fan-decks/issues).

## AI-generated art ✨

The artwork on these cards, the crew boards and the showcase images was
**generated with AI** (ChatGPT's image generation), guided by stills from the
series. The portraits are AI interpretations of the characters, not
photographs or official art, and may contain inaccuracies. The Academy deck's
cast is original, drawn in a cartoon style from written descriptions; one
portrait is a caricature of a real person, used with his permission. The card layout,
rules text and deck designs are our own work.

## The card graphics as a CDN

GitHub Pages serves this repository, so the site doubles as a CDN. The folders
follow the [STCC card database](https://periodic-agent.github.io/stcc-strategy/)
(`box1.json` + `img/box1/<file>`), so anything that reads STCC can read these
packs the same way.

```
https://rwolffgang.github.io/captains-chair-fan-decks/
├── manifest.json                     every pack: deck code, captain, counts, colours, files
├── <pack>.json                       the card records, STCC record shape
└── img/
    ├── <pack>/<id>.jpg               card faces, 1170 × 1636
    ├── <pack>/thumb/<id>.jpg         previews, 480 px
    ├── guides/<captain>/<captain>-board-basic.jpg      crew board, both sides
    ├── guides/<captain>/<captain>-board-advanced.jpg
    └── misc/<pack>-{hero,crew,social,background}.jpg   showcase images
```

A record's `filename` names its face in `img/<pack>/` (`null` for the three
board missions, which are printed on the crew board). Card text uses STCC's
`[[token]]` markup. Our own fields on top of STCC's: `flavor` and `away_team`.

## Making a deck

See **[docs/making-a-deck.md](docs/making-a-deck.md)**: research, design,
art sources, painted art with ChatGPT/Codex, card faces, crew boards, showcase
images and publishing.

```bash
npm install
npm run fetch-stcc              # the game icons + style references → work/stcc/ (not committed)
npm run cards -- <pack>         # card faces → build/<pack>/
npm run kit -- <pack>           # ChatGPT prompt kit → work/<pack>/prompt-kit/
PACK=<pack> npm run art -- 01 02 03   # paint those cards with Codex → packs/<pack>/override/
npm run boards -- <pack>        # crew boards (+ print PDFs)
npm run showcase -- <pack>      # hero, crew and social images
npm run print [-- <pack> ...]   # print-shop PDFs of the faces → print/<pack>-a4.pdf
npm run publish                 # build/ → img/, <pack>.json, manifest.json
npm run serve                   # the site on http://localhost:8092
```

The renderers need Node 20+, Chrome or Chromium (`CHROME_PATH` to override) and,
for `publish`, macOS `sips`.

`npm run print` imposes the published faces for a print service: one PDF per
deck, the cards packed as many to a sheet as fit at true card size (A4 portrait
holds a 3 × 3 grid of poker-size cards), abutting on a shared cut grid with crop
marks in the margins, so a guillotine cuts straight down the lines. `--paper=letter`
and `--trim=63x88mm` change the sheet and card size. There is no bleed: the faces
fill their frame and cards abut, so each inner cut is one line shared by both
neighbours. The faces' corners are rounded and transparent, so a straight cut
leaves tiny white corners — round them with a corner punch.

## Repository layout

| Path                          | What                                                             | Committed |
| ----------------------------- | ---------------------------------------------------------------- | --------- |
| `packs/<pack>/pack.json`      | names, card text, flavor, missions (STCC record shape)           | yes       |
| `packs/<pack>/board.json`     | the crew board's tracks and missions                             | yes       |
| `packs/<pack>/art.json`       | art sources (URLs only), art direction, showcase copy and colours | yes       |
| `packs/<pack>/override/`      | the painted card art, one image per art key                      | yes       |
| `packs/<pack>/showcase/`      | the painted backgrounds (showcase and crew boards)               | yes       |
| `templates/`                  | card and board templates (HTML, rendered with headless Chrome)    | yes       |
| `tools/`                      | the scripts                                                      | yes       |
| `index.html`, `css/`, `js/`   | the showcase site                                                | yes       |
| `img/`, `<pack>.json`, `manifest.json` | what the site and the CDN serve (`npm run publish`)     | yes       |
| `work/`                       | STCC icons, downloaded stills, prompt kits, Chrome/Codex scratch | **no**    |
| `build/`                      | renders before publishing, print PDFs                            | **no**    |

The game rules for each deck (the card mechanics a game engine plays) live in
Ready Room, the separate browser version of the game these decks were made for;
`board.json` is its crew-board format.

## Legal

An unofficial, non-commercial fan project. It is not affiliated with or
endorsed by WizKids, Paramount/CBS, or the rights holders of _Firefly_,
_Stargate_, _Babylon 5_, _Battlestar Galactica_ or any other series a crew comes from; their names and characters
belong to them. The game icons on the cards come from the published game
(© WizKids) via the STCC database. The card art was generated with ChatGPT; the
card text, flavor and deck designs are our own.
