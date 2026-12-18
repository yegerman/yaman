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
  const isChord = t => CRE.test(t) || /^[A-G][#b]?m?7?\/4-3$/.test(t);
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
    const sus = c.match(/^([A-G][#b]?)(m?7?\/4-3)$/);
    if (sus) return tp(sus[1], n, nm) + sus[2];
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
    const parsed = chords.map(c => { const m = susFix(c).match(CRE); return { r: IDX[m[1] + m[2]], minor: /^m(?!aj)/.test(m[3]) }; });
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
  /* Israeli songbook habits: '+7' and '7+' mean maj7, '+9'/'+11' mean add, 'm2' means minor add2. */
  const quality = q => {
    if (ALIAS[q] != null) return ALIAS[q];
    if (/^(\+7|7\+)$/.test(q)) return 'maj7';
    if (/^m(\+7|7\+)$/.test(q)) return 'm';
    let m = q.match(/^(m?)\+(9|11|2)$/); if (m) return m[1] + 'add' + (m[2] === '2' ? '9' : m[2]);
    m = q.match(/^m(2)$/); if (m) return 'madd9';
    return q;
  };
  /* '7/4-3' style suspensions are written as one chord; read them as 7sus4. */
  const susFix = n => String(n).replace(/^([A-G][#b]?m?)(7?)\/4-3$/, (_, a, b) => a.replace(/m$/, '') + b + 'sus4');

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
    const m = susFix(name).match(CRE); if (!m) return null;
    const r = IDX[m[1] + m[2]];
    const q = quality(m[3]);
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
  /* Guitar tab: a string line such as "B|---3---|". Extraction sometimes moves the
     string name to the end ("| ----- | E"); it is put back in front. */
  const TAB = /^\s*([a-gA-G])?\s*\|([\s\d\-|hpbrx/\\~()]+?)\|?\s*([a-gA-G])?\s*$/;
  const isTab = line => { const m = line.match(TAB); return !!m && (m[2].match(/-/g) || []).length >= 6; };
  function tabLine(line) {
    const m = line.match(TAB), name = m[1] || m[3] || '';
    return name + '|' + m[2].trim().replace(/\|+$/, '') + '|';
  }
  /* The run of tab lines starting at i, cleaned, or null. A lone "|------|" divider is
     not tab: it takes four string lines in a row, or a string name on one of them. */
  function tabRun(L, i) {
    const rows = []; for (let j = i; j < L.length && isTab(L[j]); j++) rows.push(L[j]);
    return rows.length >= 4 || rows.some(r => { const m = r.match(TAB); return m[1] || m[3]; }) ? rows.map(tabLine) : null;
  }
  /* Renders a chart to HTML. fix, when given, supplies the chord-fixing markup:
     {line(i, line, used), ins(i), instr(i, rowHtml)}. */
  function render(text, n, nm, used, fix) {
    const L = String(text).replace(/\r/g, '').split('\n'); const out = [];
    if (fix && !section(L.find(l => l.trim()) || '')) out.push(fix.ins(0));
    for (let i = 0; i < L.length; i++) {
      const line = L[i];
      if (!line.trim()) { out.push('<div class="sp"></div>'); continue; }
      const rows = isTab(line) && tabRun(L, i);
      if (rows) {
        i += rows.length - 1;
        out.push(`<pre class="gtab" dir="ltr" tabindex="0" aria-label="טאב לגיטרה">${esc(rows.join('\n'))}</pre>`); continue;
      }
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
        if (nx && nx.trim() && section(nx) === null && !chordLine(nx) && !tabRun(L, i + 1) && !/\[[^\]]+\]/.test(nx)) {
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

  /* ---------- other instruments, number view, capo advice, song map ---------- */
  /* Chord tones as semitones above the root. */
  const IVL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], dim7: [0, 3, 6, 9],
    aug: [0, 4, 8], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9], '9': [0, 4, 7, 10, 2], m9: [0, 3, 7, 10, 2], add9: [0, 4, 7, 2], '5': [0, 7], m7b5: [0, 3, 6, 10], '7sus4': [0, 5, 7, 10], maj9: [0, 4, 7, 11, 2], '11': [0, 4, 7, 10, 5], '13': [0, 4, 7, 10, 9], add11: [0, 4, 7, 5], madd9: [0, 3, 7, 2] };
  function chordTones(name) {
    const m = susFix(name).match(CRE); if (!m) return null;
    const r = IDX[m[1] + m[2]];
    const q = quality(m[3]);
    let iv = IVL[q];
    if (!iv) { const base = q.replace(/\d+$/, '').replace(/^(maj|add|sus)$/, ''); iv = IVL[base] || IVL[/^m(?!aj)/.test(q) ? 'm' : '']; }
    const bass = m[4] ? IDX[m[4] + m[5]] : r;
    return { root: r, bass, pcs: [...new Set(iv.map(i => (r + i) % 12))], third: iv.find(i => i === 3 || i === 4) };
  }
  /* A playable fingering on any fretted instrument: every string a chord tone, root and third in, small stretch. */
  function voicing(name, tuning) {
    const ct = chordTones(name); if (!ct) return null;
    const n = tuning.length, frets = [];
    let best = null;
    const rec = (i) => {
      if (i === n) {
        const pcs = frets.map((f, k) => (tuning[k] + f) % 12);
        if (!pcs.includes(ct.root)) return;
        if (ct.third != null && !pcs.includes((ct.root + ct.third) % 12)) return;
        const pressed = frets.filter(f => f > 0), span = pressed.length ? Math.max(...pressed) - Math.min(...pressed) : 0;
        if (span > 3) return;
        const cover = new Set(pcs).size, score = cover * 10 - Math.max(0, ...frets) * 3 - pressed.length + (pcs[0] === ct.bass ? 2 : 0);
        if (!best || score > best.score) best = { score, f: frets.slice() };
        return;
      }
      for (let f = 0; f <= 5; f++) { if (ct.pcs.includes((tuning[i] + f) % 12)) { frets[i] = f; rec(i + 1); } }
    };
    rec(0);
    return best ? { f: best.f, barre: 0 } : null;
  }
  const UKE = [67, 60, 64, 69];
  /* A diagram for one instrument: 'guitar', 'left' (left-handed guitar), 'uke' or 'piano'. */
  function boxFor(name, inst) {
    if (!inst || inst === 'guitar') return box(name);
    if (inst === 'piano') return pianoBox(name);
    const sh = inst === 'uke' ? voicing(name, UKE) : shape(name);
    if (!sh) return '';
    const f = inst === 'left' ? sh.f.slice().reverse() : sh.f, n = f.length;
    const pos = f.filter(v => v > 0), mx = Math.max(0, ...pos), mn = pos.length ? Math.min(...pos) : 1, b = mx <= 4 ? 1 : mn;
    const W = 64, gap = (W - 18) / (n - 1), X = i => 9 + i * gap, Y = r => 16 + r * 12;
    let g = '';
    for (let i = 0; i < n; i++) g += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(5)}" stroke-width="1"/>`;
    for (let r = 0; r <= 5; r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(n - 1)}" y2="${Y(r)}" stroke-width="${r === 0 && b === 1 ? 3 : 1}"/>`;
    if (b > 1) g += `<text x="${inst === 'left' ? 0 : X(n - 1) + 4}" y="${Y(0) + 9}">${b}</text>`;
    f.forEach((v, i) => {
      if (v < 0) g += `<text x="${X(i) - 2.6}" y="${Y(0) - 4}">x</text>`;
      else if (v === 0) g += `<text x="${X(i) - 2.6}" y="${Y(0) - 4}">o</text>`;
      else if (v - b < 5) g += `<circle cx="${X(i)}" cy="${Y(v - b) + 6}" r="3.7"/>`;
    });
    return `<button class="dg" data-sound="${esc(name)}" aria-label="${esc(name)}, השמעה">${esc(name)}<svg viewBox="0 0 64 80" aria-hidden="true">${g}</svg></button>`;
  }
  function pianoBox(name) {
    const ct = chordTones(name); if (!ct) return '';
    const on = new Set(), notes = [];
    let p = ct.bass; notes.push(p);
    for (const pc of ct.pcs) { if (pc === ct.bass && notes.length === 1) continue; let q = pc; while (q <= notes[notes.length - 1]) q += 12; notes.push(q); }
    const lo = notes[0] - (notes[0] % 12), seen = notes.map(x => x - lo);
    seen.forEach(x => on.add(x));
    const whites = [0, 2, 4, 5, 7, 9, 11], blacks = [1, 3, 6, 8, 10];
    let g = '';
    for (let o = 0; o < 2; o++) whites.forEach((w, i) => { const x = 2 + (o * 7 + i) * 4.3, hit = on.has(o * 12 + w); g += `<rect x="${x}" y="8" width="4.1" height="34" class="${hit ? 'on' : 'w'}"/>`; });
    for (let o = 0; o < 2; o++) blacks.forEach(bk => { const wi = whites.indexOf(bk - 1), x = 2 + (o * 7 + wi) * 4.3 + 2.9, hit = on.has(o * 12 + bk); g += `<rect x="${x}" y="8" width="2.7" height="21" class="${hit ? 'on' : 'k'}"/>`; });
    return `<button class="dg piano" data-sound="${esc(name)}" aria-label="${esc(name)}, השמעה">${esc(name)}<svg viewBox="0 0 64 48" aria-hidden="true">${g}</svg></button>`;
  }
  /* Roman numerals relative to the key: "Am" in C is vi, "G/B" is V/vii. */
  const ROMAN = ['I', 'bII', 'II', 'bIII', 'III', 'IV', '#IV', 'V', 'bVI', 'VI', 'bVII', 'VII'];
  function toNumeral(chord, key) {
    const m = susFix(chord).match(CRE), k = String(key || '').match(/^([A-G][#b]?)(m?)/);
    if (!m || !k) return chord;
    const t = IDX[k[1]], deg = (IDX[m[1] + m[2]] - t + 12) % 12, minor = /^m(?!aj)/.test(m[3]) || /^(dim|°|ø)/.test(m[3]);
    const RM = k[2] ? ['I', 'bII', 'II', 'III', '#III', 'IV', '#IV', 'V', 'VI', '#VI', 'VII', '#VII'] : ROMAN;
    let r = RM[deg]; if (minor) r = r.toLowerCase();
    const rest = m[3].replace(/^m(?!aj)/, '').replace(/^min/, '');
    let out = r + rest;
    if (m[4]) { const bd = (IDX[m[4] + m[5]] - t + 12) % 12; out += '/' + RM[bd]; }
    return out;
  }
  /* The note a bass player plays: the slash bass, or the root. */
  const bassNote = c => { const m = String(c).match(CRE); return m ? (m[4] ? m[4] + m[5] : m[1] + m[2]) : c; };
  /* Which capo puts the most chords into easy open shapes. */
  function capoAdvice(chords) {
    const list = [...new Set(chords.filter(isChord))];
    if (!list.length) return null;
    const easy = c => { const m = susFix(c).match(CRE); if (!m) return false; let q = m[3]; if (ALIAS[q] != null) q = ALIAS[q]; return !m[4] && (OPEN[SH[IDX[m[1] + m[2]]] + q] || OPEN[FL[IDX[m[1] + m[2]]] + q]); };
    let best = null;
    for (let capo = 0; capo <= 7; capo++) {
      const shapes = list.map(c => tp(c, -capo, SH)), score = shapes.filter(easy).length;
      if (!best || score > best.score) best = { capo, score, shapes };
    }
    const now = list.filter(easy).length;
    return best.capo && best.score > now ? { capo: best.capo, easy: best.score, of: list.length, shapes: best.shapes, now } : null;
  }
  /* The song's form in one line: "פתיחה → בית → פזמון ×2 → גשר". */
  function songMap(text) {
    const names = [];
    for (const line of String(text || '').replace(/\r/g, '').split('\n')) { const sec = section(line); if (sec) names.push(sec.replace(/\s*\d+$/, '')); }
    if (names.length < 2) return '';
    const out = [];
    for (const n of names) { const last = out[out.length - 1]; if (last && last.n === n) last.x++; else out.push({ n, x: 1 }); }
    return out.map(o => o.x > 1 ? `${o.n} ×${o.x}` : o.n).join(' → ');
  }
  /* How hard a chart is: its distinct chords. */
  const chartChords = text => [...new Set([...String(text || '').matchAll(/\[([^\]]+)\]/g)].map(x => x[1].trim()).concat(
    String(text || '').split('\n').filter(l => chordLine(l) && !/\[/.test(l)).flatMap(l => l.split(/[\s|()]+/)).filter(Boolean)).filter(isChord))];

  /* Search key: lower case, no niqqud, one form of geresh/gershayim, no punctuation. */
  function norm(s) {
    return String(s ?? '').toLowerCase().normalize('NFC')
      .replace(/[\u0591-\u05C7]/g, '')
      .replace(/[׳’`´]/g, "'").replace(/[״“”]/g, '"')
      .replace(/['"()?.,!\-–־]/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- placing chords from a recording ---------- */
  /* A chord label from an audio analysis ("A:min7", "C#:maj/3", "N", "Bbm") in this site's spelling, or null. */
  function evName(label) {
    const m = String(label || '').trim().match(/^([A-G][#b]?)(?::?([^/]*))?(?:\/.*)?$/); if (!m) return null;
    let q = (m[2] || '').trim();
    q = q.replace(/^maj$|^major$/i, '').replace(/^min$|^minor$/i, 'm').replace(/^min(?=\d)/i, 'm').replace(/^hdim7?$/i, 'm7b5');
    const n = m[1] + q; return isChord(n) ? n : m[1];
  }
  const minorish = t => t && t.third === 3;
  /* How alike two chords are once the recording is shifted by k semitones: same root and
     same major/minor counts most, same root counts a little. */
  function chordSim(a, b, k) {
    if (!a || !b) return 0;
    if ((a.root + 12) % 12 !== (b.root + k + 120) % 12) return 0;
    return minorish(a) === minorish(b) ? 2 : 1;
  }
  /* Longest-common-subsequence pairing of two lists under a score; returns [i, j] pairs. */
  function pairUp(A, B, score) {
    const n = A.length, m = B.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      const s = score(A[i], B[j]);
      D[i][j] = Math.max(D[i + 1][j], D[i][j + 1], s > 0 ? s + D[i + 1][j + 1] : 0);
    }
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) {
      const s = score(A[i], B[j]);
      if (s > 0 && D[i][j] === s + D[i + 1][j + 1]) { out.push([i, j]); i++; j++; }
      else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++;
    }
    return { pairs: out, score: D[0][0] };
  }
  const isLyricChordLine = l => /\[[^\]]+\]/.test(l) && l.match(/\[([^\]]+)\]/g).some(b => isChord(b.slice(1, -1).trim()));
  /* The chart's sung lines without chords, for an alignment service. */
  function lyricLines(text) {
    return String(text || '').replace(/\r/g, '').split('\n').filter(l => l.trim() && section(l) === null && !chordLine(l))
      .map(l => splitLine(l).text.replace(/\s+/g, ' ').trim()).filter(l => /[\p{L}]/u.test(l));
  }
  /* Moves inline chords to the syllable being sung when each chord starts in a recording.
     events: [{t, name}] chord changes; words: [{t0, t1, w}] sung words in order.
     Only chords that match the recording, on words that match it, move, and never more than a line away. */
  function placeChords(text, events, words) {
    const L = String(text || '').replace(/\r/g, '').split('\n');
    const lines = L.map(l => (isLyricChordLine(l) ? splitLine(l) : null));
    const cw = [], cc = [];
    lines.forEach((ln, li) => {
      if (!ln) return;
      for (const m of ln.text.matchAll(/\S+/g)) { const n = norm(m[0]); if (n) cw.push({ li, start: m.index, end: m.index + m[0].length, n }); }
      ln.chords.forEach((c, ci) => { const t = chordTones(c.name.trim()); if (t) cc.push({ li, ci, pos: c.pos, name: c.name, t }); });
    });
    const aw = (words || []).map(w => ({ ...w, n: norm(w.w) })).filter(w => w.n && isFinite(w.t0));
    const wp = pairUp(cw, aw, (a, b) => (a.n === b.n ? 1 : 0)).pairs;
    wp.forEach(([i, j]) => { cw[i].t0 = aw[j].t0; cw[i].t1 = isFinite(aw[j].t1) ? aw[j].t1 : aw[j].t0 + 0.3; });
    const timed = cw.filter(w => w.t0 != null);
    /* collapse repeats, then find the shift (capo, other key) that fits the chart best */
    const ev = []; for (const e of events || []) { const name = evName(e.name); if (!name || !isFinite(e.t)) continue; if (ev.length && ev[ev.length - 1].name === name) continue; ev.push({ t: e.t, name, tn: chordTones(name) }); }
    let best = { pairs: [], score: 0, k: 0 };
    for (let k = 0; k < 12; k++) { const r = pairUp(cc, ev, (a, b) => chordSim(a.t, b.tn, k)); if (r.score > best.score) best = { ...r, k }; }
    const moves = [];
    for (const [i, j] of best.pairs) {
      const c = cc[i], t = ev[j].t;
      const inside = timed.filter(x => t >= x.t0 - 0.15 && t < x.t1);
      let w = inside[inside.length - 1];
      let pos;
      if (w) {
        const f = (t - w.t0) / Math.max(0.05, w.t1 - w.t0);
        pos = f > 0.4 ? Math.min(w.end - 1, w.start + Math.round(f * (w.end - w.start))) : w.start;
      } else {
        w = timed.find(x => x.t0 > t && x.t0 - t < 1.2); if (!w) continue; pos = w.start;
      }
      if (Math.abs(w.li - c.li) > 1) continue;
      const from = lines[c.li].text, to = lines[w.li].text;
      if (w.li === c.li && pos === c.pos) continue;
      /* a chord already at the start of the right word stays put */
      if (w.li === c.li && c.pos >= w.start && c.pos < w.end && pos === w.start) continue;
      moves.push({ name: c.name, from: { li: c.li, ci: c.ci, pos: c.pos, word: (from.slice(c.pos).match(/\S+/) || [''])[0] }, to: { li: w.li, pos, word: to.slice(w.start, w.end) } });
    }
    const out = lines.map(ln => ln && { text: ln.text, chords: ln.chords.map(c => ({ ...c })) });
    for (const m of moves) out[m.from.li].chords[m.from.ci].del = true;
    for (const m of moves) out[m.to.li].chords.push({ pos: m.to.pos, name: m.name });
    const T = L.map((l, i) => (out[i] ? joinLine({ text: out[i].text, chords: out[i].chords.filter(c => !c.del) }) : l)).join('\n');
    return { text: T, moves, shift: best.k, matched: { chords: best.pairs.length, of: cc.length, words: timed.length, ofWords: cw.length } };
  }

  const api = { esc, SH, FL, MX, IDX, CRE, isChord, names, tp, detectKey, shape, box, section, chordLine, chordSpans, barsHtml, isTab, tabLine, tabRun, render, splitLine, joinLine, barRow, parseSongbook, toChordPro, norm, partKind, lyricStanzas, mergeLyrics, chordTones, voicing, boxFor, toNumeral, bassNote, capoAdvice, songMap, chartChords, evName, lyricLines, placeChords };
  root.Chords = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
