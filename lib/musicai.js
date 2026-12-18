/* Music AI (the API behind Moises): uploads a recording and the song's words, runs one
   workflow that finds the chords and lines the words up with the singing, and reads back
   chord changes and word times in one plain shape: {chords:[{t,name}], words:[{t0,t1,w}]}.
   The API key stays on the server. */
'use strict';

const BASE = 'https://api.music.ai/v1';

function client({ apiKey, base = BASE, fetchImpl = fetch }) {
  const call = async (method, p, body) => {
    const r = await fetchImpl(base + p, {
      method,
      headers: { Authorization: apiKey, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => null);
    if (r.status !== 200) throw new Error((j && j.message) || 'Music AI ' + r.status);
    return j;
  };
  return {
    async upload(buf, type) {
      const { uploadUrl, downloadUrl } = await call('GET', '/upload');
      const r = await fetchImpl(uploadUrl, { method: 'PUT', headers: { 'Content-Type': type }, body: buf });
      if (!r.ok) throw new Error('upload ' + r.status);
      return downloadUrl;
    },
    start: (workflow, params) => call('POST', '/job', { name: 'jam-room', workflow, params }).then(j => j.id),
    job: id => call('GET', '/job/' + encodeURIComponent(id)),
    remove: id => call('DELETE', '/job/' + encodeURIComponent(id)).catch(() => null),
    /* A job's outputs, with every output that is a link or JSON text opened up. */
    async outputs(result) {
      const out = {};
      for (const [k, v] of Object.entries(result || {})) {
        if (typeof v === 'string' && /^https:\/\//.test(v)) {
          const r = await fetchImpl(v); const txt = await r.text();
          try { out[k] = JSON.parse(txt); } catch { out[k] = txt; }
        } else if (typeof v === 'string' && /^\s*[[{]/.test(v)) {
          try { out[k] = JSON.parse(v); } catch { out[k] = v; }
        } else out[k] = v;
      }
      return out;
    },
  };
}

/* ---------- reading the results, whatever the exact field names ---------- */
const num = v => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && isFinite(+v) ? +v : NaN);
const pick = (o, keys) => { for (const k of keys) if (o[k] != null) return o[k]; return undefined; };
const T0 = ['start', 'start_time', 'startTime', 'begin', 'time', 't', 'onset', 'from'];
const T1 = ['end', 'end_time', 'endTime', 'stop', 'to', 'offset'];
const CH = ['chord_simple_pop', 'chord_complex_pop', 'chord_basic_pop', 'chord', 'chord_majmin', 'chord_simple_jazz', 'chord_complex_jazz', 'label', 'name', 'value'];
const WD = ['word', 'text', 'token', 'w', 'value'];

function walk(v, fn, depth = 0) {
  if (depth > 8 || v == null) return;
  if (Array.isArray(v)) { v.forEach(x => walk(x, fn, depth + 1)); return; }
  if (typeof v === 'object') { fn(v); Object.values(v).forEach(x => walk(x, fn, depth + 1)); }
}
/* Times may come in milliseconds; a song is never hours long. */
function seconds(list, keys) {
  const vals = list.flatMap(x => keys.map(k => num(x[k]))).filter(isFinite);
  const max = Math.max(0, ...vals);
  return max > 3 * 3600 || (max > 600 && vals.every(Number.isInteger)) ? 0.001 : 1;
}
function chordsFrom(data) {
  const raw = [];
  walk(data, o => {
    const t = num(pick(o, T0)), c = pick(o, CH);
    const hasChordKey = Object.keys(o).some(k => /chord/i.test(k)) || /^[A-GN]([#b]|:|\b|m|maj|min|$)/.test(String(c || ''));
    if (isFinite(t) && typeof c === 'string' && hasChordKey && !Array.isArray(o.words)) raw.push({ t, name: c });
  });
  const f = seconds(raw, ['t']);
  return raw.map(x => ({ t: x.t * f, name: x.name })).sort((a, b) => a.t - b.t);
}
function wordsFrom(data) {
  const raw = [];
  walk(data, o => {
    if (Array.isArray(o.words)) return; /* a line: its words are walked on their own */
    const w = pick(o, WD), t0 = num(pick(o, T0)), t1 = num(pick(o, T1));
    if (typeof w === 'string' && w.trim() && !/\s/.test(w.trim()) && isFinite(t0) && !Object.keys(o).some(k => /chord/i.test(k))) raw.push({ w: w.trim(), t0, t1 });
  });
  const f = seconds(raw, ['t0', 't1']);
  return raw.map(x => ({ w: x.w, t0: x.t0 * f, t1: isFinite(x.t1) ? x.t1 * f : NaN })).sort((a, b) => a.t0 - b.t0);
}

module.exports = { client, chordsFrom, wordsFrom };
