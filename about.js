/* The band page's jam recordings: the band's public Google Drive jam folder (recordings.js),
   grouped into evenings by jams.js. Each recording opens in Drive's own player. */
(function () {
  'use strict';
  const box = document.getElementById('recList'), q = document.getElementById('recQ'), count = document.getElementById('recCount');
  const JR = window.JamRecordings, data = window.JAM_RECORDINGS;
  if (!box || !JR || !data) return;
  const jams = JR.buildJams(JR.fromIndex(data));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).toLowerCase().replace(/[׳'"״]/g, '').replace(/\s+/g, ' ').trim();
  const heDate = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
  const heDay = new Intl.DateTimeFormat('he-IL', { weekday: 'long' });
  const when = j => { const d = j.date; return !d || !d.y ? j.names[0] : !d.d ? String(d.y) : heDate.format(new Date(d.y, d.m - 1, d.d)); };
  const yearOf = j => (j.date && j.date.y) || Math.floor(j.sort / 10000) || 'בלי תאריך';
  const text = jams.map(j => norm([when(j), j.title, ...j.names, ...j.tracks.map(t => t.name)].join(' ')));
  const link = (t, html, cls) => `<a class="${cls}" href="${esc(t.url)}" target="_blank" rel="noopener">${html}</a>`;

  function row(j) {
    const d = j.date, day = d && d.d && d.y ? heDay.format(new Date(d.y, d.m - 1, d.d)) : '';
    const sub = [day, j.title, j.tracks.length > 1 ? `${j.tracks.length} קטעים` : ''].filter(Boolean).join(' · ');
    const parts = j.tracks.length > 1 ? `<div class="rec-parts">${j.tracks.map(t => link(t, `<bdi>${esc(t.name)}</bdi>`, 'rec-part')).join('')}</div>` : '';
    return `<li>${link(j.tracks[0], `<b>${esc(when(j))}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`, 'rec-open')}${parts}</li>`;
  }
  function draw() {
    const term = norm(q.value), shown = jams.filter((j, i) => !term || text[i].includes(term));
    const tracks = shown.reduce((a, j) => a + j.tracks.length, 0);
    count.textContent = (shown.length === 1 ? 'ג׳אם אחד' : `${shown.length} ג׳אמים`) + ' · ' + (tracks === 1 ? 'הקלטה אחת' : `${tracks} הקלטות`);
    if (!shown.length) { box.innerHTML = '<p class="rec-empty">לא נמצא ג׳אם כזה.</p>'; return; }
    const years = new Map();
    for (const j of shown) { const y = yearOf(j); if (!years.has(y)) years.set(y, []); years.get(y).push(j); }
    let first = true, html = '';
    for (const [y, list] of years) {
      html += `<details class="rec-year"${first || term ? ' open' : ''}><summary>${esc(y)} <small>${list.length === 1 ? 'ג׳אם אחד' : list.length + ' ג׳אמים'}</small></summary><ul>${list.map(row).join('')}</ul></details>`;
      first = false;
    }
    box.innerHTML = html;
  }
  q.addEventListener('input', draw);
  const folder = /^[A-Za-z0-9_-]{10,80}$/.test(data.folder || '') ? data.folder : '';
  const drive = document.getElementById('recDrive');
  if (folder && drive) { drive.href = `https://drive.google.com/drive/folders/${folder}`; drive.hidden = false; }
  document.getElementById('recordings').hidden = !jams.length;
  draw();
  /* The jam room's "הקלטות" link lands here; the section was hidden when the page loaded. */
  if (location.hash === '#recordings' && jams.length) {
    const go = () => document.getElementById('recordings').scrollIntoView();
    go(); window.addEventListener('load', () => requestAnimationFrame(go), { once: true });
  }
})();
