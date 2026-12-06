/* Names and page maps decide which song a scanned page lands on, so they are
   worth a test of their own. No PDF is rendered here and nothing is installed:
   tools/pdf-to-source.mjs loads its renderer only when it has pages to draw. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseName, parseMap, songId, langOf, splitByKnownArtist, matchLibrary } from '../tools/pdf-to-source.mjs';

test('a file name becomes a song and an artist', () => {
  assert.deepEqual(parseName('ימי בנימינה - אהוד בנאי'), { title: 'ימי בנימינה', artist: 'אהוד בנאי' });
  assert.deepEqual(parseName('03. Blackbird – The Beatles'), { title: 'Blackbird', artist: 'The Beatles' });
  assert.deepEqual(parseName('Let_It_Be'), { title: 'Let It Be', artist: '' });
  assert.deepEqual(parseName('שיר - אמן - עיבוד'), { title: 'שיר', artist: 'אמן - עיבוד' });
});

test('which copy of a song it is does not become part of its name', () => {
  /* The same song arrives as an easy version, a second key and a draft. They
     are one song, and the name has to say so or the library holds it twice. */
  for (const stem of ['ירח מילים ואקורדים גרסה קלה', 'ירח גרסה מלאה', 'ירח טיוטא'])
    assert.deepEqual(parseName(stem), { title: 'ירח', artist: '' });
  assert.deepEqual(parseName('לא עוזב את העיר Em level 2'), { title: 'לא עוזב את העיר', artist: '' });
  assert.deepEqual(parseName('בגלל הרוח מילים ואקורדים סולם E'), { title: 'בגלל הרוח', artist: '' });
  assert.deepEqual(parseName('בטי בם גרסה פשוטה לה מינור'), { title: 'בטי בם', artist: '' });
});

test('a song id is stable and fits the importer', () => {
  const id = songId('ימי בנימינה', 'אהוד בנאי');
  assert.equal(id, songId('ימי בנימינה', 'אהוד בנאי'));
  assert.notEqual(id, songId('ימי בנימינה', ''));
  assert.match(id, /^[A-Za-z0-9_-]{1,64}$/);
});

test('the language follows the title', () => {
  assert.equal(langOf('ימי בנימינה'), 'he');
  assert.equal(langOf('Blackbird'), 'en');
});

test('a page map splits one book into songs', () => {
  const map = parseMap([
    '# הספר של הלהקה',
    'file: ChordBook.pdf',
    '12-13 = ימי בנימינה - אהוד בנאי',
    '14 = נרקוד לנצח - שלמה ארצי',
    '',
    'file: second.pdf',
    '2 = שיר בלי אמן'
  ].join('\n'));
  assert.deepEqual(map.get('chordbook.pdf'), [
    { start: 12, end: 13, title: 'ימי בנימינה', artist: 'אהוד בנאי' },
    { start: 14, end: 14, title: 'נרקוד לנצח', artist: 'שלמה ארצי' }
  ]);
  assert.deepEqual(map.get('second.pdf'), [{ start: 2, end: 2, title: 'שיר בלי אמן', artist: '' }]);
});

test('a broken map line is skipped, not guessed', () => {
  const map = parseMap('file: a.pdf\n9-4 = טווח הפוך\nשורה סתם\n3 = בסדר');
  assert.deepEqual(map.get('a.pdf'), [{ start: 3, end: 3, title: 'בסדר', artist: '' }]);
  assert.equal(parseMap('5 = לפני שורת file').size, 0);
});

test('what people write into a file name besides the song is dropped', () => {
  /* \b does not bound a Hebrew word in JavaScript, so these are easy to get wrong. */
  assert.deepEqual(parseName('אם תלך מילים ואקורדים עידן רייכל'),
    { title: 'אם תלך עידן רייכל', artist: '' });
  assert.deepEqual(parseName('מתנות קטנות - רמי קליינשטיין (Em)'),
    { title: 'מתנות קטנות', artist: 'רמי קליינשטיין' });
  assert.deepEqual(parseName('גשם - בנזין ללא מודולציה G'), { title: 'גשם', artist: 'בנזין' });
  assert.deepEqual(parseName('Blackbird - The Beatles - simple'), { title: 'Blackbird', artist: 'The Beatles' });
  assert.deepEqual(parseName('ברוש -אריאל זילבר'), { title: 'ברוש', artist: 'אריאל זילבר' });
  assert.deepEqual(parseName('רואה לך בעיניים Bmמילים ואקורדים אתי אנקרי'),
    { title: 'רואה לך בעיניים אתי אנקרי', artist: '' });
  assert.deepEqual(parseName('עברתי רק כדי לראות - אסתר שמיר1'),
    { title: 'עברתי רק כדי לראות', artist: 'אסתר שמיר' });
  assert.deepEqual(parseName('4 לפנות בוקר'), { title: '4 לפנות בוקר', artist: '' });
});

test('a known artist cuts a name that has no separator', () => {
  const library = [{ kTitle: 'דני', kArtist: 'משינה' }, { kTitle: 'אהבה קצרה', kArtist: 'מאיר בנאי' }];
  assert.deepEqual(splitByKnownArtist('אהבה קצרה מאיר בנאי', library),
    { title: 'אהבה קצרה', artist: 'מאיר בנאי' });
  assert.equal(splitByKnownArtist('משינה', library), null);        /* nothing left for a title */
  assert.equal(splitByKnownArtist('שיר בלי אמן מוכר', library), null);
});

test('a page lands on the song already in the library', () => {
  const library = [
    { id: 'h73', title: 'אין מקום אחר', artist: 'משינה', kTitle: 'אין מקום אחר', kArtist: 'משינה' },
    { id: 'h9', title: 'גשם', artist: 'בנזין', kTitle: 'גשם', kArtist: 'בנזין' }
  ];
  const hit = matchLibrary(library, { title: 'אין מקום אחר', artist: 'משינה' }, 'אין מקום אחר - משינה');
  assert.equal(hit.song.id, 'h73');
  const glued = matchLibrary(library, { title: 'גשם בנזין', artist: '' }, 'גשם בנזין');
  assert.equal(glued.song.id, 'h9');
  assert.equal(matchLibrary(library, { title: 'שיר אחר', artist: '' }, 'שיר אחר'), null);
});

test('a track number is told apart from a song that opens on a number', () => {
  assert.deepEqual(parseName('03. Blackbird – The Beatles'), { title: 'Blackbird', artist: 'The Beatles' });
  assert.deepEqual(parseName('01 ימי בנימינה - אהוד בנאי'), { title: 'ימי בנימינה', artist: 'אהוד בנאי' });
  assert.deepEqual(parseName('4 לפנות בוקר'), { title: '4 לפנות בוקר', artist: '' });
  assert.deepEqual(parseName('500 miles'), { title: '500 miles', artist: '' });
});
