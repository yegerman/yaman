/* The jam room app: library, setlist, song sheet, chord fixing, source pages and recordings.
   Chord logic lives in chords.js, the catalog in songs.js and the band charts in charts.js. */
(function () {
'use strict';
const C = window.Chords, Setlist = window.Setlist;
const { esc, isChord, names, tp, box, section, chordLine, splitLine, joinLine, barRow, parseSongbook, toChordPro, norm, detectKey } = C;

/* Chord skeletons only: no lyrics. Lyrics are added by the band in the editor. */
const PRACTICE = {id:'jam-intro', title:'לפני הספירה', artist:'תרגיל פתיחה לג׳אם', lang:'he', plays:1};
const PRACTICE_CHART = {k:'Am', t:`# בית
[Am]הכבל על הרצפה, [C]המגבר פתוח
[G]מישהו מכוון [Dm]מיתר אחרון
[Am]את נותנת מבט, [C]אני לוקח אוויר
[G]ארבע נקישות [Am]ומוצאים את הטון
# פזמון
[F]עוד סיבוב אחד, [C]תן לבס לענות
[Dm]עוד סיבוב אחד, [Am]והחדר מתחיל לנוע`};

/* charts.js carries the band's own charts; a personal edit in this browser still wins. */
const BAND = window.BAND_CHARTS || {};
const SEED = BAND.charts || {};

const $ = s => document.querySelector(s);
const LS = {
  get(key, fallback){
    try {
      const value = localStorage.getItem('jb-'+key);
      return value ? JSON.parse(value) : fallback;
    } catch { return fallback; }
  },
  set(key, value){
    try {
      localStorage.setItem('jb-'+key, JSON.stringify(value));
      return true;
    } catch {
      toast('השמירה נכשלה. בדקו את שטח האחסון בדפדפן.');
      return false;
    }
  }
};
const base = (window.SONGS || []).map(s => ({...s}));
const baseIdSet = new Set(base.map(s => s.id));
base.push(...(BAND.songs || []).filter(s => !baseIdSet.has(s.id)));
const baseIds = new Set(base.map(s => s.id));

let added = LS.get('songs', []);
let localCharts = LS.get('charts', {});
let jam = LS.get('jam', []);
/* Songs played from the setlist, one entry per evening, so the next plan does not repeat them. */
let jamHist = LS.get('hist', []);
let trMap = LS.get('tr', {});
/* Per-song scrolling: a saved speed, or the song's length so the page ends with the song. */
/* Speed levels 1-12. Levels 1-2 are slower than anything before; older saved levels (1-10) move up by two. */
/* Scroll speed per song, 1..12. 6 (the default) carries the whole song past in about the
   length of a song; each step is about 15% faster or slower. The old fixed-pixel speeds
   ('spd'/'spd2') started every song far too fast, so they are not carried over. */
let spdMap = LS.get('spd3', {});
const SPD_DEFAULT = 6, SPD_MAX = 12;
const speedFactor = v => Math.pow(1.15, v - SPD_DEFAULT);
let durMap = LS.get('dur', {});
/* How often each song was opened here, and when: drives "most played" and "recent" sorting. */
let opens = LS.get('opens', {});
const fmtDur = sec => sec ? `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}` : '';
function parseDur(v){
  const m = String(v).trim().match(/^(\d{1,2})(?:[:.](\d{1,2}))?$/); if(!m) return 0;
  const sec = m[2]===undefined ? +m[1]*60 : +m[1]*60 + +m[2];
  return (m[2]===undefined || +m[2]<60) && sec>=20 && sec<=1800 ? sec : 0;
}
const narrow = matchMedia('(max-width:820px)');
const wide = matchMedia('(min-width:1500px)');
/* Tablets and phones get the one-row song bar, with the rest under "עוד". */
const compactQ = matchMedia('(max-width:1180px)');
let st = {tab:'lib', q:'', f:'all', sort:LS.get('sort','ready'), cur:null, fs:LS.get('fs2', matchMedia('(max-width:700px)').matches ? 22 : 30), stage:false,
  two:LS.get('two', null), diag:true, scrolling:false, dark:LS.get('dark', false), pedal:LS.get('pedal','page'), auto:LS.get('auto', false),
  theme:LS.get('theme', LS.get('dark', false) ? 'dark' : 'light'), readable:LS.get('readable', false), show:LS.get('show','all'), names:LS.get('names','names'), inst:LS.get('inst','guitar'), practice:false,
  view:LS.get('view','source'), doc:0, page:0, zoom:1};
const twoOn = () => st.two == null ? (wide.matches || (st.stage && !narrow.matches)) : st.two;

/* Songs and page images from a local source package (IndexedDB, see sources.js). */
let pkgSongs = [];
let srcIds = new Set();
const SP = window.SourcePages;

const all = () => [base.find(s=>s.id==='x1'), ...added, ...pkgSongs.filter(s=>!baseIds.has(s.id)), ...base.filter(s=>s.id!=='x1')].filter(Boolean);
const byId = id => id === PRACTICE.id ? PRACTICE : all().find(s => s.id === id);
/* Band data from the server (shared charts, requests, jam log, next jam). Empty without the Node server. */
let band = {charts:{}, requests:[], log:{}, event:null, rsvp:[]}, bandOn = false;
const newest = (a, b) => a && b ? ((a.at || 0) >= (b.at || 0) ? a : b) : (a || b);
const chartOf = id => newest(localCharts[id], band.charts[id]) || (id === PRACTICE.id ? PRACTICE_CHART : SEED[id]) || null;
/* A song's own settings kept on this device: tempo, singer keys, a capo to play with. */
let bpmMap = LS.get('bpm', {}), singerMap = LS.get('singers', {}), capoMap = LS.get('capo', {}), localLog = LS.get('log', {});
const hasChart = id => { const c = chartOf(id); return !!(c && c.t && c.t.trim()); };
/* A chart's key: the written one, or one guessed from its chords. */
const keyOf = c => c ? (c.k || detectKey(c.t)) : '';
/* Visible symbol, spoken label: keeps the accessible name in step with what is shown. */
/* Interface words in the chosen language (i18n.js); Hebrew when it is missing. */
const T = s => (window.I18N ? window.I18N.tr(s) : s);
const isRtl = () => document.documentElement.dir !== 'ltr';
const ico = (sym, label) => `<span aria-hidden="true">${sym}</span><span class="vh">${label}</span>`;

/* ---------- chord fixing: move, rename, add and delete chords on the sheet ---------- */
let fixSel = null, fixUndo = [], chPending = null, fixDrag = null, fixDragged = false;
function fixLine(li, line, used){
  const {text, chords} = splitLine(line); let h = '';
  const first = chords.length ? chords[0].pos : text.length;
  if(first > 0 || !chords.length) h += `<span class="cp"><b class="ch"></b><span class="tx" data-off="0">${esc(text.slice(0, first))}</span></span>`;
  chords.forEach((c,j)=>{
    const end = j+1 < chords.length ? chords[j+1].pos : text.length, seg = text.slice(c.pos, end);
    if(isChord(c.name.trim())) used.add(c.name.trim());
    h += `<span class="cp"><b class="ch${fixSel && fixSel.li===li && fixSel.ci===j ? ' sel' : ''}" data-ci="${j}">${esc(c.name)}</b><span class="tx" data-off="${c.pos}"${seg?'':' data-e="1"'}>${esc(seg || ' ')}</span></span>`;
  });
  return `<div class="ly fixln" data-li="${li}">${h}</div>`;
}
const insBtn = i => `<button type="button" class="insbtn" data-ins="${i}">+ קטע אינסטרומנטלי</button>`;
const FIX = {line: fixLine, ins: insBtn, instr: (i, row) => `<div class="instr" data-instr="${i}" role="button" tabindex="0" title="עריכת הקטע">${row}</div>`};
function fixApply(li, fn){
  let ln, keep;
  if(!fixText(L=>{ if(L[li] == null) return false; ln = splitLine(L[li]); keep = fn(ln); L[li] = joinLine(ln); })) return;
  fixSel = keep ? {li, ci: ln.chords.indexOf(keep)} : null;
  drawSheet(true);
}
/* Applies fn to the chart's lines and saves the result as the personal chart, with undo. */
function fixText(fn){
  const id = st.cur, c = chartOf(id); if(!c) return false;
  const before = c.t.replace(/\r/g,''), L = before.split('\n');
  if(fn(L) === false) return false;
  const t = L.join('\n').replace(/\n{3,}/g, '\n\n');
  if(t !== before){
    const next = {...localCharts, [id]:{...c, t, k:c.k||'', capo:c.capo||0, at:Date.now(), by:null}};
    if(!LS.set('charts', next)) return false;
    fixUndo.push({id, prev: localCharts[id] || null}); if(fixUndo.length > 200) fixUndo.shift();
    localCharts = next; pushShared(id);
  }
  return true;
}
/* Undo works per song: it only steps back changes made to the song on screen. */
const undoCount = id => fixUndo.filter(u => u.id === id).length;
function fixUndoLast(){
  let i = fixUndo.length - 1; while(i >= 0 && fixUndo[i].id !== st.cur) i--;
  if(i < 0) return toast('אין מה לבטל בשיר הזה');
  const [u] = fixUndo.splice(i, 1);
  const next = {...localCharts}; if(u.prev) next[u.id] = u.prev; else delete next[u.id];
  if(!LS.set('charts', next)) return;
  localCharts = next; fixSel = null; if(u.prev) pushShared(u.id); else dropShared(u.id);
  drawSheet(true);
}
const fixMove = d => fixSel && fixApply(fixSel.li, ln=>{ const c = ln.chords[fixSel.ci]; if(c) c.pos += d; return c; });
/* Moves a chord to a spot, on its own line or on another one. */
function fixMoveTo(sel, pos, li = sel.li){
  if(li === sel.li) return fixApply(sel.li, ln=>{ const c = ln.chords[sel.ci]; if(c) c.pos = pos; return c; });
  let moved = null;
  if(!fixText(L=>{
    if(L[sel.li] == null || L[li] == null) return false;
    const from = splitLine(L[sel.li]), c = from.chords.splice(sel.ci, 1)[0]; if(!c) return false;
    const to = splitLine(L[li]); moved = {pos, name:c.name}; to.chords.push(moved);
    L[sel.li] = joinLine(from); L[li] = joinLine(to);
  })) return;
  fixSel = {li, ci: splitLine(chartOf(st.cur).t.replace(/\r/g,'').split('\n')[li]).chords.findIndex(x=>x.pos === moved.pos && x.name === moved.name)};
  drawSheet(true);
}
/* A long press on a chord while playing opens chord fixing with that chord picked. */
function fixFromPlay(ch){
  const all = [...document.querySelectorAll('#sheet .txt .ly .ch')].filter(b=>b.textContent.trim());
  const n = all.indexOf(ch); if(n < 0) return;
  stopScroll(); st.fix = true; fixSel = null; drawSheet(true);
  const fx = [...document.querySelectorAll('#sheet .fixln .ch[data-ci]')][n]; if(!fx) return;
  fixSel = {li:+fx.closest('.fixln').dataset.li, ci:+fx.dataset.ci}; drawSheet(true);
  document.querySelector('#sheet .ch.sel')?.scrollIntoView({block:'center'});
  toast(T('גע במקום הנכון, גם בשורה אחרת'), {label:T('סיום'), fn(){ st.fix = false; fixSel = null; drawSheet(true); }}, 6000);
}
const fixDelete = () => fixSel && fixApply(fixSel.li, ln=>{ ln.chords.splice(fixSel.ci, 1); return null; });
function fixRename(){
  if(!fixSel) return; const sel = fixSel, c = chartOf(st.cur);
  const cur = splitLine(c.t.replace(/\r/g,'').split('\n')[sel.li] || '').chords[sel.ci]; if(!cur) return;
  askChord('שינוי אקורד', cur.name, name=>fixApply(sel.li, ln=>{ const x = ln.chords[sel.ci]; if(x) x.name = name; return x; }));
}
/* Mirrors every chord on the line, for lines whose chords were read in the wrong direction. */
function fixFlip(){
  if(!fixSel) return;
  fixApply(fixSel.li, ln=>{
    ln.chords.reverse();
    for(const c of ln.chords){ let p = Math.max(0, ln.text.length - c.pos); while(p > 0 && !/\s/.test(ln.text[p-1])) p--; c.pos = p; }
    return null;
  });
}
function askChord(title, value, cb){
  chPending = cb; $('#chTitle').textContent = title; $('#chName').value = value;
  const c = chartOf(st.cur), found = (c && c.t.match(/\[([^\]]+)\]/g)) || [];
  const quick = [...new Set(found.map(x=>x.slice(1,-1).trim()).filter(isChord))].slice(0, 16);
  $('#chQuick').innerHTML = quick.map(n=>`<button type="button" class="chip" data-q="${esc(n)}" dir="ltr">${esc(n)}</button>`).join('');
  $('#chDlg').showModal(); $('#chName').select();
}
function submitChord(){
  let v = $('#chName').value.trim().replace(/[[\]]/g,''); if(v) v = v[0].toUpperCase() + v.slice(1);
  if(!isChord(v)) return toast('זה לא נראה כמו אקורד. למשל Am, G7 או F#m');
  const cb = chPending; chPending = null; $('#chDlg').close(); if(cb) cb(v);
}
function caretOffset(x, y){
  let node, off = 0;
  if(document.caretPositionFromPoint){ const p = document.caretPositionFromPoint(x, y); if(p){ node = p.offsetNode; off = p.offset; } }
  else if(document.caretRangeFromPoint){ const r = document.caretRangeFromPoint(x, y); if(r){ node = r.startContainer; off = r.startOffset; } }
  const el = node && (node.nodeType === 3 ? node.parentElement : node), tx = el && el.closest && el.closest('.fixln .tx');
  if(!tx) return null;
  return {li: +tx.closest('.fixln').dataset.li, pos: +tx.dataset.off + (node.nodeType === 3 && !tx.dataset.e ? off : 0)};
}
function exportFixes(){
  const ids = Object.keys(localCharts).filter(id=>byId(id) && localCharts[id].t && localCharts[id].t.trim());
  if(!ids.length) return toast('אין עדיין תיקונים לייצא');
  const txt = toChordPro(ids.map(id=>{ const s = byId(id), c = localCharts[id]; return {title:s.title, artist:s.artist, k:c.k, capo:c.capo, note:c.note, t:c.t}; }));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type:'text/plain'})); a.download = 'chord-fixes.cho';
  document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  toast(`יוצאו ${ids.length} דפים מתוקנים לקובץ chord-fixes.cho`);
}
/* ---------- instrumental parts: a named section with rows of chords in bars ---------- */
let instrAt = null;
const isRow = l => l != null && l.trim() && section(l) === null && chordLine(l) && !/\[[^\]]+\]/.test(l);
function instrBlock(L, li){
  let start = li; while(start > 0 && isRow(L[start-1])) start--;
  let end = li; while(isRow(L[end+1])) end++;
  const head = start > 0 ? section(L[start-1]) : null;
  return {from: head ? start - 1 : start, to: end, name: head || '', rows: L.slice(start, end + 1)};
}
function openInstr(at){
  const L = (chartOf(st.cur)?.t || '').replace(/\r/g,'').split('\n');
  const b = at.edit != null ? instrBlock(L, at.edit) : null;
  instrAt = b ? {...at, from:b.from, to:b.to} : at;
  $('#inTitle').textContent = b ? 'עריכת קטע אינסטרומנטלי' : 'קטע אינסטרומנטלי חדש';
  $('#inName').value = b ? b.name : 'סולו';
  $('#inBars').value = b ? b.rows.map(r=>r.trim()).join('\n') : '';
  $('#inDel').hidden = !b;
  $('#inDlg').showModal(); (b ? $('#inBars') : $('#inName')).focus();
}
function saveInstr(e){
  e.preventDefault();
  const name = $('#inName').value.trim().replace(/[[\]{}#]/g, '').slice(0, 40) || 'סולו';
  const rows = $('#inBars').value.split('\n').map(barRow).filter(Boolean);
  if(!rows.length) return toast('כתבו לפחות שורה אחת של אקורדים');
  const bad = rows.find(r=>!chordLine(r)); if(bad) return toast('לא כל מה שנכתב הוא אקורד: ' + bad);
  const at = instrAt, block = ['# ' + name, ...rows];
  fixText(L=>{
    if(at.edit != null) L.splice(at.from, at.to - at.from + 1, ...block);
    else { const i = Math.min(at.ins, L.length); L.splice(i, 0, ...(i > 0 && L[i-1].trim() ? [''] : []), ...block, ...(i < L.length && L[i].trim() ? [''] : [])); }
  });
  instrAt = null; fixSel = null; $('#inDlg').close(); drawSheet(true);
}
function deleteInstr(){
  const at = instrAt; if(!at || at.edit == null) return;
  fixText(L=>{ L.splice(at.from, at.to - at.from + 1); });
  instrAt = null; $('#inDlg').close(); drawSheet(true);
}
function fixBar(){
  const off = fixSel ? '' : 'disabled';
  return `<div class="fixbar" role="toolbar" aria-label="תיקון אקורדים">
    <p class="hint">${fixSel ? 'גררו את האקורד, הזיזו בחצים, או לחצו על מקום בשורה כדי להעביר אותו לשם.' : 'לחצו על אקורד כדי לבחור אותו, או על מקום במילים כדי להוסיף אקורד. לחיצה על שורת תיבות עורכת אותה. האקורדים מוצגים בסולם המקורי.'}</p>
    <div class="grp"><button id="fxR" ${off}>${ico('→','הזזה ימינה')}</button><button id="fxL" ${off}>${ico('←','הזזה שמאלה')}</button></div>
    <button class="btn" id="fxName" ${off}>שינוי אקורד</button><button class="btn" id="fxDel" ${off}>מחיקה</button><button class="btn" id="fxFlip" ${off}>היפוך השורה</button>
    <button class="btn" id="fxUndo" ${undoCount(st.cur) ? '' : 'disabled'}>ביטול פעולה</button><button class="btn" id="alOpen">תיקון לפי הקלטה</button><button class="btn" id="fxExport">ייצוא תיקונים</button><button class="btn red" id="fxDone">סיום</button></div>`;
}

/* ---------- list ---------- */
const FILTERS = [['all','הכול'],['he','ישראלי'],['en','לועזי'],['ready','עם דף נגינה'],['easy','קלים'],['src','עם דף מקור'],['hot','הכי מנוגנים']];
const SORTS = [['ready','דפי נגינה קודם'],['az','לפי שם'],['artist','לפי אמן'],['key','לפי סולם'],['recent','נפתחו לאחרונה'],['stale','לא נוגנו מזמן']];
const chordsOf = id => { const c = chartOf(id); return c && c.t ? C.chartChords(c.t) : []; };
const lastPlayed = id => { let d = ''; for(const [day, ids] of Object.entries({...band.log, ...localLog})) if(ids.includes(id) && day > d) d = day; return d; };
const collator = new Intl.Collator(['he','en'], {sensitivity:'base', numeric:true});
const isHot = s => s.plays >= 2 || (opens[s.id]?.n || 0) >= 3;
function visible(){
  const q = norm(st.q);
  const v = all().filter(s=>{
    if(st.f==='he'&&s.lang!=='he') return false;
    if(st.f==='en'&&s.lang!=='en') return false;
    if(st.f==='ready'&&!hasChart(s.id)) return false;
    if(st.f==='src'&&!srcIds.has(s.id)) return false;
    if(st.f==='hot'&&!isHot(s)) return false;
    if(st.f==='easy'){ const ch = chordsOf(s.id); if(!ch.length || ch.length > 4) return false; }
    if(!q) return true;
    if(norm(s.title+' '+s.artist).includes(q)) return true;
    /* A chord ("Am") finds songs that use it; "סולם G" / "key G" finds songs in that key. */
    const raw = st.q.trim(), km = raw.match(/^(?:סולם|key|тональность)\s+(\S+)$/i);
    if(km) return keyOf(chartOf(s.id)) === km[1];
    if(isChord(raw)) return chordsOf(s.id).includes(raw);
    return false;
  });
  const by = {
    ready: (a,b)=>hasChart(b.id)-hasChart(a.id),
    az: (a,b)=>collator.compare(a.title,b.title),
    artist: (a,b)=>collator.compare(a.artist||'',b.artist||'') || collator.compare(a.title,b.title),
    recent: (a,b)=>(opens[b.id]?.at||0)-(opens[a.id]?.at||0) || hasChart(b.id)-hasChart(a.id),
    key: (a,b)=>collator.compare(keyOf(chartOf(a.id))||'~', keyOf(chartOf(b.id))||'~') || collator.compare(a.title,b.title),
    stale: (a,b)=>hasChart(b.id)-hasChart(a.id) || lastPlayed(a.id).localeCompare(lastPlayed(b.id)) || collator.compare(a.title,b.title),
  }[st.sort] || (()=>0);
  return v.sort(by);
}
/* one stroke icon set, 1em, drawn in the text colour */
const ICON = Object.fromEntries(Object.entries({
  up:'<path d="M6 15l6-6 6 6"/>', down:'<path d="M6 9l6 6 6-6"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', shrink:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
}).map(([k,d])=>[k,`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`]));
/* i: the row's place in the setlist (for moving it); num: the song's number when breaks sit between songs. */
function rowHtml(s, i, num){
  const c = chartOf(s.id), inJam = jam.includes(s.id), lang = s.lang==='en' ? ' lang="en"' : '';
  const k = (c && c.t && c.t.trim() ? `<span class="bad k">${esc(c.k||'אקורדים')}</span>` : '')
    + (srcIds.has(s.id) ? ' <span class="bad src">מקור</span>' : '');
  const lead = i!=null ? `<span class="jnum">${(num ?? i)+1}</span>` : '';
  const tail = i!=null
    ? `<button class="mv" data-up="${i}" aria-label="${esc(s.title)} למעלה" ${i?'':'disabled'}>${ICON.up}</button><button class="mv" data-down="${i}" aria-label="${esc(s.title)} למטה" ${i<jam.length-1?'':'disabled'}>${ICON.down}</button><button class="add in" data-rm="${esc(s.id)}" aria-label="להוריד את ${esc(s.title)} מהסטליסט">${ICON.x}</button>`
    : `<button class="add ${inJam?'in':''}" data-jam="${esc(s.id)}" aria-label="${inJam?'בסטליסט':'להוסיף לסטליסט'}" title="${inJam?'כבר בסטליסט':'להוסיף לסטליסט של הערב'}">${inJam?ICON.check:ICON.plus}</button>`;
  return `<li class="row ${i!=null?'tape':''} ${st.cur===s.id?'cur':''}">${lead}<button class="open" data-open="${esc(s.id)}"><b><bdi${lang}>${esc(s.title)}</bdi> ${k}</b><span${lang}>${i!=null ? energyMark(s.id) : ''}${esc(s.artist)}</span></button>${tail}</li>`;
}
function energyMark(id){
  const e = Setlist.energyOf(id);
  return `<i class="en" data-e="${e}" role="img" aria-label="${ENERGY_NAME[e]}" title="${ENERGY_NAME[e]}"><i></i><i></i><i></i></i>`;
}
function drawTabs(){
  for(const [id, tab] of [['tLib','lib'],['tJam','jam'],['tRec','rec']]){
    const b = $('#'+id), on = st.tab===tab;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
  }
  $('#panel').setAttribute('aria-labelledby', {lib:'tLib', jam:'tJam', rec:'tRec'}[st.tab]);
}
function drawList(){
  drawTabs();
  const nSongs = jam.filter(id => id !== BREAK).length;
  $('#jc').textContent = nSongs ? String(nSongs) : '';
  $('#findBox').hidden = st.tab==='jam' || (st.tab==='rec' && !rec.jams.length);
  $('#chips').hidden = $('#sortBox').hidden = st.tab!=='lib';
  $('.metalinks').hidden = st.tab==='rec';
  const qv = st.tab==='rec' ? rec.q : st.q;
  if($('#q').value !== qv) $('#q').value = qv;
  $('#q').placeholder = st.tab==='rec' ? 'חיפוש לפי תאריך או שם…' : 'חיפוש שיר או אמן…';
  $('#q').setAttribute('aria-label', st.tab==='rec' ? 'חיפוש הקלטה' : 'חיפוש שיר או אמן');
  document.querySelector('.meta').hidden = st.tab==='jam';
  if(st.tab==='rec') return drawRec();
  if(st.tab==='lib'){
    if(st.f==='src' && !srcIds.size) st.f='all';
    $('#chips').innerHTML = FILTERS.filter(([k])=>k!=='src'||srcIds.size).map(([k,l])=>`<button class="chip ${st.f===k?'on':''}" data-f="${k}" aria-pressed="${st.f===k}">${l}</button>`).join('');
    $('#sort').value = st.sort;
    const v = visible(), withSrc = v.filter(s=>srcIds.has(s.id)).length;
    $('#count').textContent = `${v.length} שירים · ${v.filter(s=>hasChart(s.id)).length} עם דף נגינה` + (withSrc ? ` · ${withSrc} עם דף מקור` : '');
    $('#list').innerHTML = v.length ? v.map(s=>rowHtml(s)).join('') : `<li class="empty">לא נמצא. אפשר להוסיף אותו עם "שיר חדש" למעלה.</li>`;
  } else {
    jam = jam.filter(id => id === BREAK || byId(id));
    const js = jam.filter(id => id !== BREAK).map(byId);
    $('#count').textContent = '';
    $('#list').innerHTML = jamTools(js) + (js.length ? jamRows(js) : `<li class="empty">הסטליסט ריק. "ג׳אם של 3 שעות" בונה ערב שלם, או מוסיפים שירים עם + ברשימה ובדף השיר.</li>`)
      + requestsHtml() + logHtml();
  }
}

/* ---------- sheet ---------- */
const enc = encodeURIComponent;
function drawSheet(keepScroll){
  const s = byId(st.cur), el = $('#sheet');
  if(!s){
    el.innerHTML = `<div class="welcome"><h1>בוחרים שיר ומתחילים לנגן</h1><p class="by">${all().length} שירים מהפלייליסט. חיפוש מימין, או "שיר בהפתעה" למעלה.</p></div>`;
    return;
  }
  const c = chartOf(s.id), n0 = trMap[s.id]||0, uc = capoMap[s.id]||0, n = n0 - uc, k0 = keyOf(c), nm = names(k0, n), used = new Set();
  const body = c && c.t && c.t.trim() ? (st.fix ? C.render(c.t, 0, names(k0, 0), used, FIX) : C.render(c.t, n, nm, used)) : '';
  const capoAll = (c?.capo||0) + uc, map = c && c.t ? C.songMap(c.t) : '', advice = c && c.t && !st.fix ? C.capoAdvice([...used]) : null;
  const key = k0 ? tp(k0, n0, names(k0, n0)) : '', guessed = c && !c.k && k0;
  const ji = jam.indexOf(s.id);
  const q = enc(s.title.replace(/\(.*?\)/g,'') + ' ' + (s.artist.includes('להשלים')?'':s.artist.split('/')[0]));
  const links = s.id===PRACTICE.id ? '' : `<div class="links">
    <a href="https://www.tab4u.com/resultsSimple?tab=songs&q=${enc(s.title.replace(/\(.*?\)/g,'').trim())}" target="_blank" rel="noopener">Tab4U</a>
    <a href="https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}" target="_blank" rel="noopener">Ultimate Guitar</a>
    <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">YouTube</a>
    <a href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener">Spotify</a></div>`;
  const src = band.charts[s.id] && chartOf(s.id) === band.charts[s.id] ? 'band' : localCharts[s.id] ? 'local' : SEED[s.id] ? 'seed' : '';
  const hasSrc = srcIds.has(s.id), view = viewFor(s.id);
  const credit = view==='source' ? 'מילים ואקורדים מדף המקור' : src==='band' ? 'הגרסה המשותפת של הלהקה' : src==='local' ? (bandOn ? 'גרסה אישית' : 'גרסה אישית') : s.id===PRACTICE.id ? 'מילים וליווי מקוריים לתרגול' : s.id==='x1' && body ? 'ליווי מוצע לג׳אם' : s.id==='e91' && body ? 'האקורדים של לירון' : src==='seed' ? 'דף הנגינה של הלהקה' : body ? 'שלד אקורדים' : hasSrc ? 'דף מקור בלבד' : 'טרם נוסף דף נגינה';
  const seg = hasSrc ? `<div class="grp seg" role="group" aria-label="מה להציג">${[['chart','דף אקורדים'],['source','דף מקור'],['both','זה לצד זה']]
    .map(([v,l])=>`<button data-view="${v}" class="${v==='both'?'wideonly':''}" aria-pressed="${view===v}">${l}</button>`).join('')}</div>` : '';
  const diagrams = [...used].map(x => C.boxFor(x, st.inst)).join('');
  const showSettings = keepScroll && el.querySelector('.settings')?.open;
  const compact = compactQ.matches, lang = s.lang==='en' ? 'en' : 'he';
  const fsGrp = `<div class="grp" ${view==='source'?'hidden':''}><button id="fsD">${ico('א−','הקטנת הכתב')}</button><button id="fsU">${ico('א+','הגדלת הכתב')}</button></div>`;
  const fixBtn = body && view!=='source' ? `<button id="fixT" class="btn ${st.fix?'on':''}" aria-pressed="${!!st.fix}">תיקון אקורדים</button>` : '';
  const editBtn = `<button id="edit" class="btn">${body?'עריכה':'הוספת מילים ואקורדים'}</button>` + (view!=='source' ? `<button id="lyricsT" class="btn">הוספת מילים</button>` : '');
  const two = twoOn();
  el.innerHTML = `
    <div class="head">
      <button class="back" id="back">ספריית שירים</button>
      <div class="songline"><div class="ttl"><h1 dir="auto" lang="${lang}">${esc(s.title)}</h1><div class="by" lang="${lang}">${esc(s.artist)}</div><div class="songinfo"><span class="chartkind">${credit}</span>${key && view!=='source'?`<span>${hasSrc?'סולם דף האקורדים':'סולם'} <b dir="ltr">${esc(key)}</b>${guessed&&!n?' <small>(משוער)</small>':''}</span>`:''}${capoAll && view!=='source'?`<span>קאפו ${capoAll}</span>`:''}${bpmOf(s.id)?`<span>${bpmOf(s.id)} BPM</span>`:''}${c?.note?`<span class="songnote">${esc(c.note)}</span>`:''}${c?.roles?`<span class="songnote">${esc(c.roles)}</span>`:''}${map && view!=='source' ? `<span class="songmap" dir="auto">${esc(map)}</span>` : ''}</div></div>
      <button id="jamT" class="btn setbtn">${ji>=0?ICON.check+' בסטליסט':ICON.plus+' לסטליסט'}</button></div>${(()=>{ const nx = ji>=0 ? jam.slice(ji+1).find(x => x !== BREAK) : null; return nx && byId(nx) ? `<button class="next" data-open="${esc(nx)}"><span>הבא</span><b dir="auto">${esc(byId(nx).title)}</b></button>` : ''; })()}
    </div>
    <div class="bar"><div class="ctl">${seg}
      <div class="grp" ${view==='source'?'hidden':''}><button id="trD">${ico('−','חצי טון למטה')}</button><span class="v" id="trV">${n?'סולם '+esc(key||n):'סולם מקורי'}</span><button id="trU">${ico('+','חצי טון למעלה')}</button></div>
      <button id="scr" class="btn scrollbtn" aria-pressed="${st.scrolling}">${st.scrolling?'עצירה':'גלילה'}</button>
      <div class="grp spdgrp"><button id="spD" ${durMap[s.id]?'disabled':''}>${ico('−','גלילה איטית יותר')}</button><span class="v" id="spV">${speedLabel(s.id)}</span><button id="spU" ${durMap[s.id]?'disabled':''}>${ico('+','גלילה מהירה יותר')}</button></div>
      ${compact ? '' : fsGrp}
      ${st.stage ? `<button id="pickT" class="btn" aria-haspopup="true" aria-expanded="${document.body.classList.contains('picking')}" aria-controls="side">שירים</button>` : ''}
      <button id="stageT" class="btn stagebtn ${st.stage?'on':''}" aria-pressed="${st.stage}">${st.stage?ICON.shrink+'יציאה ממסך מלא':ICON.expand+'מסך מלא'}</button>
      <details class="settings" ${showSettings?'open':''}><summary>עוד</summary><div class="settingsbox">
      <div class="full row2">${compact ? fsGrp : ''}<button id="countT" class="btn" ${bpmOf(s.id)?'':'disabled'} title="${bpmOf(s.id)?'':'קובעים קצב (BPM) בתפריט'}">ספירה</button><button id="metroT" class="btn ${metro.on?'on':''}" aria-pressed="${metro.on}" ${bpmOf(s.id)?'':'disabled'}><span class="beat" aria-hidden="true"></span>מטרונום</button><button id="filmT" class="btn">סרט</button>${fixBtn}${editBtn}</div>
      <label for="dur">אורך השיר</label><input id="dur" inputmode="numeric" autocomplete="off" placeholder="3:45" value="${fmtDur(durMap[s.id])}" aria-describedby="durHint">
      <p class="hint" id="durHint">${durMap[s.id]?'הגלילה מותאמת לאורך השיר ומסתיימת איתו.':'עם אורך השיר הגלילה מסתיימת יחד איתו. בלי אורך, המהירות נקבעת בכפתורי + ו־− (גם במקלדת) ונשמרת לשיר הזה.'}</p>
      <label for="pedal">דוושה / מקש עמוד</label><select id="pedal"><option value="page" ${st.pedal==='page'?'selected':''}>גלילת מסך</option><option value="song" ${st.pedal==='song'?'selected':''}>שיר הבא</option><option value="scroll" ${st.pedal==='scroll'?'selected':''}>התחלה ועצירה</option></select>
      <button class="btn ${st.diag?'on':''}" aria-pressed="${st.diag}" id="dgT">תרשימי אקורדים</button><button class="btn ${two?'on':''}" aria-pressed="${two}" id="twoT">שני טורים</button>
      <button class="btn ${st.auto?'on':''}" aria-pressed="${st.auto}" id="autoT">מעבר אוטומטי לשיר הבא</button><button class="btn ${st.practice?'on':''}" aria-pressed="${!!st.practice}" id="practiceT">מצב תרגול</button>
      <label for="showSel">מה מוצג</label><select id="showSel">${[['all','מילים ואקורדים'],['chords','רק אקורדים'],['lyrics','רק מילים']].map(([v,l])=>`<option value="${v}" ${st.show===v?'selected':''}>${l}</option>`).join('')}</select>
      <label for="namesSel">שמות האקורדים</label><select id="namesSel">${[['names','שמות (Am)'],['numbers','מספרים (vi)'],['bass','רק תו הבס']].map(([v,l])=>`<option value="${v}" ${st.names===v?'selected':''}>${l}</option>`).join('')}</select>
      <label for="instSel">כלי</label><select id="instSel">${[['guitar','גיטרה'],['left','גיטרה לשמאליים'],['uke','יוקלילי'],['piano','פסנתר']].map(([v,l])=>`<option value="${v}" ${st.inst===v?'selected':''}>${l}</option>`).join('')}</select>
      <label for="themeSel">ערכת צבעים</label><select id="themeSel">${[['light','רגילה'],['dark','כהה'],['contrast','ניגודיות גבוהה']].map(([v,l])=>`<option value="${v}" ${st.theme===v?'selected':''}>${l}</option>`).join('')}</select>
      <button class="btn ${st.readable?'on':''}" aria-pressed="${!!st.readable}" id="fontT">גופן קריא</button>
      <label for="bpm">קצב (BPM)</label><span class="bpmrow"><input id="bpm" inputmode="numeric" autocomplete="off" placeholder="120" value="${bpmOf(s.id)||''}"><button class="btn" id="tapT">הקשה</button></span>
      ${extrasHtml(s, c, advice, uc)}
      <p class="hint">מקלדת ודוושה</p><p class="keys" dir="rtl"><kbd>רווח</kbd> גלילה · <kbd>←</kbd><kbd>→</kbd> שיר הבא/הקודם · <kbd>PgDn</kbd><kbd>PgUp</kbd> דוושה · <kbd>+</kbd><kbd>−</kbd> מהירות</p></div></details>
    </div><p class="keys stagekeys" dir="rtl"><kbd>רווח</kbd> גלילה · <kbd>←</kbd><kbd>→</kbd> שיר הבא/הקודם · <kbd>PgDn</kbd><kbd>PgUp</kbd> דוושה · <kbd>+</kbd><kbd>−</kbd> מהירות</p></div>
    <div class="body view-${view}" style="--fs:${st.fs}px">
    ${hasSrc && view!=='chart' ? `<section class="srcpane" id="srcpane" aria-label="דף מקור"></section>` : ''}
    <div class="chartpane" ${view==='source'?'hidden':''}>
    ${body && st.diag && diagrams && st.show!=='lyrics'?`<aside class="chordrack"><h2>אקורדים לשיר</h2><p>${capoAll ? `צורות עם קאפו ${capoAll}. ` : ''}לחצו על אקורד להאזנה</p><div class="diag">${diagrams}</div></aside>`:''}
    <div class="score">${body?`<div class="txt ${two?'two':''} show-${st.fix?'all':st.show}${st.practice?' practice':''}" dir="${s.lang==='en'?'ltr':'rtl'}" lang="${lang}">${body}</div>`:'<p class="note">אפשר להוסיף לשיר מילים ואקורדים משלכם בעריכה, או לייבא דף נגינה שיש לכם רשות להשתמש בו.</p>'}</div>
    </div>
    <footer>${links}</footer></div>${(()=>{ const L = setList(), li = L.indexOf(s.id); return li>=0 ? navHtml(li, L) : ''; })()}${st.fix && body ? fixBar() : ''}`;
  if(!keepScroll) el.scrollTop = 0;
  if(hasSrc && view!=='chart') drawSource();
  /* Numbers or bass notes in place of chord names (the chart itself is unchanged). */
  if(!st.fix && st.names !== 'names'){
    const kk = key || k0;
    el.querySelectorAll('.txt .ch').forEach(b=>{ const t = b.textContent.trim(); if(!t || !isChord(t)) return; b.textContent = st.names === 'bass' ? C.bassNote(t) : C.toNumeral(t, kk); });
  }
}

/* ---------- source pages ---------- */
function viewFor(id){
  if(!srcIds.has(id)) return 'chart';
  return st.view==='both' && narrow.matches ? 'source' : st.view;
}
let srcCache = {id:null, docs:null, urls:[], failed:false};
function dropSourceCache(){ srcCache.urls.forEach(u=>URL.revokeObjectURL(u)); srcCache = {id:null, docs:null, urls:[], failed:false}; }
async function loadSourceFor(id){
  dropSourceCache(); srcCache.id = id;
  const request = srcCache;
  let docs = null;
  try { docs = await SP.loadSource(id); } catch { docs = null; }
  if(srcCache !== request) return;
  if(!docs || !docs.length){ srcCache.failed = true; }
  else {
    srcCache.docs = docs.map(d=>({...d, pages:d.pages.map(b=>{ const u=URL.createObjectURL(b); srcCache.urls.push(u); return u; })}));
  }
  if(st.cur === id) drawSource();
}
function drawSource(){
  const pane = $('#srcpane'), s = byId(st.cur); if(!pane || !s) return;
  if(srcCache.id !== s.id){ pane.innerHTML = '<p class="note">טוען את דף המקור…</p>'; loadSourceFor(s.id); return; }
  if(srcCache.failed){ pane.innerHTML = '<p class="note">דף המקור לא נמצא בדפדפן הזה. אפשר לבחור שוב את חבילת דפי המקור מהספרייה.</p>'; return; }
  if(!srcCache.docs){ pane.innerHTML = '<p class="note">טוען את דף המקור…</p>'; return; }
  const docs = srcCache.docs;
  st.doc = Math.min(Math.max(0, st.doc), docs.length-1);
  const d = docs[st.doc], n = d.pages.length;
  st.page = Math.min(Math.max(0, st.page), n-1);
  const range = d.start ? (d.end && d.end!==d.start ? `עמודים ${d.start}–${d.end} בקובץ` : `עמוד ${d.start} בקובץ`) : '';
  const pick = docs.length>1
    ? `<label class="srcpick">מקור<select id="srcDoc">${docs.map((x,i)=>`<option value="${i}" ${i===st.doc?'selected':''}>${esc(x.label)}</option>`).join('')}</select></label>`
    : `<b>${esc(d.label)}</b>`;
  pane.innerHTML = `
    <div class="srchead">${pick}${range?`<span class="hint">${range}</span>`:''}</div>
    <div class="pager">
      <button class="btn" id="pgPrev" ${st.page>0?'':'disabled'}>עמוד קודם</button>
      <span class="pgnum" aria-live="polite">עמוד ${st.page+1} מתוך ${n}</span>
      <button class="btn" id="pgNext" ${st.page<n-1?'':'disabled'}>עמוד הבא</button>
      <div class="grp zoom"><button id="zmD" ${st.zoom<=1?'disabled':''}>${ico('−','הקטנת הדף')}</button><button id="zmU" ${st.zoom>=2.5?'disabled':''}>${ico('+','הגדלת הדף')}</button></div>
    </div>
    <div class="srcpage" style="--zoom:${st.zoom}"><img src="${d.pages[st.page]}" alt="${esc(s.title)}, ${esc(d.label)}, עמוד ${st.page+1} מתוך ${n}" decoding="async"></div>
    <p class="hint">דף המקור מוצג כמו שהוא, עם האקורדים במקומם מעל המילים. שינוי סולם ותרשימי אקורדים חלים רק על דף האקורדים.</p>`;
}
function turnPage(dir){ stopScroll(); st.page += dir; drawSource(); const p=$('#srcpane'); if(p && p.getBoundingClientRect().top < 0) p.scrollIntoView({block:'start'}); }
async function refreshSources(){
  const {songs, ids} = await SP.loadIndex();
  pkgSongs = songs; srcIds = new Set(ids); dropSourceCache();
}
async function importSources(files){
  const out = $('#srcResult');
  const objects = [];
  for(const f of files){
    try { objects.push(JSON.parse(await f.text())); } catch { out.textContent = `הקובץ ${f.name} אינו JSON תקין.`; return; }
  }
  const pkg = SP.parsePackage(objects, atob);
  stopScroll();
  const own = new Set(pkgSongs.filter(x=>!baseIds.has(x.id)).map(x=>x.id));
  const plan = SP.planImport(pkg, all().filter(x=>!own.has(x.id)), norm);
  const ids = Object.keys(plan.sources);
  if(!ids.length){ out.textContent = 'לא נמצאו דפי מקור שמתאימים לשירים בספרייה. בחרו את קובץ העמודים יחד עם קובץ השירים.'; return; }
  await SP.replaceAll(plan);
  await refreshSources();
  const pages = Object.values(plan.sources).reduce((a,docs)=>a+docs.reduce((b,d)=>b+d.pages.length,0),0);
  const cnt = (n, one, many) => n===1 ? one : `${n} ${many}`;
  const fresh = plan.songs.length ? `, מהם ${cnt(plan.songs.length,'שיר חדש אחד','שירים חדשים')} בספרייה` : '';
  out.textContent = `נשמרו בדפדפן ${cnt(pages,'עמוד אחד','עמודים')} ל־${cnt(ids.length,'שיר אחד','שירים')}${fresh}. דפי האקורדים והעריכות שלכם לא השתנו.`
    + (plan.skipped.length ? ` ${cnt(plan.skipped.length,'מקור אחד דולג','מקורות דולגו')} כי אין שיר מתאים בספרייה.` : '')
    + (pkg.stats.bad ? ` ${pkg.stats.bad} פריטים לא נקראו.` : '');
  drawList(); if(st.cur) drawSheet(true);
}

/* ---------- jam recordings (see jams.js) ---------- */
const JR = window.JamRecordings;
let rec = {jams:[], q:'', opened:LS.get('recopen', null)};
const DRIVE_FOLDER = window.JAM_RECORDINGS && /^[A-Za-z0-9_-]{10,80}$/.test(window.JAM_RECORDINGS.folder || '') ? window.JAM_RECORDINGS.folder : '';
const heDate = new Intl.DateTimeFormat('he-IL', {day:'numeric', month:'long', year:'numeric'});
const heDay = new Intl.DateTimeFormat('he-IL', {weekday:'long'});
function jamWhen(j){
  const d = j.date;
  if(!d || !d.y) return j.names[0];
  if(!d.d) return String(d.y);
  return heDate.format(new Date(d.y, d.m-1, d.d));
}
function recVisible(){
  const q = norm(rec.q);
  return rec.jams.map((j,i)=>({j,i})).filter(({j})=>!q || norm([jamWhen(j), j.title, ...j.names, ...j.tracks.map(t=>t.name)].join(' ')).includes(q));
}
/* Each recording opens in Drive's player in a new tab; a jam in several parts lists them all. */
function recRowHtml(j){
  const d = j.date, on = j.tracks.some(t=>t.path===rec.opened);
  const day = d && d.d && d.y ? heDay.format(new Date(d.y, d.m-1, d.d)) : '';
  const sub = [day, j.title, j.tracks.length>1 ? `${j.tracks.length} קטעים` : ''].filter(Boolean).join(' · ');
  const link = (t, html, cls) => `<a class="${cls}" href="${esc(t.url)}" target="_blank" rel="noopener" data-recpath="${esc(t.path)}">${html}</a>`;
  const parts = j.tracks.length>1
    ? `<li class="trk">${j.tracks.map(t=>link(t, `<bdi>${esc(t.name)}</bdi>`, 'part'+(t.path===rec.opened?' on':''))).join('')}</li>` : '';
  return `<li class="row recrow ${on?'cur':''}">${link(j.tracks[0], `<b>${esc(jamWhen(j))}</b><span>${esc(sub)}</span>`, 'open')}<span class="plays" aria-hidden="true">▶</span></li>${parts}`;
}
function drawRec(){
  if(!rec.jams.length){ $('#count').textContent=''; $('#list').innerHTML = '<li class="empty">אין עדיין הקלטות.</li>'; return; }
  const v = recVisible(), tracks = v.reduce((a,{j})=>a+j.tracks.length,0);
  $('#count').textContent = (v.length===1 ? 'ג׳אם אחד' : `${v.length} ג׳אמים`) + ' · ' + (tracks===1 ? 'הקלטה אחת' : `${tracks} הקלטות`);
  let yr = null, html = '';
  for(const {j} of v){
    const y = (j.date && j.date.y) || Math.floor(j.sort/10000) || 'בלי תאריך';
    if(y !== yr){ yr = y; html += `<li class="yr">${esc(y)}</li>`; }
    html += recRowHtml(j);
  }
  $('#list').innerHTML = (v.length ? html : '<li class="empty">לא נמצא ג׳אם כזה.</li>')
    + (DRIVE_FOLDER ? `<li class="jtools"><a class="btn" href="https://drive.google.com/drive/folders/${DRIVE_FOLDER}" target="_blank" rel="noopener">כל ההקלטות בגוגל דרייב</a></li>` : '');
}
function recInit(){
  rec.jams = JR.buildJams(JR.fromIndex(window.JAM_RECORDINGS));
}

function navHtml(i, L = jam){
  const p = byId(L[i-1]), nx = byId(L[i+1]);
  return `<div class="nav">
    <button id="prevS" ${p?'':'disabled'}><small>הקודם</small><b>${p?esc(p.title):'—'}</b></button>
    <button id="nextS" ${nx?'':'disabled'}><small>הבא בתור (${i+1}/${L.length})</small><b>${nx?esc(nx.title):'סוף הג׳אם'}</b></button></div>`;
}

/* ---------- navigation: every song open is a history step, so Back returns ---------- */
let navDepth = 0;
/* A song counts as played (planner history and the jam log) once it has stayed open on
   screen for a while, not when it is only opened to check the list or restored on reload. */
const PLAYED_AFTER = 90000;
let playTimer = 0;
function markPlayed(id){
  clearTimeout(playTimer);
  playTimer = setTimeout(()=>{
    if(st.cur !== id || document.hidden) return;
    if(jam.includes(id)){ jamHist = Setlist.record(jamHist, today(), id); LS.set('hist', jamHist); }
    noteLog(id);
  }, PLAYED_AFTER);
}
function openSong(id, opts={}){
  if(!byId(id)) return;
  if(st.cur !== id){ st.doc = 0; st.page = 0; st.fix = false; fixSel = null; }
  st.cur = id; stopScroll(); setPicking(false);
  const hash = '#song-'+id;
  if(opts.push && location.hash !== hash){ history.pushState({song:id}, '', hash); navDepth++; }
  else if(!opts.fromHistory && opts.read !== false && location.hash !== hash) history.replaceState({song:id}, '', hash);
  if(opts.read !== false){ document.body.classList.add('reading'); keepAwake(true); }
  if(id !== PRACTICE.id){ const o = opens[id] || {n:0}; opens = {...opens, [id]:{n:o.n+1, at:Date.now()}}; LS.set('opens', opens); }
  markPlayed(id);
  drawSheet(); drawList();
  const r = document.querySelector('.row.cur'); if(r && !opts.noListScroll) r.scrollIntoView({block:'nearest'});
  if(!opts.fromLive) liveSend();
}
/* Back to the library: on phones the list replaces the song. */
function showList(){
  if(st.stage) setStage(false);
  stopScroll(); document.body.classList.remove('reading');
  if(narrow.matches) keepAwake(false);
}
function goBack(){
  if(navDepth > 0){ history.back(); return; }
  showList();
  if(location.hash) history.replaceState(null, '', location.pathname + location.search);
}
window.addEventListener('popstate', ()=>{
  navDepth = Math.max(0, navDepth - 1);
  const m = location.hash.match(/^#song-([A-Za-z0-9_-]+)$/);
  if(m && byId(m[1])){ if(m[1] !== st.cur || !document.body.classList.contains('reading')) openSong(m[1], {fromHistory:true}); }
  else if(!location.hash) showList();
});

/* ---------- keep the screen awake while a song is open ---------- */
let wake = null, wantAwake = false;
async function keepAwake(on){
  wantAwake = on;
  try {
    if(on && !wake && 'wakeLock' in navigator && document.visibilityState === 'visible'){
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', ()=>{ wake = null; });
    } else if(!on && wake){ const w = wake; wake = null; await w.release(); }
  } catch { wake = null; }
}
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'visible' && wantAwake) keepAwake(true); });

/* ---------- auto scroll ---------- */
let raf=0, acc=0, last=0, scrollStart=0, scrollRun=0, scrollPageStarted=0, pauseTimer=0, nextTimer=0;
function step(t){
  const el=$('#sheet'); if(!st.scrolling) return;
  if(last){ acc += (t-last)/1000 * scrollRate(el); const px=Math.floor(acc); if(px){ el.scrollTop += px; acc -= px; } }
  last=t;
  practiceMark(el, t);
  if(!loopPart && el.scrollTop + el.clientHeight >= el.scrollHeight - 2){
    advanceScroll();
    return;
  }
  raf=requestAnimationFrame(step);
}
/* Full-screen reading: only the lyrics and the bar; song list, header and chord tools are hidden. */
function setStage(on){
  st.stage = on; if(on) st.fix = false;
  document.body.classList.toggle('stage', on); setPicking(false);
  const el = document.documentElement;
  try {
    if(on && !document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(()=>{});
    if(!on && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  } catch { /* full screen is optional */ }
  if(st.cur) drawSheet(true);
}
/* In full screen the song list is hidden; "שירים" brings it in over the song until a song is picked. */
function setPicking(on){
  document.body.classList.toggle('picking', !!on);
  const b = $('#pickT'); if(b) b.setAttribute('aria-expanded', String(!!on));
  if(on) setTimeout(()=>$('#q')?.focus(), 0);
}
function speedLabel(id){ return durMap[id] ? 'לפי אורך' : 'מהירות '+(spdMap[id]||SPD_DEFAULT); }
function nudgeSpeed(d){
  const id = st.cur; if(!id) return;
  if(durMap[id]) return toast('הגלילה מותאמת לאורך השיר. מחקו את האורך ב"תצוגה" כדי לקבוע מהירות.');
  const v = Math.max(1, Math.min(SPD_MAX, (spdMap[id]||SPD_DEFAULT)+d));
  if(v === SPD_DEFAULT) delete spdMap[id]; else spdMap[id]=v; LS.set('spd3',spdMap);
  const el=$('#spV'); if(el) el.textContent=speedLabel(id);
}
function scrollRate(el){
  const dur = durMap[st.cur];
  const doc = viewFor(st.cur)==='source' && srcCache.docs?.[st.doc];
  if(dur) return Math.max(0, el.scrollHeight - el.clientHeight - scrollStart) / (dur / (doc ? doc.pages.length : 1));
  /* No length given: spread what is left below the screen over a typical song (or the
     rest of it once scrolling resumes part-way), then apply the song's own +/- steps. */
  const pages = doc ? doc.pages.length : 1, total = Math.max(1, el.scrollHeight - el.clientHeight);
  const left = Math.max(0, total - scrollStart), sec = Setlist.SONG_SEC / pages * Math.max(.25, left / total);
  return Math.max(4, left / sec) * speedFactor(spdMap[st.cur]||SPD_DEFAULT) * (st.practice ? 0.7 : 1);
}
async function advanceScroll(){
  const doc = viewFor(st.cur)==='source' && srcCache.docs?.[st.doc];
  const run = scrollRun;
  const duration = durMap[st.cur];
  if(doc && duration){
    const remaining = duration*1000/doc.pages.length - (performance.now()-scrollPageStarted);
    if(remaining>0) await new Promise(resolve=>{ pauseTimer=setTimeout(resolve,remaining); });
    if(!st.scrolling || run!==scrollRun) return;
  }
  if(!doc || st.page >= doc.pages.length-1){ stopScroll(); songEnded(); return; }
  st.page++;
  drawSource();
  const img = $('#srcpane img');
  try { await img?.decode(); } catch { if(run===scrollRun){ stopScroll(); toast('טעינת עמוד המקור נכשלה.'); } return; }
  if(!st.scrolling || run!==scrollRun) return;
  const el=$('#sheet'), pane=$('#srcpane');
  el.scrollTop += pane.getBoundingClientRect().top - el.getBoundingClientRect().top - el.querySelector('.bar').offsetHeight;
  scrollStart=el.scrollTop; scrollPageStarted=performance.now(); last=0; acc=0;
  raf=requestAnimationFrame(step);
}
/* With auto-advance on, the end of a song in the setlist opens the next one and starts it scrolling. */
function songEnded(){
  const i = jam.indexOf(st.cur), nx = i>=0 ? jam[i+1] : null;
  if(!st.auto || !nx || !byId(nx)) return;
  clearTimeout(nextTimer);
  toast(`עוד 5 שניות: ${byId(nx).title}`, {label:'ביטול', fn(){ clearTimeout(nextTimer); }}, 5200);
  nextTimer = setTimeout(()=>{ openSong(nx, {push:true}); nextTimer = setTimeout(startScroll, 4000); toast('הגלילה מתחילה בעוד 4 שניות', {label:'ביטול', fn(){ clearTimeout(nextTimer); }}, 4200); }, 5000);
}
async function startScroll(){
  clearTimeout(nextTimer);
  st.scrolling=true; last=0; acc=0;
  const run=++scrollRun;
  const b=$('#scr'); if(b){ b.textContent='עצירה'; b.setAttribute('aria-pressed','true'); }
  const img=$('#srcpane img');
  try { await img?.decode(); } catch { if(run===scrollRun){ stopScroll(); toast('טעינת עמוד המקור נכשלה.'); } return; }
  if(!st.scrolling || run!==scrollRun) return;
  scrollStart=$('#sheet').scrollTop; scrollPageStarted=performance.now();
  raf=requestAnimationFrame(step);
}
function stopScroll(){
  st.scrolling=false; scrollRun++; cancelAnimationFrame(raf); clearTimeout(pauseTimer);
  const b=$('#scr'); if(b){ b.textContent='גלילה'; b.setAttribute('aria-pressed','false'); }
}
/* A page-turner pedal (or PageDown/PageUp): scroll a screen, change song, or start and stop. */
function pedal(dir){
  if(st.pedal === 'scroll') return st.scrolling ? stopScroll() : startScroll();
  if(st.pedal === 'song') return stepSong(dir);
  const el = $('#sheet'), bar = el.querySelector('.bar'), pageH = el.clientHeight - (bar ? bar.offsetHeight : 0);
  const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 4, atTop = el.scrollTop <= 2;
  /* On scanned pages: at the edge of a page the next page, and past the last one the next song. */
  const chart = document.querySelector('.chartpane'), src = !!(chart && chart.hidden);
  const pages = src && srcCache.docs && srcCache.docs[st.doc] ? srcCache.docs[st.doc].pages.length : 0;
  if(dir > 0 && atEnd){ if(st.page < pages-1){ turnPage(1); el.scrollTop = 0; return; } return stepSong(1); }
  /* Back past the top opens the previous song at its end, where the band left it. */
  if(dir < 0 && atTop){ if(src && st.page > 0){ turnPage(-1); toPageEnd(el); return; } if(stepSong(-1)) toPageEnd(el); return; }
  el.scrollBy({top: dir * pageH * 0.85, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
}
function stepSong(dir){
  const L = setList(), i = L.indexOf(st.cur); if(i < 0) return;
  const id = L[i + dir]; if(id) openSong(id, {push:true});
  return !!id;
}

/* ---------- live: the leader opens a song, everyone who follows gets it ---------- */
const live = {mode: LS.get('liveMode','off'), name: LS.get('liveName',''), id: LS.get('liveId',null), state:null, es:null, poll:0, available:false};
if(!live.id || !/^[A-Za-z0-9_-]{1,64}$/.test(live.id)){ live.id = 'd' + Math.random().toString(36).slice(2, 12); LS.set('liveId', live.id); }
/* Followers see the leader's setlist in the next/previous bar. */
const setList = () => ((live.mode === 'follow' && live.state && live.state.set && live.state.set.length) ? live.state.set : jam).filter(id => id !== '--');
async function liveInit(){
  try {
    const r = await fetch('live/state', {cache:'no-store'});
    if(!r.ok || !(r.headers.get('content-type') || '').includes('json')) return;
    live.available = true; live.state = await r.json();
    liveConnect(); bandLoad();
    drawLive();
  } catch { /* live mode needs the Node server */ }
}
function liveConnect(){
  liveDisconnect();
  if(!window.EventSource) return livePoll();
  let fails = 0;
  const es = new EventSource('live/events'); live.es = es;
  es.onmessage = e => { fails = 0; try { onLive(JSON.parse(e.data)); } catch { /* ignore a bad message */ } };
  es.addEventListener('band', e => { try { onBand(JSON.parse(e.data)); } catch { /* ignore */ } });
  es.onerror = () => { if(++fails >= 3){ es.close(); live.es = null; livePoll(); } };
}
function livePoll(){
  clearInterval(live.poll);
  let k = 0;
  live.poll = setInterval(async ()=>{ try { const r = await fetch('live/state', {cache:'no-store'}); if(r.ok) onLive(await r.json()); if(++k % 5 === 0) bandLoad(); } catch { /* offline for now */ } }, 3000);
}
function liveDisconnect(){ if(live.es){ live.es.close(); live.es = null; } clearInterval(live.poll); }
function onLive(s){
  const prev = live.state; live.state = s; drawLive();
  if(live.mode !== 'follow' || !s || !s.song || !s.leader || s.leader.id === live.id) return;
  if(prev && prev.song === s.song && prev.at === s.at && st.cur === s.song) { if(prev.set+'' !== s.set+'' && st.cur) drawSheet(true); return; }
  if(s.song === st.cur){ drawSheet(true); return; }
  const song = byId(s.song); if(!song) return;
  const who = s.leader.name || T('המוביל');
  if(document.querySelector('dialog[open]') || st.fix) return toast(T('המוביל עבר ל: ') + song.title, {label:T('לפתוח'), fn(){ openSong(s.song, {fromLive:true}); }});
  openSong(s.song, {fromLive:true}); toast(`${who}: ${song.title}`);
}
function liveSend(){
  if(live.mode !== 'lead' || !live.available || !st.cur || st.cur === PRACTICE.id) return;
  fetch('live/state', {method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({song: st.cur, set: jam.filter(shareable).slice(0, 200), leader: {id: live.id, name: live.name.slice(0, 30)}})}).catch(()=>{});
}
function drawLive(){
  const b = $('#liveBtn'); if(!b) return;
  b.hidden = !live.available;
  const s = live.state || {}, n = s.listeners || 0, other = s.leader && s.leader.id !== live.id && Date.now() - (s.at || 0) < 6 * 3600e3;
  b.classList.toggle('on', live.mode !== 'off'); b.dataset.mode = live.mode;
  $('#liveLbl').textContent = live.mode === 'lead' ? `מוביל · ${n} מחוברים` : live.mode === 'follow' ? `עוקב · ${other ? s.leader.name || 'המוביל' : 'ממתין למוביל'}` : 'שידור חי';
  if($('#liveDlg').open){
    $('#liveStatus').textContent = (other ? `מוביל עכשיו: ${s.leader.name || 'בלי שם'}` : 'אין מוביל כרגע') + ` · ${n} מחוברים`
      + (live.mode === 'lead' && other ? '. מישהו אחר מוביל עכשיו: אם תמשיכו, אתם תובילו.' : '');
  }
}
function openLive(){
  for(const r of document.querySelectorAll('input[name=liveMode]')) r.checked = r.value === live.mode;
  $('#liveName').value = live.name;
  $('#liveDlg').showModal(); drawLive();
}
document.addEventListener('change', e=>{
  if(e.target.name === 'liveMode'){
    live.mode = e.target.value; LS.set('liveMode', live.mode);
    liveConnect();
    if(live.mode === 'lead') liveSend();
    if(live.mode === 'follow' && live.state && live.state.song && live.state.leader && live.state.leader.id !== live.id && byId(live.state.song)) openSong(live.state.song, {fromLive:true});
    drawLive(); if(st.cur) drawSheet(true);
  }
});
document.addEventListener('input', e=>{ if(e.target.id === 'liveName'){ live.name = e.target.value.trim().slice(0, 30); LS.set('liveName', live.name); } });
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'visible' && live.mode !== 'off' && live.available) liveConnect(); });

/* ---------- band: shared charts, requests, the jam log and the next jam ---------- */
const BREAK = '--';
const by = () => live.name || '';
function pushShared(id){
  if(!bandOn) return;
  const c = localCharts[id]; if(!c) return;
  fetch('api/charts/' + encodeURIComponent(id), {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify({...c, by: by()})})
    .then(r => r.ok ? r.json() : null).then(saved => { if(saved){ band.charts[id] = saved; } }).catch(()=>{});
}
function dropShared(id){ if(bandOn && band.charts[id]){ delete band.charts[id]; fetch('api/charts/' + encodeURIComponent(id), {method:'DELETE'}).catch(()=>{}); } }
/* Changes a few fields of a song's chart (tempo, singer keys, recordings) as a saved edit. */
function updateChart(id, fields){
  const c = chartOf(id); if(!c || !c.t) return false;
  const next = {...localCharts, [id]: {...c, ...fields, at: Date.now(), by: by()}};
  if(!LS.set('charts', next)) return false;
  localCharts = next; pushShared(id); return true;
}
async function bandLoad(){
  try { const r = await fetch('api/band', {cache:'no-store'}); if(!r.ok) return; onBand(await r.json()); bandOn = true; } catch { /* no server */ }
}
function onBand(data){
  if(!data || typeof data !== 'object') return;
  const before = st.cur && band.charts[st.cur];
  band = {charts: data.charts || {}, requests: data.requests || [], log: data.log || {}, event: data.event || null, rsvp: data.rsvp || []};
  bandOn = true;
  drawEvent(); drawList();
  const after = st.cur && band.charts[st.cur];
  if(st.cur && JSON.stringify(before) !== JSON.stringify(after) && !st.fix && !document.querySelector('dialog[open]')) drawSheet(true);
}
const today = () => new Date().toLocaleDateString('sv-SE');
function noteLog(id){
  if(!id || id === PRACTICE.id || (!jam.includes(id) && live.mode !== 'lead')) return;
  const d = today(), list = localLog[d] || [];
  if(!list.includes(id)){ localLog = {...localLog, [d]: [...list, id]}; const days = Object.keys(localLog).sort(); while(days.length > 60) delete localLog[days.shift()]; LS.set('log', localLog); }
}
function setTime(ids){ let sec = 0, missing = 0; for(const id of ids){ if(durMap[id]) sec += durMap[id]; else missing++; } return {sec, missing}; }

/* Requests: anyone asks for a song, others add a vote, the leader takes it into the setlist. */
function requestsHtml(){
  if(!bandOn) return '';
  const list = band.requests.filter(r => byId(r.song)).sort((a,b)=>b.votes-a.votes || a.at-b.at);
  return `<li class="yr">בקשות${list.length ? ` (${list.length})` : ''}</li>` + (list.length ? list.map(r=>{ const s = byId(r.song);
    return `<li class="row req"><button class="open" data-open="${esc(s.id)}"><b><bdi>${esc(s.title)}</bdi></b><span>${r.by ? esc(r.by) + ' · ' : ''}${r.votes} קולות</span></button><button class="mv" data-vote="${esc(s.id)}">${ico('+1','עוד קול: '+esc(s.title))}</button><button class="mv" data-take="${esc(s.id)}">${ico('↵','לסטליסט: '+esc(s.title))}</button><button class="add in" data-unreq="${esc(s.id)}">${ico('×','הסרת הבקשה: '+esc(s.title))}</button></li>`; }).join('')
    : `<li class="empty">אין בקשות. בדף של כל שיר יש כפתור "בקשה".</li>`);
}
async function requestSong(id){
  try { const r = await fetch('api/requests', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({song:id, name: by()})}); if(r.ok) toast(T('הבקשה נשלחה: ') + byId(id).title); } catch { toast(T('הבקשה לא נשלחה. אין חיבור.')); }
}
/* The jam log: what was played each evening. */
function logHtml(){
  const all = {...localLog}; for(const [d, ids] of Object.entries(band.log)) all[d] = [...new Set([...(all[d]||[]), ...ids])];
  const days = Object.keys(all).sort().reverse().slice(0, 12);
  if(!days.length) return '';
  return `<li class="yr">יומן הג׳אמים</li>` + days.map(d=>{ const songs = all[d].map(byId).filter(Boolean);
    return `<li class="logday"><details><summary>${esc(heDate.format(new Date(d + 'T12:00')))} · ${songs.length} שירים</summary><p dir="auto">${songs.map(s=>`<button class="linkbtn" data-open="${esc(s.id)}">${esc(s.title)}</button>`).join(' · ')}</p></details></li>`; }).join('');
}

/* The next jam, with who's coming. */
function drawEvent(){
  const box = $('#eventBox'); if(!box) return;
  const e = band.event;
  /* No jam on the calendar: no box. Setting one lives in the setlist's "עוד" menu. */
  if(!bandOn || !e || !e.when || new Date(e.when) < new Date(Date.now() - 6 * 3600e3)){ box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  const when = new Date(e.when), yes = band.rsvp.filter(r=>r.answer==='yes'), maybe = band.rsvp.filter(r=>r.answer==='maybe'), mine = band.rsvp.find(r=>r.name === by());
  const fmt = new Intl.DateTimeFormat(document.documentElement.lang || 'he', {weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'});
  box.innerHTML = `<div class="evhead"><b>הג׳אם הבא</b><button class="linkbtn" id="evEdit">שינוי</button></div>
    <div class="evwhen">${esc(fmt.format(when))}${e.where ? ` · ${esc(e.where)}` : ''}</div>${e.note ? `<div class="hint">${esc(e.note)}</div>` : ''}
    <div class="evrsvp" role="group" aria-label="מגיעים?">${[['yes','מגיע/ה'],['maybe','אולי'],['no','לא הפעם']].map(([v,l])=>`<button class="chip ${mine&&mine.answer===v?'on':''}" data-rsvp="${v}" aria-pressed="${!!(mine&&mine.answer===v)}">${l}</button>`).join('')}<button class="chip" id="evIcs">ליומן</button></div>
    <div class="hint" title="${esc(yes.map(r=>r.name).join(', '))}">${yes.length} מגיעים${maybe.length ? ` · ${maybe.length} אולי` : ''}${yes.length ? ': ' + esc(yes.map(r=>r.name).slice(0,6).join(', ')) : ''}</div>`;
}
async function rsvp(answer){
  if(!by()){ toast(T('כתבו את השם שלכם בחלון "שידור חי" ואז ענו')); return openLive(); }
  try { await fetch('api/rsvp', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id: live.id, name: by(), answer})}); } catch { toast(T('אין חיבור כרגע')); }
}
function downloadIcs(){
  const e = band.event; if(!e) return;
  const d = new Date(e.when), z = x => String(x).padStart(2, '0');
  const stamp = t => `${t.getUTCFullYear()}${z(t.getUTCMonth()+1)}${z(t.getUTCDate())}T${z(t.getUTCHours())}${z(t.getUTCMinutes())}00Z`;
  const clean = v => String(v || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, ' ');
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//jamroom//EN','BEGIN:VEVENT',`UID:${stamp(d)}@theyaman.studio`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(d)}`,`DTEND:${stamp(new Date(d.getTime()+3*3600e3))}`,
    `SUMMARY:${clean('ג׳אם · דא יאמן וחסרי הרגש')}`, e.where ? `LOCATION:${clean(e.where)}` : '', e.note ? `DESCRIPTION:${clean(e.note)}` : '', 'BEGIN:VALARM','TRIGGER:-PT2H','ACTION:DISPLAY','DESCRIPTION:Jam','END:VALARM','END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], {type:'text/calendar'})); a.download = 'jam.ics';
  document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
}
function openEventDlg(){
  const e = band.event || {}, d = e.when ? new Date(e.when) : null, z = x => String(x).padStart(2,'0');
  $('#evWhen').value = d ? `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}` : '';
  $('#evWhere').value = e.where || ''; $('#evNote').value = e.note || '';
  $('#evClear').hidden = !band.event; $('#eventDlg').showModal();
}
async function saveEvent(clear){
  const v = $('#evWhen').value, body = clear ? {when:''} : {when: v ? new Date(v).toISOString() : '', where: $('#evWhere').value.trim(), note: $('#evNote').value.trim(), by: by()};
  if(!clear && !v) return toast(T('בחרו תאריך ושעה'));
  try { const r = await fetch('api/event', {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)}); if(r.ok) $('#eventDlg').close(); } catch { toast(T('אין חיבור כרגע')); }
}

/* ---------- tempo: count-in, metronome, tap ---------- */
const bpmOf = id => +(bpmMap[id] || chartOf(id)?.bpm || 0);
const metro = {on:false, timer:0, next:0, beat:0};
function click(t, accent){
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  const o = audioContext.createOscillator(), g = audioContext.createGain();
  o.frequency.value = accent ? 1500 : 1000; o.type = 'square';
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .06);
  o.connect(g).connect(audioContext.destination); o.start(t); o.stop(t + .07); o.onended = () => { o.disconnect(); g.disconnect(); };
}
function flash(n){ const f = $('#beatFlash'); if(!f) return; f.textContent = n || ''; f.classList.remove('show'); void f.offsetWidth; f.classList.add('show'); document.querySelectorAll('.beat').forEach(b=>{ b.classList.toggle('one', n === 1); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }); }
async function countIn(){
  const bpm = bpmOf(st.cur); if(!bpm) return toast(T('קובעים קצב (BPM) בתפריט'));
  try { audioContext ??= new (window.AudioContext || window.webkitAudioContext)(); await audioContext.resume(); } catch { /* visual only */ }
  stopScroll(); const beat = 60 / bpm, t0 = audioContext ? audioContext.currentTime + .1 : 0;
  for(let i = 0; i < 4; i++){ if(audioContext) click(t0 + i * beat, i === 0); setTimeout(()=>flash(i + 1), 100 + i * beat * 1000); }
  setTimeout(()=>{ flash(0); if(st.cur) startScroll(); }, 100 + 4 * beat * 1000);
}
function metroToggle(){
  if(metro.on){ metro.on = false; clearInterval(metro.timer); drawSheet(true); return; }
  const bpm = bpmOf(st.cur); if(!bpm) return toast(T('קובעים קצב (BPM) בתפריט'));
  try { audioContext ??= new (window.AudioContext || window.webkitAudioContext)(); audioContext.resume(); } catch { /* visual only */ }
  metro.on = true; metro.beat = 0; metro.next = audioContext ? audioContext.currentTime + .1 : 0;
  metro.timer = setInterval(()=>{
    const b = bpmOf(st.cur) || bpm, dur = 60 / b;
    while(audioContext && metro.next < audioContext.currentTime + .15){ const n = metro.beat % 4 + 1, at = metro.next; click(at, n === 1); setTimeout(()=>flash(0) || document.querySelectorAll('.beat').forEach(x=>{ x.classList.toggle('one', n===1); x.classList.remove('hit'); void x.offsetWidth; x.classList.add('hit'); }), Math.max(0, (at - audioContext.currentTime) * 1000)); metro.next += dur; metro.beat++; }
  }, 40);
  drawSheet(true);
}
const taps = [];
function tapTempo(){
  const now = performance.now(); if(taps.length && now - taps[taps.length-1] > 2500) taps.length = 0;
  taps.push(now); if(taps.length > 6) taps.shift();
  if(taps.length >= 3){ const gaps = taps.slice(1).map((t,i)=>t - taps[i]), avg = gaps.reduce((a,b)=>a+b) / gaps.length; setBpm(Math.round(60000 / avg)); }
  else toast(T('המשיכו להקיש בקצב השיר'));
}
function setBpm(v){
  const id = st.cur, b = Math.max(0, Math.min(300, Math.round(+v || 0)));
  if(b) bpmMap = {...bpmMap, [id]: b}; else { bpmMap = {...bpmMap}; delete bpmMap[id]; }
  LS.set('bpm', bpmMap);
  if(chartOf(id)?.t && (chartOf(id).bpm || 0) !== b) updateChart(id, {bpm: b});
  drawSheet(true); const i = $('#bpm'); if(i) i.focus();
}

/* ---------- singer keys, capo helper and recordings, in the settings menu ---------- */
const singersOf = id => ({...(chartOf(id)?.keys || {}), ...(singerMap[id] || {})});
function extrasHtml(s, c, advice, uc){
  const keys = singersOf(s.id), n0 = trMap[s.id] || 0;
  const recs = (c?.recs || []).map(r => ({...r, track: rec.jams.flatMap(j=>j.tracks).find(t=>t.path===r.path)})).filter(r=>r.track);
  const played = Object.entries({...band.log, ...localLog}).filter(([,ids])=>ids.includes(s.id)).map(([d])=>d).sort().reverse().slice(0, 4);
  const jamOn = d => rec.jams.find(j => j.date && j.date.d && `${j.date.y}-${String(j.date.m).padStart(2,'0')}-${String(j.date.d).padStart(2,'0')}` === d);
  return `<div class="full sect"><b>סולם לפי זמר</b><div class="chips">${Object.entries(keys).map(([name, k])=>`<button class="chip ${k===n0?'on':''}" data-singer="${esc(name)}" data-k="${k}">${esc(name)} (${k>0?'+':''}${k})</button>`).join('') || '<span class="hint">אין עדיין</span>'}</div>
      <span class="bpmrow"><input id="singerName" maxlength="30" placeholder="שם הזמר/ת" aria-label="שם הזמר/ת"><button class="btn" id="singerSave">שמירת הסולם הנוכחי</button></span></div>
    <div class="full sect"><b>קאפו</b>${uc ? `<p class="hint">מנגנים עם קאפו ${uc}, והאקורדים מוצגים כצורות.</p><button class="btn" id="capoOff">בלי קאפו</button>` : advice ? `<p class="hint">עם קאפו ${advice.capo}: ${advice.easy} מתוך ${advice.of} אקורדים בצורות פתוחות (${esc(advice.shapes.slice(0,6).join(', '))}).</p><button class="btn" id="capoOn" data-capo="${advice.capo}">לנגן עם קאפו ${advice.capo}</button>` : '<p class="hint">האקורדים כבר נוחים בלי קאפו.</p>'}</div>
    ${bandOn && s.id !== PRACTICE.id ? `<div class="full sect"><button class="btn" id="reqT">בקשה: לנגן את השיר הזה</button></div>` : ''}
    <div class="full sect"><b>הקלטות של השיר</b>${recs.map(r=>`<a class="reclink" href="${esc(r.track.url)}" target="_blank" rel="noopener"><bdi>${esc(r.track.name)}</bdi>${r.t ? ` · ${fmtDur(r.t)}` : ''}</a>`).join('')}
      ${played.map(d=>{ const j = jamOn(d); return `<span class="hint">נוגן ב־${esc(heDate.format(new Date(d+'T12:00')))}${j ? ` · <a href="${esc(j.tracks[0].url)}" target="_blank" rel="noopener">להקלטה</a>` : ''}</span>`; }).join('')}
      ${c?.t && rec.jams.length ? `<span class="bpmrow"><select id="recPick" aria-label="הקלטה">${rec.jams.slice(0, 40).flatMap(j=>j.tracks.map(t=>`<option value="${esc(t.path)}">${esc(jamWhen(j))} · ${esc(t.name)}</option>`)).join('')}</select><input id="recAt" placeholder="12:30" inputmode="numeric" aria-label="מאיזו דקה"><button class="btn" id="recAdd">קישור</button></span>` : ''}</div>`;
}

/* ---------- practice: the line being played lights up; tap a part's heading to loop it ---------- */
let loopPart = null, lastMark = 0;
function practiceMark(el, t){
  if(!st.practice || t - lastMark < 180) return; lastMark = t;
  const bar = el.querySelector('.bar'), y = el.getBoundingClientRect().top + (bar ? bar.offsetHeight : 0) + el.clientHeight * 0.3;
  let pick = null;
  for(const r of el.querySelectorAll('.txt > .ly, .txt > .pairs, .txt > .bars, .txt > .cl')){ const b = r.getBoundingClientRect(); if(b.top <= y) pick = r; else break; }
  el.querySelectorAll('.txt .now').forEach(x=>{ if(x !== pick) x.classList.remove('now'); }); if(pick) pick.classList.add('now');
  if(loopPart){
    const secs = [...el.querySelectorAll('.txt .sec')], i = secs.findIndex(x=>x.textContent === loopPart);
    if(i >= 0){ const top = secs[i].offsetTop, end = secs[i+1] ? secs[i+1].offsetTop : el.scrollHeight; if(el.scrollTop + el.clientHeight * 0.3 > end) el.scrollTop = top - 40; }
  }
}

/* ---------- print the evening: setlist sheet, then every chart ---------- */
function printEvening(){
  const songs = jam.filter(id => id !== BREAK).map(byId).filter(Boolean);
  let setNo = 1, html = `<h1>${esc(T('הסטליסט'))} · ${esc(heDate.format(new Date()))}</h1><table><thead><tr><th>#</th><th>${esc(T('שם השיר'))}</th><th>${esc(T('אמן'))}</th><th>${esc(T('סולם'))}</th><th>${esc(T('אורך השיר'))}</th></tr></thead><tbody>`, i = 0;
  for(const id of jam){
    if(id === BREAK){ html += `<tr class="pbrk"><td colspan="5">${esc(T('הפסקה'))} · ${esc(T('סוף סט'))} ${setNo++}</td></tr>`; continue; }
    const s = byId(id); if(!s) continue; const c = chartOf(id), n = trMap[id] || 0, k = keyOf(c);
    html += `<tr><td>${++i}</td><td>${esc(s.title)}</td><td>${esc(s.artist)}</td><td dir="ltr">${k ? esc(tp(k, n, names(k, n))) : ''}</td><td>${fmtDur(durMap[id]) || ''}</td></tr>`;
  }
  html += `</tbody></table>`;
  for(const s of songs){
    const c = chartOf(s.id); if(!c || !c.t || !c.t.trim()) continue;
    const n = (trMap[s.id] || 0) - (capoMap[s.id] || 0), k = keyOf(c);
    html += `<section class="psong"><h2 dir="auto">${esc(s.title)} <small>${esc(s.artist)}</small></h2><div class="txt" dir="${s.lang==='en'?'ltr':'rtl'}">${C.render(c.t, n, names(k, n), new Set())}</div></section>`;
  }
  const area = $('#printArea'); area.innerHTML = html; area.hidden = false;
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); area.hidden = true; area.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(()=>{ try { window.print(); } catch { done(); } }, 50);
}

/* ---------- jam queue ---------- */
function saveJam(keepUndo){
  /* Any other change to the list retires a pending undo, so it can't bring an older list back over it. */
  if(!keepUndo && toastAction){ toastAction = null; $('#toast').querySelector('#toastAct')?.remove(); $('#toast').classList.remove('act'); }
  LS.set('jam', jam); drawList(); liveSend();
  if(st.cur) drawSheet(true);
}
function toggleJam(id){ const i=jam.indexOf(id); if(i>=0) jam.splice(i,1); else jam.push(id); saveJam(); toast(i>=0?'ירד מהסטליסט':'נוסף לסטליסט'); }
/* A setlist travels as a link: #set=id,id,id. Only songs every visitor has are included. */
const shareable = id => baseIds.has(id) || id === PRACTICE.id;
function setLink(){
  const ids = jam.filter(shareable);
  return {url: location.origin + location.pathname + '#set=' + ids.join(','), n: ids.length, skipped: jam.length - ids.length};
}
let qrLoad = null;
function loadQr(){
  qrLoad ??= new Promise((resolve, reject)=>{ const s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = ()=>resolve(window.qrcode); s.onerror = reject; document.head.append(s); });
  return qrLoad;
}
async function openShare(){
  const {url, n, skipped} = setLink();
  $('#shLink').value = url;
  $('#shInfo').textContent = `${n} שירים בקישור.` + (skipped ? ` ${skipped} שירים שהוספתם רק בדפדפן הזה לא נכללים.` : '');
  $('#shNative').hidden = !navigator.share;
  $('#shQr').innerHTML = '';
  $('#shareDlg').showModal();
  try {
    const qrcode = await loadQr(), q = qrcode(0, 'M'); q.addData(url); q.make();
    $('#shQr').innerHTML = q.createSvgTag({cellSize:6, margin:2, scalable:true});
    $('#shQr svg').setAttribute('aria-label', 'קוד QR לקישור הסטליסט'); $('#shQr svg').setAttribute('role', 'img');
  } catch { $('#shQr').textContent = 'לא ניתן ליצור קוד QR כרגע. הקישור עובד.'; }
}
let incomingSet = null;
function offerSet(ids){
  incomingSet = ids.filter(id => id === '--' || byId(id));
  if(!incomingSet.length) return;
  const only = incomingSet.filter(id => id !== '--');
  $('#setInfo').textContent = `${only.length} שירים: ` + only.slice(0, 6).map(id=>byId(id).title).join(' · ') + (only.length > 6 ? ' …' : '');
  $('#setMine').textContent = jam.length ? `הסטליסט הנוכחי שלכם (${jam.length} שירים) יוחלף.` : '';
  $('#setDlg').showModal();
}
const songSec = id => (durMap[id]||Setlist.SONG_SEC) + Setlist.GAP_SEC;
const fmtLen = sec => { const m = Math.round(sec/60); return m < 60 ? `${m} דק׳` : `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} ש׳`; };
const ENERGY_NAME = ['', 'שקט', 'בינוני', 'קצבי'];
/* The setlist head: what the evening is (length and mix), then one leading action. */
function jamTools(js){
  if(!js.length) return `<li class="jtools"><button class="btn red" id="jPlan">ג׳אם של 3 שעות</button><button class="btn" id="jFill">להוסיף 5 אקראיים</button></li>`;
  const k = Setlist.kinds(js, jamHist, today()), n = {core:0, regular:0, fresh:0};
  js.forEach(s=>n[k[s.id]]++);
  const mix = [[n.core,'קבועים'],[n.regular,'מוכרים'],[n.fresh,'חדשים']].filter(([c])=>c).map(([c,l])=>`${c} ${l}`).join(' · ');
  return `<li class="jhead"><p class="jsum"><b>${js.length} שירים · ${fmtLen(js.reduce((a,s)=>a+songSec(s.id),0))}</b><span>${mix}</span></p>
    <div class="jtools"><button class="btn red jgo" id="jPlay">להתחיל מהראשון</button>
    <details class="more"><summary aria-label="עוד פעולות לסטליסט">עוד</summary><div class="menu">
      <button class="btn" id="jPlan">ג׳אם חדש של 3 שעות</button>${bandOn ? `<button class="btn" id="evEdit">קביעת הג׳אם הבא</button>` : ''}<button class="btn" id="jFill">להוסיף 5 אקראיים</button>
      <button class="btn" id="jShare">שיתוף</button><button class="btn" id="jPrint">הדפסה</button><button class="btn" id="jBreak" ${jam.length && jam[jam.length-1] !== BREAK ? '' : 'disabled'}>＋ הפסקה</button><button class="btn" id="jShuf" ${js.length>1?'':'disabled'}>ערבוב</button><button class="btn" id="jClear">ניקוי הסטליסט</button></div></details></div></li>`;
}
/* Rows grouped into sets of about an hour, each with its length; a break sits between sets. */
function jamRows(js){
  if(jam.includes(BREAK)) return breakRows();
  const secs = js.map(s=>songSec(s.id)), starts = Setlist.sets(secs, 60);
  return js.map((s,i)=>{
    const si = starts.indexOf(i);
    if(si < 0 || starts.length < 2) return rowHtml(s,i);
    const end = starts[si+1] ?? js.length, len = secs.slice(i,end).reduce((a,b)=>a+b,0);
    return (si ? `<li class="brk" aria-hidden="true">הפסקה</li>` : '') + `<li class="set"><b>סט ${si+1}</b><span>${end-i} שירים · ${fmtLen(len)}</span></li>` + rowHtml(s,i);
  }).join('');
}
/* Sets as the band split them with breaks. */
function breakRows(){
    let setNo = 1, from = 0, rows = '', songNo = 0;
    jam.forEach((id, i)=>{
      if(id !== BREAK){ rows += rowHtml(byId(id), i, songNo++); return; }
      const t = setTime(jam.slice(from, i).filter(x => x !== BREAK)); from = i + 1;
      rows += `<li class="row brk"><span class="brkl">הפסקה · סוף סט ${setNo++}${t.sec ? ` · ${fmtDur(t.sec)}` : ''}</span><button class="mv" data-up="${i}">${ico('▲','העברה למעלה: הפסקה')}</button><button class="mv" data-down="${i}">${ico('▼','העברה למטה: הפסקה')}</button><button class="add in" data-rmi="${i}">${ico('×','הסרת ההפסקה')}</button></li>`;
    });
  return rows;
}
/* Replace the setlist and offer to take it back. */
function setJam(next, msg){
  const prev = jam.slice(); jam = next; saveJam(true);
  toast(msg, {label:'ביטול', fn(){ jam = prev; saveJam(); toast('הסטליסט חזר'); }});
}
/* A three-hour evening: energy arc, mostly songs the band plays a lot, a few new ones, nothing from the last jams. */
function planJam(){
  const r = Setlist.plan(all(), {minutes:180, hasChart, durOf:id=>durMap[id]||0, hist:jamHist, today:today()});
  if(!r.ids.length) return toast('אין מספיק שירים לבנות ג׳אם');
  setJam(r.ids, `נבנה ג׳אם של ${r.ids.length} שירים`);
}
function closeMore(){ const m=document.querySelector('.more'); if(m) m.open=false; }

/* ---------- chord sound ---------- */
let audioContext;
async function playChord(name){
  if(st.inst === 'piano' || st.inst === 'uke') return playTones(name);
  const fingering = C.shape(name);
  if (!fingering) return;
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    await audioContext.resume();
    const tuning = [40,45,50,55,59,64];
    const capo = Number(chartOf(st.cur)?.capo) || 0;
    fingering.f.forEach((fret, string) => {
      if(fret<0) return;
      const start = audioContext.currentTime + string * .029;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = 440 * 2 ** ((tuning[string]+fret+capo-69)/12);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(.083,start+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,start+1.4);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(start); oscillator.stop(start+1.42);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    });
  } catch { toast('הדפדפן לא הצליח להשמיע את האקורד'); }
}

/* ---------- editor ---------- */
let edBefore = '';
const edValue = () => [$('#edKey').value, $('#edCapo').value, $('#edNote').value, $('#edRoles').value, $('#edText').value].join('\u0000');
function playTones(name){
  const ct = C.chordTones(name); if(!ct) return;
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)(); audioContext.resume();
    const base = 60 + ct.bass, notes = [base - 12, ...ct.pcs.map(pc => { let x = 60 + pc; while(x <= base - 12) x += 12; return x; })];
    notes.forEach((m, i) => {
      const t = audioContext.currentTime + i * .02, o = audioContext.createOscillator(), g = audioContext.createGain();
      o.type = st.inst === 'piano' ? 'sine' : 'triangle'; o.frequency.value = 440 * 2 ** ((m - 69) / 12);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
      o.connect(g).connect(audioContext.destination); o.start(t); o.stop(t + 1.62); o.onended = () => { o.disconnect(); g.disconnect(); };
    });
  } catch { toast('הדפדפן לא הצליח להשמיע את האקורד'); }
}
function openEditor(){
  const s = byId(st.cur); if(!s) return;
  const c = chartOf(s.id) || {};
  $('#edTitle').textContent = `אקורדים: ${s.title}`;
  $('#edKey').value = c.k||''; $('#edKey').placeholder = c.t ? `למשל ${detectKey(c.t) || 'Am'}` : 'למשל Am';
  $('#edCapo').value = c.capo||''; $('#edNote').value = c.note||''; $('#edRoles').value = c.roles||''; $('#edText').value = c.t||'';
  $('#edText').style.direction = s.lang==='en'?'ltr':'rtl'; $('#edText').style.textAlign = s.lang==='en'?'left':'right';
  $('#edReset').hidden = !(SEED[s.id] && localCharts[s.id]);
  edBefore = edValue();
  $('#ed').showModal();
}
/* Closing the editor with unsaved text asks first. */
function closeEditor(){
  if(edValue() !== edBefore && !confirm(T('לסגור בלי לשמור את השינויים?'))) return false;
  $('#ed').close(); return true;
}
function saveChart(e){
  e.preventDefault();
  const id = st.cur, t = $('#edText').value.slice(0,60000), k = $('#edKey').value.trim().slice(0,8), capo = Math.max(0,Math.min(11,parseInt($('#edCapo').value)||0));
  const note = $('#edNote').value.trim().slice(0,160), roles = $('#edRoles').value.trim().slice(0,200), prev = chartOf(id) || {};
  const doc = {...prev, t, k, capo, note, roles, at:Date.now(), by:by()};
  const next = {...localCharts, [id]:doc};
  if(!LS.set('charts',next)) return;
  localCharts = next; pushShared(id);
  $('#ed').close();
  toast(bandOn ? 'דף הנגינה נשמר לכל הלהקה' : 'דף הנגינה נשמר בדפדפן הזה');
  drawSheet(true); drawList();
}
function resetChart(){
  const id = st.cur, prev = localCharts[id];
  const next = {...localCharts};
  delete next[id];
  if(!LS.set('charts',next)) return;
  localCharts = next; dropShared(id);
  $('#ed').close();
  drawSheet(true); drawList();
  toast('דף הנגינה חזר לגרסת הלהקה', {label:'ביטול', fn(){ const back = {...localCharts, [id]:prev}; if(LS.set('charts', back)){ localCharts = back; pushShared(id); if(st.cur===id) drawSheet(true); drawList(); } }});
}

/* ---------- lyrics: paste the words, they land under the chart's chords ---------- */
let lyMerged = null, lyTimer = 0;
function openLyrics(){
  const s = byId(st.cur); if(!s) return;
  $('#lyTitle').textContent = `הוספת מילים: ${s.title}`;
  $('#lyText').value = ''; $('#lyText').style.direction = s.lang==='en' ? 'ltr' : 'rtl';
  lyMerged = null; $('#lySave').disabled = true;
  $('#lyPreview').innerHTML = '<p class="note">המילים יופיעו כאן עם האקורדים.</p>';
  const c = chartOf(s.id);
  $('#lyInfo').textContent = c && c.t && c.t.trim() ? 'האקורדים נלקחים מדף הנגינה של השיר.' : 'לשיר אין עדיין אקורדים: יישמרו המילים בלבד, ואת האקורדים מוסיפים ב״תיקון אקורדים״.';
  $('#lyDlg').showModal(); $('#lyText').focus();
}
function previewLyrics(){
  const s = byId(st.cur), c = chartOf(st.cur), words = $('#lyText').value;
  if(!s || !words.trim()){ lyMerged = null; $('#lySave').disabled = true; $('#lyPreview').innerHTML = '<p class="note">המילים יופיעו כאן עם האקורדים.</p>'; return; }
  const {text, report} = C.mergeLyrics(c ? c.t : '', words);
  lyMerged = text;
  const k = keyOf(c), used = new Set();
  $('#lyPreview').innerHTML = `<div class="txt" dir="${s.lang==='en'?'ltr':'rtl'}" lang="${s.lang==='en'?'en':'he'}">${C.render(text, 0, names(k, 0), used)}</div>`;
  const parts = [`${report.stanzas} קטעים`, report.matched ? `${report.matched} קיבלו אקורדים` : ''];
  if(report.noChords) parts.push(`${report.noChords} בלי אקורדים`);
  if(report.hadWords) parts.push('לשיר כבר יש מילים, והשמירה תחליף אותן');
  $('#lyInfo').textContent = parts.filter(Boolean).join(' · ') + '.';
  $('#lySave').disabled = false;
}
function saveLyrics(e){
  e.preventDefault();
  if(!lyMerged) return;
  const id = st.cur, c = chartOf(id) || {k:'', capo:0};
  const next = {...localCharts, [id]:{...c, t:lyMerged.slice(0,60000), k:c.k||'', capo:c.capo||0, at:Date.now(), by:null}};
  if(!LS.set('charts', next)) return;
  fixUndo.push({id, prev: localCharts[id] || null});
  localCharts = next; lyMerged = null; pushShared(id);
  $('#lyDlg').close(); drawSheet(true); drawList();
  toast('המילים נשמרו עם האקורדים. אפשר לכוונן ב״תיקון אקורדים״.', {label:'ביטול', fn(){ fixUndoLast(); }});
}

/* ---------- misc ---------- */
let tt=0, toastAction=null;
function toast(m, action, ms){
  const t=$('#toast');
  toastAction = action || null;
  t.innerHTML = `<span>${esc(m)}</span>` + (action ? `<button type="button" id="toastAct">${esc(action.label)}</button>` : '');
  t.classList.toggle('act', !!action); t.classList.add('show'); clearTimeout(tt);
  tt=setTimeout(()=>{ t.classList.remove('show','act'); toastAction = null; t.querySelector('#toastAct')?.remove(); }, ms || (action ? 6000 : 2600));
}
function randomSong(){
  const pool = visible(); const ready = pool.filter(s=>hasChart(s.id));
  const from = ready.length ? ready : pool;
  if(!from.length) return; let s; do { s = from[Math.floor(Math.random()*from.length)]; } while(from.length>1 && s.id===st.cur);
  openSong(s.id, {push:true}); toast(`יאללה: ${s.title}`);
}
function applyTheme(){
  document.body.classList.toggle('dark', st.theme === 'dark'); document.body.classList.toggle('contrast', st.theme === 'contrast'); document.body.classList.toggle('readable', !!st.readable);
  document.querySelector('meta[name=theme-color]').content = st.theme === 'light' ? '#201d1a' : '#000';
}

/* ---------- events ---------- */
document.addEventListener('click', e=>{
  const rl = e.target.closest('a[data-recpath]');
  if(rl){ rec.opened = rl.dataset.recpath; LS.set('recopen', rec.opened); setTimeout(drawList); return; }
  const t = e.target.closest('button'); if(!t) return;
  const d = t.dataset;
  if(d.open) return openSong(d.open, {push:true});
  if(d.jam) return toggleJam(d.jam);
  if(d.rm) { jam = jam.filter(x=>x!==d.rm); return saveJam(); }
  if(d.rmi != null) { jam.splice(+d.rmi, 1); return saveJam(); }
  if(d.vote) return requestSong(d.vote);
  if(d.take) { if(!jam.includes(d.take)) jam.push(d.take); saveJam(); fetch('api/requests/' + encodeURIComponent(d.take), {method:'DELETE'}).catch(()=>{}); return toast(T('נוסף לג׳אם של הערב')); }
  if(d.unreq) { fetch('api/requests/' + encodeURIComponent(d.unreq), {method:'DELETE'}).catch(()=>{}); return; }
  if(d.rsvp) return rsvp(d.rsvp);
  if(d.singer != null) { trMap[st.cur] = +d.k; LS.set('tr', trMap); return drawSheet(true); }
  if(d.capo && t.id === 'capoOn') { capoMap = {...capoMap, [st.cur]: +d.capo}; LS.set('capo', capoMap); return drawSheet(true); }
  if(d.up) { const i=+d.up; if(i>0){ [jam[i-1],jam[i]]=[jam[i],jam[i-1]]; saveJam(); } return; }
  if(d.down) { const i=+d.down; if(i<jam.length-1){ [jam[i+1],jam[i]]=[jam[i],jam[i+1]]; saveJam(); } return; }
  if(d.sound) return playChord(d.sound);
  if(d.q) { $('#chName').value = d.q; return submitChord(); }
  if(d.ins != null && st.fix) return openInstr({ins:+d.ins});
  if(d.nm) { $('#inName').value = d.nm; return; }
  if(d.f) { st.f=d.f; return drawList(); }
  if(d.view) { stopScroll(); st.view=d.view; LS.set('view',st.view); return drawSheet(true); }
  const id = t.id, s = st.cur;
  const act = {
    liveBtn: openLive,
    toastAct(){ const a = toastAction; $('#toast').classList.remove('show','act'); toastAction = null; if(a) a.fn(); },
    tLib(){ st.tab='lib'; drawList(); }, tJam(){ st.tab='jam'; drawList(); }, tRec(){ st.tab='rec'; drawList(); },
    jPlay(){ const f = jam.find(x => x !== BREAK); if(f) openSong(f, {push:true}); }, jPlan(){ closeMore(); planJam(); },
    jBreak(){ closeMore(); if(jam.length && jam[jam.length-1] !== BREAK){ jam.push(BREAK); saveJam(); } },
    jPrint(){ closeMore(); printEvening(); },
    countT: countIn, metroT: metroToggle, tapT: tapTempo,
    practiceT(){ st.practice = !st.practice; loopPart = null; drawSheet(true); toast(st.practice ? T('מצב תרגול: לחיצה על שם קטע חוזרת עליו') : T('מצב תרגול כבוי')); },
    fontT(){ st.readable = !st.readable; LS.set('readable', st.readable); applyTheme(); drawSheet(true); },
    capoOff(){ capoMap = {...capoMap}; delete capoMap[st.cur]; LS.set('capo', capoMap); drawSheet(true); },
    singerSave(){ const name = ($('#singerName').value || '').trim().slice(0, 30); if(!name) return toast(T('כתבו שם')); const k = trMap[st.cur] || 0;
      if(!updateChart(st.cur, {keys: {...(chartOf(st.cur)?.keys || {}), [name]: k}})){ singerMap = {...singerMap, [st.cur]: {...(singerMap[st.cur]||{}), [name]: k}}; LS.set('singers', singerMap); }
      drawSheet(true); },
    reqT(){ requestSong(st.cur); },
    recAdd(){ const path = $('#recPick').value, at = parseDur($('#recAt').value) || (/^\d{1,2}:\d{2}$/.test($('#recAt').value) ? 0 : 0);
      const tm = ($('#recAt').value.match(/^(\d{1,3}):(\d{2})$/) || []); const secs = tm.length ? +tm[1]*60 + +tm[2] : at;
      const list = [...(chartOf(st.cur)?.recs || []).filter(r => r.path !== path), {path, t: secs}];
      if(updateChart(st.cur, {recs: list.slice(-20)})) { drawSheet(true); toast(T('ההקלטה קושרה לשיר')); } },
    evEdit: openEventDlg, evIcs: downloadIcs, evSave(){ saveEvent(false); }, evClear(){ saveEvent(true); }, evCancel(){ $('#eventDlg').close(); },
    jClear(){ closeMore(); setJam([], 'הסטליסט נוקה'); },
    jShare(){ closeMore(); openShare(); },
    jShuf(){ closeMore(); const next=jam.slice(); for(let i=next.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [next[i],next[j]]=[next[j],next[i]]; } setJam(next, 'הסדר עורבב'); },
    jFill(){ closeMore(); const pool=all().filter(x=>!jam.includes(x.id)&&hasChart(x.id)); const rest=all().filter(x=>!jam.includes(x.id)); for(let k=0;k<5;k++){ const p=(k<3&&pool.length)?pool:rest; if(!p.length)break; const i=Math.floor(Math.random()*p.length); const x=p.splice(i,1)[0]; const ri=rest.indexOf(x); if(ri>=0)rest.splice(ri,1); const pi=pool.indexOf(x); if(pi>=0)pool.splice(pi,1); jam.push(x.id);} saveJam(); },
    back: goBack,
    trU(){ trMap[s]=(trMap[s]||0)+1; if(trMap[s]>6)trMap[s]-=12; LS.set('tr',trMap); drawSheet(true); },
    trD(){ trMap[s]=(trMap[s]||0)-1; if(trMap[s]<-6)trMap[s]+=12; LS.set('tr',trMap); drawSheet(true); },
    fsU(){ st.fs=Math.min(56,st.fs+2); LS.set('fs2',st.fs); document.querySelector('.body').style.setProperty('--fs',st.fs+'px'); },
    fsD(){ st.fs=Math.max(14,st.fs-2); LS.set('fs2',st.fs); document.querySelector('.body').style.setProperty('--fs',st.fs+'px'); },
    scr(){ st.scrolling?stopScroll():startScroll(); },
    fixT(){ stopScroll(); st.fix = !st.fix; fixSel = null; drawSheet(true); }, fxDone(){ st.fix = false; fixSel = null; drawSheet(true); },
    fxR(){ fixMove(byId(s).lang==='en' ? 1 : -1); }, fxL(){ fixMove(byId(s).lang==='en' ? -1 : 1); },
    alOpen: openAlign, alCancel(){ alignStop(); $('#alDlg').close(); }, alRec: alignRecord, alStop(){ alRec && alRec.stop(); },
    fxName: fixRename, fxDel: fixDelete, fxFlip: fixFlip, fxUndo: fixUndoLast, fxExport: exportFixes,
    chCancel(){ chPending = null; $('#chDlg').close(); },
    inCancel(){ instrAt = null; $('#inDlg').close(); }, inDel: deleteInstr,
    spU(){ nudgeSpeed(1); }, spD(){ nudgeSpeed(-1); },
    dgT(){ st.diag=!st.diag; drawSheet(true); },
    twoT(){ st.two=!twoOn(); LS.set('two', st.two); drawSheet(true); },
    autoT(){ st.auto=!st.auto; LS.set('auto', st.auto); drawSheet(true); toast(st.auto ? 'בסוף שיר בסטליסט עוברים לשיר הבא' : 'מעבר אוטומטי כבוי'); },

    jamT(){ toggleJam(s); }, edit: openEditor,
    stageT(){ setStage(!st.stage); }, pickT(){ setPicking(!document.body.classList.contains('picking')); },
    filmT(){ openFilm(); },
    prevS(){ stepSong(-1); }, nextS(){ stepSong(1); },
    importBook(){ $('#book').showModal(); },
    srcOpen(){ $('#srcResult').textContent = srcIds.size ? `בדפדפן הזה שמורים דפי מקור ל־${srcIds.size} שירים.` : ''; $('#srcClear').hidden = !srcIds.size; $('#srcDlg').showModal(); },
    srcDone(){ $('#srcDlg').close(); },
    async srcClear(){
      if(!confirm(T('למחוק את כל דפי המקור מהדפדפן הזה? אי אפשר לבטל, אבל אפשר לייבא את החבילה שוב.'))) return;
      stopScroll();
      try { await SP.clearAll(); await refreshSources(); } catch { $('#srcResult').textContent='המחיקה נכשלה.'; return; }
      $('#srcResult').textContent = 'דפי המקור נמחקו מהדפדפן הזה. דפי האקורדים והעריכות שלכם נשארו.'; $('#srcClear').hidden = true;
      if(st.cur && !byId(st.cur)) openSong(hasChart('x1') ? 'x1' : PRACTICE.id); else { drawList(); if(st.cur) drawSheet(true); }
    },
    pgPrev(){ turnPage(-1); }, pgNext(){ turnPage(1); },
    zmU(){ st.zoom=Math.min(2.5, st.zoom+.5); drawSource(); }, zmD(){ st.zoom=Math.max(1, st.zoom-.5); drawSource(); },
    doneImport(){ $('#book').close(); },
    rand: randomSong, newSong(){ $('#nsForm').reset(); $('#ns').showModal(); },
    lyricsT: openLyrics, lyCancel(){ lyMerged = null; $('#lyDlg').close(); },
    edCancel: closeEditor, nsCancel(){ $('#ns').close(); }, edReset: resetChart,
    async shCopy(){ try { await navigator.clipboard.writeText($('#shLink').value); toast('הקישור הועתק'); } catch { $('#shLink').select(); toast('סמנו והעתיקו את הקישור'); } },
    async shNative(){ try { await navigator.share({title:'הסטליסט של הערב', url:$('#shLink').value}); } catch { /* cancelled */ } },
    shDone(){ $('#shareDlg').close(); },
    setLoad(){ if(incomingSet){ jam = incomingSet.slice(); incomingSet = null; st.tab='jam'; saveJam(); toast('הסטליסט נטען'); } $('#setDlg').close(); },
    setSkip(){ incomingSet = null; $('#setDlg').close(); },
  };
  if(act[id]) act[id]();
});
document.addEventListener('input', e=>{
  if(e.target.id==='q'){ if(st.tab==='rec') rec.q=e.target.value; else st.q=e.target.value; drawList(); }
});
document.addEventListener('change', e=>{
  if(e.target.id==='dur' && st.cur){
    const v = e.target.value.trim(), sec = parseDur(v);
    if(v && !sec){ toast('אורך שיר בדקות ושניות, למשל 3:45'); e.target.value = fmtDur(durMap[st.cur]); return; }
    if(sec) durMap[st.cur]=sec; else delete durMap[st.cur];
    LS.set('dur',durMap); drawSheet(true); drawList();
    toast(sec ? `הגלילה תימשך ${fmtDur(sec)} דקות` : 'הגלילה חזרה למהירות הידנית');
  }
  if(e.target.id==='pedal'){ st.pedal = e.target.value; LS.set('pedal', st.pedal); }
  if(e.target.id==='showSel'){ st.show = e.target.value; LS.set('show', st.show); drawSheet(true); }
  if(e.target.id==='namesSel'){ st.names = e.target.value; LS.set('names', st.names); drawSheet(true); }
  if(e.target.id==='instSel'){ st.inst = e.target.value; LS.set('inst', st.inst); drawSheet(true); }
  if(e.target.id==='themeSel'){ st.theme = e.target.value; LS.set('theme', st.theme); applyTheme(); drawSheet(true); }
  if(e.target.id==='bpm') setBpm(e.target.value);
  if(e.target.id==='sort'){ st.sort = e.target.value; LS.set('sort', st.sort); drawList(); }
  if(e.target.id==='srcDoc'){ stopScroll(); st.doc=+e.target.value; st.page=0; drawSource(); }
});
document.addEventListener('fullscreenchange', ()=>{ if(!document.fullscreenElement && st.stage) setStage(false); });
narrow.addEventListener('change', ()=>{ if(st.cur){ stopScroll(); drawSheet(true); } });
compactQ.addEventListener('change', ()=>{ if(st.cur) drawSheet(true); });
wide.addEventListener('change', ()=>{ if(st.cur && st.two == null) drawSheet(true); });
$('#ed').addEventListener('cancel', e=>{ e.preventDefault(); closeEditor(); });

/* Tabs: arrow keys move between them, forward in the reading direction. */
$('.tabs').addEventListener('keydown', e=>{
  const order = ['tLib','tJam','tRec'], i = order.indexOf(e.target.id); if(i < 0) return;
  const fwd = isRtl() ? 'ArrowLeft' : 'ArrowRight', back = isRtl() ? 'ArrowRight' : 'ArrowLeft';
  const d = {[fwd]:1, [back]:-1, Home:-9, End:9}[e.key]; if(d == null) return;
  e.preventDefault(); e.stopPropagation();
  const j = Math.max(0, Math.min(2, Math.abs(d) === 9 ? (d > 0 ? 2 : 0) : (i + d + 3) % 3));
  $('#'+order[j]).click(); $('#'+order[j]).focus();
});
/* Was the focused control reached by a tap or click (true) or by the Tab key (false)? */
let pointerFocus = true;
document.addEventListener('pointerdown', ()=>{ pointerFocus = true; }, true);
document.addEventListener('keydown', e=>{ if(e.key === 'Tab') pointerFocus = false; }, true);
/* ---------- placing chords from a recording (Music AI, through the server) ---------- */
let alRec = null, alStream = null, alPoll = null, alResult = null;
function alignStop(){
  clearTimeout(alPoll); alPoll = null;
  if(alRec && alRec.state !== 'inactive'){ alRec.onstop = null; alRec.stop(); }
  alRec = null; if(alStream){ alStream.getTracks().forEach(t=>t.stop()); alStream = null; }
}
const alSay = m => { $('#alInfo').textContent = T(m); };
async function openAlign(){
  const c = chartOf(st.cur); if(!c || !c.t) return;
  alignStop(); alResult = null; $('#alApply').hidden = true; alSay('');
  $('#alBody').innerHTML = `<p class="note">${T('בודק את השרת…')}</p>`;
  $('#alDlg').showModal();
  let on = false; try { on = (await (await fetch('/api/align')).json()).on; } catch { /* offline or a static host */ }
  if(!on){ $('#alBody').innerHTML = `<p class="note">${T('התיקון לפי הקלטה עוד לא מחובר. צריך להגדיר בשרת את MUSIC_AI_API_KEY (ההסבר ב-DEPLOY.md). עד אז אפשר להזיז אקורדים ביד: לחיצה ארוכה על אקורד.')}</p>`; return; }
  $('#alBody').innerHTML = `<div class="r alPick">
    <button type="button" class="btn red" id="alRec">● ${T('הקלטה')}</button>
    <label class="btn">${T('בחירת קובץ שמע')}<input type="file" id="alFile" accept="audio/*" hidden></label></div>
    <p class="hint">${T('כדאי להקליט את השיר מתחילתו, כשהשירה ברורה. הקלטה מהמיקסר עובדת הכי טוב.')}</p>`;
  $('#alFile').addEventListener('change', e=>{ const f = e.target.files[0]; if(f) alignSend(f); });
}
async function alignRecord(){
  try { alStream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}}); }
  catch { return alSay('אין גישה למיקרופון. אפשר לאשר אותה בדפדפן, או לבחור קובץ.'); }
  const parts = []; alRec = new window.MediaRecorder(alStream);
  alRec.ondataavailable = e => { if(e.data.size) parts.push(e.data); };
  alRec.onstop = () => { const b = new Blob(parts, {type: alRec.mimeType}); alignStop(); alignSend(b); };
  alRec.start(1000); const t0 = Date.now();
  $('#alBody').innerHTML = `<div class="r alPick"><button type="button" class="btn red on" id="alStop">■ ${T('עצירה ושליחה')}</button><span class="alTime" id="alTime">0:00</span></div>`;
  const tick = () => { if(!alRec) return; const s = Math.floor((Date.now()-t0)/1000), el = $('#alTime'); if(el) el.textContent = `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; if(s >= 900) return alRec.stop(); setTimeout(tick, 500); };
  tick();
}
/* Music AI takes wav, mp3 or m4a; anything else (a browser recording) becomes a small mono wav. */
async function toUpload(blob){
  const t = (blob.type || '').split(';')[0];
  if(/^audio\/(wav|x-wav|wave|mpeg|mp3|mp4|x-m4a|m4a)$/.test(t)) return {body: blob, type: t};
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer()); ctx.close();
  const rate = 22050, len = Math.ceil(buf.duration * rate), off = new window.OfflineAudioContext(1, len, rate);
  const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
  const pcm = (await off.startRendering()).getChannelData(0), out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const w = (o, s) => [...s].forEach((ch, i) => out.setUint8(o + i, ch.charCodeAt(0)));
  w(0,'RIFF'); out.setUint32(4, 36 + pcm.length*2, true); w(8,'WAVEfmt '); out.setUint32(16,16,true); out.setUint16(20,1,true); out.setUint16(22,1,true);
  out.setUint32(24,rate,true); out.setUint32(28,rate*2,true); out.setUint16(32,2,true); out.setUint16(34,16,true); w(36,'data'); out.setUint32(40,pcm.length*2,true);
  for(let i = 0; i < pcm.length; i++) out.setInt16(44 + i*2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  return {body: new Blob([out], {type:'audio/wav'}), type:'audio/wav'};
}
async function alignSend(blob){
  const id = st.cur, c = chartOf(id), song = byId(id); if(!c) return;
  $('#alBody').innerHTML = `<div class="alWait"><span class="spin" aria-hidden="true"></span><span id="alStage"></span></div>`;
  const stage = m => { const el = $('#alStage'); if(el) el.textContent = T(m); };
  try {
    stage('מכין את ההקלטה…');
    const up = await toUpload(blob);
    if(up.body.size > 60e6) throw new Error(T('ההקלטה ארוכה מדי (עד 60MB).'));
    const r1 = await fetch('/api/align', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({lyrics: C.lyricLines(c.t).join('\n'), lang: song.lang === 'en' ? 'en' : 'he'})});
    if(!r1.ok) throw new Error((await r1.json().catch(()=>({}))).error || r1.status);
    const {id: job} = await r1.json();
    stage('שולח ל-Music AI…');
    const r2 = await fetch('/api/align/' + job, {method:'POST', headers:{'Content-Type': up.type}, body: up.body});
    if(!r2.ok) throw new Error((await r2.json().catch(()=>({}))).error || r2.status);
    stage('Music AI מנתח את השיר. זה לוקח בערך דקה…');
    const t0 = Date.now();
    const poll = async () => {
      if(!$('#alDlg').open) return;
      let v; try { v = await (await fetch('/api/align/' + job)).json(); } catch { v = {state:'running'}; }
      if(v.state === 'failed') return alignFail(v.error);
      if(v.state !== 'done'){ if(Date.now() - t0 > 15*60e3) return alignFail('timeout'); alPoll = setTimeout(poll, 4000); return; }
      alignShow(id, v);
    };
    alPoll = setTimeout(poll, 3000);
  } catch(e){ alignFail(e.message); }
}
function alignFail(err){ $('#alBody').innerHTML = `<p class="note">${T('העיבוד לא הצליח.')} ${esc(String(err || ''))}</p>`; }
function alignShow(id, v){
  const c = chartOf(id); if(!c || st.cur !== id) return;
  const r = C.placeChords(c.t, v.chords || [], v.words || []);
  const pc = r.matched.ofWords ? Math.round(100 * r.matched.words / r.matched.ofWords) : 0;
  if(!r.moves.length){
    $('#alBody').innerHTML = `<p class="note">${pc < 40 ? T('ההקלטה לא תאמה מספיק את המילים בדף') + ` (${pc}%)` : T('כל האקורדים כבר במקום. אין מה להזיז.')}</p>`;
    return;
  }
  alResult = {id, text: r.text};
  const L = r.text.split('\n'), moved = new Set(r.moves.map(m=>m.to.li));
  const used = new Set(), rows = [...moved].sort((a,b)=>a-b).slice(0, 40).map(li => C.render(L[li], 0, names(keyOf(c), 0), used)).join('');
  $('#alBody').innerHTML = `<p>${r.moves.length} ${T('אקורדים יזוזו')} · ${T('מילים שזוהו')}: ${pc}%</p>
    <ul class="alList">${r.moves.slice(0, 60).map(m=>`<li><b dir="ltr">${esc(m.name)}</b> ${esc(m.from.word || '·')} ← <b>${esc(m.to.word)}</b></li>`).join('')}</ul>
    <div class="lyBox alPrev"><div class="txt show-all" dir="${byId(id).lang==='en'?'ltr':'rtl'}">${rows}</div></div>`;
  $('#alApply').hidden = false;
  if(pc < 60) alSay('חלק מהמילים לא זוהו. כדאי לעבור על התוצאה לפני שמחילים.');
}
$('#alForm').addEventListener('submit', e=>{
  e.preventDefault(); if(!alResult || alResult.id !== st.cur) return;
  const t = alResult.text; alResult = null;
  if(fixText(L=>{ L.splice(0, L.length, ...t.split('\n')); })){ $('#alDlg').close(); st.fix = true; fixSel = null; drawSheet(true); toast(T('האקורדים הוזזו. אפשר לבטל ב״ביטול פעולה״.')); }
});
$('#alDlg').addEventListener('close', alignStop);
/* ---------- film: the song runs across the screen ----------
   Hebrew songs enter from the left and travel right, songs in English enter from the right
   and travel left, so the next words always arrive from where the eye reads next. */
const film = {on:false, o:0, v:0, play:false, last:0, items:[], chords:[], len:0, rtl:true, raf:0, beat:0, id:null};
let filmSpd = LS.get('film', {});
function filmTrack(c, n, nm){
  const used = new Set(), out = [];
  const lines = String(c.t).replace(/\r/g,'').split('\n');
  for(const line of lines){
    if(!line.trim()){ if(out.length && out[out.length-1] !== '<i class="fgap"></i>') out.push('<i class="fgap"></i>'); continue; }
    const sec = C.section(line);
    if(sec !== null){ if(sec) out.push(`<span class="fsec">${esc(sec)}</span>`); continue; }
    if(/\[[^\]]+\]/.test(line)){
      const h = C.render(line, n, nm, used).replace(/^<div class="ly">/, '').replace(/<\/div>$/, '');
      out.push(`<span class="fline">${h}</span><i class="fsep"></i>`); continue;
    }
    if(C.chordLine(line)){
      const pills = line.split(/[\s|()]+/).filter(t=>t && C.isChord(t)).map(t=>`<b class="ch fpill">${esc(tp(t, n, nm))}</b>`).join('');
      if(pills) out.push(`<span class="fbars">${pills}</span><i class="fsep"></i>`); continue;
    }
    out.push(`<span class="fline"><span class="cp"><b class="ch"></b><span>${esc(line.trim())}</span></span></span><i class="fsep"></i>`);
  }
  return out.join('');
}
function openFilm(){
  const s = byId(st.cur), c = chartOf(st.cur); if(!s || !c || !c.t) return;
  stopScroll();
  const n0 = trMap[s.id]||0, uc = capoMap[s.id]||0, n = n0 - uc, nm = names(keyOf(c), n);
  film.rtl = s.lang !== 'en'; film.id = s.id; film.o = 0; film.play = false;
  let el = $('#film');
  if(!el){ el = document.createElement('div'); el.id = 'film'; document.body.append(el); }
  el.className = film.rtl ? 'rtl' : 'ltr'; el.dir = film.rtl ? 'rtl' : 'ltr'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T('סרט'));
  el.innerHTML = `<div class="fbg" aria-hidden="true"></div>
    <header class="fhead"><span class="ftitle" dir="auto">${esc(s.title)}</span><span class="fartist" dir="auto">${esc(s.artist||'')}</span><span class="fpart" id="fPart"></span></header>
    <div class="fstage" id="fStage"><div class="ftrack" id="fTrack" dir="${film.rtl?'rtl':'ltr'}">${filmTrack(c, n, nm)}<i class="fend"></i></div><div class="fhead-line" aria-hidden="true"></div></div>
    <div class="fnext" aria-live="off"><span>${T('הבא')}</span><b id="fNext" dir="ltr"></b></div>
    <div class="fcount" id="fCount" aria-hidden="true"></div>
    <div class="fbar"><i id="fProg"></i></div>
    <nav class="fctl">
      <button id="fBack" title="${T('להתחלה')}">⟲</button>
      <button id="fSlow" title="${T('לאט יותר')}">−</button>
      <button id="fPlay" class="fplay">▶</button>
      <button id="fFast" title="${T('מהר יותר')}">+</button>
      <span id="fSpd" class="fspd" dir="ltr"></span>
      <button id="fClose" title="${T('סגירה')}">✕</button>
    </nav>`;
  film.on = true; document.body.classList.add('filming');
  try { if(!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(()=>{}); } catch { /* optional */ }
  keepAwake(true);
  requestAnimationFrame(()=>{ filmMeasure(); filmDraw(); });
  el.querySelector('.fctl').addEventListener('click', e=>{
    const b = e.target.closest('button'); if(!b) return;
    ({fBack(){ film.o = 0; filmDraw(); }, fSlow(){ filmSpeed(1/1.12); }, fFast(){ filmSpeed(1.12); }, fPlay(){ filmToggle(); }, fClose: closeFilm})[b.id]?.();
  });
  /* drag to wind the film back and forth */
  const stage = $('#fStage'); let drag = null;
  stage.addEventListener('pointerdown', e=>{ drag = {x:e.clientX, o:film.o, was:film.play}; film.play = false; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e=>{ if(!drag) return; const dx = e.clientX - drag.x; film.o = Math.max(0, Math.min(film.len, drag.o + (film.rtl ? dx : -dx))); filmDraw(); });
  const up = ()=>{ if(!drag) return; const moved = Math.abs(film.o - drag.o) > 4; if(!moved) filmToggle(); else if(drag.was) filmToggle(true); drag = null; };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
}
function filmMeasure(){
  const tr = $('#fTrack'), W = tr.scrollWidth, base = tr.getBoundingClientRect();
  const pos = el => { const r = el.getBoundingClientRect(); return film.rtl ? {a: base.right - r.right, b: base.right - r.left} : {a: r.left - base.left, b: r.right - base.left}; };
  if(!tr.dataset.words){ tr.dataset.words = 1;
    tr.querySelectorAll('.cp > span').forEach(sp=>{ sp.innerHTML = sp.textContent.split(/(\s+)/).map(w=>w.trim() ? `<span class="fw">${esc(w)}</span>` : esc(w)).join(''); }); }
  film.items = [...tr.querySelectorAll('.fw, .fpill, .fsec')].map(el=>({el, ...pos(el), sec: el.classList.contains('fsec') ? el.textContent : null}));
  film.chords = [...tr.querySelectorAll('.ch')].filter(b=>b.textContent.trim()).map(el=>({el, ...pos(el), name: el.textContent}));
  film.len = Math.max(1, W - $('#fStage').clientWidth * 0.3);
  const dur = durMap[film.id], bpm = bpmOf(film.id);
  film.v = filmSpd[film.id] || (dur ? film.len / dur : Math.max(60, Math.min(260, (bpm || 96) * 1.35)));
  film.beat = bpm ? 60 / bpm : 0;
  document.documentElement.style.setProperty('--fbeat', (film.beat || 0.6) + 's');
}
function filmSpeed(f){ film.v = Math.max(20, Math.min(900, film.v * f)); filmSpd[film.id] = Math.round(film.v); LS.set('film', filmSpd); filmDraw(); }
function filmToggle(force){
  const go = force != null ? force : !film.play;
  if(go && !film.play && film.o === 0 && !film.counted){ return filmCount(); }
  film.play = go; film.last = performance.now(); $('#fPlay').textContent = go ? '❚❚' : '▶';
  if(go){ cancelAnimationFrame(film.raf); film.raf = requestAnimationFrame(filmTick); }
}
/* a count-in before the first line: on the beat when the song has a tempo */
function filmCount(){
  const el = $('#fCount'), step = (film.beat || 0.75) * 1000; let k = 4;
  film.counted = true;
  const tick = ()=>{ if(!film.on) return; if(k === 0){ el.textContent = ''; el.classList.remove('go'); return filmToggle(true); }
    el.textContent = k; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); k--; setTimeout(tick, step); };
  tick();
}
function filmTick(now){
  if(!film.on || !film.play) return;
  const dt = Math.min(0.1, (now - film.last) / 1000); film.last = now;
  film.o = Math.min(film.len, film.o + film.v * dt);
  filmDraw();
  if(film.o >= film.len){ film.play = false; $('#fPlay').textContent = '▶'; film.counted = false; return; }
  film.raf = requestAnimationFrame(filmTick);
}
function filmDraw(){
  const tr = $('#fTrack'); if(!tr) return;
  tr.style.transform = `translate3d(${film.rtl ? film.o : -film.o}px,0,0)`;
  let part = '', next = '';
  for(const it of film.items){
    const st2 = it.b < film.o ? 'past' : it.a <= film.o ? 'now' : '';
    if(it.el.dataset.f !== st2){ it.el.dataset.f = st2; }
    if(it.sec && it.a <= film.o) part = it.sec;
  }
  let cur = -1; film.chords.forEach((c, i)=>{ if(c.a <= film.o + 6) cur = i; });
  film.chords.forEach((c, i)=>{ c.el.classList.toggle('fnow', i === cur); if(!next && c.a > film.o + 6) next = c.name; });
  $('#fPart').textContent = part; $('#fNext').textContent = next;
  $('#fProg').style.width = (100 * film.o / film.len).toFixed(2) + '%';
  $('#fSpd').textContent = Math.round(film.v) + ' px/s';
}
function closeFilm(){
  film.on = false; film.play = false; film.counted = false; cancelAnimationFrame(film.raf);
  document.body.classList.remove('filming'); $('#film')?.remove();
  if(document.fullscreenElement && !st.stage) document.exitFullscreen().catch(()=>{});
}
/* keys and pedals while the film runs */
document.addEventListener('keydown', e=>{
  if(!film.on) return;
  const step = $('#fStage').clientWidth * 0.25, fwd = film.rtl ? 'ArrowLeft' : 'ArrowRight', bk = film.rtl ? 'ArrowRight' : 'ArrowLeft';
  const k = e.key; let used = true;
  if(k === 'Escape') closeFilm();
  else if(k === ' ' || k === 'Enter') filmToggle();
  else if(k === 'PageDown' || k === fwd){ film.o = Math.min(film.len, film.o + step); filmDraw(); }
  else if(k === 'PageUp' || k === bk){ film.o = Math.max(0, film.o - step); filmDraw(); }
  else if(k === '+' || k === '=') filmSpeed(1.12);
  else if(k === '-' || k === '_') filmSpeed(1/1.12);
  else if(k === 'Home'){ film.o = 0; filmDraw(); }
  else used = false;
  if(used){ e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
window.addEventListener('resize', ()=>{ if(film.on){ const f = film.o / film.len; filmMeasure(); film.o = f * film.len; filmDraw(); } });
/* Keys and page-turner pedals drive the song wherever the focus was left by a tap.
   A button reached with the keyboard (focus-visible) still takes Space and Enter itself. */
document.addEventListener('keydown', e=>{
  if(e.key==='Escape' && document.body.classList.contains('picking') && !document.querySelector('dialog[open]')){ setPicking(false); $('#pickT')?.focus(); return; }
  if(e.target.closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return;
  if(e.key==='Escape' && st.stage){ setStage(false); return; }
  if(st.fix && (e.ctrlKey || e.metaKey) && e.key==='z'){ e.preventDefault(); return fixUndoLast(); }
  if(st.fix && fixSel && !e.ctrlKey && !e.metaKey && !e.altKey){
    const rtl = byId(st.cur)?.lang !== 'en';
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){ e.preventDefault(); return fixMove((e.key==='ArrowRight') === rtl ? -1 : 1); }
    if(e.key==='Delete' || e.key==='Backspace'){ e.preventDefault(); return fixDelete(); }
    if(e.key==='Enter'){ e.preventDefault(); return fixRename(); }
    if(e.key==='Escape'){ fixSel = null; return drawSheet(true); }
  }
  if(e.ctrlKey || e.metaKey || e.altKey || !st.cur) return;
  const ctl = e.target.closest('button,summary,a');
  const viaKeyboard = ctl && !pointerFocus;
  if(viaKeyboard && (e.key===' ' || e.key==='Enter')) return;
  /* A focused tab, scanned page or chord row keeps the arrows for panning sideways. */
  if((e.key==='ArrowLeft' || e.key==='ArrowRight') && e.target.closest('.gtab,.srcpage,.pairs')) return;
  /* Pedals leave the song list alone, and do nothing while the phone shows the list instead of the song. */
  if((e.key==='PageDown' || e.key==='PageUp') && (e.target.closest('.side') || !$('#sheet').offsetParent)) return;
  let handled = true;
  switch(e.key){
    case '+': case '=': nudgeSpeed(1); break;
    case '-': case '_': nudgeSpeed(-1); break;
    case ' ': st.scrolling ? stopScroll() : startScroll(); break;
    case 'PageDown': pedal(1); break;
    case 'PageUp': pedal(-1); break;
    /* Arrows change song only when there is one to go to; otherwise they scroll as usual. */
    case 'ArrowLeft': handled = stepSong(isRtl() ? 1 : -1); break;
    case 'ArrowRight': handled = stepSong(isRtl() ? -1 : 1); break;
    default: handled = false;
  }
  if(handled){ e.preventDefault(); if(ctl && !viaKeyboard) ctl.blur(); }
});
/* Going back a scanned page starts at its bottom, once its image has a height. */
function toPageEnd(el){
  const img = $('#srcpane img'), go = ()=>{ el.scrollTop = el.scrollHeight; };
  if(!img || img.complete) go(); else img.addEventListener('load', go, {once:true});
}
$('#sheet').addEventListener('wheel', ()=>{ if(st.scrolling){ acc=0; } }, {passive:true});
$('#edForm').addEventListener('submit', saveChart);
$('#lyForm').addEventListener('submit', saveLyrics);
$('#liveForm').addEventListener('submit', e=>{ e.preventDefault(); $('#liveDlg').close(); if(live.mode === 'lead') liveSend(); });
$('#lyText').addEventListener('input', ()=>{ clearTimeout(lyTimer); lyTimer = setTimeout(previewLyrics, 200); });
$('#chForm').addEventListener('submit', e=>{ e.preventDefault(); submitChord(); });
$('#inForm').addEventListener('submit', saveInstr);
$('#sheet').addEventListener('keydown', e=>{ const r = st.fix && e.key==='Enter' && e.target.closest('.instr'); if(r){ e.preventDefault(); openInstr({edit:+r.dataset.instr}); } });
$('#sheet').addEventListener('click', e=>{
  const sec = st.practice && !st.fix && e.target.closest('.txt .sec');
  if(sec){ loopPart = loopPart === sec.textContent ? null : sec.textContent; document.querySelectorAll('.txt .sec').forEach(x=>x.classList.toggle('loop', x.textContent === loopPart)); toast(loopPart ? T('חוזרים על: ') + loopPart : T('בלי חזרה')); if(loopPart && !st.scrolling) startScroll(); return; }
  if(!st.fix || e.target.closest('button,a,summary')) return;
  if(fixDragged){ fixDragged = false; return; }
  const ir = e.target.closest('.instr'); if(ir) return openInstr({edit:+ir.dataset.instr});
  const ch = e.target.closest('.fixln .ch[data-ci]');
  if(ch){
    const sel = {li:+ch.closest('.fixln').dataset.li, ci:+ch.dataset.ci};
    fixSel = fixSel && fixSel.li===sel.li && fixSel.ci===sel.ci ? null : sel;
    return drawSheet(true);
  }
  const hit = caretOffset(e.clientX, e.clientY);
  if(hit && fixSel) return fixMoveTo(fixSel, hit.pos, hit.li);
  if(hit) return askChord('הוספת אקורד', '', name=>fixApply(hit.li, ln=>{ const c = {pos:hit.pos, name}; ln.chords.push(c); return c; }));
  if(fixSel){ fixSel = null; drawSheet(true); }
});
$('#sheet').addEventListener('pointerdown', e=>{
  const ch = st.fix && e.target.closest('.fixln .ch[data-ci]'); if(!ch) return;
  fixDrag = {ch, x:e.clientX, y:e.clientY, moved:false, sel:{li:+ch.closest('.fixln').dataset.li, ci:+ch.dataset.ci}};
  try { ch.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
});
$('#sheet').addEventListener('pointermove', e=>{
  if(!fixDrag) return; const dx = e.clientX - fixDrag.x, dy = e.clientY - fixDrag.y;
  if(Math.hypot(dx, dy) > 6) fixDrag.moved = true;
  if(fixDrag.moved) fixDrag.ch.style.transform = `translate(${dx}px,${dy}px)`;
});
const endFixDrag = e=>{
  if(!fixDrag) return; const d = fixDrag; fixDrag = null; d.ch.style.transform = '';
  if(!d.moved || e.type === 'pointercancel') return;
  fixDragged = true; setTimeout(()=>{ fixDragged = false; }, 300);
  const r = d.ch.nextElementSibling.getBoundingClientRect(), dy = e.clientY - d.y;
  const hit = caretOffset(e.clientX, r.top + r.height/2 + dy);
  if(hit) fixMoveTo(d.sel, hit.pos, hit.li);
};
$('#sheet').addEventListener('pointerup', endFixDrag);
let pressT = null;
$('#sheet').addEventListener('pointerdown', e=>{
  if(st.fix) return; const ch = e.target.closest('.txt .ly .ch'); if(!ch || !ch.textContent.trim()) return;
  const x = e.clientX, y = e.clientY;
  pressT = setTimeout(()=>{ pressT = null; fixFromPlay(ch); }, 550);
  const cancel = ev=>{ if(ev.type !== 'pointermove' || Math.hypot(ev.clientX - x, ev.clientY - y) > 10){ clearTimeout(pressT); pressT = null; off(); } };
  const off = ()=>['pointerup','pointercancel','pointermove'].forEach(t=>window.removeEventListener(t, cancel));
  ['pointerup','pointercancel','pointermove'].forEach(t=>window.addEventListener(t, cancel));
});
$('#sheet').addEventListener('contextmenu', e=>{ if(!st.fix && e.target.closest('.txt .ly .ch')) e.preventDefault(); });
$('#sheet').addEventListener('pointercancel', endFixDrag);
$('#nsForm').addEventListener('submit', e=>{
  e.preventDefault();
  const s = {title:$('#nsTitle').value.trim().slice(0,120), artist:$('#nsArtist').value.trim().slice(0,120), lang:$('#nsLang').value==='en'?'en':'he', at:Date.now(), by:null};
  if(!s.title) return;
  s.id='u-'+crypto.randomUUID(); s.plays=1;
  const next = [s, ...added];
  if(!LS.set('songs',next)) return;
  added = next;
  $('#ns').close();
  st.tab='lib'; st.q=''; st.f='all'; $('#q').value=''; openSong(s.id, {push:true}); openEditor();
});

/* ---------- importing ChordPro files and exported fixes ---------- */
function importBooks(files, overwrite) {
  return Promise.all(files.map(f => f.text().then(text => ({f, text})))).then(read => {
    const next = {...localCharts}, imported = [], replaced = [], skipped = [];
    for (const {f, text} of read) {
      const entries = parseSongbook(text, f.name.replace(/\.[^.]+$/,''));
      if (!entries.length) skipped.push(f.name);
      for (const item of entries) {
        const matches = all().filter(s=>norm(s.title) === norm(item.title));
        const artists = matches.filter(s=>norm(s.artist) === norm(item.artist));
        const match = item.artist ? (artists.length === 1 ? artists[0] : null) : (matches.length === 1 ? matches[0] : null);
        if (!match || item.t.length > 60000 || (next[match.id] && !overwrite)) { skipped.push(item.title); continue; }
        if (next[match.id]) replaced.push(match.id);
        next[match.id] = {t:item.t, k:item.k, capo:item.capo, note:item.note, at:Date.now(), by:null};
        imported.push(match.id);
      }
    }
    if (imported.length) {
      if (!LS.set('charts', next)) { $('#importResult').textContent = 'אין מספיק מקום בדפדפן לשמור את הדפים.'; return; }
      localCharts = next; imported.forEach(pushShared);
      openSong(imported[0], {push:true});
    }
    $('#importResult').textContent = 'נוספו ' + imported.length + ' דפי נגינה' + (replaced.length ? ` (${replaced.length} החליפו עריכה קודמת)` : '') + '.' +
      (skipped.length ? ' דפים שדולגו עקב התאמה חסרה, עריכה קיימת או קובץ שאינו נתמך: ' + skipped.join(' · ') : '');
  });
}
$('#bookFiles').addEventListener('change', async e=>{
  const input=e.target, files=Array.from(input.files);
  if (!files.length) return;
  input.disabled=true;
  try { await importBooks(files, $('#bookOver').checked); }
  catch { $('#importResult').textContent='הייבוא נכשל. בדקו את הקבצים ואת שטח האחסון בדפדפן.'; }
  finally { input.disabled=false; input.value=''; }
});
$('#srcFiles').addEventListener('change', async e=>{
  const input=e.target, files=Array.from(input.files);
  if (!files.length) return;
  input.disabled=true; $('#srcResult').textContent='קורא את החבילה…';
  try { await importSources(files); $('#srcClear').hidden = !srcIds.size; }
  catch { $('#srcResult').textContent='שמירת דפי המקור נכשלה. בדקו את הקבצים ואת שטח האחסון בדפדפן.'; }
  finally { input.disabled=false; input.value=''; }
});

/* ---------- boot ---------- */
applyTheme();
$('#sort').innerHTML = SORTS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
drawList();
const hm = location.hash.match(/^#song-([A-Za-z0-9_-]+)$/);
const hs = location.hash.match(/^#set=([A-Za-z0-9_,-]{1,4000})$/);
const startId = hasChart('x1') ? 'x1' : PRACTICE.id;
if(hm && byId(hm[1])) openSong(hm[1]);
else openSong(startId, {read: !narrow.matches, noListScroll: true});
if(hs){ history.replaceState(null, '', location.pathname + location.search); offerSet(hs[1].split(',').filter(Boolean)); }
recInit();
liveInit();
drawEvent();
$('#evForm').addEventListener('submit', e=>{ e.preventDefault(); saveEvent(false); });
refreshSources().then(()=>{
  drawList();
  if(hm && byId(hm[1]) && st.cur !== hm[1]) openSong(hm[1]);
  else if(st.cur && srcIds.has(st.cur)) drawSheet(true);
}).catch(()=>{});
/* Offline: the site caches itself so it opens without a network at rehearsal. */
if('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')){
  window.addEventListener('load', ()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
}
})();
/* A tap outside the song list closes it again. */
document.addEventListener('pointerdown', e=>{
  if(document.body.classList.contains('picking') && !e.target.closest('#side,#pickT,dialog,.toast')) setPicking(false);
}, true);
