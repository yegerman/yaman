#!/usr/bin/env node
/* PDF (and image) chord sheets -> the source-page package the songbook imports.

   Local tool only. It reads the files you put in work/, renders every page to
   an inline WebP image, and writes pages.json + newsongs.json next to them.
   Nothing is fetched or uploaded, and every file it touches is gitignored:
   source pages never belong in this repository.

     node tools/pdf-to-source.mjs

   One PDF per song:   work/ימי בנימינה - אהוד בנאי.pdf
   A song in parts:    a folder per song, its files in order as its pages.
   One big song book:  list the page ranges in work/source-map.txt (see README).
*/
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/* The renderer is loaded only when there is something to render, so the name
   and page-map parsing above can be tested without installing anything. */
let lib = null;
async function renderer() {
  if (lib) return lib;
  try {
    const [canvas, pdfjs] = await Promise.all([
      import('@napi-rs/canvas'),
      import('pdfjs-dist/legacy/build/pdf.mjs')
    ]);
    lib = { createCanvas: canvas.createCanvas, Image: canvas.Image, getDocument: pdfjs.getDocument };
  } catch (e) {
    die('חסרות הספריות להמרה. הריצו פעם אחת:  cd tools && npm install');
  }
  return lib;
}
const MAX_PAGES_PER_DOC = 200;          /* the importer's own limit */
const PDF_EXT = new Set(['.pdf']);
const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);

/* ---------- arguments ---------- */
function args(argv) {
  const o = { in: path.join(ROOT, 'work'), out: ROOT, scale: 1.8, quality: 80, maxWidth: 2200, map: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => argv[++i];
    if (a === '--in') o.in = path.resolve(next());
    else if (a === '--out') o.out = path.resolve(next());
    else if (a === '--map') o.map = path.resolve(next());
    else if (a === '--scale') o.scale = Number(next());
    else if (a === '--quality') o.quality = Number(next());
    else if (a === '--max-width') o.maxWidth = Number(next());
    else if (a === '--dry' || a === '--dry-run') o.dry = true;
    else if (a === '--no-match') o.match = false;
    else if (a === '-h' || a === '--help') o.help = true;
    else die(`אפשרות לא מוכרת: ${a}`);
  }
  if (!(o.scale > 0 && o.scale <= 6)) die('--scale חייב להיות בין 0 ל־6.');
  if (!(o.quality >= 1 && o.quality <= 100)) die('--quality חייב להיות בין 1 ל־100.');
  if (!o.map) { const d = path.join(o.in, 'source-map.txt'); if (existsSync(d)) o.map = d; }
  return o;
}
const die = m => { console.error(`\n✗ ${m}\n`); process.exit(1); };
const warn = m => console.warn(`  ! ${m}`);

/* ---------- names ---------- */
/* What people write in a file name on top of the song itself: what the file is,
   how it is laid out, which key it is in. None of it is part of the title. */
/* \b is ASCII-only in JavaScript, so Hebrew words are bounded by space or edge. */
const W = s => new RegExp(`(?<=^|[\\s-–—])(?:${s})(?=[\\s-–—]|$)`, 'g');
const NOISE = [
  /\((?:מצגת|מצגות|ללימוד|לימוד|תרגול|חזרה|wide|simple|easy|full|final|new|v\d+)\)/gi,
  W('מילים\\s*ואקורדים|אקורדים\\s*ומילים|מילים\\s*ולחן|מילים\\s*ולחן\\s*ועיבוד|מילים\\s*בלבד|אקורדים\\s*בלבד'),
  W('ללא\\s*מודולציה|עם\\s*מודולציה|בלי\\s*קאפו|ללימוד|לימוד|תרגול|מצגת|מצגות'),
  /(?<=^|\s)(?:wide|simple|easy|chords?|lyrics?|sheet|final|copy|and)(?=\s|$)/gi,
  /[-–—]?\s*(?<=^|\s)(?:אקורדים|מילים)\s*$/g,
  /* How hard this copy is to play, or which key it is in, is not its name:
     "לא עוזב את העיר Em level 2" and "ירח גרסה קלה" are the same song, and
     keeping them apart leaves the library with the same song three times. */
  W('גרסה\\s*(?:פשוטה|קלה|מלאה|מקורית|ב|א|\\d)?|גרסת|גירסה|פשוט|פשוטה|פשטוה|רמה\\s*[אב\\d]|סולם|טיוטא|טיוטה|מקור'),
  /(?<=^|\s)(?:level|ver(?:sion)?|part)\s*\d*(?=\s|$)/gi,
  W('(?:לה|רה|מי|פה|סול|סי|דו)\\s*(?:מינור|מז׳ור|מזור|מאז׳ור)')
];
/* A key written into the name, such as "(Em)" or a trailing "Am", "C", "G". */
const KEY_RE = /(?<=^|\s|\()([A-G](?:#|b)?[mM]?)(?=\)|\s|$)/g;

function stripNoise(s) {
  /* "Bmמילים" is a key that lost its space; Latin never runs into Hebrew. */
  let out = ` ${s} `.replace(/([A-Za-z#])(?=[֐-׿])/g, '$1 ')
                    .replace(/([֐-׿])(?=[A-Za-z])/g, '$1 ')
                    /* "...ואקורדים1" is a second copy, and the 1 hides the word
                       underneath it from everything below. */
                    .replace(/([֐-׿])\d{1,2}(?=\s|$)/g, '$1');
  for (const re of NOISE) out = out.replace(re, ' ');
  out = out.replace(KEY_RE, ' ').replace(/\(\s*\)/g, ' ').replace(/[()]/g, ' ');
  out = out.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  out = out.replace(/\s+ב[-–—]?$/, '');     /* what is left of "אור גדול ב E" */
  out = out.replace(/[\s-–—]+$/, '').replace(/^[\s-–—]+/, '');
  return out.replace(/([֐-׿])\d{1,2}$/, '$1').trim();   /* "...שמיר1" is a second copy */
}

/* "01 ימי בנימינה - אהוד בנאי" -> title + artist. A name with no dash is all title. */
function parseName(stem) {
  /* "03. שיר" is a track number; "4 לפנות בוקר" and "500 miles" are the song.
     A track number is written as one: it carries a separator, or a leading nought. */
  const s = stripNoise(stem.replace(/^(?:0\d+[\s._-]+|\d+[._-]+\s*)/, ''));
  /* A dash with a space on either side separates; "בן-גוריון" does not. */
  const parts = s.split(/\s+[-–—]\s*|\s*[-–—]\s+/);
  if (parts.length >= 2) {
    const title = parts[0].trim(), artist = parts.slice(1).join(' - ').trim();
    if (title) return { title, artist };
  }
  return { title: s, artist: '' };
}
const songId = (title, artist) =>
  'src-' + createHash('sha1').update(`${title}\u0000${artist}`).digest('hex').slice(0, 10);
const langOf = t => (/[\u0590-\u05FF]/.test(t) ? 'he' : 'en');

/* ---------- the songs already in the library ---------- */
/* A page whose song is already listed should land on that song, not beside it as
   a near-duplicate. The importer matches on title and artist exactly, so the
   names the library uses are the ones worth writing into the package. */
const normKey = s => String(s || '').toLowerCase()
  .replace(/[\u0591-\u05BD\u05BF-\u05C7]/g, '')               /* niqqud */
  .replace(/[\u05F3\u2019'`\u05F4"\u201C\u201D.,!?()\[\]\u05BE\u2013\u2014-]/g, ' ')
  .replace(/\s+/g, ' ').trim();

async function loadLibrary() {
  const songs = [];
  try {
    const app = await readFile(path.join(ROOT, 'app.js'), 'utf8');
    for (const m of app.matchAll(/const SONGS_(EN|HE) = `([\s\S]*?)`;/g)) {
      for (const line of m[2].split('\n')) {
        const [id, title, artist] = line.split('|');
        if (id && title) songs.push({ id, title: title.trim(), artist: (artist || '').trim() });
      }
    }
  } catch { /* the library is a convenience, not a requirement */ }
  try {
    const charts = await readFile(path.join(ROOT, 'charts.js'), 'utf8');
    const json = charts.slice(charts.indexOf('{'), charts.lastIndexOf('}') + 1);
    for (const s of JSON.parse(json).songs || []) {
      if (!songs.some(x => x.id === s.id)) songs.push({ id: s.id, title: s.title, artist: s.artist || '' });
    }
  } catch { /* same */ }
  return songs.map(s => ({ ...s, kTitle: normKey(s.title), kArtist: normKey(s.artist) }));
}

/* "אהבה קצרה מאיר בנאי" has no separator at all. The artists the library
   already knows are the safest place to cut it. */
function splitByKnownArtist(title, library) {
  const known = new Set(library.map(s => s.kArtist).filter(a => a.length >= 3));
  const words = title.split(/\s+/);
  for (let k = Math.min(4, words.length - 1); k >= 1; k--) {
    const tail = words.slice(-k).join(' ');
    if (known.has(normKey(tail))) {
      const head = words.slice(0, -k).join(' ').trim();
      if (head.length >= 2) return { title: head, artist: tail };
    }
  }
  return null;
}

/* Scores a file name against the library. A name often carries the artist with
   no separator at all ("\u05D0\u05D4\u05D1\u05D4 \u05E7\u05E6\u05E8\u05D4 \u05DE\u05D0\u05D9\u05E8 \u05D1\u05E0\u05D0\u05D9"), so a title that opens the name
   and an artist somewhere after it counts as a match. */
function matchLibrary(library, { title, artist }, stem) {
  const whole = normKey(stem), kTitle = normKey(title), kArtist = normKey(artist);
  let best = null;
  for (const s of library) {
    if (s.kTitle.length < 3) continue;
    let score = 0;
    if (kTitle === s.kTitle) score = 100;
    else if (whole === s.kTitle) score = 95;
    else if (whole.startsWith(s.kTitle + ' ')) score = 70 + s.kTitle.length;
    else if (whole.includes(' ' + s.kTitle + ' ')) score = 50 + s.kTitle.length;
    if (!score) continue;
    if (s.kArtist) {
      if (kArtist && kArtist === s.kArtist) score += 40;
      else if (whole.includes(s.kArtist)) score += 30;
      else if (kArtist && (kArtist.includes(s.kArtist) || s.kArtist.includes(kArtist))) score += 20;
      else score -= 15;                       /* same title, a different artist */
    }
    if (!best || score > best.score) best = { song: s, score };
  }
  return best && best.score >= 70 ? best : null;
}

/* ---------- the page map for a song book ---------- */
/*   # comment
     file: chordbook.pdf
     12-13 = ימי בנימינה - אהוד בנאי
     14    = נרקוד לנצח - שלמה ארצי                                        */
function parseMap(text) {
  const sections = new Map();
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const f = line.match(/^file\s*:\s*(.+)$/i);
    if (f) { cur = f[1].trim().toLowerCase(); if (!sections.has(cur)) sections.set(cur, []); continue; }
    const m = line.match(/^(\d+)\s*(?:[-–—]\s*(\d+))?\s*=\s*(.+)$/);
    if (!m) { warn(`שורה לא מובנת ב־source-map.txt: ${line}`); continue; }
    if (!cur) { warn(`השורה "${line}" באה לפני שורת file:, והיא דולגה.`); continue; }
    const start = +m[1], end = m[2] ? +m[2] : start;
    if (end < start) { warn(`טווח הפוך בשורה: ${line}`); continue; }
    sections.get(cur).push({ start, end, ...parseName(m[3].trim()) });
  }
  return sections;
}

/* ---------- rendering ---------- */
async function renderPdf(file, { scale, quality }, from, to) {
  const { createCanvas, getDocument } = await renderer();
  const data = new Uint8Array(await readFile(file));
  const task = getDocument({ data, isEvalSupported: false, useSystemFonts: true });
  const doc = await task.promise;
  const first = Math.max(1, from || 1);
  const last = Math.min(to || doc.numPages, doc.numPages);
  if (first > doc.numPages) { const t = doc.numPages; await task.destroy(); return { pages: [], total: t }; }
  const pages = [];
  for (let n = first; n <= last && pages.length < MAX_PAGES_PER_DOC; n++) {
    const page = await doc.getPage(n);
    const vp = page.getViewport({ scale });
    const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
    pages.push(await canvas.encode('webp', quality));
    page.cleanup();
  }
  const total = doc.numPages;
  await task.destroy();
  return { pages, total };
}

async function pdfPageCount(file) {
  const { getDocument } = await renderer();
  const data = new Uint8Array(await readFile(file));
  const task = getDocument({ data, isEvalSupported: false });
  const doc = await task.promise;
  const n = doc.numPages;
  await task.destroy();
  return n;
}

async function renderImage(file, { quality, maxWidth }) {
  const { createCanvas, Image } = await renderer();
  const img = new Image();
  img.src = await readFile(file);
  if (!img.width || !img.height) throw new Error('לא קובץ תמונה קריא');
  const k = img.width > maxWidth ? maxWidth / img.width : 1;
  const canvas = createCanvas(Math.round(img.width * k), Math.round(img.height * k));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return [await canvas.encode('webp', quality)];
}

const isPdf = f => PDF_EXT.has(path.extname(f).toLowerCase());
const isImg = f => IMG_EXT.has(path.extname(f).toLowerCase());
const collate = new Intl.Collator('he', { numeric: true });

/* A dry run answers "which song does this land on", so it counts pages instead
   of drawing them: the same plan, in a second rather than a minute. */
async function renderFile(file, opt) {
  if (isPdf(file)) {
    if (opt.dry) return new Array(Math.min(await pdfPageCount(file), MAX_PAGES_PER_DOC)).fill(null);
    return (await renderPdf(file, opt)).pages;
  }
  if (isImg(file)) return opt.dry ? [null] : renderImage(file, opt);
  return [];
}

/* ---------- collecting the songs ---------- */
async function collect(opt) {
  if (!existsSync(opt.in)) {
    await mkdir(opt.in, { recursive: true });
    die(`יצרתי את התיקייה ${show(opt.in)}. שימו בה את קובצי ה־PDF והריצו שוב.`);
  }
  const sections = opt.map && existsSync(opt.map) ? parseMap(await readFile(opt.map, 'utf8')) : new Map();
  const entries = (await readdir(opt.in, { withFileTypes: true }))
    .filter(e => !e.name.startsWith('.') && e.name.toLowerCase() !== 'source-map.txt')
    .sort((a, b) => collate.compare(a.name, b.name));
  const units = [];
  for (const e of entries) {
    const full = path.join(opt.in, e.name);
    const stem = path.parse(e.name).name;

    if (e.isDirectory()) {                       /* a folder is one song, its files its pages */
      const files = (await readdir(full))
        .filter(f => isPdf(f) || isImg(f))
        .sort(collate.compare);
      if (!files.length) { warn(`התיקייה ${e.name} ריקה מדפים.`); continue; }
      const pages = [];
      for (const f of files) pages.push(...await renderFile(path.join(full, f), opt));
      if (pages.length) units.push({ ...parseName(stem), stem, file: e.name, label: stem, start: 0, end: 0, pages });
      continue;
    }
    if (!e.isFile() || !(isPdf(e.name) || isImg(e.name))) continue;

    const ranges = sections.get(e.name.toLowerCase());
    if (ranges && ranges.length) {               /* a song book, split by page ranges */
      const total = await pdfPageCount(full);
      for (const r of ranges) {
        if (r.start > total) { warn(`${e.name}: אין עמוד ${r.start} (יש ${total}).`); continue; }
        const end = Math.min(r.end, total);
        const pages = opt.dry
          ? new Array(end - r.start + 1).fill(null)
          : (await renderPdf(full, opt, r.start, r.end)).pages;
        if (pages.length) units.push({ title: r.title, artist: r.artist, stem: `${r.title} ${r.artist}`,
          file: `${e.name} ${r.start}${end > r.start ? '-' + end : ''}`, label: stem, start: r.start, end, pages });
      }
      continue;
    }
    const pages = await renderFile(full, opt);   /* one file, one song */
    if (!pages.length) { warn(`לא הצלחתי לקרוא עמודים מתוך ${e.name}.`); continue; }
    units.push({ ...parseName(stem), stem, file: e.name, label: stem, start: 0, end: 0, pages });
  }
  return units;
}

/* ---------- output ---------- */
const show = p => { const r = path.relative(ROOT, p); return !r ? p : r.startsWith('..') ? p : r; };
const human = n => n > 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.round(n / 1024)}KB`;
/* Hebrew and Latin mix badly in a terminal column; this is only to keep the
   report readable, so it pads on length alone. */
const pad = (s, n) => { const t = String(s); return t.length >= n ? t.slice(0, n - 1) + '…' : t + ' '.repeat(n - t.length); };

async function main() {
  const opt = args(process.argv.slice(2));
  if (opt.help) { console.log(help()); return; }
  console.log(`\nקורא מתוך ${show(opt.in)}${opt.dry ? '   (הרצה יבשה — לא נכתב כלום)' : ''}\n`);
  const library = opt.match === false ? [] : await loadLibrary();
  const units = await collect(opt);
  if (!units.length) die('לא נמצאו דפים להמרה.');

  /* A folder teaches itself: "לפני שייגמר - עידן רייכל.pdf" names an artist, and
     that name then cuts "אם תלך עידן רייכל.pdf", which carries no separator. */
  const learned = units.filter(u => u.artist).map(a => ({ kArtist: normKey(a.artist) }));
  const known = library.concat(learned.filter(a => a.kArtist.length >= 3));

  const songs = new Map(), pages = {};
  let matched = 0;
  for (const u of units) {
    const hit = library.length ? matchLibrary(library, u, u.stem) : null;
    if (hit) { u.title = hit.song.title; u.artist = hit.song.artist; matched++; }
    else if (known.length && !u.artist) {
      const split = splitByKnownArtist(u.title, known);
      if (split) Object.assign(u, split);
    }
    const title = u.title.slice(0, 120), artist = u.artist.slice(0, 120);
    const id = songId(title, artist);
    if (!songs.has(id)) songs.set(id, { id, title, artist, lang: langOf(title) });
    (pages[id] ||= []).push({
      label: u.label.slice(0, 80),
      start: u.start, end: u.end,
      pages: opt.dry ? [] : u.pages.map(b => `data:image/webp;base64,${b.toString('base64')}`)
    });
    const bytes = opt.dry ? 0 : u.pages.reduce((a, b) => a + b.length, 0);
    const name = `${title}${artist ? ' · ' + artist : ''}`;
    console.log(`  ${hit ? '↩' : '✚'} ${pad(u.file, 46)} ${pad(name, 42)} ${u.pages.length} עמ׳${bytes ? ', ' + human(bytes) : ''}`);
  }
  console.log(`\n  ↩ ${matched} נצמדים לשיר שכבר בספרייה · ✚ ${units.length - matched} שירים חדשים · ${songs.size} שירים בסך הכול`);

  if (opt.dry) {
    console.log(`\nזו הייתה הרצה יבשה. שמות שלא יצאו נכון — שנו את שם הקובץ והריצו שוב.`);
    console.log(`להמרה עצמה: אותה פקודה בלי --dry.\n`);
    return;
  }

  const pagesFile = path.join(opt.out, 'pages.json');
  const songsFile = path.join(opt.out, 'newsongs.json');
  await writeFile(pagesFile, JSON.stringify(pages));
  await writeFile(songsFile, JSON.stringify([...songs.values()], null, 2));
  const size = (await stat(pagesFile)).size;
  console.log(`\nנכתבו ${songs.size} שירים ל־\n  ${pagesFile}  (${human(size)})\n  ${songsFile}`);
  if (size > 60 * 1048576) warn('החבילה גדולה מאוד. נסו --scale 1.4 או --quality 70.');
  console.log(`\nבאתר: ספרייה ← דפי מקור ← בחירת קבצים, וסמנו את שני הקבצים יחד.`);
  console.log(`שימו לב: ייבוא חבילה מחליף את דפי המקור הקודמים בדפדפן, לכן המירו תמיד את כל התיקייה.\n`);
}

const help = () => `
  node tools/pdf-to-source.mjs [אפשרויות]

  ממיר את דפי המקור שבתיקייה work/ לחבילה שהאתר מייבא (pages.json + newsongs.json).

    --in <תיקייה>       מאיפה לקרוא            (ברירת מחדל: work/)
    --out <תיקייה>      לאן לכתוב              (ברירת מחדל: שורש הפרויקט)
    --map <קובץ>        מפת עמודים לספר שירים  (ברירת מחדל: work/source-map.txt)
    --scale <מספר>      צפיפות הרינדור         (ברירת מחדל: 1.8)
    --quality <1-100>   איכות ה־WebP           (ברירת מחדל: 80)
    --max-width <פיקס>  רוחב מרבי לתמונות      (ברירת מחדל: 2200)

  שם הקובץ הוא שם השיר: "ימי בנימינה - אהוד בנאי.pdf" ← שיר + אמן.
  תיקייה היא שיר אחד שהעמודים שלו מפוזרים בכמה קבצים.
  ספר שירים אחד גדול מתחלק לפי work/source-map.txt:

    file: chordbook.pdf
    12-13 = ימי בנימינה - אהוד בנאי
    14    = נרקוד לנצח - שלמה ארצי
`;

/* Pure helpers, exported for tests/pdf-to-source.test.mjs. */
export { parseName, parseMap, songId, langOf, splitByKnownArtist, matchLibrary, loadLibrary, normKey };

const invoked = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) main().catch(e => die(e && e.stack || e));
