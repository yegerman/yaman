# דא יאמן וחסרי הרגש · חדר הג׳אם

A static, Hebrew-first rehearsal songbook. From the repository root, run
`python3 -m http.server 8463 --bind 127.0.0.1` and open
`http://127.0.0.1:8463/`. No install or build is required.

- Browse the song catalog, build a rehearsal setlist, or open the original practice chart.
- **ג׳אם של 3 שעות** in the setlist builds a full evening: about 34 charted songs
  following an energy arc (warm-up, first peak, a quiet sing-along stretch, a bigger
  peak, a calm ending). Roughly half are staples the band plays a lot, the rest are
  regulars plus a few songs not played in recent jams. Songs opened from the setlist
  are remembered per evening in this browser (last 12 evenings), so the next plan rests
  them while staples can return. Song energy (quiet, mid, upbeat) lives in `setlist.js`.
- Use **ייבוא ספר שירים** to import ChordPro or text that you are authorized to use.
  For a multi-song file, include a title and artist header per chart. Matching
  existing edits are skipped, not overwritten.
- Imported and edited charts and setlists stay in storage for this browser and
  URL origin. They do not sync or ship with this repository.
- **תיקון אקורדים** on a song lets you drag a chord along its line, move it with the
  arrow keys, rename, add or delete it, or mirror a whole line. Every change is saved
  in this browser as a personal version; **ייצוא תיקונים** downloads the corrected
  charts as one ChordPro file.
- In that mode, **+ קטע אינסטרומנטלי** adds a named part (solo, intro, bridge, outro)
  with rows of chords in bars, such as `Am G | F E | Am x2`. Tap an existing bar row to
  edit or delete its part. Bar rows render as boxed bars with repeat signs.
- `charts.js` holds the band's chord charts, which every visitor sees. A chart
  edited or imported in a browser takes priority over it there. Source pages
  (scans) are never part of this repository.

Run every test with `node --test tests/*.cjs` (also run on each push by
`.github/workflows/test.yml`, together with `npx eslint@9 .`).

## Files

- `songs.js` is the song catalog, `charts.js` the band charts, `chords.js` the chord
  logic and chart rendering (shared with the tests and tools), `setlist.js` the
  three-hour jam planner, `app.js` the interface.
- `sw.js` and `manifest.webmanifest` make the site work offline and install to a
  home screen. After changing any file, bump `VERSION` in `sw.js` and the `?v=` in
  `index.html`.
- Hosting is private, behind a band password: see `DEPLOY.md`.

## On stage

- A Bluetooth page-turner pedal (or PageDown/PageUp) scrolls a screen, moves to the
  next song, or starts and stops scrolling; choose which under **תצוגה**. Space starts
  and stops scrolling, and the arrow keys move through the setlist.
- The screen stays awake while a song is open.
- **מעבר אוטומטי לשיר הבא** moves to the next setlist song when a song's scroll ends.
- **שיתוף** in the setlist makes a link and QR code; whoever opens it can load the
  same setlist.

## Publishing chord fixes

Download the fixes from the app (**ייצוא תיקונים**), then merge them into the band
charts for everyone:

    node tools/merge-fixes.cjs chord-fixes.cho --dry-run   # see what changes
    node tools/merge-fixes.cjs chord-fixes.cho

Another device can also load the same file under **ייבוא ספר שירים**, with
"להחליף עריכות" ticked.

## Local source pages

**דפי מקור** in the library opens a picker for a local source package: the pages
file (`{songId: [{label, start, end, pages: [base64 image]}]}`) together with the
new-songs file (`[{id, title, artist, lang}]`), or one combined
`{songs, pages}` file. Pages must be inline WebP, PNG or JPEG data; URLs are rejected.

- The pages are stored as image Blobs in IndexedDB (`yaman-source-pages`) for this
  browser only. Nothing is fetched or uploaded, and nothing goes to localStorage.
- A song with a source gets a **דף אקורדים / דף מקור / זה לצד זה** switch. The
  source page is shown as is, so chords keep their place above the lyrics, with
  page navigation and zoom. Transposing and chord diagrams apply only to the chart.
  On phones, side by side falls back to the source page.
- New songs from the package join the library. A package song whose title and
  artist match an existing song is attached to that song instead.
- Choosing a new package replaces the previous source pages. It never changes
  personal charts, imported charts or the setlist. Songs without a source keep
  the regular chart view.

## Jam recordings

The **הקלטות** tab lists every jam recording in the band's public Google Drive
folder, newest first and grouped by year. Tapping a jam opens it in Drive's own
player in a new tab (the Drive app on a phone). No folder needs to be chosen and
no audio is in this repository.

- `recordings.js` is the published index: each file's path, date, size and Drive
  id. Rebuild it after new recordings are added, from the folder as synced by
  Google Drive for desktop on a Mac:
  `node tools/recordings-index.cjs "<path to the synced jam folder>"`
- Every audio file at the top of the folder, and every top-level subfolder, is one
  recording. The date comes from its name, such as `14.9.18 א` or `ג'אם 12.9.19`,
  and recordings from the same date become one jam with several parts.
- A jam in several parts lists each part. The last recording opened is marked.
- Drive does not allow its audio to play inside another site: it blocks both a
  site's own audio player and its embedded player there. Opening Drive in a tab is the
  route that works. For files over 100 MB, Drive asks once to **Play anyway**,
  because it cannot scan large files for viruses.
- Files stay in Drive. If the folder stops being shared publicly, playback stops.
- `bash tools/shrink-recordings.sh "<synced jam folder>"` (needs ffmpeg) makes a
  smaller copy of every recording over 100 MB, so Drive plays it without the
  warning. The index prefers those copies.
  Audio files are git-ignored.

Keep reference files and converted pages local: no source PDFs or slide decks,
rendered pages, base64 data, imported songbooks, audio files, private URLs, or group chat
exports in Git, the PR, or a deployment. Tests use synthetic data only.
