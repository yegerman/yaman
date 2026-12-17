/* Chord logic and chart rendering, shared by the app (window.Chords) and the
   Node tests and tools (module.exports). Pure functions only: no DOM, no storage. */
(function (root) {
  'use strict';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- chord names and transposing ---------- */
  const SH = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const FL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const MX = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const IDX = { C: 0, 'B#': 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11 };
  const CRE = /^([A-G])([#b]?)((?:maj|min|dim|aug|sus|add|m|M|\+|°|ø|\d|\(|\)|#|b)*)(?:\/([A-G])([#b]?))?$/;
  const isChord = t => CRE.test(t);
  const FLATKEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

  /* Which spelling (sharps or flats) to use for a key moved by n semitones. */
  function names(key, n) {
    if (!key) return MX;
    const m = key.match(/^([A-G][#b]?)(m?)/); if (!m) return MX;
    const r = (IDX[m[1]] + n + 120) % 12;
    return FLATKEYS.has(FL[r] + m[2]) || (FLATKEYS.has(FL[r]) && !m[2]) ? FL : SH;
  }
  function tp(c, n, nm) {
    if (!n) return c;
    const m = c.match(CRE); if (!m) return c;
    let out = nm[(IDX[m[1] + m[2]] + n + 120) % 12] + m[3];
    if (m[4]) out += '/' + nm[(IDX[m[4] + m[5]] + n + 120) % 12];
    return out;
  }

  /* Guesses a chart's key from its chords: the major or minor key whose scale holds
     the most chord roots, with extra weight on the first and last chord. */
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN_Q = new Set([2, 4, 9]), MAJ_Q = new Set([0, 5, 7]);
  function detectKey(text) {
    const chords = [...String(text || '').matchAll(/\[([^\]]+)\]/g)].map(x => x[1].trim()).filter(isChord);
    if (!chords.length) return '';
    const parsed = chords.map(c => { const m = c.match(CRE); return { r: IDX[m[1] + m[2]], minor: /^m(?!aj)/.test(m[3]) }; });
    let best = null;
    for (let tonic = 0; tonic < 12; tonic++) {
      let score = 0;
      for (const p of parsed) {
        const deg = (p.r - tonic + 12) % 12, i = MAJ.indexOf(deg);
        if (i < 0) { score -= 1; continue; }
        score += 1;
        if ((p.minor && MIN_Q.has(deg)) || (!p.minor && MAJ_Q.has(deg))) score += 0.5;
      }
      const ends = [parsed[0], parsed[parsed.length - 1]];
      for (const e of ends) {
        if (e.r === tonic && !e.minor) score += 3;
        if ((e.r - tonic + 12) % 12 === 9 && e.minor) score += 3.2; /* relative minor */
      }
      if (!best || score > best.score) best = { score, tonic };
    }
    const first = parsed[0], last = parsed[parsed.length - 1];
    const rel = (best.tonic + 9) % 12;
    const minor = (first.r === rel && first.minor) || (last.r === rel && last.minor);
    const r = minor ? rel : best.tonic;
    const sp = minor ? (FLATKEYS.has(FL[r] + 'm') ? FL : SH) : (FLATKEYS.has(FL[r]) ? FL : SH);
    return sp[r] + (minor ? 'm' : '');
  }

  /* ---------- chord box shapes: string 6 → 1, -1 = muted ---------- */
  const OPEN = { C: [-1, 3, 2, 0, 1, 0], C7: [-1, 3, 2, 3, 1, 0], Cmaj7: [-1, 3, 2, 0, 0, 0], Cadd9: [-1, 3, 2, 0, 3, 0], C6: [-1, 3, 2, 2, 1, 0], D: [-1, -1, 0, 2, 3, 2], Dm: [-1, -1, 0, 2, 3, 1], D7: [-1, -1, 0, 2, 1, 2], Dm7: [-1, -1, 0, 2, 1, 1], Dsus4: [-1, -1, 0, 2, 3, 3], Dsus2: [-1, -1, 0, 2, 3, 0], Dmaj7: [-1, -1, 0, 2, 2, 2], D6: [-1, -1, 0, 2, 0, 2], E: [0, 2, 2, 1, 0, 0], Em: [0, 2, 2, 0, 0, 0], E7: [0, 2, 0, 1, 0, 0], Em7: [0, 2, 2, 0, 3, 0], Esus4: [0, 2, 2, 2, 0, 0], E7sus4: [0, 2, 0, 2, 0, 0], F: [1, 3, 3, 2, 1, 1], Fmaj7: [-1, -1, 3, 2, 1, 0], G: [3, 2, 0, 0, 0, 3], G7: [3, 2, 0, 0, 0, 1], G6: [3, 2, 0, 0, 0, 0], A: [-1, 0, 2, 2, 2, 0], Am: [-1, 0, 2, 2, 1, 0], A7: [-1, 0, 2, 0, 2, 0], Am7: [-1, 0, 2, 0, 1, 0], Asus4: [-1, 0, 2, 2, 3, 0], Asus2: [-1, 0, 2, 2, 0, 0], A7sus4: [-1, 0, 2, 0, 3, 0], Amaj7: [-1, 0, 2, 1, 2, 0], Am9: [-1, 0, 2, 4, 1, 3], B7: [-1, 2, 1, 2, 0, 2], Bm7b5: [-1, 2, 3, 2, 3, -1] };
  /* Movable shapes rooted on the 6th string (E shape) and the 5th string (A shape). */
  const ESH = { '': [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], '7': [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], sus4: [0, 2, 2, 2, 0, 0], '5': [0, 2, 2, -1, -1, -1], maj7: [0, -1, 1, 1, 0, -1], '9': [0, 2, 0, 1, 0, 2], m9: [0, 2, 0, 0, 0, 2], '6': [0, -1, 1, 1, 2, -1], m6: [0, -1, 1, 0, 2, -1] };
  const ASH = { '': [-1, 0, 2, 2, 2, 0], m: [-1, 0, 2, 2, 1, 0], '7': [-1, 0, 2, 0, 2, 0], m7: [-1, 0, 2, 0, 1, 0], maj7: [-1, 0, 2, 1, 2, 0], sus4: [-1, 0, 2, 2, 3, 0], sus2: [-1, 0, 2, 2, 0, 0], '5': [-1, 0, 2, 2, -1, -1], '7sus4': [-1, 0, 2, 0, 3, 0], dim: [-1, 0, 1, 2, 1, -1], dim7: [-1, 0, 1, 2, 1, 2], aug: [-1, 0, 3, 2, 2, 1], '6': [-1, 0, 2, 2, 2, 2], m6: [-1, 0, 2, 2, 1, 2], add9: [-1, 0, 2, 4, 2, 0], '9': [-1, 0, 2, 4, 2, 3], m7b5: [-1, 0, 1, 0, 1, -1] };
  /* Other ways chord books write the same quality. */
  const ALIAS = { min: 'm', M7: 'maj7', maj: 'maj7', '2': 'sus2', '4': 'sus4', sus: 'sus4', '+': 'aug', '°': 'dim', '°7': 'dim7', 'ø': 'm7b5', 'ø7': 'm7b5', 'm7(b5)': 'm7b5', '(9)': 'add9', '7(9)': '9', 'mmaj7': 'm' };
  const TUNING = [40, 45, 50, 55, 59, 64];

  function upperShape(r, q) {
    const key = SH[r] + q, alt = FL[r] + q;
    if (OPEN[key]) return { f: OPEN[key].slice(), barre: 0 };
    if (OPEN[alt]) return { f: OPEN[alt].slice(), barre: 0 };
    const c = [];
    if (ESH[q]) c.push({ s: ESH[q], o: (r - 4 + 12) % 12 });
    if (ASH[q]) c.push({ s: ASH[q], o: (r - 9 + 12) % 12 });
    if (!c.length) return null;
    c.sort((a, b) => a.o - b.o);
    const { s, o } = c[0];
    return { f: s.map(v => v < 0 ? -1 : v + o), barre: o };
  }
  /* A fingering for a chord name, or null. Slash chords get the upper chord with the
     bass note on the 6th, 5th or 4th string when it sits within reach. */
  function shape(name) {
    const m = String(name).match(CRE); if (!m) return null;
    const r = IDX[m[1] + m[2]];
    let q = m[3];
    if (ALIAS[q] != null) q = ALIAS[q];
    let sh = upperShape(r, q);
    if (!sh && q) sh = upperShape(r, q.replace(/\d+$/, '').replace(/^(maj|add|sus)$/, '')) || upperShape(r, /^m/.test(q) ? 'm' : '');
    if (!sh) return null;
    if (!m[4]) return sh;
    const bass = IDX[m[4] + m[5]];
    const pressed = sh.f.filter(v => v > 0), lo = pressed.length ? Math.min(...pressed) : 0, hi = pressed.length ? Math.max(...pressed) : 3;
    for (let s = 0; s < 3; s++) {
      const base = TUNING[s] % 12;
      for (const fret of [(bass - base + 12) % 12, (bass - base + 12) % 12 + 12]) {
        const reach = sh.barre ? (fret >= sh.barre && fret <= hi + 1) : (fret <= Math.max(4, hi + 1) && fret >= Math.max(0, lo - 2));
        if (!reach) continue;
        const f = sh.f.slice();
        for (let i = 0; i < s; i++) f[i] = -1;
        f[s] = fret;
        return { f, barre: sh.barre && f.filter(v => v === sh.barre).length > 1 ? sh.barre : 0, bass: m[4] + m[5] };
      }
    }
    return { ...sh, bass: m[4] + m[5], bassOnly: true };
  }
  /* A tappable chord box: name plus an SVG fretboard. */
  function box(name) {
    const sh = shape(name); if (!sh) return '';
    const pos = sh.f.filter(v => v > 0), mx = Math.max(0, ...pos), mn = pos.length ? Math.min(...pos) : 1;
    const b = mx <= 4 ? 1 : mn;
    const X = i => 9 + i * 9.2, Y = r => 16 + r * 12;
    let g = '';
    for (let i = 0; i < 6; i++) g += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(5)}" stroke-width="1"/>`;
    for (let r = 0; r <= 5; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(5)}" y2="${Y(r)}" stroke-width="${r === 0 && b === 1 ? 3 : 1}"/>`;
    if (b > 1) g += `<text x="${X(5) + 4}" y="${Y(0) + 9}">${b}</text>`;
    if (sh.barre && sh.barre >= b) {
      const idx = sh.f.map((v, i) => v === sh.barre ? i : -1).filter(i => i >= 0);
      if (idx.length > 1) g += `<rect class="bar" x="${X(idx[0]) - 3.5}" y="${Y(sh.barre - b) + 2.5}" width="${X(idx[idx.length - 1]) - X(idx[0]) + 7}" height="7" rx="3.5"/>`;
    }
    sh.f.forEach((v, i) => {
      if (v < 0) g += `<text x="${X(i) - 2.6}" y="${Y(0) - 4}">x</text>`;
      else if (v === 0) g += `<text x="${X(i) - 2.6}" y="${Y(0) - 4}">o</text>`;
      else if (v - b < 5) g += `<circle cx="${X(i)}" cy="${Y(v - b) + 6}" r="3.7"/>`;
    });
    const note = sh.bassOnly ? `<small>בס ${esc(sh.bass)}</small>` : '';
    return `<button class="dg" data-sound="${esc(name)}" aria-label="${esc(name)}${sh.bassOnly ? ' בס ' + esc(sh.bass) : ''}, השמעה">${esc(name)}<svg viewBox="0 0 64 80" aria-hidden="true">${g}</svg>${note}</button>`;
  }

  /* ---------- reading a chart ---------- */
  function section(line) {
    let m = line.match(/^\s*#\s*(.+)$/); if (m) return m[1].trim();
    m = line.match(/^\s*\{(?:c|comment|soc|sov|start_of_\w+)\s*:?\s*([^}]*)\}\s*$/i); if (m) return m[1].trim() || 'פזמון';
    m = line.match(/^\s*\[([^\]]+)\]\s*$/); if (m && !isChord(m[1].trim())) return m[1].trim();
    if (/^\s*\{(?:eoc|eov|end_of_\w+)\}\s*$/i.test(line)) return '';
    return null;
  }
  const FILL = /^(x\d+|\d+x|\|+|-+|\/|\.{1,3}|%|N\.C\.|\*|:)$/i;
  function chordLine(line) {
    const toks = line.trim().split(/\s+/); let n = 0;
    for (const t of toks) {
      const s = t.replace(/^[|(:]+|[|):]+$/g, '');
      if (!s || FILL.test(s)) continue;
      if (isChord(s)) { n++; continue; }
      return false;
    }
    return n > 0;
  }
  function chordSpans(line, n, nm, used) {
    return line.split(/([^\s|()]+)/).map((p, i) => {
      if (i % 2 === 0) return esc(p);
      if (isChord(p)) { const c = tp(p, n, nm); used.add(c); return `<b class="ch">${esc(c)}</b>`; }
      return esc(p);
    }).join('');
  }
  /* A standalone chord row with bar lines: "|: Am G | F E :| x2" becomes a row of bar boxes. */
  function barsHtml(line, n, nm, used) {
    const rp = line.match(/\s+(?:\(?\s*[xX×]\s*(\d+)\s*\)?|(\d+)\s*[xX×])\s*$/);
    const core = rp ? line.slice(0, rp.index) : line, times = rp ? (rp[1] || rp[2]) : '';
    const parts = core.trim().split(/(\|\|:|\|:|:\|\||:\||\|\||\|)/);
    const bl = p => `<span class="bl${/:/.test(p) ? ' rp' : ''}">${p.includes(':') ? (p.startsWith(':') ? ':‖' : '‖:') : p.length > 1 ? '‖' : ''}</span>`;
    /* each bar keeps its closing bar line (and the row's opening one) so a row never wraps onto a lone line */
    const cells = []; let lead = '';
    parts.forEach((p, i) => {
      if (i % 2) { if (cells.length) cells[cells.length - 1] += bl(p); else lead += bl(p); return; }
      if (p.trim()) { cells.push(lead + `<span class="bar">${chordSpans(p.trim(), n, nm, used)}</span>`); lead = ''; }
    });
    if (times && cells.length) cells[cells.length - 1] += `<span class="times">×${esc(times)}</span>`;
    return `<div class="bars" dir="ltr">${cells.map(c => `<span class="cell">${c}</span>`).join('')}</div>`;
  }
  /* Renders a chart to HTML. fix, when given, supplies the chord-fixing markup:
     {line(i, line, used), ins(i), instr(i, rowHtml)}. */
  function render(text, n, nm, used, fix) {
    const L = String(text).replace(/\r/g, '').split('\n'); const out = [];
    if (fix && !section(L.find(l => l.trim()) || '')) out.push(fix.ins(0));
    for (let i = 0; i < L.length; i++) {
      const line = L[i];
      if (!line.trim()) { out.push('<div class="sp"></div>'); continue; }
      const sec = section(line);
      if (fix && sec) out.push(fix.ins(i));
      if (sec !== null) { if (sec) out.push(`<div class="sec" dir="auto">${esc(sec)}</div>`); continue; }
      if (/\[[^\]]+\]/.test(line) && line.match(/\[([^\]]+)\]/g).some(b => isChord(b.slice(1, -1).trim()))) {
        if (fix) { out.push(fix.line(i, line, used)); continue; }
        const parts = line.split(/\[([^\]]+)\]/); let h = parts[0] ? `<span class="cp"><b class="ch"></b><span>${esc(parts[0])}</span></span>` : '';
        for (let j = 1; j < parts.length; j += 2) {
          const raw = parts[j].trim(), ok = isChord(raw), c = ok ? tp(raw, n, nm) : parts[j];
          if (ok) used.add(c);
          h += `<span class="cp"><b class="ch${ok ? '' : ' alt'}">${esc(c)}</b><span>${esc(parts[j + 1] || ' ')}</span></span>`;
        }
        out.push(`<div class="ly">${h}</div>`); continue;
      }
      if (chordLine(line)) {
        const nx = L[i + 1];
        if (nx && nx.trim() && section(nx) === null && !chordLine(nx) && !/\[[^\]]+\]/.test(nx)) {
          out.push(`<div class="pairs"><div class="pair"><div class="cl">${chordSpans(line, n, nm, used)}</div><div class="ly">${esc(nx)}</div></div></div>`); i++;
        } else {
          const row = line.includes('|') ? barsHtml(line, n, nm, used) : `<div class="cl" dir="ltr">${chordSpans(line, n, nm, used)}</div>`;
          out.push(fix ? fix.instr(i, row) : row);
        }
        continue;
      }
      out.push(fix && !/\[[^\]]+\]/.test(line) ? fix.line(i, line, used) : `<div class="ly">${esc(line)}</div>`);
    }
    if (fix) out.push(fix.ins(L.length));
    return out.join('');
  }

  /* ---------- chord positions inside a line ---------- */
  function splitLine(line) {
    const chords = []; let text = '', last = 0, m; const re = /\[([^\]]+)\]/g;
    while ((m = re.exec(line))) { text += line.slice(last, m.index); chords.push({ pos: text.length, name: m[1] }); last = re.lastIndex; }
    return { text: text + line.slice(last), chords };
  }
  function joinLine(ln) {
    ln.chords = ln.chords.map((c, i) => ({ c, i })).sort((a, b) => a.c.pos - b.c.pos || a.i - b.i).map(x => x.c);
    let out = '', at = 0;
    for (const c of ln.chords) { c.pos = Math.max(0, Math.min(ln.text.length, c.pos)); out += ln.text.slice(at, c.pos) + '[' + c.name + ']'; at = c.pos; }
    return out + ln.text.slice(at);
  }

  /* ---------- instrumental rows ---------- */
  function barRow(raw) {
    let line = raw.trim().replace(/\s+/g, ' '); if (!line) return '';
    const rp = line.match(/\s*(?:\(?\s*[xX×]\s*(\d+)\s*\)?|(\d+)\s*[xX×])\s*$/);
    let core = rp ? line.slice(0, rp.index).trim() : line; const times = rp ? (rp[1] || rp[2]) : '';
    if (!core.includes('|')) core = core.split(' ').join(' | ');
    if (!/^(\|\|?:?)/.test(core)) core = '| ' + core;
    if (!/(:?\|\|?)$/.test(core)) core += ' |';
    core = core.replace(/\s*(\|\|:|\|:|:\|\||:\||\|\||\|)\s*/g, ' $1 ').trim();
    return core + (times && +times > 1 ? ' x' + times : '');
  }

  /* ---------- ChordPro files ---------- */
  function parseSongbook(text, fallbackTitle) {
    const entries = [];
    let record;
    function begin() { record = { title: '', artist: '', k: '', capo: 0, note: '', lines: [] }; }
    function finish() {
      const t = record.lines.join('\n').trim();
      if (t) entries.push({ ...record, title: record.title || fallbackTitle, t });
      begin();
    }
    begin();
    for (const raw of String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
      const line = raw.match(/^\s*\{(title|t|artist|subtitle|key|capo|new_song|meta:\s*note|note)\s*:?\s*([^}]*)\}\s*$/i);
      if (!line) { record.lines.push(raw); continue; }
      const name = line[1].toLowerCase().replace(/^meta:\s*/, ''), value = line[2].trim();
      if (name === 'new_song') finish();
      else if (name === 'title' || name === 't') {
        if (record.lines.some(s => s.trim())) finish();
        record.title = value;
      } else if (name === 'key') record.k = value;
      else if (name === 'capo') record.capo = Math.min(11, Math.max(0, parseInt(value, 10) || 0));
      else if (name === 'note') record.note = value.slice(0, 160);
      else if (name === 'artist' || !record.artist) record.artist = value;
    }
    finish();
    return entries;
  }
  /* Directive values cannot hold braces or line breaks. */
  const directive = v => String(v ?? '').replace(/[{}]/g, m => m === '{' ? '(' : ')').replace(/[\r\n]+/g, ' ').trim();
  function toChordPro(list) {
    return list.map(({ title, artist, k, capo, note, t }) =>
      `{title: ${directive(title)}}\n{artist: ${directive(artist)}}\n` + (k ? `{key: ${directive(k)}}\n` : '') + (capo ? `{capo: ${+capo || 0}}\n` : '') + (note ? `{meta: note ${directive(note)}}\n` : '') + String(t).trim() + '\n'
    ).join('\n{new_song}\n');
  }

  /* ---------- lyrics: pasted words placed under a chart's chords ---------- */
  /* What kind of part a heading names, in Hebrew or English. */
  function partKind(name) {
    const n = String(name || '').toLowerCase();
    if (/pre[\s-]?chorus|קדם/.test(n)) return 'pre';
    if (/chorus|refrain|hook|פזמון/.test(n)) return 'chorus';
    if (/bridge|middle|גשר|מעבר/.test(n)) return 'bridge';
    if (/intro|פתיחה/.test(n)) return 'intro';
    if (/outro|coda|ending|סיום|סוף/.test(n)) return 'outro';
    if (/solo|instrumental|interlude|סולו|אינסטרומנטלי/.test(n)) return 'solo';
    if (/verse|בית/.test(n)) return 'verse';
    return '';
  }
  const SUNG = new Set(['verse', 'chorus', 'bridge', 'pre', '']);
  /* Bars of a chord row, with "x2" repeats and "%" (same bar again) expanded. */
  function rowBars(line) {
    const rp = line.match(/\s+(?:\(?\s*[xX×]\s*(\d+)\s*\)?|(\d+)\s*[xX×])\s*$/);
    const core = rp ? line.slice(0, rp.index) : line, times = Math.min(16, +(rp ? (rp[1] || rp[2]) : 1) || 1);
    const bars = [];
    const cells = core.includes('|') ? core.split(/\|+/) : core.trim().split(/\s+/);
    for (const cell of cells) {
      const toks = cell.replace(/:/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (toks.length === 1 && toks[0] === '%' && bars.length) { bars.push(bars[bars.length - 1].slice()); continue; }
      const chords = toks.map(t => t.replace(/^\(|\)$/g, '')).filter(isChord);
      if (chords.length) bars.push(chords);
    }
    const out = [];
    for (let i = 0; i < times; i++) out.push(...bars.map(b => b.slice()));
    return out;
  }
  /* A chart split into its parts: heading, kind, bars of chords, and whether it already has words. */
  function chartParts(text) {
    const parts = []; let cur = null;
    const start = (name) => { cur = { name, kind: partKind(name), bars: [], lines: [], words: false }; parts.push(cur); };
    for (const line of String(text || '').replace(/\r/g, '').split('\n')) {
      const sec = section(line);
      if (sec) { start(sec); continue; }
      if (sec === '' || !line.trim()) { if (cur) cur.lines.push(line); continue; }
      if (!cur) start('');
      cur.lines.push(line);
      if (/\[[^\]]+\]/.test(line)) {
        const { text: t, chords } = splitLine(line);
        chords.map(c => c.name.trim()).filter(isChord).forEach(c => cur.bars.push([c]));
        if (t.trim()) cur.words = true;
      } else if (chordLine(line)) cur.bars.push(...rowBars(line));
      else cur.words = true;
    }
    if (parts.length && !parts[0].name && !parts[0].words && parts.length > 1) parts[0].kind = 'intro';
    return parts;
  }
  /* Pasted lyrics split into stanzas. Accepts "# Chorus", "[Chorus]", "[Verse 1: Name]" or
     "פזמון:" headings, and drops the extras lyric sites add around the words. */
  function lyricStanzas(text) {
    const lines = String(text || '').replace(/\r/g, '').replace(/\u200f|\u200e/g, '').split('\n')
      .map(l => l.replace(/\s+$/, ''))
      .filter(l => !/^\s*\d+\s+contributors?\b/i.test(l) && !/^\s*(you might also like|embed|translations?)\s*$/i.test(l) && !/\blyrics\s*$/i.test(l.trim()) || /\[/.test(l))
      .map(l => l.replace(/\d*\s*embed\s*$/i, ''));
    const out = []; let cur = null;
    const flush = () => { if (cur && cur.lines.length) out.push(cur); cur = null; };
    for (const raw of lines) {
      const l = raw.trim();
      const head = l.match(/^#\s*(.+)$/) || l.match(/^\[([^\]]+)\]$/) || l.match(/^\(([^)]+)\)$/) && partKind(l) && l.match(/^\(([^)]+)\)$/) || (l.length < 30 && /:$/.test(l) && partKind(l) ? [l, l.slice(0, -1)] : null);
      if (head) { flush(); cur = { name: head[1].split(':')[0].trim(), lines: [] }; continue; }
      if (!l) { if (cur && cur.lines.length) flush(); continue; }
      if (!cur) cur = { name: '', lines: [] };
      cur.lines.push(l);
    }
    flush();
    return out;
  }
  /* One line of words with chords placed over it: bar j of k starts at word j*W/k,
     and chords sharing a bar split it evenly. Chords with no word left go at the end. */
  function placeLine(words, bars) {
    const W = words.length, at = Array.from({ length: W + 1 }, () => []);
    bars.forEach((bar, j) => {
      const s = Math.floor(j * W / bars.length), e = Math.floor((j + 1) * W / bars.length);
      bar.forEach((c, i) => { const w = W ? s + Math.floor(i * Math.max(1, e - s) / bar.length) : 0; at[Math.min(w, W)].push(c); });
    });
    let out = '';
    for (let i = 0; i < W; i++) {
      const here = at[i];
      out += (i ? ' ' : '') + (here.length > 1 ? here.slice(0, -1).map(c => `[${c}] `).join('') : '') + (here.length ? `[${here[here.length - 1]}]` : '') + words[i];
    }
    if (at[W].length) out += (W ? ' ' : '') + at[W].map(c => `[${c}]`).join(' ');
    return out;
  }
  /* Merges pasted lyrics into a chart. Each stanza goes to the part its heading names
     (or the next sung part), and that part's bars are spread over the stanza's lines.
     Parts the lyrics skip stay as chord rows in their place. Returns the new chart text
     and what was done, for the preview. */
  function mergeLyrics(chartText, lyricsText) {
    const parts = chartParts(chartText), stanzas = lyricStanzas(lyricsText);
    const out = [], report = { stanzas: stanzas.length, matched: 0, noChords: 0, hadWords: parts.some(p => p.words) };
    const emitPart = p => { if (p.name) out.push('# ' + p.name); p.lines.forEach(l => { if (!/\[[^\]]+\]/.test(l) || !p.words) out.push(l); }); out.push(''); };
    let last = -1;
    for (const st of stanzas) {
      const kind = partKind(st.name);
      const sung = parts.map((p, i) => i).filter(i => SUNG.has(parts[i].kind) && parts[i].bars.length);
      let idx = -1;
      if (kind) {
        idx = parts.findIndex((p, i) => i > last && p.kind === kind && p.bars.length);
        if (idx < 0) idx = parts.findIndex(p => p.kind === kind && p.bars.length);
      }
      if (idx < 0) idx = sung.find(i => i > last) ?? -1;
      if (idx < 0 && sung.length) idx = sung[0];
      if (idx > last) { for (let i = last + 1; i < idx; i++) emitPart(parts[i]); last = idx; }
      const part = idx >= 0 ? parts[idx] : null;
      out.push('# ' + (st.name || (part && part.name) || ''));
      if (!part) { report.noChords++; out.push(...st.lines, ''); continue; }
      report.matched++;
      const L = st.lines.length;
      let bars = part.bars;
      if (bars.length < L) { const reps = Math.ceil(L / bars.length); bars = Array.from({ length: reps }, () => part.bars).flat(); bars = bars.slice(0, Math.max(L, part.bars.length * Math.floor(bars.length / part.bars.length))); }
      st.lines.forEach((line, l) => {
        const from = Math.floor(l * bars.length / L), to = Math.floor((l + 1) * bars.length / L);
        out.push(placeLine(line.split(/\s+/).filter(Boolean), bars.slice(from, Math.max(to, from + 1))));
      });
      out.push('');
    }
    for (let i = last + 1; i < parts.length; i++) emitPart(parts[i]);
    const text = out.join('\n').replace(/^# \n/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    return { text, report };
  }

  /* Search key: lower case, no niqqud, one form of geresh/gershayim, no punctuation. */
  function norm(s) {
    return String(s ?? '').toLowerCase().normalize('NFC')
      .replace(/[\u0591-\u05C7]/g, '')
      .replace(/[׳’`´]/g, "'").replace(/[״“”]/g, '"')
      .replace(/['"()?.,!\-–־]/g, '').replace(/\s+/g, ' ').trim();
  }

  const api = { esc, SH, FL, MX, IDX, CRE, isChord, names, tp, detectKey, shape, box, section, chordLine, chordSpans, barsHtml, render, splitLine, joinLine, barRow, parseSongbook, toChordPro, norm, partKind, lyricStanzas, mergeLyrics };
  root.Chords = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
