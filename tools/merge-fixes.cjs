#!/usr/bin/env node
/* Merges chord fixes exported from the app ("ייצוא תיקונים", chord-fixes.cho) into
   charts.js, so every visitor gets them. Usage:
     node tools/merge-fixes.cjs chord-fixes.cho [--dry-run]
   Each song in the file is matched to the catalog by title and artist. A match
   replaces that song's band chart; songs it cannot match are listed and skipped. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseSongbook, norm } = require('../chords.js');

const file = process.argv[2], dry = process.argv.includes('--dry-run');
if (!file || !fs.existsSync(file)) {
  console.error('usage: node tools/merge-fixes.cjs <chord-fixes.cho> [--dry-run]');
  process.exit(1);
}
const root = path.join(__dirname, '..');
const load = name => { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, name), 'utf8'), ctx); return ctx.window; };
const songs = load('songs.js').SONGS;
const band = load('charts.js').BAND_CHARTS;
const catalog = [...songs, ...band.songs.filter(s => !songs.some(x => x.id === s.id))];

const entries = parseSongbook(fs.readFileSync(file, 'utf8'), path.basename(file));
const merged = [], skipped = [];
for (const e of entries) {
  const byTitle = catalog.filter(s => norm(s.title) === norm(e.title));
  const byBoth = byTitle.filter(s => norm(s.artist) === norm(e.artist));
  const match = byBoth.length === 1 ? byBoth[0] : (!e.artist && byTitle.length === 1 ? byTitle[0] : null);
  if (!match) { skipped.push(`${e.title} / ${e.artist || '?'}`); continue; }
  const chart = { t: e.t };
  if (e.k) chart.k = e.k;
  if (e.capo) chart.capo = e.capo;
  if (e.note) chart.note = e.note;
  const was = band.charts[match.id];
  if (was && was.t === chart.t && (was.k || '') === (chart.k || '') && (was.capo || 0) === (chart.capo || 0) && (was.note || '') === (chart.note || '')) continue;
  band.charts[match.id] = chart;
  merged.push(`${match.id}  ${match.title}${was ? '' : '  (new chart)'}`);
}
console.log(`${merged.length} charts updated` + (skipped.length ? `, ${skipped.length} not matched` : ''));
merged.forEach(l => console.log('  + ' + l));
skipped.forEach(l => console.log('  ? ' + l));
if (!dry && merged.length) {
  const out = '/* Band chord charts shown to every visitor. Personal edits in the browser take priority. */\n'
    + 'window.BAND_CHARTS = ' + JSON.stringify(band) + ';\n';
  fs.writeFileSync(path.join(root, 'charts.js'), out);
  console.log('charts.js written. Bump VERSION in sw.js so devices fetch it.');
}
