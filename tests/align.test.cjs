/* Placing chords from a recording: the placement logic, the result readers, and the
   server's /api/align flow against a stand-in for Music AI. Synthetic words only. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const fs = require('node:fs');
const C = require('../chords.js');
const M = require('../lib/musicai.js');

const W = list => list.map(([w, t0, t1]) => ({ w, t0, t1 }));

test('a chord moves to the word sung when it starts, even in another key', () => {
  const text = 'פתיח\n[Am]אחת שתיים [F]שלוש ארבע\n[C]חמש שש [G]שבע';
  const words = W([['אחת', 0, .5], ['שתיים', .5, 1], ['שלוש', 1, 1.6], ['ארבע', 1.6, 2.2], ['חמש', 3, 3.4], ['שש', 3.4, 3.9], ['שבע', 4, 4.6]]);
  const ev = [{ t: 0, name: 'B:min' }, { t: 1.62, name: 'G:maj' }, { t: 3, name: 'D:maj' }, { t: 4, name: 'A:maj' }];
  const r = C.placeChords(text, ev, words);
  assert.equal(r.text, 'פתיח\n[Am]אחת שתיים שלוש [F]ארבע\n[C]חמש שש [G]שבע');
  assert.equal(r.moves.length, 1);
  assert.equal(r.moves[0].to.word, 'ארבע');
  assert.equal(r.shift, 10);
});

test('a chord can move to the end of the line before, a long way never', () => {
  const text = 'aa bb [G]cc\n[D]dd ee\nff gg\nhh [E]ii';
  const words = W([['aa', 0, .4], ['bb', .4, .8], ['cc', .8, 1.2], ['dd', 1.5, 2], ['ee', 2, 2.5], ['ff', 3, 3.5], ['gg', 3.5, 4], ['hh', 4.2, 4.6], ['ii', 4.6, 5]]);
  const ev = [{ t: .4, name: 'G' }, { t: 1.2, name: 'D' }, { t: .0, name: 'N' }, { t: 9, name: 'E' }];
  const r = C.placeChords(text, ev.sort((a, b) => a.t - b.t), words);
  assert.match(r.text.split('\n')[0], /^aa \[G\]bb/);
  assert.equal(r.text.split('\n')[3], 'hh [E]ii'); /* the E change falls in silence: it stays */
});

test('nothing moves when the recording does not match', () => {
  const text = '[Am]אחת [F]שתיים';
  const r = C.placeChords(text, [{ t: 0, name: 'C#:maj7' }], W([['zzz', 0, 1]]));
  assert.equal(r.text, text);
  assert.equal(r.moves.length, 0);
});

test('chord labels and lyric lines', () => {
  assert.deepEqual(['A:min7', 'C#:maj/3', 'N', 'Bbm', 'E:min'].map(C.evName), ['Am7', 'C#', null, 'Bbm', 'Em']);
  assert.deepEqual(C.lyricLines('[פזמון]\n[Am]אחת [F]שתיים\nAm F | C G\nשלוש'), ['אחת שתיים', 'שלוש']);
});

test('result readers find chords and words in different shapes, seconds or milliseconds', () => {
  const out = {
    chords: [{ start: 0, end: 2, chord_simple_pop: 'A:min', chord_complex_jazz: 'A:min7', bass: 'A' }, { start: 2, end: 4, chord_simple_pop: 'F' }],
    aligned: { lines: [{ text: 'one two', start: 1000, words: [{ word: 'one', start: 1000, end: 1400 }, { word: 'two', start: 1400, end: 1900 }] }] },
  };
  assert.deepEqual(M.chordsFrom(out), [{ t: 0, name: 'A:min' }, { t: 2, name: 'F' }]);
  const aligned = M.wordsFrom({ aligned: out.aligned });
  assert.deepEqual(aligned.map(w => w.w), ['one', 'two']);
  assert.ok(aligned[0].t0 >= 0 && aligned[0].t1 <= 2); /* all-millisecond input still reads */
  assert.deepEqual(M.wordsFrom([{ text: 'hi', start: 1.5, end: 2 }]), [{ w: 'hi', t0: 1.5, t1: 2 }]);
});

/* ---------- server flow against a stand-in Music AI ---------- */
const PORT = 8900 + Math.floor(Math.random() * 300), FAKE = PORT + 400;
const base = `http://127.0.0.1:${PORT}`;
let srv, fake; const seen = { uploads: [], jobs: [], deleted: [] };
test.before(async () => {
  fake = http.createServer((req, res) => {
    const send = (c, v) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)); };
    let body = []; req.on('data', d => body.push(d)); req.on('end', () => {
      body = Buffer.concat(body);
      if (req.url === '/v1/upload') { const n = seen.uploads.length; return send(200, { uploadUrl: `http://127.0.0.1:${FAKE}/put/${n}`, downloadUrl: `https://files.example/${n}` }); }
      if (req.url.startsWith('/put/')) { seen.uploads.push({ type: req.headers['content-type'], body: body.toString('utf8').slice(0, 60) }); return send(200, {}); }
      if (req.headers.authorization !== 'test-key') return send(401, { message: 'bad key' });
      if (req.method === 'POST' && req.url === '/v1/job') { seen.jobs.push(JSON.parse(body)); return send(200, { id: 'job1' }); }
      if (req.method === 'GET' && req.url === '/v1/job/job1') return send(200, { status: 'SUCCEEDED', result: {
        chords: JSON.stringify([{ start: 0, end: 1, chord_simple_pop: 'A:min' }, { start: 1.62, end: 3, chord_simple_pop: 'F' }]),
        alignment: JSON.stringify([{ text: 'אחת', start: 0, end: .5 }, { text: 'שתיים', start: .5, end: 1 }, { text: 'שלוש', start: 1, end: 1.6 }, { text: 'ארבע', start: 1.6, end: 2.2 }]) } });
      if (req.method === 'DELETE') { seen.deleted.push(req.url); return send(200, {}); }
      send(404, {});
    });
  }).listen(FAKE);
  srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(PORT), ALLOW_OPEN: '1', SITE_PASSWORD: '',
    MUSIC_AI_API_KEY: 'test-key', MUSIC_AI_BASE: `http://127.0.0.1:${FAKE}/v1`, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'jam-')) }, stdio: 'pipe' });
  await new Promise(r => srv.stdout.once('data', r));
});
test.after(() => { srv.kill(); fake.close(); });

test('the server runs the recording through Music AI and returns times, then deletes the job', async () => {
  assert.deepEqual(await (await fetch(base + '/api/align')).json(), { on: true });
  const { id } = await (await fetch(base + '/api/align', { method: 'POST', body: JSON.stringify({ lyrics: 'אחת שתיים שלוש ארבע', lang: 'he' }) })).json();
  assert.match(id, /^[0-9a-f]{24}$/);
  let r = await fetch(base + '/api/align/' + id, { method: 'POST', headers: { 'Content-Type': 'audio/ogg' }, body: 'x' });
  assert.equal(r.status, 415);
  r = await fetch(base + '/api/align/' + id, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: Buffer.from('RIFF-fake-audio') });
  assert.equal(r.status, 202);
  let v; for (let i = 0; i < 40; i++) { v = await (await fetch(base + '/api/align/' + id)).json(); if (v.state === 'done' || v.state === 'failed') break; await new Promise(res => setTimeout(res, 50)); }
  assert.equal(v.state, 'done', JSON.stringify(v));
  assert.equal(v.words.length, 4);
  assert.equal(v.chords[1].name, 'F');
  assert.equal(seen.jobs[0].workflow, 'jam-room-align');
  assert.ok(seen.jobs[0].params.inputUrl && seen.jobs[0].params.lyricsUrl);
  assert.ok(seen.uploads.some(u => /text\/plain/.test(u.type) && u.body.includes('שלוש')));
  assert.deepEqual(seen.deleted, ['/v1/job/job1']);
  const placed = C.placeChords('[Am]אחת שתיים [F]שלוש ארבע', v.chords, v.words);
  assert.equal(placed.text, '[Am]אחת שתיים שלוש [F]ארבע');
});

test('without a key the feature reports itself off', async () => {
  const p2 = PORT + 1;
  const s2 = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(p2), ALLOW_OPEN: '1', SITE_PASSWORD: '', MUSIC_AI_API_KEY: '', DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'jam-')) }, stdio: 'pipe' });
  await new Promise(r => s2.stdout.once('data', r));
  try {
    assert.deepEqual(await (await fetch(`http://127.0.0.1:${p2}/api/align`)).json(), { on: false });
    assert.equal((await fetch(`http://127.0.0.1:${p2}/api/align`, { method: 'POST', body: '{}' })).status, 501);
    assert.equal((await fetch(`http://127.0.0.1:${p2}/lib/musicai.js`)).status, 404);
  } finally { s2.kill(); }
});
