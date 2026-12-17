/* Chord logic and chart rendering, with synthetic charts only. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../chords.js');

test('transposes chords and slash basses with the right spelling', () => {
  assert.equal(C.tp('Am', 2, C.names('Am', 2)), 'Bm');
  assert.equal(C.tp('G/B', 1, C.names('G', 1)), 'Ab/C');
  assert.equal(C.tp('F#m7', -1, C.names('E', -1)), 'Fm7');
  assert.equal(C.tp('C', 0, C.MX), 'C');
  assert.equal(C.tp('not-a-chord', 3, C.SH), 'not-a-chord');
});

test('detects a likely key from the chords', () => {
  assert.equal(C.detectKey('[G]la [D]la [Em]la [C]la [G]la'), 'G');
  assert.equal(C.detectKey('[Am]la [F]la [C]la [G]la [Am]la'), 'Am');
  assert.equal(C.detectKey('[F]la [Bb]la [C]la [F]la'), 'F');
  assert.equal(C.detectKey('no chords here'), '');
});

test('gives a fingering for open, barre, slash and extended chords', () => {
  assert.deepEqual(C.shape('Am').f, [-1, 0, 2, 2, 1, 0]);
  assert.equal(C.shape('Bm').barre, 2);
  const dfs = C.shape('D/F#');
  assert.equal(dfs.f[0], 2, 'F# on the low E string');
  assert.equal(C.shape('C/E').f[0], 0, 'open low E under C');
  for (const name of ['Bdim', 'F6', 'Am9', 'C9', 'E4', 'C2', 'Dm/A', 'Am/G', 'G/B', 'Bb', 'F#m7b5'])
    assert.ok(C.shape(name), `${name} has a diagram`);
  assert.equal(C.shape('Hello'), null);
});

test('reads chord-only lines, bar rows and sections', () => {
  assert.equal(C.chordLine('Am  G  F  E'), true);
  assert.equal(C.chordLine('| Am G | F E | x2'), true);
  assert.equal(C.chordLine('A day out'), false);
  assert.equal(C.section('# Chorus'), 'Chorus');
  assert.equal(C.section('{soc}'), 'פזמון');
  assert.equal(C.section('[Outro]'), 'Outro');
  assert.equal(C.section('[Am]'), null);
  assert.equal(C.barRow('Am G F E x2'), '| Am | G | F | E | x2');
});

test('renders inline chords as separate labels, even side by side', () => {
  const used = new Set();
  const html = C.render('[G][D]word [Em]more', 0, C.MX, used);
  assert.equal((html.match(/class="ch"/g) || []).length, 3);
  assert.match(html, /<b class="ch">G<\/b><span> <\/span>/);
  assert.deepEqual([...used], ['G', 'D', 'Em']);
});

test('renders chord-over-lyric pairs and transposes them', () => {
  const used = new Set();
  const html = C.render('C   G\nsome words', 2, C.SH, used);
  assert.match(html, /class="pair"/);
  assert.match(html, />D<\/b>/);
  assert.match(html, />A<\/b>/);
});

test('escapes everything it renders', () => {
  const html = C.render('<img src=x onerror=alert(1)>\n# <b>x</b>', 0, C.MX, new Set());
  assert.doesNotMatch(html, /<img|<b>x/);
});

test('moves chords inside a line and puts the line back together', () => {
  const ln = C.splitLine('[Am]one [G]two');
  assert.deepEqual(ln.chords.map(c => c.name), ['Am', 'G']);
  ln.chords[1].pos = 0;
  assert.equal(C.joinLine(ln), '[Am][G]one two');
});

test('exports and re-imports ChordPro with notes, keys and safe titles', () => {
  const out = C.toChordPro([{ title: 'Bad }title{', artist: 'Band', k: 'Am', capo: 2, note: 'Twice at the end', t: '[Am]la' }]);
  assert.match(out, /\{title: Bad \)title\(\}/);
  const [back] = C.parseSongbook(out, 'x');
  assert.equal(back.k, 'Am');
  assert.equal(back.capo, 2);
  assert.equal(back.note, 'Twice at the end');
  assert.equal(back.t, '[Am]la');
});

test('search treats geresh, apostrophes and niqqud alike', () => {
  assert.equal(C.norm('ג׳אם'), C.norm("ג'אם"));
  assert.equal(C.norm('שָׁלוֹם'), C.norm('שלום'));
  assert.equal(C.norm("Don't Cry"), 'dont cry');
});
