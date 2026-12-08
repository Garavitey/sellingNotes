# DESIGN.md: sellingNotes visual system

The design plan for `apps/web`, written before the code as `.claude/skills/frontend-design/SKILL.md` asks.
Tokens live in `app/globals.css`. Fonts are loaded in `app/layout.tsx`. `/styleguide` shows everything.

## The brief, restated

- **Subject:** one person's study notes sold as PDFs: exam summaries, formula sheets, solved papers and interview prep. Prices are in rupees.
- **Audience:** students in India, mostly on phones, often at night, comparing a few notes before they spend ₹99–₹499.
- **Primary job:** help a student see what each set of notes covers and how thick it is, trust the seller, and buy in two taps. Then find it again in their library.

## Where the look comes from

The materials of studying in India: a long ruled notebook with a **red margin line**, writing in **blue ballpoint ink**, and a **yellow highlighter** run over the bits that matter. Notebook covers come in plain, strong colours, and you judge a set of notes by how thick the stack is.

This gives us three devices. Each one carries information, not decoration:

1. **The margin.** On desktop a red rule runs down every page. Content sits to its right. The column to its left holds marginalia: page counts, file sizes, dates and section names. It is where a student would write them.
2. **The cover stack.** Products don't have photos yet, so each one gets a generated notebook cover: a solid colour, its title set big, and **page edges stacked under it**. The stack grows with `pageCount`, so a 24-page formula sheet looks thin and a 180-page solved-paper set looks thick. This is the memorable thing, and the place the boldness goes.
3. **The highlighter.** Prices are the only text that gets a highlighter swipe. Nothing else on the page is highlighted, so the eye goes from cover to price.

## Palette

Five named colours, each with a light and a dark value. In dark mode the page becomes a notebook under a desk lamp: deep blue-black ink paper, not grey and not pure black.

| Name            | Role                                         | Light     | Dark      |
| --------------- | -------------------------------------------- | --------- | --------- |
| **Page**        | background                                   | `#F6F8FB` | `#0E1430` |
| **Ink**         | body text, headings                          | `#141A3A` | `#E6EAF5` |
| **Ballpoint**   | primary actions, links, focus ring           | `#2436B8` | `#93A3FF` |
| **Margin**      | the margin rule, destructive actions, errors | `#D63447` | `#FF6F7E` |
| **Highlighter** | price highlight, the one "look here" mark    | `#FFE83D` | `#E9D936` |

Supporting values are derived from these rather than added as new colours:

- **Rule** (borders, the faint ruled lines): Ballpoint mixed into Page, `#D5DDEE` / `#26305A`.
- **Muted ink** (secondary text): `#545C80` / `#A2AACB`.
- **Sheet** (raised surfaces such as inputs, menus and table rows): `#FFFFFF` / `#151C3D`.

**Cover colours** are a separate set, used only on generated covers. They are notebook-cover colours: Ballpoint `#2436B8`, Margin `#C42B3E`, Leaf `#1E7B57`, Turmeric `#D9961C`, Jamun `#5A3696` and Slate `#2E3A4F`. A product's colour is picked from its slug, so it stays the same everywhere.

Contrast checks: Ink on Page is 16:1. Muted ink on Page is 6.4:1. White on Ballpoint is 8.6:1. Ink on Highlighter is 15:1. Dark Ink on dark Page is 14:1.

## Type

One family, **Archivo**, used at two widths. Its variable width axis (62–125) is the expressive tool:

- **Display: Archivo Expanded** (`wdth` 118–125, weight 750–850). It is used for the store name, page titles and the titles on covers. Wide, heavy type looks like the label on a notebook spine or a coaching-centre poster. Headlines get tight tracking (-0.02em) and no single-word accents.
- **Text: Archivo** (`wdth` 100, weight 400 and 600). It is used for body text, UI and buttons. It reads well at small sizes on cheap phone screens.
- **Figures:** `font-variant-numeric: tabular-nums` on prices, page counts and tables, so columns line up. There is no monospace face.

Sizes follow a 1.25 modular scale from a 16px base. Display sizes step up by 1.333 so the hero has room.

| Token          | Size / line-height | Use                                    |
| -------------- | ------------------ | -------------------------------------- |
| `text-xs`      | 12 / 16            | marginalia, badges                     |
| `text-sm`      | 14 / 20            | secondary UI, table cells              |
| `text-base`    | 16 / 26            | body text, max 68ch                    |
| `text-lg`      | 20 / 28            | lead paragraph, product titles in grid |
| `text-xl`      | 25 / 32            | section headings (expanded)            |
| `text-2xl`     | 31 / 36            | page titles (expanded)                 |
| `text-display` | clamp(40px → 84px) | store name on the home page only       |

Labels are sentence case. There are no all-caps eyebrows.

## Layout

The page is a sheet of notebook paper. Everything is **left-aligned** to the margin rule. Nothing is centred except empty states.

- **Desktop (≥ 1024px):** a 12-column grid inside a 1200px sheet. Columns 1–2 are the margin column, the red rule sits on the line between columns 2 and 3, and content takes columns 3–12.
- **Tablet:** the margin column shrinks to 72px and only the rule and section names stay in it.
- **Mobile:** the rule stays, 12px in from the left edge of the screen. Marginalia move inline, above the content they describe.

In code this is `components/site/margin-row.tsx`. Stack `MarginRow`s with no gap between them and the rule runs unbroken down the page.

### Home `/`

```
┌──────────────────────────────────────────────────────────────┐
│ Margin Notes              Browse  My library   🛒 2   Log in │ header: sheet, rule under it
├─────────────┬────────────────────────────────────────────────┤
│             │                                                │
│ Updated     │  Margin Notes                 (display, wide)  │
│ 3 Dec 2026  │  Exam-ready notes for CS students: DSA,        │ tagline, lead
│             │  GATE and semester papers.                     │
│             │  About, written on ruled lines, max 62ch       │
│             │                                                │
│             ├────────────────────────────────────────────────┤
│ All notes   │  ┌──────┐  ┌──────┐  ┌──────┐                  │
│             │  │cover │  │cover │  │cover │                  │ covers with page stacks
│             │  │▁▁▁▁▁ │  │▁▁▁   │  │▁▁▁▁▁▁│                  │ (thicker = more pages)
│             │  └──────┘  └──────┘  └──────┘                  │
│             │  Title          Title        Title             │
│             │  96 pages       24 pages     180 pages         │
│             │  ▓₹249▓         ▓₹99▓        ▓₹499▓            │ highlighted price
│             │                                                │
├─────────────┴────────────────────────────────────────────────┤
│ footer: store name, about, links           © year            │
└──────────────────────────────────────────────────────────────┘
             ▲ red margin rule, full height
```

### Product `/products/[slug]` (built in Step 5a)

```
├─────────────┬────────────────────────────────────────────────┤
│ ← All notes │  ┌───────────┐   Title in expanded type,       │
│             │  │           │   up to 3 lines                 │
│ 96 pages    │  │   cover   │                                 │
│ 4.2 MB      │  │  (large)  │   ▓₹249▓                        │
│ PDF         │  │           │   [ Buy now ]  [ Add to cart ]  │
│ Updated     │  │▁▁▁▁▁▁▁▁▁▁▁│   or [ Download ] if owned      │
│ 3 Dec 2026  │  └───────────┘                                 │
│             │  Description, max 68ch, ruled-line rhythm      │
├─────────────┴────────────────────────────────────────────────┤
```

Details (pages, size, type, date) live in the margin on desktop and in a row above the buttons on mobile.

### Admin `/admin/*` (built in Step 5b)

The admin pages reuse the same sheet, but the margin column becomes the nav.

```
├─────────────┬────────────────────────────────────────────────┤
│ Dashboard   │  Products                        [ Add PDF ]   │
│ Products  ● │  ┌──────────────────────────────────────────┐  │
│ Orders      │  │ Title          Status     Price   Pages  │  │ table on Sheet surface,
│ Settings    │  │ DSA in 30 …    Published  ₹249    96     │  │ tabular figures
│             │  │ OS cheatsheet  Draft      ₹99     —      │  │
│ View store  │  └──────────────────────────────────────────┘  │
├─────────────┴────────────────────────────────────────────────┤
```

On mobile the admin nav becomes a row of tabs under the header.

## Shape and depth

Radius follows what the thing is, instead of one radius everywhere:

- Paper (covers, the cover stack): 2px. Paper has sharp corners.
- Controls (buttons, inputs, menus): 8px.
- Surfaces (dialogs, the table frame): 12px.
- Badges: fully round.

There are no drop shadows on cards. Depth comes from the stacked page edges under a cover and a 1px Rule border on raised surfaces. Popovers and dialogs get one shadow tinted with Ink, never a neutral grey.

## Motion

- One orchestrated moment: on the home page, the cover stacks settle in on load (the pages drop under each cover). It plays once and is turned off with `prefers-reduced-motion`.
- Responsive motion only otherwise: a cover lifts 4px off its stack on hover or focus, which shows that it opens. Menus and dialogs use the Base UI defaults.
- Nothing else animates.

## Principles

1. **Every device carries data.** The margin holds metadata, the stack shows page count, and the highlighter marks the price. If a decoration can't name what it encodes, cut it.
2. **Spend boldness on covers.** Everything around the covers stays quiet: ink on paper, thin rules, plain buttons.
3. **Write like the student would.** Buttons say "Buy now", "Add to cart", "Download" and "Add PDF". Sizes say "96 pages" and "4.2 MB", never "pageCount: 96".
4. **Phone first, at night.** Tap targets are at least 40px, the dark mode is a real design rather than an inversion, and body text never drops below 16px.

## Review against the generic defaults

I checked the first draft against the skill's list of AI-design defaults and changed these parts:

- **Background.** The first draft had a warm off-white "paper" (`#F5F0E6`), which is trait 1 (cream). Notebook paper in India is cool and slightly blue, so the background is now `#F6F8FB`.
- **Display type.** The first draft used a high-contrast serif for the store name, which is also trait 1. Exam notes and notebook labels aren't set in elegant serifs. I replaced it with Archivo Expanded, which is wide and blunt like a spine label.
- **Dark mode.** The first draft was near-black with only the yellow highlighter as an accent, which is trait 2. The dark page is now deep ink blue (`#0E1430`), and Ballpoint stays the action colour, so yellow is only ever on prices.
- **Metadata.** The first draft wrote card metadata as `96 pages · 4.2 MB · PDF` in a monospace face (trait 5). Metadata now sits in the margin column or on separate lines in Archivo with tabular figures, and there is no monospace face.
- **Product grid.** The first draft used identical rounded cards with soft grey shadows (trait 4). Products are now covers with no card frame. The cover is the card, and the text sits below it on the page.
- **Numbering.** I considered numbering the products ("01, 02…") like exercises in a notebook. They aren't a sequence, so I dropped it.
- **Ruled lines.** A full ruled-paper background on every page was too literal and fought with the text. The first build put faint rules behind the whole hero, but the display type and lead don't sit on a 26px grid, so the rules struck through the text. Now only the about paragraph is ruled, one line under each line of text, and only the margin rule appears everywhere.

## Notes for later sessions

- Real cover images: when `coverImageUrl` is set and loads, ProductCard shows it on top of the same page stack, so the stack and thickness stay.
- The highlighter is for prices only. If something else seems to need it, use Ballpoint instead.

## Build notes (Step 3)

What changed after looking at screenshots of `/` and `/styleguide`, in light and dark, desktop and mobile:

- The cover label used the Ink token, which turns light in dark mode and vanished on the white label. Labels are physical objects, so the label text is now a fixed dark ink in both modes.
- Long titles were cut off on phone-sized covers. Cover titles now size with the cover (container query units), so a 160px cover and a 400px cover both fit five lines.
- Covers with thin stacks came out larger than covers with thick ones, because each reserved only the space its own stack needed. Every cover now reserves room for the deepest stack, so covers in a grid are the same size and only the stack differs.
- The page stack under covers nearly vanished in dark mode: its sheet (#151C3D) and edge (Rule, #26305A) were almost the page colour. The stack now has its own tokens, `--stack-sheet` and `--stack-edge`, lighter in dark mode (#2B3570 and #6B77B3, edge contrast above 3:1 with the page). Every colour on a cover (binding, label, label rules) is a token in `globals.css` too.
- Page edges were too faint in light mode, so they now use the stronger input border colour.
- The type specimen labels used middle dots (`xl · 25px`), one of the generic tells. They now use commas.
