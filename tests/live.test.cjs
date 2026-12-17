/* The live endpoints of server.js: state, updates and the event stream. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');

const PORT = 8600 + Math.floor(Math.random() * 300);
const base = `http://127.0.0.1:${PORT}`;
let srv;
test.before(async () => {
  srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(PORT), ALLOW_OPEN: '1', SITE_PASSWORD: '' }, stdio: 'pipe' });
  await new Promise(r => srv.stdout.once('data', r));
});
test.after(() => srv.kill());

test('a leader update is stored and validated', async () => {
  let r = await fetch(base + '/live/state', { method: 'POST', body: JSON.stringify({ song: 'h27', set: ['h27', 'e9', 'bad id!'], leader: { id: 'lead1', name: 'Test' } }) });
  assert.equal(r.status, 204);
  const s = await (await fetch(base + '/live/state')).json();
  assert.equal(s.song, 'h27');
  assert.deepEqual(s.set, ['h27', 'e9']);
  assert.equal(s.leader.name, 'Test');
  await new Promise(res => setTimeout(res, 200));
  r = await fetch(base + '/live/state', { method: 'POST', body: JSON.stringify({ song: '../x', leader: { id: 'lead1' } }) });
  assert.equal(r.status, 400);
});

test('followers on the event stream get the next song', async () => {
  const got = await new Promise((resolve, reject) => {
    const req = http.get(base + '/live/events', res => {
      assert.match(res.headers['content-type'], /event-stream/);
      let buf = '';
      res.on('data', d => {
        buf += d;
        const m = [...buf.matchAll(/^data: (.+)$/gm)].map(x => JSON.parse(x[1])).find(x => x.song === 'e9');
        if (m) { req.destroy(); resolve(m); }
      });
    });
    req.on('error', e => { if (e.code !== 'ECONNRESET') reject(e); });
    setTimeout(async () => {
      await fetch(base + '/live/state', { method: 'POST', body: JSON.stringify({ song: 'e9', leader: { id: 'lead1', name: 'Test' } }) });
    }, 300);
    setTimeout(() => reject(new Error('no event')), 4000);
  });
  assert.equal(got.song, 'e9');
  assert.ok(got.listeners >= 1);
});
