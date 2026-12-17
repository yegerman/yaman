/* Checks the published data files: ids, chord names and the song catalog.
   Prints only ids and chord names, never chart text. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../chords.js');
const load = name => { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'), ctx); return ctx.window; };
const songs = load('songs.js').SONGS;
const band = load('charts.js').BAND_CHARTS;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
/* Bracketed words that are deliberately not chords: optional chords and marks. */
const KNOWN_NON_CHORDS = new Set(['(E)', 'F#7/4-3', 'Outro']);

test('every song has a unique, safe id, a title and a language', () => {
  const all = [...songs, ...band.songs];
  const ids = new Set();
  for (const s of all) {
    assert.match(s.id, ID, `bad id ${s.id}`);
    assert.ok(!ids.has(s.id), `duplicate id ${s.id}`);
    ids.add(s.id);
    assert.ok(s.title && s.title.trim(), `no title for ${s.id}`);
    assert.ok(s.lang === 'he' || s.lang === 'en', `bad lang for ${s.id}`);
  }
});

test('every band chart belongs to a song in the catalog', () => {
  const ids = new Set([...songs, ...band.songs].map(s => s.id));
  const orphans = Object.keys(band.charts).filter(id => !ids.has(id));
  assert.deepEqual(orphans, []);
});

test('every bracketed chord in the band charts is a readable chord name', () => {
  const bad = new Map();
  for (const [id, c] of Object.entries(band.charts))
    for (const m of c.t.matchAll(/\[([^\]]+)\]/g)) {
      const name = m[1].trim();
      if (!C.isChord(name) && !KNOWN_NON_CHORDS.has(name)) bad.set(name, id);
    }
  assert.deepEqual([...bad].map(([n, id]) => `${id}: ${n}`), []);
});

test('nearly every chord in the band charts has a diagram', () => {
  const names = new Set();
  for (const c of Object.values(band.charts)) for (const m of c.t.matchAll(/\[([^\]]+)\]/g)) if (C.isChord(m[1].trim())) names.add(m[1].trim());
  const missing = [...names].filter(n => !C.shape(n));
  assert.ok(missing.length <= 5, 'no diagram for: ' + missing.join(' '));
});
