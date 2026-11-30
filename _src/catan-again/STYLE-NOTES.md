# Style notes: two references (2026-11-30)

The user asked for catan-again to take its fonts, text boxes and more from two thesis sites. These notes
record what each does (measured in a browser) and what catan-again takes from it.

## Dogs with Jobs (stephhwu.github.io/parsonsthesis-2025)

- **Display face:** IvyPresto Headline (Typekit), a high-contrast, slightly condensed serif, weight 400,
  set very large (title 170px at 1440) and tight. Italic used for one connecting word ("dogs *with* jobs").
- **Text face:** Neue Haas Grotesk Display, 18px, dark grey (#333), centred under headings.
- **Colour:** warm off-white ground (#f2efea), black ink, one pure red (#ff0000) for titles, the call to
  continue, and the key figures inside sentences ("**94.8%** of their DNA with **wolves**").
- **Statements:** big serif sentences (~56px), centred, three to four lines, with the numbers in red.
- **Label boxes:** section questions sit in flat sky-blue rectangles (#81c9e3), square corners, serif
  24px text, padding 10px 20px. No border, no shadow.
- **Pictures:** cut-out photos with a thick speckled sky-blue outline, tilted; captions under them in a
  red handwritten script.
- **Navigation:** "Click to Continue" / "Scroll down" in small red serif with a thin chevron below.

## Grocery Signery (monsichasris.github.io/thesis)

- **Text face:** Obviously (Typekit), a wide grotesk, 24px / 36px for the story text, centred.
- **Display/labels:** Skew, a heavy italic sign-painter face, for section words ("INCOME", "Under 30k").
- **Text boxes:** the paragraph *is* the box: its background is the page colour (#eee), no padding,
  no border, so it reads as a strip of the page laid over the collage; line breaks are set by hand.
  Pictures sit inline in sentences (a "GROCERY" sign GIF in place of the word).
- **Title plate:** a white rectangle with a thick black border holding the wordmark, over a heavier
  outlined script word: shop-sign lettering.
- **Words as signs:** store-name words set in boxes with black outlines, sized by frequency.

## What catan-again takes

| From | Device | Where in catan-again |
| --- | --- | --- |
| Dogs | High-contrast serif display, weight 400, tight (Instrument Serif, the free face closest to IvyPresto) | Title, chapter headings, statements, game names |
| Grocery | Wide grotesk for story text at a large size (Archivo at width 112–125, the free face closest to Obviously) | Step text boxes, UI, labels, chart text |
| Dogs | One signal red for the title word, key figures and the call to continue | `--signal`; figures in text boxes via Rich `{ n }` parts |
| Dogs | Flat colour label plates, square, serif text inside | Chapter headings ("here's what I found", "Gateway games", "Exploring") |
| Grocery | The text box is a strip of ground: page colour, no chrome, large text | `.step-box` |
| Grocery | Thick black-bordered plate for the wordmark | Title plate in the intro |
| Dogs | Italic serif captions in red under pictures (in place of the script, to stay at two faces) | Bubble names, tile names, chart captions |
| Dogs | "Continue" in red with a chevron | Pager button |

Kept from before: the chapter fields (blue Reddit, meadow, night), the bubble map, the 3D arch, the
flowchart logic. Only the two faces above are loaded (Google Fonts).
