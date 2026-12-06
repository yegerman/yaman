/* The sheets are Hebrew, so every line comes out of the PDF back to front and
   each chord has to find the word it was drawn over. These are synthetic rows
   in the shape pdf.js reports, no PDF and nothing installed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pairLine, isChordRow, chordOnly, plainLine, coverage } from '../tools/pdf-to-charts.mjs';

const row = (...items) => ({ y: 0, h: 24, items: items.map(([x, w, s]) => ({ x, w, s })) });

/* "כל כך הרבה זמן לא דיברנו" under Em D C B7, as the page has it. */
const lyric = row([361, 89, 'לא דיברנו'], [494, 120, 'כך הרבה זמן'], [621, 22, 'כל']);
const chords = row([452, 25, 'B7'], [494, 13, 'C'], [593, 15, 'D'], [639, 31, 'Em']);

test('a Hebrew line comes back in reading order', () => {
  assert.equal(plainLine(lyric), 'כל כך הרבה זמן לא דיברנו');
});

test('each chord lands on the word it was drawn over', () => {
  assert.equal(pairLine(chords, lyric), '[Em]כל [D]כך הרבה [C]זמן [B7]לא דיברנו');
});

test('a chord row is read right to left on a Hebrew sheet', () => {
  assert.ok(isChordRow(chords));
  assert.equal(chordOnly(chords, true), 'Em D C B7');
  assert.equal(chordOnly(chords, false), 'B7 C D Em');
  assert.ok(!isChordRow(lyric));
});

test('a grid of chords over one word is left as a chord line', () => {
  /* Only "שנינו" sits under the same four chords: aligning them would be a guess. */
  const one = row([625, 45, 'שנינו']);
  assert.equal(pairLine(chords, one), null);
});

test('pieces of one word are not torn apart by a space', () => {
  /* A PDF stores "עבודה" as "עבוד" then "ה", touching on the page. */
  const split = row([100, 12, 'ה'], [112, 40, 'עבוד'], [160, 30, 'לחם']);
  assert.equal(plainLine(split), 'לחם עבודה');
});

test('a bracket is turned back the right way round', () => {
  /* The PDF stores the glyphs as drawn, so the brackets come out mirrored. */
  const paren = row([100, 20, ')סול('], [130, 30, 'פתיחה']);
  assert.equal(plainLine(paren), 'פתיחה (סול)');
});

/* Only a whole song goes in: words all the way through, chords all the way
   through. Coverage is what tells that apart from a page that stops after the
   first verse, or one that never had a chord on it. */
test('coverage counts the sung lines that carry a chord', () => {
  const whole = ['[Em]כל כך הרבה זמן', '[D]לא דיברנו שנינו', 'Am G', 'ועכשיו את כאן'].join('\n');
  const { lyricLines, cover } = coverage(whole);
  assert.equal(lyricLines, 3);
  assert.equal(cover, 1);
});

test('words with no chords at all come out at nought', () => {
  const words = ['כל כך הרבה זמן', 'לא דיברנו שנינו', 'ועכשיו את כאן'].join('\n');
  const { lyricLines, cover } = coverage(words);
  assert.equal(lyricLines, 3);
  assert.equal(cover, 0);
});

test('a sheet that gives up after the first verse is counted as half a song', () => {
  const half = ['# בית', '[Em]כל כך הרבה זמן', '[D]לא דיברנו שנינו', '# פזמון', 'ועכשיו את כאן', 'ואין מה להגיד'].join('\n');
  const { lyricLines, cover } = coverage(half);
  assert.equal(lyricLines, 4);
  assert.equal(cover, 0.5);
});

test('a chord line of its own covers the lyric under it, once', () => {
  const pair = ['Em D Am', 'כל כך הרבה זמן', 'לא דיברנו שנינו'].join('\n');
  const { lyricLines, cover } = coverage(pair);
  assert.equal(lyricLines, 2);
  assert.equal(cover, 0.5);
});
