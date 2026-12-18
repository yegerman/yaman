/* Interface translations: every Hebrew text has English and Russian, and patterns keep names. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../i18n.js');

test('every dictionary entry has English and Russian', () => {
  for (const [he, tr] of Object.entries(I.D)) {
    assert.equal(tr.length, 2, he);
    assert.ok(tr[0] && tr[1], he);
    assert.doesNotMatch(tr[0] + tr[1], /[\u0590-\u05FF]/, 'Hebrew left in: ' + he);
  }
});

test('texts with names and numbers keep them in every language', () => {
  I.setLang('en');
  assert.equal(I.tr('228 שירים · 110 עם דף נגינה'), '228 songs · 110 with charts');
  assert.equal(I.tr('הוספה לסטליסט: Blue Moon'), 'Add to setlist: Blue Moon');
  assert.equal(I.tr('  כל השירים '), '  All songs ');
  I.setLang('ru');
  assert.equal(I.tr('מהירות 6'), 'Скорость 6');
  assert.equal(I.tr('עמוד 2 מתוך 5'), 'Страница 2 из 5');
  assert.equal(I.tr('שיר שלא מתורגם'), 'שיר שלא מתורגם', 'unknown text stays as it is');
  I.setLang('he');
  assert.equal(I.tr('כל השירים'), 'כל השירים');
});
