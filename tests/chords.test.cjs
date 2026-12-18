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

test('pasted lyrics land under the chords of the matching part', () => {
  const chart = '# Intro\n| C Am | x2\n# Verse\n| C Am | Dm G | x2\n# Chorus\n| F G | C |\n# Outro\n| C |';
  const words = 'A Title Lyrics\n[Verse 1]\nalpha beta gamma delta\nepsilon zeta eta theta\n\n[Chorus]\none two three\nfour five six\n\n[Verse 2]\nred orange yellow green\n\n12Embed';
  const { text, report } = C.mergeLyrics(chart, words);
  assert.equal(report.stanzas, 3);
  assert.equal(report.matched, 3);
  assert.match(text, /^# Intro\n\| C Am \| x2/);
  assert.match(text, /# Verse 1\n\[C\]alpha \[Am\]beta \[Dm\]gamma \[G\]delta/);
  assert.match(text, /# Chorus\n\[F\]one \[G\]two three/);
  assert.match(text, /# Outro\n\| C \|$/);
  assert.doesNotMatch(text, /Lyrics|Embed/);
});

test('lyrics with no chart are kept as words with their parts', () => {
  const { text, report } = C.mergeLyrics('', '# פזמון\nשורה ראשונה\nשורה שנייה');
  assert.equal(report.noChords, 1);
  assert.equal(text, '# פזמון\nשורה ראשונה\nשורה שנייה');
});

test('a short line still shows every chord of its bars', () => {
  const { text } = C.mergeLyrics('# Verse\n| C | Am | F | G |', 'ooh');
  for (const c of ['C', 'Am', 'F', 'G']) assert.match(text, new RegExp('\\[' + c + '\\]'));
  assert.match(text, /ooh/);
});

test('hebrew and english part names are recognised', () => {
  assert.equal(C.partKind('בית 2'), 'verse');
  assert.equal(C.partKind('Chorus: Band'), 'chorus');
  assert.equal(C.partKind('מעבר'), 'bridge');
  assert.equal(C.partKind('Pre-Chorus'), 'pre');
});

test('Israeli songbook notation reads as the chord it means', () => {
  const C = require('../chords.js');
  assert.deepStrictEqual(C.chordTones('F+7').pcs.sort((a, b) => a - b), [0, 4, 5, 9]);      // Fmaj7
  assert.ok(C.chordTones('Bb+11/D').pcs.includes(3));                         // add11 (Eb)
  assert.ok(C.chordTones('Dm2').pcs.includes(4));                             // minor add2 (E)
  assert.deepStrictEqual(C.chordTones('E4').pcs.sort((a, b) => a - b), [4, 9, 11]);          // sus4
  assert.deepStrictEqual(C.chordTones('C+').pcs.sort((a, b) => a - b), [0, 4, 8]);           // plain + is still aug
  assert.ok(C.isChord('F#7/4-3'));
  assert.ok(C.chordTones('F#7/4-3').pcs.includes(11));                        // B, the suspended 4th
  assert.match(C.tp('F#7/4-3', 2, C.names('F#', 0)), /^(G#|Ab)7\/4-3$/);
  for (const n of ['F+7', 'Bb+11/D', 'Dm2', 'F#7/4-3']) for (const i of ['guitar', 'uke', 'piano']) assert.ok(C.boxFor(n, i), n + ' ' + i);
});

test('a 7/4-3 suspension does not break key detection, numerals or capo advice', () => {
  const C = require('../chords.js');
  const t = '[E]la la [F#7/4-3]la [A]la [B7]la';
  assert.equal(C.detectKey(t), 'E');
  assert.doesNotThrow(() => C.capoAdvice(C.chartChords(t)));
  assert.ok(C.toNumeral('F#7/4-3', 'E'));
  assert.ok(C.render(t, 2, C.names('E', 2), new Set()).includes('7/4-3'));
});
