const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../setlist.js');

/* Synthetic catalog: ids that exist in the energy map, made-up titles. */
function catalog() {
  const ids = Object.keys(S.ENERGY);
  return ids.map((id, i) => ({ id, title: 'Song ' + i, artist: 'Artist ' + (i % 40), lang: i % 2 ? 'en' : 'he', plays: i % 7 === 0 ? 2 : 1 }));
}
function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

test('fills about three hours without duplicates', () => {
  const r = S.plan(catalog(), { rand: seeded(7) });
  assert.equal(new Set(r.ids).size, r.ids.length);
  assert.ok(r.seconds > 170 * 60 && r.seconds < 190 * 60, String(r.seconds));
});

test('follows the energy arc: loud peaks, a quiet middle', () => {
  const songs = catalog(), r = S.plan(songs, { rand: seeded(3) });
  const e = r.ids.map(S.energyOf), n = e.length, avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const mid = e.slice(Math.floor(n * 0.43), Math.floor(n * 0.55)), peak = e.slice(Math.floor(n * 0.66), Math.floor(n * 0.86));
  assert.ok(avg(peak) - avg(mid) >= 1, `peak ${avg(peak)} mid ${avg(mid)}`);
});

test('mixes regular songs with a few new ones', () => {
  const songs = catalog(), played = songs.slice(0, 60).map(s => s.id);
  const hist = [{ d: '2026-01-01', ids: played }, { d: '2026-01-08', ids: played }];
  const r = S.plan(songs, { hist, today: '2026-02-01', rand: seeded(11) });
  assert.ok(r.mix.core > r.mix.fresh && r.mix.fresh >= 2, JSON.stringify(r.mix));
});

test('staples come back, other songs from the last jam rest', () => {
  const songs = catalog(), staple = new Set(songs.filter(s => s.plays >= 2).map(s => s.id));
  const first = S.plan(songs, { rand: seeded(5) });
  const hist = [{ d: '2026-03-01', ids: first.ids }];
  const next = S.plan(songs, { hist, today: '2026-03-08', rand: seeded(9) });
  const again = next.ids.filter(id => first.ids.includes(id));
  assert.ok(again.some(id => staple.has(id)), 'no staple came back');
  assert.ok(again.filter(id => !staple.has(id)).length <= 2, `${again.length} repeated`);
});

test('records tonight once per song and keeps recent evenings only', () => {
  let h = [];
  for (let d = 1; d <= 14; d++) h = S.record(h, `2026-04-${String(d).padStart(2, '0')}`, 'h1');
  h = S.record(h, '2026-04-14', 'h1');
  assert.equal(h.length, 12);
  assert.deepEqual(h[h.length - 1], { d: '2026-04-14', ids: ['h1'] });
});

test('resting familiar songs do not turn the evening into new songs', () => {
  const songs = catalog().map(s => Object.assign({}, s, { plays: 1 })), played = songs.slice(0, 40).map(s => s.id);
  const hist = [{ d: '2026-04-08', ids: played }, { d: '2026-04-15', ids: played }];
  for (const seed of [2, 4, 6]) {
    const r = S.plan(songs, { hist, today: '2026-04-16', rand: seeded(seed) });
    const quota = Math.max(1, Math.round(r.ids.length * 0.15)) + 1;
    assert.ok(r.mix.fresh <= quota, `seed ${seed}: ${JSON.stringify(r.mix)} of ${r.ids.length}`);
  }
});

test('long songs do not push the evening far past three hours', () => {
  const songs = catalog(), long = new Set(songs.filter((s, i) => i % 3 === 0).map(s => s.id));
  for (const seed of [1, 3, 5, 7]) {
    const r = S.plan(songs, { rand: seeded(seed), durOf: id => (long.has(id) ? 1200 : 0) });
    assert.ok(Math.abs(r.seconds - 180 * 60) <= 10 * 60, `seed ${seed}: ${Math.round(r.seconds / 60)} min`);
  }
});

test('surprise never repeats a song played tonight while others are left', () => {
  const pool = catalog().slice(0, 12), done = new Set(), rand = seeded(11);
  let cur = null;
  for (let i = 0; i < pool.length; i++) {
    const s = S.surprise(pool, done, cur, rand);
    assert.ok(!done.has(s.id), 'repeated ' + s.id);
    done.add(s.id); cur = s.id;
  }
  assert.equal(done.size, pool.length);
});

test('surprise falls back to any other song once everything was played', () => {
  const pool = catalog().slice(0, 3), done = pool.map(s => s.id);
  for (let i = 0; i < 20; i++) assert.notEqual(S.surprise(pool, done, pool[0].id, seeded(i + 1)).id, pool[0].id);
  assert.equal(S.surprise(pool.slice(0, 1), done, pool[0].id).id, pool[0].id);
  assert.equal(S.surprise([], done, null), null);
});
