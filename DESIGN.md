---
name: חדר הג׳אם
description: The band's songbook for rehearsals and jams, read from a stand in a dark room.
colors:
  safety-yellow: "#f4d23c"
  safety-yellow-hot: "#ffe164"
  accent-ink: "#141414"
  stage-black: "#0e0e0f"
  night: "#0a0a0b"
  well: "#0b0b0c"
  rail: "#121214"
  panel: "#18181a"
  raise: "#222225"
  line: "#2c2c30"
  control-edge: "#333337"
  edge-strong: "#3a3a3e"
  lyric-white: "#f6f5f1"
  ink: "#ecebe6"
  quiet: "#c4c4c9"
  muted: "#a2a2a8"
  placeholder: "#8a8a91"
  gaffer-tape: "#ecebe6"
  tape-ink: "#151515"
  tape-label: "#4e4e52"
  signal-coral: "#ff8a70"
  source-violet: "#c9b5ec"
  source-violet-ground: "#1f1b28"
typography:
  display:
    fontFamily: "Gveret Levin, Arial Hebrew, Arial, sans-serif"
    fontSize: "clamp(1.9rem, 3.4vw, 3.2rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "0"
  headline:
    fontFamily: "Gveret Levin, Arial Hebrew, Arial, sans-serif"
    fontSize: "clamp(1.35rem, 2.2vw, 1.85rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0"
  title-next:
    fontFamily: "Gveret Levin, Arial Hebrew, Arial, sans-serif"
    fontSize: "clamp(1.35rem, 1.9vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.15
  title-tape:
    fontFamily: "Gveret Levin, Arial Hebrew, Arial, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.1
  title-set:
    fontFamily: "Gveret Levin, Arial Hebrew, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
  lyric:
    fontFamily: "Arial, Arial Hebrew, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.6
  chord:
    fontFamily: "ui-monospace, monospace"
    fontSize: "0.78em"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Arial, Arial Hebrew, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "Arial, Arial Hebrew, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
  label:
    fontFamily: "Arial, Arial Hebrew, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
  tablature:
    fontFamily: "ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.62em"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  tape: "0px"
  tag: "4px"
  tile: "6px"
  control: "7px"
  rack: "8px"
  menu: "10px"
  dialog: "15px"
  pill: "20px"
spacing:
  hair: "2px"
  tight: "4px"
  control-gap: "7px"
  gap: "8px"
  group: "12px"
  rail: "16px"
  sheet-inline: "clamp(18px, 4vw, 76px)"
  head-inline: "clamp(16px, 3vw, 48px)"
components:
  button-primary:
    backgroundColor: "{colors.safety-yellow}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "7px 13px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.safety-yellow-hot}"
    textColor: "{colors.accent-ink}"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "7px 13px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.raise}"
  button-toggle-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.control}"
  stepper:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "38px"
  tab-on:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    height: "39px"
  chip:
    textColor: "{colors.quiet}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
    height: "31px"
  chip-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
  input-search:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  tape-strip:
    backgroundColor: "{colors.gaffer-tape}"
    textColor: "{colors.tape-ink}"
    typography: "{typography.title-tape}"
    rounded: "{rounded.tape}"
    padding: "7px 12px 6px"
  tape-strip-now:
    backgroundColor: "{colors.safety-yellow}"
    textColor: "{colors.tape-ink}"
  next-strip:
    backgroundColor: "{colors.gaffer-tape}"
    textColor: "{colors.tape-ink}"
    typography: "{typography.title-next}"
    rounded: "{rounded.tape}"
    padding: "7px 14px 6px"
  chord-tile:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.safety-yellow}"
    rounded: "{rounded.tile}"
  dialog:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "20px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.rack}"
    padding: "9px 16px"
---

# Design System: חדר הג׳אם

## Overview

**Creative North Star: "The Rehearsal Room After Dark"**

The site is a rehearsal room with the overhead lights off: a stage-black floor, white words you can read from a step back, chords in safety yellow, and the running order taped down in marker on gaffer tape. It is built for Operate mode. A tablet sits on a music stand, a laptop sits on an amp, a TV is shared by the whole band, and hands stay on instruments. Lyrics and chords win every contest for space, size and contrast; everything else is standard dark-grey equipment that stays out of the way.

The world has exactly one physical material, gaffer tape, and it is rationed. Tape strips carry the setlist in the rail and the single "next up" strip in the song heading; nowhere else. The marker face (Gveret Levin) writes on that tape and titles the song and the band name; reading text stays in Arial because Hebrew lyrics must hold up at distance and at size 22px and above. Yellow is a signal, never decoration: it marks what is happening now (the current song, the chords to play) and the one action that matters on each panel.

Density is moderate on the setlist and low on the sheet. The sheet grows its text with the screen (the "fit" multiplier) so a TV reads like a tablet held closer. Rejected references from the direction contract: the warm cream printed songbook and the anonymous dark chord app.

**Key Characteristics:**
- Stage-black ground with near-black panels stepped by a few lightness points, no shadows at rest.
- White lyrics (7:1 or better) with safety-yellow chords set above the syllable in monospace.
- Gaffer-tape strips, slightly rotated and with irregular cut edges, only in the setlist rail and the next-up strip.
- Marker face for names (band, song title, setlist strips, set headings); Arial for everything read.
- One yellow primary per panel; every other control is the same dark-grey button.
- One stroke icon set, 1em, drawn in the current text colour.

## Colors

A near-neutral black ladder carries the whole interface; safety yellow is the only chromatic voice, with coral kept for removal and a muted violet kept for one source tag.

### Primary
- **Safety Yellow** (`safety-yellow`): the "now" colour. Chords in the sheet and chord tiles, tonight's current tape strip, the one primary action per panel (the scroll button in the song bar, "להתחיל מהראשון" in the setlist, the save button in a dialog), the focus ring, text selection, and the centre of the record logo.
- **Hot Yellow** (`safety-yellow-hot`): hover state of yellow primaries only.
- **Marker Black on Yellow** (`accent-ink`): text on any yellow or on the ink-white toggle and toast.

### Neutral
- **Stage Black** (`stage-black`): page and sheet ground, song bar, dialog inputs.
- **Night** (`night`) and **Well** (`well`): the top bar, the tab track and the bottom setlist navigation; the darkest recesses.
- **Rail** (`rail`): the setlist/library side rail, chord rack and tablature block.
- **Panel** (`panel`): default button, stepper group, search field, menus, dialogs, chord tiles.
- **Raised** (`raise`): hover on any grey control and the selected tab; the same value doubles as the hairline under the top bar, the rail edge and set headings.
- **Line** (`line`), **Control Edge** (`control-edge`), **Strong Edge** (`edge-strong`): borders in increasing weight; control edge is the standard 1px button border.
- **Lyric White** (`lyric-white`): lyric text only.
- **Ink** (`ink`): interface text, the "on" fill of toggles and filter chips, and the toast ground.
- **Quiet** (`quiet`) and **Muted** (`muted`): secondary text (artist, counts, section labels, hints); **Placeholder** (`placeholder`) in empty fields.

### Tape
- **Gaffer Tape** (`gaffer-tape`): the off-white tape strip ground. Same value as ink, kept as its own role so tape can change without touching text.
- **Marker** (`tape-ink`): titles written on tape. **Tape Label** (`tape-label`): the small artist line and the "הבא" label on tape.

### Signals
- **Signal Coral** (`signal-coral`): destructive intent only: hover on a strip's remove control and the "clear setlist" menu item.
- **Source Violet** (`source-violet` on `source-violet-ground`): the "מקור" tag on songs that have a local source page. No other use.

### Named Rules
**The Now Rule.** Yellow means "now" or "do this". It is reserved for the current song, chords, the one primary per panel, focus and selection. If a new element is yellow and is none of those, it is wrong.

**The One Primary Rule.** Each panel (the setlist rail, the song bar, a dialog) has at most one yellow button. Every other action, including "שיר חדש" in the top bar, is a dark-grey secondary.

**The White Words Rule.** Lyrics are `lyric-white` on `stage-black`; nothing in the reading area may drop below 7:1, and nothing decorative may sit behind the words.

## Typography

**Display Font:** Gveret Levin (with Arial Hebrew, Arial), self-hosted woff2 split into Hebrew and Latin subsets, OFL.
**Body Font:** Arial (with Arial Hebrew, sans-serif)
**Label/Mono Font:** ui-monospace for chords, tablature and chord-tile names.

**Character:** A felt-tip marker written on tape, set against plain, sturdy Arial for reading. The marker names things; Arial carries anything a player has to read mid-song.

### Hierarchy
- **Display** (Gveret Levin 400, `clamp(1.9rem, 3.4vw, 3.2rem)`, 1.05): the song title in the heading; 1.6rem on screens up to 700px.
- **Headline** (Gveret Levin 400, `clamp(1.35rem, 2.2vw, 1.85rem)`): the band name in the top bar.
- **Title, next strip** (Gveret Levin 400, `clamp(1.35rem, 1.9vw, 1.75rem)`, 1.15): the next song's title on the next-up tape, single line with ellipsis.
- **Title, tape** (Gveret Levin 400, 1.2rem, 1.1): song titles on setlist strips. **Set heading** (Gveret Levin 400, 1.125rem): "סט 1", "סט 2".
- **Lyric** (Arial 400, base 22px times the user's A−/A+ size times the screen fit, 1.6): the sheet. Fit steps: 1.12 at 1280px, 1.3 at 1600px, 1.45 at 1900px, 1.8 at 2500px.
- **Chord** (monospace 700, 0.78em of the lyric, 1.35): above the syllable it lands on, always LTR-isolated, with a 0.45em gap so neighbouring chords never touch.
- **Body** (Arial 400, 16px, 1.5): interface default. **Control** (Arial 600, 0.9375rem): buttons.
- **Label** (Arial 700, 0.8125rem): set meta, track numbers, the "הבא" tag, hints in muted.
- **Tablature** (monospace 600, 0.62em, 1.35): guitar tab as an LTR pre block on the rail ground with horizontal scroll.

### Named Rules
**The Marker Names, Arial Reads Rule.** Gveret Levin is for names only: band, song title, tape titles, set headings. Never set lyrics, chords, controls, hints or paragraphs in it.

**The Grow With Distance Rule.** Reading text scales with the viewport through the fit multiplier on top of the player's own size choice; do not cap the sheet at a desktop size.

## Layout

A two-column app shell under a single top bar: the rail at the inline start (right, in RTL) at `clamp(285px, 23vw, 355px)` and the sheet filling the rest. The page never scrolls; the rail list and the sheet scroll independently with contained overscroll. The song bar is sticky at the top of the sheet; the previous/next setlist navigation is sticky at its bottom.

The song heading is compact (title and artist on one line, the "לסטליסט" button opposite, the next-up strip pushed to the far inline end) so the sheet starts high. The sheet body caps at 1440px wide except in full-screen reading, where it goes edge to edge and the top bar, rail, heading, chord rack and footer disappear. The chord rack floats to the left of the lyrics on wide screens and becomes a horizontal scrolling strip under 600px.

Breakpoints: under 820px the rail and the sheet become two screens ("ספריית שירים" returns to the rail); under 700px and 600px controls and padding tighten. On coarse pointers, song-bar controls grow to 46px and setlist navigation to 52px.

Spacing is pragmatic rather than a strict scale: 4px inside tight clusters, 7 to 8px between controls, 12px between groups, 16px around the rail, and fluid inline padding on the heading and sheet.

## Elevation & Depth

Flat at rest. Depth is tonal: night, stage black, rail, panel, raised, each a few lightness points apart, separated by 1px borders. Shadows appear only on things that float over the sheet.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 10px 30px #00000080`): the display settings popover and the setlist "עוד" menu.
- **Dock** (`box-shadow: 0 -6px 18px #00000080`): the chord-fixing bar docked at the bottom of the sheet.

Dialogs carry no shadow; a 72% black backdrop does the separating.

### Named Rules
**The Lights Off Rule.** Surfaces are flat and separated by tone and hairlines. A shadow means the element floats over the reading area; nothing at rest gets one.

## Shapes

Equipment is softly squared: 7px on buttons, steppers and fields, 6px on tiles and tabs, 8px on the chord rack and toast, 10px on menus, 15px on dialogs, full pills (20px) for filter chips. Tape is the exception: square corners, a 0.45 to 0.8 degree rotation that alternates strip by strip, and an irregular four-point clip-path so the ends look hand-cut. Energy marks are three small bars (3px wide, 5/8/11px tall) filled from the start.

## Components

### Buttons
Plain stage equipment: one size, one shape, quiet until needed.
- **Shape:** softly squared (7px), 40px minimum height, 46px on touch screens.
- **Primary:** safety yellow with marker-black text. One per panel.
- **Secondary:** panel grey with ink text and a control-edge border; hover lifts to raised grey.
- **Toggle on:** an ink-white fill with marker-black text (full screen, chord fixing, two columns, diagrams), so "on" never borrows the yellow.
- **Focus:** a 3px safety-yellow outline at 2px offset on every focusable element.
- **Icons:** the stroke set (up, down, x, check, plus) at 1em in currentColor, stroke 2.2, round caps and joins; 1.35em in the reorder buttons.

### Chips
- **Style:** transparent pill, control-edge border, quiet text.
- **State:** the active filter fills ink-white with marker-black text.

### Inputs / Fields
- **Style:** panel ground, control-edge border, 7px corners; dialog fields sit on stage black with the strong edge.
- **Focus:** the global yellow ring.

### Navigation
- **Tabs:** a recessed well holding two tabs; the selected tab lifts to raised grey with ink text.
- **Setlist navigation:** two equal buttons docked at the bottom of the sheet ("הקודם", "הבא בתור") on the well ground; the next song's title is bold and ellipsed.
- **Mobile:** the rail and the sheet are separate screens; a small "ספריית שירים" button returns to the rail.

### Setlist Tape Strips (signature)
Each song in tonight's setlist is a strip of gaffer tape: off-white ground, marker title, small artist line with its energy mark, a track number outside the strip, and reorder and remove controls outside it in muted grey. Strips alternate their tilt and cut. The current song's strip is safety yellow and its number turns yellow. Hover whitens the tape. Sets open with a marker heading and a muted length; a break is a dashed outline row labelled "הפסקה".

### Next-Up Strip (signature)
One strip of tape at the far inline end of the song heading: a small "הבא" label and the next song's title in marker, tilted 0.8 degrees. It is a button that opens that song. It appears only when the current song is in the setlist and has a successor.

### Chord Sheet
White lyrics with yellow monospace chords stacked above their syllables; section labels in muted bold with a hairline rule; instrumental passages as bar rows with grey bar lines; guitar tab as an LTR monospace block. Chord tiles in the rack are panel grey with the chord name in yellow and the diagram drawn in near-white.

### Dialogs and Toast
Dialogs are panel grey, 15px corners, no shadow, with one yellow save button. The toast is an ink-white bar with 8px corners with marker-black text, centred at the bottom, carrying an underlined undo action when one exists.

## Do's and Don'ts

### Do:
- **Do** keep yellow (#f4d23c) for now, chords, the one primary per panel, focus and selection.
- **Do** put gaffer tape only on setlist strips and the next-up strip; keep the tilt between 0.45 and 0.8 degrees and the irregular clip-path.
- **Do** set names in Gveret Levin 400 with no letter-spacing, and everything read mid-song in Arial.
- **Do** draw new icons in the existing stroke set: 24px viewBox, stroke 2.2, round caps, 1em, currentColor.
- **Do** separate surfaces by tone and 1px borders; reserve the float shadow for popovers and menus.
- **Do** give mid-song controls 46px targets on coarse pointers.

### Don't:
- **Don't** add a second yellow button to a panel, or colour a secondary action yellow to make it noticeable.
- **Don't** use tape as a generic card, badge, header or decoration outside the setlist and the next-up strip.
- **Don't** set lyrics, chords, hints or controls in the marker face.
- **Don't** return to the warm cream songbook palette (cream grounds, terracotta, brown borders) that the stage-black layer replaced.
- **Don't** place imagery, gradients or textures behind lyrics.
- **Don't** use text glyphs or emoji as icons where the stroke set has a shape.
