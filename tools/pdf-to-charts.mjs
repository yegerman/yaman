#!/usr/bin/env node
/* Chord-sheet PDFs -> real chord charts, the same format the other songs use.

   Unlike tools/pdf-to-source.mjs, which keeps the page as a picture, this reads
   the text out of the PDF and rebuilds it as "[Em]היום [B7]אבשל" — so the chart
   transposes, shows chord diagrams and ships in charts.js like every other song.

     node tools/pdf-to-charts.mjs --in <folder> [--only "חלק משם"] [--print]

   It writes charts-from-pdf.json. Nothing is merged into charts.js from here:
   that file is the public site, and what goes into it is a decision, not a step.
*/
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseName, matchLibrary, splitByKnownArtist, loadLibrary, normKey, songId, langOf } from './pdf-to-source.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/* app.js decides what a chord is; this is the same rule, so a chart made here
   renders there. */
const CRE = /^([A-G])([#b]?)((?:maj|min|dim|aug|sus|add|m|M|\+|°|ø|\d|\(|\)|#|b)*)(?:\/([A-G])([#b]?))?$/;
/* Not a chord but part of how a chord line is written: a bar, a repeat, a
   stroke mark. A sheet that scores the beats in slashes is still a chord line. */
const FILL = /^(x\d+|\d+x|\|+|-+|\/+|\\+|\.{1,3}|%|N\.C\.|\*|:|,)$/i;
const isChord = t => CRE.test(t);
const HE = /[\u0590-\u05FF]/;
const BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const FOOTER = /כל הזכויות|לשימוש אישי|גיטאר|גיטארמאסטר|guitarmaster|www\.|\.co\.il/i;

/* ---------- rows ---------- */
function rowsOf(items) {
  const rows = [];
  for (const it of items) {
    const s = it.str.replace(BIDI, '');
    if (!s.trim()) continue;
    const y = it.transform[5], x = it.transform[4];
    const w = it.width, h = Math.round(it.height * 10) / 10;
    let row = rows.find(r => Math.abs(r.y - y) <= Math.max(3, h * 0.35));
    if (!row) rows.push(row = { y, h, items: [] });
    row.h = Math.max(row.h, h);
    row.items.push({ x, w, s });
  }
  for (const r of rows) r.items.sort((a, b) => a.x - b.x);
  return rows.sort((a, b) => b.y - a.y);
}

/* The body of the sheet is whatever height most of it is set in; a title or a
   copyright line is set smaller, and is not part of the song. */
function bodyHeight(rows) {
  const tally = new Map();
  for (const r of rows) {
    const k = Math.round(r.h);
    tally.set(k, (tally.get(k) || 0) + r.items.reduce((a, i) => a + i.s.length, 0));
  }
  return [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
}

const rowText = r => r.items.map(i => i.s).join(' ').replace(/\s+/g, ' ').trim();

/* ---------- words ---------- */
/* How wide each character is, in ems, as Arial draws it — the font these
   sheets are set in. A PDF reports how wide a run of text is but not where the
   words inside it sit, so the run is shared out by what the letters actually
   take up. Counting letters instead puts a chord a word off: "ו" is a quarter
   of an em and "ש" is nearly three quarters. */
const EM = {
  "0":0.556, "1":0.556, "2":0.556, "3":0.556, "4":0.556, "5":0.556, "6":0.556, "7":0.556,
  "8":0.556, "9":0.556, " ":0.278, "!":0.278, "\"":0.355, "#":0.556, "$":0.556, "%":0.889,
  "&":0.667, "'":0.191, "(":0.333, ")":0.333, "*":0.389, "+":0.584, ",":0.278, "-":0.333,
  ".":0.278, "/":0.278, ":":0.278, ";":0.278, "<":0.584, "=":0.584, ">":0.584, "?":0.556,
  "@":1.015, "A":0.667, "B":0.667, "C":0.722, "D":0.722, "E":0.667, "F":0.611, "G":0.778,
  "H":0.722, "I":0.278, "J":0.5, "K":0.667, "L":0.556, "M":0.833, "N":0.722, "O":0.778,
  "P":0.667, "Q":0.778, "R":0.722, "S":0.667, "T":0.611, "U":0.722, "V":0.667, "W":0.944,
  "X":0.667, "Y":0.667, "Z":0.611, "[":0.278, "\\":0.278, "]":0.278, "^":0.469, "_":0.556,
  "`":0.333, "a":0.556, "b":0.556, "c":0.5, "d":0.556, "e":0.556, "f":0.278, "g":0.556,
  "h":0.556, "i":0.222, "j":0.222, "k":0.5, "l":0.222, "m":0.833, "n":0.556, "o":0.556,
  "p":0.556, "q":0.556, "r":0.333, "s":0.5, "t":0.278, "u":0.556, "v":0.5, "w":0.722,
  "x":0.5, "y":0.5, "z":0.5, "{":0.334, "|":0.26, "}":0.334, "~":0.584, "א":0.563,
  "ב":0.542, "ג":0.399, "ד":0.508, "ה":0.602, "ו":0.247, "ז":0.382, "ח":0.599, "ט":0.59,
  "י":0.247, "ך":0.509, "כ":0.461, "ל":0.463, "ם":0.599, "מ":0.601, "ן":0.247, "נ":0.353,
  "ס":0.574, "ע":0.529, "ף":0.566, "פ":0.546, "ץ":0.461, "צ":0.479, "ק":0.55, "ר":0.509,
  "ש":0.694, "ת":0.643, "׳":0.236, "״":0.417, "־":0.383, "–":0.556, "—":1, "…":1
};
const OTHER = 0.55;                    /* an unknown letter, near the average */
const MARK = /[\u0591-\u05C7\u200d]/;   /* vowel points take up no room of their own */
const spanOf = s => [...s].reduce((a, c) => a + (MARK.test(c) ? 0 : EM[c] ?? OTHER), 0);

/* An item can hold several words; their widths are not reported, so they are
   shared out by length. Hebrew runs right to left, so word one sits rightmost. */
function wordsOf(item, rtl) {
  /* The item's own spaces, leading and trailing ones included, take up room on
     the page, so every piece is placed by what stands before it. */
  const unit = item.w / (spanOf(item.s) || 1);
  const out = [];
  for (const m of item.s.matchAll(/\S+/g)) {
    const before = spanOf(item.s.slice(0, m.index)) * unit, w = spanOf(m[0]) * unit;
    out.push({
      s: m[0],
      x: rtl ? item.x + item.w - before - w : item.x + before,
      w,
      loose: m.index > 0,
    });
  }
  return out;
}

/* Reading order: Hebrew from the right, everything else from the left. */
const inOrder = (list, rtl) => [...list].sort((a, b) => rtl ? b.x - a.x : a.x - b.x);

/* A PDF breaks a word wherever it changes how it draws it, so "Em" can arrive
   as "E" and then "m". Pieces that touch on the page are one word — the gap is
   what says otherwise, and it is the same rule join() reads a line by. */
function glue(list, rtl) {
  const out = [];
  for (const piece of inOrder(list, rtl)) {
    const prev = out[out.length - 1];
    const gap = prev ? (rtl ? prev.x - (piece.x + piece.w) : piece.x - (prev.x + prev.w)) : Infinity;
    const em = Math.max(piece.w / Math.max(piece.s.length, 1), 3);
    if (prev && !piece.loose && gap < em * 0.35) {
      prev.s += piece.s;
      const left = Math.min(prev.x, piece.x), right = Math.max(prev.x + prev.w, piece.x + piece.w);
      prev.x = left; prev.w = right - left;
    } else out.push({ ...piece });
  }
  return out;
}

/* Chords are Latin wherever the song is, so their pieces are always put back
   together left to right. */
function chordTokens(row) {
  const out = [];
  for (const it of row.items) {
    const unit = it.w / (spanOf(it.s) || 1);
    for (const m of it.s.matchAll(/\S+/g)) {
      /* A space inside the item already separates two chords; only the seam
         between items is in doubt. */
      out.push({
        s: m[0],
        x: it.x + spanOf(it.s.slice(0, m.index)) * unit,
        w: spanOf(m[0]) * unit,
        loose: m.index > 0,
      });
    }
  }
  return glue(out, false);
}

function isChordRow(row) {
  let chords = 0;
  for (const t of chordTokens(row)) {
    const s = t.s.replace(/^[|(:]+|[|):]+$/g, '');
    if (!s || FILL.test(s)) continue;
    if (isChord(s)) { chords++; continue; }
    return false;
  }
  return chords > 0;
}

/* The chord belongs over the word it is drawn over: the word it covers most of
   — a chord that straddles two words is sung on the one it sits over, not on
   whichever the reading order happened to reach first — and failing any, the
   nearest. Direction does not enter into it, which is the point. */
function nearestWord(chord, words) {
  let best = -1, bestD = Infinity, bestOver = 0;
  words.forEach((w, i) => {
    const over = Math.min(chord.x + chord.w, w.x + w.w) - Math.max(chord.x, w.x);
    if (over > 0) {
      if (over > bestOver) { bestOver = over; bestD = 0; best = i; }
    } else if (!bestOver && -over < bestD) { bestD = -over; best = i; }
  });
  return { index: best, distance: bestD };
}

const NEAR = 22;          /* a chord this close to a word is a chord on that word */

/* Some sheets set the chords in a grid that repeats line after line rather than
   over the words. Aligning those would invent a precision the page never had,
   so when most chords land nowhere near a word the chord line is kept as a line
   of its own — which app.js draws above the lyric, as the page has it. */
function pairLine(chordRow, lyricRow) {
  const rtl = HE.test(rowText(lyricRow));
  const words = glue(lyricRow.items.flatMap(it => wordsOf(it, rtl)), rtl);
  const marks = words.map(() => []);
  const before = [];
  let close = 0, total = 0;
  for (const c of inOrder(chordTokens(chordRow), rtl)) {
    const s = c.s.replace(/^[|(:]+|[|):]+$/g, '');
    if (!s || FILL.test(s) || !isChord(s)) continue;
    total++;
    const { index, distance } = nearestWord(c, words);
    if (distance <= NEAR) close++;
    if (index < 0 || distance > 60) before.push(s); else marks[index].push(s);
  }
  if (!total || close < total * 0.6) return null;
  return before.map(c => `[${c}]`).join('') +
    join(words, rtl, (w, i) => marks[i].map(c => `[${c}]`).join('') + txt(w, rtl));
}

const plainLine = row => {
  const rtl = HE.test(rowText(row));
  return join(glue(row.items.flatMap(it => wordsOf(it, rtl)), rtl), rtl, w => txt(w, rtl));
};

/* A PDF often stores one word as several pieces — "עבודה" as "עבוד" then "ה".
   Pieces that touch on the page are one word, so only a real gap is a space. */
const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<' };
/* Reversing a right-to-left line turns a bracket around with it. */
const txt = (w, rtl) => rtl ? w.s.replace(/[()\[\]{}<>]/g, c => MIRROR[c] || c) : w.s;
function join(words, rtl, render) {
  let out = '';
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (prev) {
      const gap = rtl ? prev.x - (w.x + w.w) : w.x - (prev.x + prev.w);
      const em = Math.max(w.w / Math.max(w.s.length, 1), 3);
      if (gap > em * 0.35) out += ' ';
    }
    out += render(w, i);
  });
  return out;
}

/* A chord row holds no Hebrew, but on a Hebrew sheet it is still read from the
   right, with the lyric below it — so the song's direction decides, not the row's. */
const chordOnly = (row, rtl) => inOrder(chordTokens(row), rtl).map(t => t.s).join(' ');

/* ---------- one song ---------- */
async function chartOf(getDocument, file, name = {}) {
  const task = getDocument({ data: new Uint8Array(await readFile(file)), isEvalSupported: false, useSystemFonts: true });
  const doc = await task.promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent();
    pages.push(rowsOf(tc.items));
  }
  await task.destroy();

  const body = bodyHeight(pages.flat());
  /* The line at the top of page after page is the running header, not a lyric.
     It is keyed without spaces because the same header breaks into different
     pieces on different pages. */
  const key = r => rowText(r).replace(/\s+/g, '');
  const tops = new Map();
  for (const rows of pages) for (const r of rows.slice(0, 2)) tops.set(key(r), (tops.get(key(r)) || 0) + 1);
  const header = new Set([...tops.entries()].filter(([, n]) => n >= 2 && pages.length > 1).map(([t]) => t));
  /* And on a one-page sheet, or a header that changes, it still says what it is. */
  const TITLED = /מילים\s*ו(?:לחן|אקורדים)|לחן\s*:|מילים\s*:|עיבוד\s*:/;
  /* A sheet that just prints its own name at the top says nothing a lyric says,
     and the song is already titled in the library. */
  const bare = s => s.replace(/[^֐-׿A-Za-z0-9]+/g, '');
  const wanted = bare(name.title || '');
  /* The heading is the file's own name, but rarely letter for letter: it may
     spell the singer differently or put the key after it. A shared opening is
     enough, and a lyric that opens on the song's own title is a line of five
     words, not a heading of two. */
  const isTitleRow = line => {
    if (!wanted || wanted.length < 6) return false;
    const b = bare(line);
    if (b.includes(wanted) && b.length < wanted.length * 3) return true;
    let i = 0;
    while (i < b.length && i < wanted.length && b[i] === wanted[i]) i++;
    return i >= 6 && b.length < wanted.length * 2;
  };

  const rtl = pages.flat().some(r => HE.test(rowText(r)));
  const out = [];
  let dropped = 0, fromHeader = 0;
  for (const rows of pages) {
    const keep = rows.filter((r, i) => {
      const t = rowText(r);
      if (!t || FOOTER.test(t) || header.has(key(r))) { dropped++; return false; }
      /* "מילים ולחן: ..." is the credit line wherever on the page it sits, and
         no lyric says it. It has to be read in order first: on the raw row the
         line is still back to front, which puts the colon before its word. */
      const ordered = plainLine(r);
      if (TITLED.test(ordered) || isTitleRow(ordered)) {
        const m = ordered.match(/capo\s*:?\s*(\d{1,2})/i);   /* often written on that same line */
        if (m) fromHeader = +m[1];
        dropped++;
        return false;
      }
      if (body && r.h < body * 0.8) { dropped++; return false; }
      return true;
    });
    if (out.length && keep.length) out.push('');
    for (let i = 0; i < keep.length; i++) {
      const row = keep[i], next = keep[i + 1];
      const gap = next ? row.y - next.y : 0;
      if (isChordRow(row)) {
        const inline = next && !isChordRow(next) && gap < body * 1.7 ? pairLine(row, next) : null;
        if (inline !== null) { out.push(inline); i++; }
        else if (next && !isChordRow(next) && gap < body * 1.7) { out.push(chordOnly(row, rtl), plainLine(next)); i++; }
        else out.push(chordOnly(row, rtl));
      } else out.push(plainLine(row));
      const after = keep[i + 1];
      if (after && row.y - after.y > body * 1.9) out.push('');
    }
  }
  /* A capo written on the page is a field of the chart, not a line of it. */
  let capo = fromHeader;
  const kept = out.filter(line => {
    const m = line.match(/^\s*capo\s*:?\s*(\d{1,2})\s*$/i);
    if (m) { capo = +m[1]; return false; }
    return true;
  });
  const text = kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const chords = (text.match(/\[[^\]]+\]/g) || []).length;
  const lines = text.split('\n').filter(l => l.trim()).length;
  return { text, chords, lines, dropped, capo, ...coverage(text) };
}

/* A sheet that carries only the first verse, or words with no chords at all, is
   not a chart of the song. Coverage is the share of the sung lines that have a
   chord on them or a chord line of their own just above — it is what tells a
   whole song apart from a page that gave up after the intro. */
const LETTER = /[A-Za-z֐-׿]/;
const isChordText = s => {
  const t = s.trim().split(/\s+/).filter(Boolean);
  return t.length > 0 && t.every(w => {
    const c = w.replace(/^[|(:]+|[|):]+$/g, '');
    return !c || FILL.test(c) || isChord(c);
  });
};
function coverage(text) {
  let lyricLines = 0, covered = 0, chordAbove = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) { chordAbove = false; continue; }
    if (isChordText(line)) { chordAbove = true; continue; }
    const bare = line.replace(/\[[^\]]*\]/g, '');
    if (!LETTER.test(bare)) { chordAbove = false; continue; }
    lyricLines++;
    if (line.includes('[') || chordAbove) covered++;
    chordAbove = false;
  }
  return { lyricLines, cover: lyricLines ? covered / lyricLines : 0 };
}

/* ---------- main ---------- */
function args(argv) {
  const o = { in: path.join(ROOT, 'work'), out: path.join(ROOT, 'charts-from-pdf.json'), only: '', print: false,
              wholeOnly: false, minChords: 8, minLines: 8, minCover: 0.6 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => argv[++i];
    if (a === '--whole-only') o.wholeOnly = true;
    else if (a === '--min-chords') o.minChords = +next();
    else if (a === '--min-lines') o.minLines = +next();
    else if (a === '--min-cover') o.minCover = +next();
    else if (a === '--in') o.in = path.resolve(next());
    else if (a === '--out') o.out = path.resolve(next());
    else if (a === '--only') o.only = next();
    else if (a === '--print') o.print = true;
    else if (a === '--merge') o.merge = true;
    else if (a === '--replace') o.replace = true;
    else if (a === '-h' || a === '--help') o.help = true;
    else { console.error(`אפשרות לא מוכרת: ${a}`); process.exit(1); }
  }
  return o;
}

async function main() {
  const o = args(process.argv.slice(2));
  if (o.help) { console.log(help()); return; }
  if (!existsSync(o.in)) { console.error(`אין תיקייה ${o.in}`); process.exit(1); }
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const library = await loadLibrary();
  const files = (await readdir(o.in))
    .filter(f => f.toLowerCase().endsWith('.pdf'))
    .filter(f => !o.only || f.includes(o.only))
    .sort(new Intl.Collator('he', { numeric: true }).compare);
  if (!files.length) { console.error('לא נמצאו קבצי PDF.'); process.exit(1); }

  const songs = [], charts = {}, thin = [], skipped = [];
  const best = new Map();          /* id -> how good the chart already kept is */
  const newSong = new Map();       /* id -> the song entry, until it is wanted */
  for (const f of files) {
    const stem = path.parse(f).name;
    let { title, artist } = parseName(stem);
    const hit = matchLibrary(library, { title, artist }, stem);
    let id, fresh = null;
    if (hit) { ({ title, artist } = hit.song); id = hit.song.id; }
    else {
      if (!artist) { const s = splitByKnownArtist(title, library); if (s) ({ title, artist } = s); }
      id = songId(title, artist);
      fresh = { id, title, artist, lang: langOf(title), plays: 1 };
    }
    const made = await chartOf(getDocument, path.join(o.in, f), { title, artist });
    const { text, chords, lines, capo, lyricLines, cover } = made;
    const label = `${title}${artist ? ' · ' + artist : ''}`;
    const short = `${lines} שורות, ${chords} אקורדים, ${Math.round(cover * 100)}% מהשורות עם אקורדים`;

    /* Only a whole song: words all through, chords all through. */
    const whole = chords >= o.minChords && lyricLines >= o.minLines && cover >= o.minCover;
    if (!whole && o.wholeOnly) {
      skipped.push(`${label} (${short})`);
      console.log(`  ✗ ${label} — ${short}`);
      continue;
    }
    /* The same song often comes as several files — a draft, an easy version, a
       second key. The fullest one wins, not the last one read. */
    const score = [cover, chords, lines];
    const prev = best.get(id);
    if (prev && !(score[0] > prev[0] + 0.05 || (Math.abs(score[0] - prev[0]) <= 0.05 && score[1] > prev[1]))) {
      console.log(`  = ${label} — גרסה קודמת מלאה יותר, מדלג (${short})`);
      continue;
    }
    best.set(id, score);
    if (fresh) newSong.set(id, fresh);
    charts[id] = capo ? { t: text, capo } : { t: text };
    const flag = !whole;
    if (flag) thin.push(`${label} (${short})`);
    console.log(`  ${flag ? '?' : '✓'} ${label} — ${short}${hit ? ' ↩' : ''}`);
    if (o.print) console.log('\n' + text + '\n');
  }
  for (const [id, s] of newSong) if (charts[id]) songs.push(s);
  await writeFile(o.out, JSON.stringify({ songs, charts }, null, 1));
  console.log(`\nנכתבו ${Object.keys(charts).length} דפי אקורדים ל־${o.out}`);
  if (thin.length) console.log(`\nכדאי לבדוק ידנית: ${thin.join(' · ')}`);
  if (skipped.length) console.log(`\nדולגו ${skipped.length} קבצים שאינם שיר שלם עם אקורדים:\n  ${skipped.join('\n  ')}`);
  if (o.merge) await merge({ songs, charts }, o.replace);
}

/* charts.js is what every visitor is served, so a chart already in it is left
   alone unless --replace says otherwise: a hand-made chart outranks a converted
   one, and losing it would be silent. */
async function merge(made, replace) {
  const file = path.join(ROOT, 'charts.js');
  const src = await readFile(file, 'utf8');
  const head = src.slice(0, src.indexOf('{')), tail = src.slice(src.lastIndexOf('}') + 1);
  const band = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
  band.songs = band.songs || [];
  band.charts = band.charts || {};

  const known = new Set(band.songs.map(s => s.id));
  let addedSongs = 0, addedCharts = 0;
  const kept = [];
  for (const s of made.songs) if (!known.has(s.id)) { band.songs.push(s); known.add(s.id); addedSongs++; }
  for (const [id, chart] of Object.entries(made.charts)) {
    const has = band.charts[id] && band.charts[id].t && band.charts[id].t.trim();
    if (has && !replace) { kept.push(id); continue; }
    band.charts[id] = has ? { ...band.charts[id], ...chart } : chart;
    addedCharts++;
  }
  await writeFile(file, head + JSON.stringify(band) + tail);
  console.log(`\ncharts.js: ${addedCharts} דפים חדשים, ${addedSongs} שירים חדשים, סה״כ ${Object.keys(band.charts).length} דפים.`);
  if (kept.length) console.log(`  נשמרו הדפים הקיימים של ${kept.length} שירים (--replace כדי לדרוס): ${kept.join(' ')}`);
}

const help = () => `
  node tools/pdf-to-charts.mjs --in <תיקייה> [--only "חלק משם"] [--print]

  מחלץ את הטקסט מקובצי PDF של דפי אקורדים ובונה דף אקורדים אמיתי
  בפורמט של שאר השירים: [Em]היום [B7]אבשל לך משהו.
  התוצאה נכתבת ל־charts-from-pdf.json ואינה נכנסת ל־charts.js מעצמה.
`;

export { pairLine, isChordRow, wordsOf, nearestWord, rowsOf, chordOnly, plainLine, coverage };
const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) main().catch(e => { console.error(e); process.exit(1); });
