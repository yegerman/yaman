# דא יאמן וחסרי הרגש · חדר הג׳אם

A static, Hebrew-first rehearsal songbook. From the repository root, run
`python3 -m http.server 8463 --bind 127.0.0.1` (or `node tools/serve.mjs`, which
needs nothing installed) and open `http://127.0.0.1:8463/`. No install or build
is required.

- Browse the song catalog, build a rehearsal setlist, or open the original practice chart.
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

Run the dependency-free tests with
`node --test tests/songbook.test.cjs tests/pdf-to-source.test.mjs tests/pdf-to-charts.test.mjs`.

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
  Audio files are git-ignored.

## From a PDF to a real chord chart

A page kept as a picture cannot transpose or show a diagram. When the PDF holds
real text — most chord sheets do, scans do not — `tools/pdf-to-charts.mjs` reads
it out and rebuilds it as a chart like every other song in `charts.js`:

```
node tools/pdf-to-charts.mjs --in <folder> [--only "part of a name"] [--print]
node tools/pdf-to-charts.mjs --in <folder> --merge      # writes into charts.js
```

It writes `charts-from-pdf.json`, and only `--merge` touches `charts.js`, which
is the public site. A song already carrying a chart there keeps it; `--replace`
overrides that. Names are matched to the library exactly as the package tool
does, so a sheet for a song already listed lands on that song.

- Hebrew comes out of a PDF back to front, so every line is reordered, brackets
  are turned back round, and a word the PDF stored in pieces is rejoined by what
  the gaps on the page actually are.
- A chord is placed on the word it was drawn over, by position. Where a sheet
  sets its chords in a repeating grid instead of over the words, the chord line
  is kept as a line of its own above the lyric — aligning it would invent a
  precision the page never had.
- The running title, the credit line and the copyright footer are dropped; a
  capo written on the page becomes the chart's `capo` field.
- Check the result. The run marks a song `?` when it comes out with very few
  chords or lines, and `--print` shows the chart it made.
- `--whole-only` keeps just the sheets that are the whole song: words and chords
  all the way through, not a first verse or a page of words alone. The bar is
  `--min-chords` (8), `--min-lines` (8) and `--min-cover` (0.6, the share of the
  sung lines that carry a chord). What it drops is listed by name at the end.
- The same song often arrives as several files — a draft, an easy version, a
  second key. They land on one song, and the fullest sheet is the one kept.

### From a Word file

A `.docx` chord sheet is laid out by eye in a proportional font, so the spaces
in it do not say where a chord sits. Export it to PDF first — in Word, Save As
→ PDF — and run the tool above on the PDF, where every chord carries its real
position on the page. `tools/docx-to-pdf.ps1` does a whole folder at once:

```
powershell -File tools/docx-to-pdf.ps1 -In <folder> -Out <folder>
```

It needs Word on the machine, reads each file read-only and writes nothing back
to the originals.

### Making the source-page package from PDFs

`tools/pdf-to-source.mjs` turns chord-sheet PDFs (and PNG/JPEG/WebP scans) into
that package. It runs on your machine and uploads nothing. Once, to fetch the
renderer: `cd tools && npm install`. Then, from the repository root:

```
node tools/pdf-to-source.mjs
```

It reads `work/` and writes `pages.json` and `newsongs.json` next to it — all of
them gitignored. Pick both files together in **דפי מקור**.

- **A PDF per song.** The file name is the song: `ימי בנימינה - אהוד בנאי.pdf`
  becomes that title and artist, and a leading track number is dropped. What
  people write into a name besides the song — `מילים ואקורדים`, `מצגת`, `WIDE`,
  a key such as `(Em)` or a trailing `Am` — is stripped, and a name with no
  separator at all (`אהבה קצרה מאיר בנאי`) is cut at an artist the library or
  the folder itself already knows.
- **Songs already in the library keep their place.** Every name is matched
  against `app.js` and `charts.js` by title and artist, and a match is written
  into the package under the library's own spelling, so the pages land on that
  song next to its chord chart instead of beside it as a near-duplicate.
  `--no-match` turns this off.
- **Check before you convert.** `--dry` reads only the page counts and prints
  which song each file lands on, `↩` for an existing song and `✚` for a new one.
  A name that came out wrong is a renamed file and another run.
- **A song split across files.** Give it a folder named the same way; its files,
  in name order, become its pages.
- **One big song book.** List the page ranges in `work/source-map.txt`:

  ```
  # the band's chord book
  file: chordbook.pdf
  12-13 = ימי בנימינה - אהוד בנאי
  14    = נרקוד לנצח - שלמה ארצי
  ```

  Each range becomes one song, keeping the printed page numbers. A range past the
  end of the file is reported and skipped.
- Importing replaces the source pages already in the browser, so keep every PDF
  in `work/` and convert the whole folder each time.
- `--scale` (default 1.8) and `--quality` (default 80) trade sharpness against
  size; `--in`, `--out` and `--map` move the folders. `--help` lists them.
  For scale, about 70KB a page: 90 songs of five pages each come to some 35MB,
  which IndexedDB takes without complaint.

Keep reference files and converted pages local: no source PDFs or slide decks,
rendered pages, base64 data, imported songbooks, audio files, private URLs, or group chat
exports in Git, the PR, or a deployment. Tests use synthetic data only.
