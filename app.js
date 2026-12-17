/* The jam room app: library, setlist, song sheet, chord fixing, source pages and recordings.
   Chord logic lives in chords.js, the catalog in songs.js and the band charts in charts.js. */
(function () {
'use strict';
const C = window.Chords;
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
let trMap = LS.get('tr', {});
/* Per-song scrolling: a saved speed, or the song's length so the page ends with the song. */
/* Speed levels 1-12. Levels 1-2 are slower than anything before; older saved levels (1-10) move up by two. */
let spdMap = LS.get('spd2', null);
if(!spdMap){ spdMap = {}; for(const [k,v] of Object.entries(LS.get('spd', {}))) spdMap[k] = Math.min(12, (+v||4)+2); LS.set('spd2', spdMap); }
const SPD_DEFAULT = 6, SPD_MAX = 12;
const speedPx = v => v===1 ? 4 : v===2 ? 9 : 8 + (v-2)*9;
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
  view:LS.get('view','source'), doc:0, page:0, zoom:1};
const twoOn = () => st.two == null ? (wide.matches || (st.stage && !narrow.matches)) : st.two;

/* Songs and page images from a local source package (IndexedDB, see sources.js). */
let pkgSongs = [];
let srcIds = new Set();
const SP = window.SourcePages;

const all = () => [base.find(s=>s.id==='x1'), ...added, ...pkgSongs.filter(s=>!baseIds.has(s.id)), ...base.filter(s=>s.id!=='x1')].filter(Boolean);
const byId = id => id === PRACTICE.id ? PRACTICE : all().find(s => s.id === id);
const chartOf = id => localCharts[id] || (id === PRACTICE.id ? PRACTICE_CHART : SEED[id]) || null;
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
    localCharts = next;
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
  localCharts = next; fixSel = null;
  drawSheet(true);
}
const fixMove = d => fixSel && fixApply(fixSel.li, ln=>{ const c = ln.chords[fixSel.ci]; if(c) c.pos += d; return c; });
const fixMoveTo = (sel, pos) => fixApply(sel.li, ln=>{ const c = ln.chords[sel.ci]; if(c) c.pos = pos; return c; });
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
    <button class="btn" id="fxUndo" ${undoCount(st.cur) ? '' : 'disabled'}>ביטול פעולה</button><button class="btn" id="fxExport">ייצוא תיקונים</button><button class="btn red" id="fxDone">סיום</button></div>`;
}

/* ---------- list ---------- */
const FILTERS = [['all','הכול'],['he','ישראלי'],['en','לועזי'],['ready','עם דף נגינה'],['src','עם דף מקור'],['hot','הכי מנוגנים']];
const SORTS = [['ready','דפי נגינה קודם'],['az','לפי שם'],['artist','לפי אמן'],['recent','נפתחו לאחרונה']];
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
    return !q || norm(s.title+' '+s.artist).includes(q);
  });
  const by = {
    ready: (a,b)=>hasChart(b.id)-hasChart(a.id),
    az: (a,b)=>collator.compare(a.title,b.title),
    artist: (a,b)=>collator.compare(a.artist||'',b.artist||'') || collator.compare(a.title,b.title),
    recent: (a,b)=>(opens[b.id]?.at||0)-(opens[a.id]?.at||0) || hasChart(b.id)-hasChart(a.id),
  }[st.sort] || (()=>0);
  return v.sort(by);
}
function rowHtml(s, i){
  const c = chartOf(s.id), inJam = jam.includes(s.id), lang = s.lang==='en' ? ' lang="en"' : '';
  const k = (c && c.t && c.t.trim() ? `<span class="bad k">${esc(c.k||'אקורדים')}</span>` : '')
    + (srcIds.has(s.id) ? ' <span class="bad src">מקור</span>' : '');
  const lead = i!=null ? `<span class="jnum">${i+1}</span>` : '';
  const tail = i!=null
    ? `<button class="mv" data-up="${i}">${ico('▲','העברה למעלה: '+esc(s.title))}</button><button class="mv" data-down="${i}">${ico('▼','העברה למטה: '+esc(s.title))}</button><button class="add in" data-rm="${esc(s.id)}">${ico('×','הסרה מהסטליסט: '+esc(s.title))}</button>`
    : `<button class="add ${inJam?'in':''}" data-jam="${esc(s.id)}" title="${inJam?'כבר בסטליסט':'להוסיף לסטליסט של הערב'}">${ico(inJam?'✓':'+', (inJam?'בסטליסט: ':'הוספה לסטליסט: ')+esc(s.title))}</button>`;
  return `<li class="row ${st.cur===s.id?'cur':''}">${lead}<button class="open" data-open="${esc(s.id)}"><b><bdi${lang}>${esc(s.title)}</bdi> ${k}</b><span${lang}>${esc(s.artist)}</span></button>${tail}</li>`;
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
  $('#jc').textContent = jam.length ? String(jam.length) : '';
  $('#findBox').hidden = st.tab==='jam' || (st.tab==='rec' && !rec.jams.length);
  $('#chips').hidden = $('#sortBox').hidden = st.tab!=='lib';
  $('.metalinks').hidden = st.tab==='rec';
  const qv = st.tab==='rec' ? rec.q : st.q;
  if($('#q').value !== qv) $('#q').value = qv;
  $('#q').placeholder = st.tab==='rec' ? 'חיפוש לפי תאריך או שם…' : 'חיפוש שיר או אמן…';
  $('#q').setAttribute('aria-label', st.tab==='rec' ? 'חיפוש הקלטה' : 'חיפוש שיר או אמן');
  if(st.tab==='rec') return drawRec();
  if(st.tab==='lib'){
    if(st.f==='src' && !srcIds.size) st.f='all';
    $('#chips').innerHTML = FILTERS.filter(([k])=>k!=='src'||srcIds.size).map(([k,l])=>`<button class="chip ${st.f===k?'on':''}" data-f="${k}" aria-pressed="${st.f===k}">${l}</button>`).join('');
    $('#sort').value = st.sort;
    const v = visible(), withSrc = v.filter(s=>srcIds.has(s.id)).length;
    $('#count').textContent = `${v.length} שירים · ${v.filter(s=>hasChart(s.id)).length} עם דף נגינה` + (withSrc ? ` · ${withSrc} עם דף מקור` : '');
    $('#list').innerHTML = v.length ? v.map(s=>rowHtml(s)).join('') : `<li class="empty">לא נמצא. אפשר להוסיף אותו עם "שיר חדש" למעלה.</li>`;
  } else {
    const js = jam.map(byId).filter(Boolean);
    $('#count').textContent = js.length ? `${js.length} שירים בתור` : '';
    $('#list').innerHTML = `<li class="jtools"><button class="btn red" id="jPlay" ${js.length?'':'disabled'}>להתחיל מהראשון</button><button class="btn" id="jShare" ${js.length?'':'disabled'}>שיתוף</button><button class="btn" id="jShuf" ${js.length>1?'':'disabled'}>ערבוב</button><button class="btn" id="jFill">להוסיף 5 אקראיים</button><button class="btn" id="jClear" ${js.length?'':'disabled'}>ניקוי</button></li>`
      + (js.length ? js.map((s,i)=>rowHtml(s,i)).join('') : `<li class="empty">התור ריק. מוסיפים שירים עם + ברשימה או בדף השיר, והם מופיעים כאן לפי הסדר.</li>`);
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
  const c = chartOf(s.id), n = trMap[s.id]||0, k0 = keyOf(c), nm = names(k0, n), used = new Set();
  const body = c && c.t && c.t.trim() ? (st.fix ? C.render(c.t, 0, names(k0, 0), used, FIX) : C.render(c.t, n, nm, used)) : '';
  const key = k0 ? tp(k0, n, nm) : '', guessed = c && !c.k && k0;
  const ji = jam.indexOf(s.id);
  const q = enc(s.title.replace(/\(.*?\)/g,'') + ' ' + (s.artist.includes('להשלים')?'':s.artist.split('/')[0]));
  const links = s.id===PRACTICE.id ? '' : `<div class="links">
    <a href="https://www.tab4u.com/resultsSimple?tab=songs&q=${enc(s.title.replace(/\(.*?\)/g,'').trim())}" target="_blank" rel="noopener">Tab4U</a>
    <a href="https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}" target="_blank" rel="noopener">Ultimate Guitar</a>
    <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">YouTube</a>
    <a href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener">Spotify</a></div>`;
  const src = localCharts[s.id] ? 'local' : SEED[s.id] ? 'seed' : '';
  const hasSrc = srcIds.has(s.id), view = viewFor(s.id);
  const credit = view==='source' ? 'מילים ואקורדים מדף המקור' : src==='local' ? 'גרסה אישית' : s.id===PRACTICE.id ? 'מילים וליווי מקוריים לתרגול' : s.id==='x1' && body ? 'ליווי מוצע לג׳אם' : s.id==='e91' && body ? 'האקורדים של לירון' : src==='seed' ? 'דף הנגינה של הלהקה' : body ? 'שלד אקורדים' : hasSrc ? 'דף מקור בלבד' : 'טרם נוסף דף נגינה';
  const seg = hasSrc ? `<div class="grp seg" role="group" aria-label="מה להציג">${[['chart','דף אקורדים'],['source','דף מקור'],['both','זה לצד זה']]
    .map(([v,l])=>`<button data-view="${v}" class="${v==='both'?'wideonly':''}" aria-pressed="${view===v}">${l}</button>`).join('')}</div>` : '';
  const diagrams = [...used].map(box).join('');
  const showSettings = keepScroll && el.querySelector('.settings')?.open;
  const compact = compactQ.matches, lang = s.lang==='en' ? 'en' : 'he';
  const fsGrp = `<div class="grp" ${view==='source'?'hidden':''}><button id="fsD">${ico('א−','הקטנת הכתב')}</button><button id="fsU">${ico('א+','הגדלת הכתב')}</button></div>`;
  const fixBtn = body && view!=='source' ? `<button id="fixT" class="btn ${st.fix?'on':''}" aria-pressed="${!!st.fix}">תיקון אקורדים</button>` : '';
  const editBtn = `<button id="edit" class="btn">${body?'עריכה':'הוספת מילים ואקורדים'}</button>` + (view!=='source' ? `<button id="lyricsT" class="btn">הוספת מילים</button>` : '');
  const two = twoOn();
  el.innerHTML = `
    <div class="head">
      <button class="back" id="back">ספריית שירים</button>
      <div class="songline"><div class="ttl"><h1 dir="auto" lang="${lang}">${esc(s.title)}</h1><div class="by" lang="${lang}">${esc(s.artist)}</div></div>
      <button id="jamT" class="btn setbtn">${ji>=0?'✓ בסטליסט':'+ לסטליסט'}</button></div>
      <div class="songinfo"><span class="chartkind">${credit}</span>${key && view!=='source'?`<span>${hasSrc?'סולם דף האקורדים':'סולם'} <b dir="ltr">${esc(key)}</b>${guessed&&!n?' <small>(משוער)</small>':''}</span>`:''}${c?.capo && view!=='source'?`<span>קאפו ${esc(c.capo)}</span>`:''}${c?.note?`<span class="songnote">${esc(c.note)}</span>`:''}</div>
    </div>
    <div class="bar"><div class="ctl">${seg}
      <div class="grp" ${view==='source'?'hidden':''}><button id="trD">${ico('−','חצי טון למטה')}</button><span class="v" id="trV">${n?'סולם '+esc(key||n):'סולם מקורי'}</span><button id="trU">${ico('+','חצי טון למעלה')}</button></div>
      <button id="scr" class="btn scrollbtn" aria-pressed="${st.scrolling}">${st.scrolling?'עצירה':'גלילה'}</button>
      <div class="grp spdgrp"><button id="spD" ${durMap[s.id]?'disabled':''}>${ico('−','גלילה איטית יותר')}</button><span class="v" id="spV">${speedLabel(s.id)}</span><button id="spU" ${durMap[s.id]?'disabled':''}>${ico('+','גלילה מהירה יותר')}</button></div>
      ${compact ? '' : fsGrp}
      <button id="stageT" class="btn ${st.stage?'on':''}" aria-pressed="${st.stage}">${st.stage?'יציאה ממסך מלא':'מסך מלא'}</button>
      ${compact ? '' : fixBtn + editBtn}
      <details class="settings" ${showSettings?'open':''}><summary>${compact?'עוד':'תצוגה'}</summary><div class="settingsbox">
      ${compact ? `<div class="full row2">${fsGrp}${fixBtn}${editBtn}</div>` : ''}
      <label for="dur">אורך השיר</label><input id="dur" inputmode="numeric" autocomplete="off" placeholder="3:45" value="${fmtDur(durMap[s.id])}" aria-describedby="durHint">
      <p class="hint" id="durHint">${durMap[s.id]?'הגלילה מותאמת לאורך השיר ומסתיימת איתו.':'עם אורך השיר הגלילה מסתיימת יחד איתו. בלי אורך, המהירות נקבעת בכפתורי + ו־− (גם במקלדת) ונשמרת לשיר הזה.'}</p>
      <label for="pedal">דוושה / מקש עמוד</label><select id="pedal"><option value="page" ${st.pedal==='page'?'selected':''}>גלילת מסך</option><option value="song" ${st.pedal==='song'?'selected':''}>שיר הבא</option><option value="scroll" ${st.pedal==='scroll'?'selected':''}>התחלה ועצירה</option></select>
      <button class="btn ${st.diag?'on':''}" aria-pressed="${st.diag}" id="dgT">תרשימי אקורדים</button><button class="btn ${two?'on':''}" aria-pressed="${two}" id="twoT">שני טורים</button>
      <button class="btn ${st.auto?'on':''}" aria-pressed="${st.auto}" id="autoT">מעבר אוטומטי לשיר הבא</button><button class="btn ${st.dark?'on':''}" aria-pressed="${st.dark}" id="darkT">תצוגה כהה</button></div></details>
    </div></div>
    <div class="body view-${view}" style="--fs:${st.fs}px">
    ${hasSrc && view!=='chart' ? `<section class="srcpane" id="srcpane" aria-label="דף מקור"></section>` : ''}
    <div class="chartpane" ${view==='source'?'hidden':''}>
    ${body && st.diag && diagrams?`<aside class="chordrack"><h2>אקורדים לשיר</h2><p>${c?.capo ? `צורות עם קאפו ${esc(c.capo)}. ` : ''}לחצו על אקורד להאזנה</p><div class="diag">${diagrams}</div></aside>`:''}
    <div class="score">${body?`<div class="txt ${two?'two':''}" dir="${s.lang==='en'?'ltr':'rtl'}" lang="${lang}">${body}</div>`:'<p class="note">אפשר להוסיף לשיר מילים ואקורדים משלכם בעריכה, או לייבא דף נגינה שיש לכם רשות להשתמש בו.</p>'}</div>
    </div>
    <footer>${links}</footer></div>${(()=>{ const L = setList(), li = L.indexOf(s.id); return li>=0 ? navHtml(li, L) : ''; })()}${st.fix && body ? fixBar() : ''}`;
  if(!keepScroll) el.scrollTop = 0;
  if(hasSrc && view!=='chart') drawSource();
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
function openSong(id, opts={}){
  if(!byId(id)) return;
  if(st.cur !== id){ st.doc = 0; st.page = 0; st.fix = false; fixSel = null; }
  st.cur = id; stopScroll();
  const hash = '#song-'+id;
  if(opts.push && location.hash !== hash){ history.pushState({song:id}, '', hash); navDepth++; }
  else if(!opts.fromHistory && opts.read !== false && location.hash !== hash) history.replaceState({song:id}, '', hash);
  if(opts.read !== false){ document.body.classList.add('reading'); keepAwake(true); }
  if(id !== PRACTICE.id){ const o = opens[id] || {n:0}; opens = {...opens, [id]:{n:o.n+1, at:Date.now()}}; LS.set('opens', opens); }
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
  if(el.scrollTop + el.clientHeight >= el.scrollHeight - 2){
    advanceScroll();
    return;
  }
  raf=requestAnimationFrame(step);
}
/* Full-screen reading: only the lyrics and the bar; song list, header and chord tools are hidden. */
function setStage(on){
  st.stage = on; if(on) st.fix = false;
  document.body.classList.toggle('stage', on);
  const el = document.documentElement;
  try {
    if(on && !document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(()=>{});
    if(!on && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  } catch { /* full screen is optional */ }
  if(st.cur) drawSheet(true);
}
function speedLabel(id){ return durMap[id] ? 'לפי אורך' : 'מהירות '+(spdMap[id]||SPD_DEFAULT); }
function nudgeSpeed(d){
  const id = st.cur; if(!id) return;
  if(durMap[id]) return toast('הגלילה מותאמת לאורך השיר. מחקו את האורך ב"תצוגה" כדי לקבוע מהירות.');
  const v = Math.max(1, Math.min(SPD_MAX, (spdMap[id]||SPD_DEFAULT)+d));
  spdMap[id]=v; LS.set('spd2',spdMap);
  const el=$('#spV'); if(el) el.textContent=speedLabel(id);
}
function scrollRate(el){
  const dur = durMap[st.cur];
  const doc = viewFor(st.cur)==='source' && srcCache.docs?.[st.doc];
  if(dur) return Math.max(0, el.scrollHeight - el.clientHeight - scrollStart) / (dur / (doc ? doc.pages.length : 1));
  return speedPx(spdMap[st.cur]||SPD_DEFAULT);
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
  if(dir > 0 && atEnd) return stepSong(1);
  if(dir < 0 && atTop) return stepSong(-1);
  el.scrollBy({top: dir * pageH * 0.85, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
}
function stepSong(dir){
  const L = setList(), i = L.indexOf(st.cur); if(i < 0) return;
  const id = L[i + dir]; if(id) openSong(id, {push:true});
}

/* ---------- live: the leader opens a song, everyone who follows gets it ---------- */
const live = {mode: LS.get('liveMode','off'), name: LS.get('liveName',''), id: LS.get('liveId',null), state:null, es:null, poll:0, available:false};
if(!live.id || !/^[A-Za-z0-9_-]{1,64}$/.test(live.id)){ live.id = 'd' + Math.random().toString(36).slice(2, 12); LS.set('liveId', live.id); }
/* Followers see the leader's setlist in the next/previous bar. */
const setList = () => (live.mode === 'follow' && live.state && live.state.set && live.state.set.length) ? live.state.set : jam;
async function liveInit(){
  try {
    const r = await fetch('live/state', {cache:'no-store'});
    if(!r.ok || !(r.headers.get('content-type') || '').includes('json')) return;
    live.available = true; live.state = await r.json();
    if(live.mode !== 'off') liveConnect();
    drawLive();
  } catch { /* live mode needs the Node server */ }
}
function liveConnect(){
  liveDisconnect(); if(live.mode === 'off') return;
  if(!window.EventSource) return livePoll();
  let fails = 0;
  const es = new EventSource('live/events'); live.es = es;
  es.onmessage = e => { fails = 0; try { onLive(JSON.parse(e.data)); } catch { /* ignore a bad message */ } };
  es.onerror = () => { if(++fails >= 3){ es.close(); live.es = null; livePoll(); } };
}
function livePoll(){
  clearInterval(live.poll);
  live.poll = setInterval(async ()=>{ try { const r = await fetch('live/state', {cache:'no-store'}); if(r.ok) onLive(await r.json()); } catch { /* offline for now */ } }, 3000);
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
    if(live.mode === 'off') liveDisconnect(); else liveConnect();
    if(live.mode === 'lead') liveSend();
    if(live.mode === 'follow' && live.state && live.state.song && live.state.leader && live.state.leader.id !== live.id && byId(live.state.song)) openSong(live.state.song, {fromLive:true});
    drawLive(); if(st.cur) drawSheet(true);
  }
});
document.addEventListener('input', e=>{ if(e.target.id === 'liveName'){ live.name = e.target.value.trim().slice(0, 30); LS.set('liveName', live.name); } });
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'visible' && live.mode !== 'off' && live.available) liveConnect(); });

/* ---------- jam queue ---------- */
function saveJam(){
  LS.set('jam', jam); drawList(); liveSend();
  if(st.cur) drawSheet(true);
}
function toggleJam(id){ const i=jam.indexOf(id); if(i>=0) jam.splice(i,1); else jam.push(id); saveJam(); toast(i>=0?'ירד מהג׳אם':'נוסף לג׳אם של הערב'); }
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
  incomingSet = ids.filter(id => byId(id));
  if(!incomingSet.length) return;
  $('#setInfo').textContent = `${incomingSet.length} שירים: ` + incomingSet.slice(0, 6).map(id=>byId(id).title).join(' · ') + (incomingSet.length > 6 ? ' …' : '');
  $('#setMine').textContent = jam.length ? `הסטליסט הנוכחי שלכם (${jam.length} שירים) יוחלף.` : '';
  $('#setDlg').showModal();
}

/* ---------- chord sound ---------- */
let audioContext;
async function playChord(name){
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
const edValue = () => [$('#edKey').value, $('#edCapo').value, $('#edNote').value, $('#edText').value].join('\u0000');
function openEditor(){
  const s = byId(st.cur); if(!s) return;
  const c = chartOf(s.id) || {};
  $('#edTitle').textContent = `אקורדים: ${s.title}`;
  $('#edKey').value = c.k||''; $('#edKey').placeholder = c.t ? `למשל ${detectKey(c.t) || 'Am'}` : 'למשל Am';
  $('#edCapo').value = c.capo||''; $('#edNote').value = c.note||''; $('#edText').value = c.t||'';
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
  const note = $('#edNote').value.trim().slice(0,160);
  const doc = {t, k, capo, note, at:Date.now(), by:null};
  const next = {...localCharts, [id]:doc};
  if(!LS.set('charts',next)) return;
  localCharts = next;
  $('#ed').close();
  toast('דף הנגינה נשמר בדפדפן הזה');
  drawSheet(true); drawList();
}
function resetChart(){
  const id = st.cur, prev = localCharts[id];
  const next = {...localCharts};
  delete next[id];
  if(!LS.set('charts',next)) return;
  localCharts = next;
  $('#ed').close();
  drawSheet(true); drawList();
  toast('דף הנגינה חזר לגרסת הלהקה', {label:'ביטול', fn(){ const back = {...localCharts, [id]:prev}; if(LS.set('charts', back)){ localCharts = back; if(st.cur===id) drawSheet(true); drawList(); } }});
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
  localCharts = next; lyMerged = null;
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
  tt=setTimeout(()=>{ t.classList.remove('show','act'); toastAction = null; }, ms || (action ? 6000 : 2600));
}
function randomSong(){
  const pool = visible(); const ready = pool.filter(s=>hasChart(s.id));
  const from = ready.length ? ready : pool;
  if(!from.length) return; let s; do { s = from[Math.floor(Math.random()*from.length)]; } while(from.length>1 && s.id===st.cur);
  openSong(s.id, {push:true}); toast(`יאללה: ${s.title}`);
}
function applyTheme(){ document.body.classList.toggle('dark', !!st.dark); document.querySelector('meta[name=theme-color]').content = st.dark ? '#111' : '#201d1a'; }

/* ---------- events ---------- */
document.addEventListener('click', e=>{
  const rl = e.target.closest('a[data-recpath]');
  if(rl){ rec.opened = rl.dataset.recpath; LS.set('recopen', rec.opened); setTimeout(drawList); return; }
  const t = e.target.closest('button'); if(!t) return;
  const d = t.dataset;
  if(d.open) return openSong(d.open, {push:true});
  if(d.jam) return toggleJam(d.jam);
  if(d.rm) { jam = jam.filter(x=>x!==d.rm); return saveJam(); }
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
    jPlay(){ if(jam[0]) openSong(jam[0], {push:true}); },
    jClear(){ const prev = jam; jam=[]; saveJam(); toast('הסטליסט נוקה', {label:'ביטול', fn(){ jam = prev; saveJam(); }}); },
    jShare: openShare,
    jShuf(){ for(let i=jam.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [jam[i],jam[j]]=[jam[j],jam[i]]; } saveJam(); },
    jFill(){ const pool=all().filter(x=>!jam.includes(x.id)&&hasChart(x.id)); const rest=all().filter(x=>!jam.includes(x.id)); for(let k=0;k<5;k++){ const p=(k<3&&pool.length)?pool:rest; if(!p.length)break; const i=Math.floor(Math.random()*p.length); const x=p.splice(i,1)[0]; const ri=rest.indexOf(x); if(ri>=0)rest.splice(ri,1); const pi=pool.indexOf(x); if(pi>=0)pool.splice(pi,1); jam.push(x.id);} saveJam(); },
    back: goBack,
    trU(){ trMap[s]=(trMap[s]||0)+1; if(trMap[s]>6)trMap[s]-=12; LS.set('tr',trMap); drawSheet(true); },
    trD(){ trMap[s]=(trMap[s]||0)-1; if(trMap[s]<-6)trMap[s]+=12; LS.set('tr',trMap); drawSheet(true); },
    fsU(){ st.fs=Math.min(56,st.fs+2); LS.set('fs2',st.fs); document.querySelector('.body').style.setProperty('--fs',st.fs+'px'); },
    fsD(){ st.fs=Math.max(14,st.fs-2); LS.set('fs2',st.fs); document.querySelector('.body').style.setProperty('--fs',st.fs+'px'); },
    scr(){ st.scrolling?stopScroll():startScroll(); },
    fixT(){ stopScroll(); st.fix = !st.fix; fixSel = null; drawSheet(true); }, fxDone(){ st.fix = false; fixSel = null; drawSheet(true); },
    fxR(){ fixMove(byId(s).lang==='en' ? 1 : -1); }, fxL(){ fixMove(byId(s).lang==='en' ? -1 : 1); },
    fxName: fixRename, fxDel: fixDelete, fxFlip: fixFlip, fxUndo: fixUndoLast, fxExport: exportFixes,
    chCancel(){ chPending = null; $('#chDlg').close(); },
    inCancel(){ instrAt = null; $('#inDlg').close(); }, inDel: deleteInstr,
    spU(){ nudgeSpeed(1); }, spD(){ nudgeSpeed(-1); },
    dgT(){ st.diag=!st.diag; drawSheet(true); },
    twoT(){ st.two=!twoOn(); LS.set('two', st.two); drawSheet(true); },
    autoT(){ st.auto=!st.auto; LS.set('auto', st.auto); drawSheet(true); toast(st.auto ? 'בסוף שיר בסטליסט עוברים לשיר הבא' : 'מעבר אוטומטי כבוי'); },
    darkT(){ st.dark=!st.dark; LS.set('dark', st.dark); applyTheme(); drawSheet(true); },
    jamT(){ toggleJam(s); }, edit: openEditor,
    stageT(){ setStage(!st.stage); },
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
    LS.set('dur',durMap); drawSheet(true);
    toast(sec ? `הגלילה תימשך ${fmtDur(sec)} דקות` : 'הגלילה חזרה למהירות הידנית');
  }
  if(e.target.id==='pedal'){ st.pedal = e.target.value; LS.set('pedal', st.pedal); }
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
/* Keys and page-turner pedals drive the song wherever the focus was left by a tap.
   A button reached with the keyboard (focus-visible) still takes Space and Enter itself. */
document.addEventListener('keydown', e=>{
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
  let handled = true;
  switch(e.key){
    case '+': case '=': nudgeSpeed(1); break;
    case '-': case '_': nudgeSpeed(-1); break;
    case ' ': st.scrolling ? stopScroll() : startScroll(); break;
    case 'PageDown': pedal(1); break;
    case 'PageUp': pedal(-1); break;
    case 'ArrowLeft': stepSong(isRtl() ? 1 : -1); break;
    case 'ArrowRight': stepSong(isRtl() ? -1 : 1); break;
    default: handled = false;
  }
  if(handled){ e.preventDefault(); if(ctl && !viaKeyboard) ctl.blur(); }
});
$('#sheet').addEventListener('wheel', ()=>{ if(st.scrolling){ acc=0; } }, {passive:true});
$('#edForm').addEventListener('submit', saveChart);
$('#lyForm').addEventListener('submit', saveLyrics);
$('#liveForm').addEventListener('submit', e=>{ e.preventDefault(); $('#liveDlg').close(); if(live.mode === 'lead') liveSend(); });
$('#lyText').addEventListener('input', ()=>{ clearTimeout(lyTimer); lyTimer = setTimeout(previewLyrics, 200); });
$('#chForm').addEventListener('submit', e=>{ e.preventDefault(); submitChord(); });
$('#inForm').addEventListener('submit', saveInstr);
$('#sheet').addEventListener('keydown', e=>{ const r = st.fix && e.key==='Enter' && e.target.closest('.instr'); if(r){ e.preventDefault(); openInstr({edit:+r.dataset.instr}); } });
$('#sheet').addEventListener('click', e=>{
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
  if(hit && fixSel && hit.li === fixSel.li) return fixMoveTo(fixSel, hit.pos);
  if(hit) return askChord('הוספת אקורד', '', name=>fixApply(hit.li, ln=>{ const c = {pos:hit.pos, name}; ln.chords.push(c); return c; }));
  if(fixSel){ fixSel = null; drawSheet(true); }
});
$('#sheet').addEventListener('pointerdown', e=>{
  const ch = st.fix && e.target.closest('.fixln .ch[data-ci]'); if(!ch) return;
  fixDrag = {ch, x:e.clientX, moved:false, sel:{li:+ch.closest('.fixln').dataset.li, ci:+ch.dataset.ci}};
  try { ch.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
});
$('#sheet').addEventListener('pointermove', e=>{
  if(!fixDrag) return; const dx = e.clientX - fixDrag.x;
  if(Math.abs(dx) > 6) fixDrag.moved = true;
  if(fixDrag.moved) fixDrag.ch.style.transform = `translateX(${dx}px)`;
});
const endFixDrag = e=>{
  if(!fixDrag) return; const d = fixDrag; fixDrag = null; d.ch.style.transform = '';
  if(!d.moved || e.type === 'pointercancel') return;
  fixDragged = true; setTimeout(()=>{ fixDragged = false; }, 300);
  const r = d.ch.nextElementSibling.getBoundingClientRect();
  const hit = caretOffset(e.clientX, r.top + r.height/2);
  if(hit && hit.li === d.sel.li) fixMoveTo(d.sel, hit.pos);
};
$('#sheet').addEventListener('pointerup', endFixDrag);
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
      localCharts = next;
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
