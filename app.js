{
const SONGS_EN = `e1|I Want To Break Free|Queen
e2|Billie Jean|Michael Jackson
e3|Free Fallin'|Tom Petty
e4|To Be With You|Mr. Big
e5|Under the Bridge|Red Hot Chili Peppers
e6|Creep|Radiohead
e7|Civil War|Guns N' Roses
e8|Still Loving You|Scorpions
e9|Basket Case|Green Day
e10|Simple Man|Lynyrd Skynyrd
e11|Summer of '69|Bryan Adams
e12|The Logical Song|Supertramp
e13|Even the Nights Are Better|Air Supply
e14|(Everything I Do) I Do It For You|Bryan Adams
e15|Hero|Enrique Iglesias
e16|Heaven|Bryan Adams
e17|Maneater|Hall & Oates
e18|Iris|Goo Goo Dolls
e19|Big in Japan|Alphaville
e20|Hello|Lionel Richie
e21|High and Dry|Radiohead
e22|California Dreamin'|The Mamas & the Papas
e23|Behind Blue Eyes|The Who
e24|Have You Ever Seen the Rain?|Creedence Clearwater Revival
e25|American Pie|Don McLean
e26|Somebody to Love|Queen
e27|You're Beautiful|James Blunt
e28|Ironic|Alanis Morissette
e29|You Give Love a Bad Name|Bon Jovi
e30|Seven Nation Army|The White Stripes
e31|Smells Like Teen Spirit|Nirvana
e32|Learn to Fly|Foo Fighters
e33|Rise Up|אמן לא ידוע (להשלים)
e34|Stand By Me|Ben E. King
e35|(Sittin' On) The Dock of the Bay|Otis Redding
e36|Mustang Sally|Wilson Pickett
e37|He Ain't Heavy, He's My Brother|The Hollies
e38|Don't Let Me Be Misunderstood|The Animals / Nina Simone
e39|Kites|Simon Dupree and the Big Sound
e40|I Say A Little Prayer|Aretha Franklin / Dionne Warwick
e41|When a Man Loves a Woman|Percy Sledge
e42|Apache|The Shadows
e43|Learning To Fly|Tom Petty and the Heartbreakers
e44|You Were Always On My Mind|Willie Nelson / Elvis Presley
e45|Angie|The Rolling Stones
e46|All Out Of Love|Air Supply
e47|Space Oddity|David Bowie
e48|Stairway To Heaven|Led Zeppelin
e49|Sultans Of Swing|Dire Straits
e50|Money For Nothing|Dire Straits
e51|Ziggy Stardust|David Bowie
e52|Brain Damage|Pink Floyd
e53|Hey You|Pink Floyd
e54|Comfortably Numb|Pink Floyd
e55|One|U2
e56|I Still Haven't Found What I'm Looking For|U2
e57|One|Metallica
e58|Knockin' On Heaven's Door|Bob Dylan / Guns N' Roses
e59|Yesterday|The Beatles
e60|Hey Jude|The Beatles
e61|Redemption Song|Bob Marley
e62|Could You Be Loved|Bob Marley
e63|Eye In The Sky|The Alan Parsons Project
e64|Another Brick In The Wall|Pink Floyd
e65|Wish You Were Here|Pink Floyd
e66|Mother|Pink Floyd
e67|Perfect Day|Lou Reed
e68|I Don't Want To Miss A Thing|Aerosmith
e69|Good Riddance (Time Of Your Life)|Green Day
e70|Breakfast At Tiffany's|Deep Blue Something
e71|Patience|Guns N' Roses
e72|Don't Cry|Guns N' Roses
e73|Lithium|Nirvana
e74|While My Guitar Gently Weeps|The Beatles
e75|Imagine|John Lennon
e76|Where Did You Sleep Last Night|Nirvana / Lead Belly
e77|Shine On You Crazy Diamond|Pink Floyd
e78|Sugar Man|Rodriguez
e79|My Sweet Lord|George Harrison
e80|I Will Survive|Gloria Gaynor
e81|Dancing Queen|ABBA
e82|All By Myself|Eric Carmen / Celine Dion
e83|You're The One That I Want|Grease
e84|Blue Moon|The Marcels
e85|You're So Vain|Carly Simon
e86|Piano Man|Billy Joel
e87|Fame|Irene Cara
e88|Another One Bites The Dust|Queen
e89|Take On Me|a-ha
e90|Africa|Toto
e91|Little Wing (כנף קטנה)|Jimi Hendrix`;

const SONGS_HE = `h1|כולם אומרים לי תיזהר|כוורת
h2|הנה זה בא|היהודים
h3|עדיין מחכה לך|הראל סקעת
h4|הירקון זורם|אמן לא ידוע (להשלים)
h5|השכן|זקני צפת
h6|הכעס|רוקפור
h7|חור בלבנה|רוקפור
h8|קח אותי|היהודים
h9|שוב לא שקט|רוקפור
h10|קח לך אישה|שלום חנוך
h11|כולם יודעים|אהוד בנאי
h12|חלליות|ברי סחרוף|2
h13|בלוז כנעני|אהוד בנאי|2
h14|סרט רץ|דני סנדרסון
h15|זמנך עבר|אהוד בנאי
h16|ילדי הלילה|כוורת
h17|דוד ושאול|אייל גולן
h18|הלו פרדי / פרדי על הבוקר|החברים של נטאשה
h19|חלום כחול|ריטה|2
h20|איכה|שולי רנד
h21|אצלך בעולם|היהודים
h22|מכה אפורה|מוניקה סקס
h23|יוצא לאור|אהוד בנאי|2
h24|ניצוצות|רמי פורטיס / פורטיסחרוף
h25|גשם כבד עומד ליפול|בוב דילן, תרגום יהונתן גפן|2
h26|אור הירח|אביב גפן|2
h27|הכוכבים דולקים על אש קטנה|משינה|3
h28|אנחנו שניים|מיכה שטרית וארקדי דוכין
h29|נגעה בשמיים|משינה
h30|מחכים למשיח|שלום חנוך
h31|יהיה בסדר|קפה שחור חזק
h32|נכון להיום|זוהר ארגוב / זהבה בן|2
h33|אם כבר לבד|החברים של נטאשה
h34|ניצחת איתי הכל|עמיר בניון
h35|עובר עלי|אייל גולן
h36|נפלת חזק|איפה הילד
h37|מישהו שומע אותי|איפה הילד
h38|התחלה חדשה|יגאל בשן / בנזין
h39|יומולדת|ברי סחרוף
h40|עוד חוזר הניגון|אריק לביא / חוה אלברשטיין / ברי סחרוף|2
h41|לא קל|היהודים
h42|הימים שלנו|היהודים
h43|אלינור|זוהר ארגוב
h44|משחק של דמעות|שימי תבורי
h45|כל החבר'ה|מוניקה סקס
h46|על הרצפה|מוניקה סקס
h47|נר על החלון|סטלה מאריס
h48|החדר האינטימי שלי|מוניקה סקס
h49|אביא לך|אהוד בנאי
h50|חום יולי אוגוסט|שלמה ארצי
h51|יש לך אותי|תיסלם
h52|כשאת בוכה את לא יפה|אריק איינשטיין
h53|לראות אותה היום|תיסלם
h54|רדיו חזק|תיסלם|2
h55|פתאום כשלא באת|שלמה ארצי|2
h56|עוד נגיעה|החברים של נטאשה
h57|אחרי כל השנים|עומר אדם
h58|עד מחר|אביתר בנאי
h59|יו יה|כוורת
h60|שיר לשירה|קורין אלאל
h61|סיגפו|בית הבובות
h62|צליל מכוון|יצחק קלפטר / גידי גוב / יוני רכטר
h63|אני ואתה|אריק איינשטיין
h64|מלנכולי|הקליק / החברים של נטאשה|2
h65|מסיבה בחיפה|איתי לוי, האולטראס ואילון מתנה
h66|מהפכה של שמחה|ליאור נרקיס ועומר אדם
h67|מודה אני|עומר אדם
h68|שקט|עומר אדם
h69|ילד מזדקן|כוורת / גידי גוב / אלון אולארצ'יק
h70|נאמר כבר הכל|ארקדי דוכין / החברים של נטאשה
h71|זה היה ביתי|מני בגר / הילה הררי / כלא 6
h72|ככה את רצית אותי|אריק איינשטיין|2
h73|אין מקום אחר|משינה|2
h74|הולך בטל|אריק איינשטיין|2
h75|פנים ושמות|דני רובס|2
h76|הביאו את הסתיו|אברהם טל|2
h77|באה מאהבה|יהודית רביץ|2
h78|ערב של יום בהיר|אפרים שמיר|2
h79|תחזור תחזור|משינה|2
h80|היא לא יודעת מה עובר עלי|שלמה ארצי|2
h81|וביניהם|מאיר בנאי|2
h82|מנגב לך את הדמעות|שלמה ארצי|2
h83|לילות של ירח מלא|אביב גפן|2
h84|איפה היית|בית הבובות|2
h85|לבד|הראל סקעת|2
h86|לפעמים|היהודים|2
h87|אל תדאגי לי ילדה|אבנר גדסי|2
x1|חמסה חמסה (מורן בן 50)|שיר הבית של החבר'ה|3`;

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
const BAND = (typeof window !== 'undefined' && window.BAND_CHARTS) || {};
const SEED = BAND.charts || {};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
const parse = (txt, lang) => txt.split('\n').map(l => {const [id,title,artist,p]=l.split('|');return {id,title,artist,lang:id==='x1'?'he':lang,plays:+(p||1)}});
const base = [...parse(SONGS_HE,'he'), ...parse(SONGS_EN,'en')];
base.push(...(BAND.songs || []).filter(s => !base.some(b => b.id === s.id)));
const baseIds = new Set(base.map(s => s.id));

let added = LS.get("songs", []);

let localCharts = LS.get('charts', {});
let jam = LS.get('jam', []);
/* Songs played from the setlist, one entry per evening, so the next plan does not repeat them. */
let jamHist = LS.get('hist', []);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
let trMap = LS.get('tr', {});
/* Per-song scrolling: a saved speed, or the song's length so the page ends with the song. */
/* Speed levels 1-12. Levels 1-2 are slower than anything before; older saved levels (1-10) move up by two. */
let spdMap = LS.get('spd2', null);
if(!spdMap){ spdMap = {}; for(const [k,v] of Object.entries(LS.get('spd', {}))) spdMap[k] = Math.min(12, (+v||4)+2); LS.set('spd2', spdMap); }
const SPD_DEFAULT = 6, SPD_MAX = 12;
const speedPx = v => v===1 ? 4 : v===2 ? 9 : 8 + (v-2)*9;
let durMap = LS.get('dur', {});
const fmtDur = sec => sec ? `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}` : '';
function parseDur(v){
  const m = String(v).trim().match(/^(\d{1,2})(?:[:.](\d{1,2}))?$/); if(!m) return 0;
  const sec = m[2]===undefined ? +m[1]*60 : +m[1]*60 + +m[2];
  return (m[2]===undefined || +m[2]<60) && sec>=20 && sec<=1800 ? sec : 0;
}
let st = {tab:'lib', q:'', f:'all', cur:null, fs:LS.get('fs2', matchMedia('(max-width:700px)').matches ? 22 : 30), stage:false, two:false, diag:true, scrolling:false,
  view:LS.get('view','source'), doc:0, page:0, zoom:1};

/* Songs and page images from a local source package (IndexedDB, see sources.js). */
let pkgSongs = [];
let srcIds = new Set();
const SP = window.SourcePages;
const narrow = matchMedia('(max-width:820px)');

const all = () => [base.find(s=>s.id==="x1"), ...added, ...pkgSongs.filter(s=>!baseIds.has(s.id)), ...base.filter(s=>s.id!=="x1")];
const byId = id => id === PRACTICE.id ? PRACTICE : all().find(s => s.id === id);
const chartOf = id => localCharts[id] || (id === PRACTICE.id ? PRACTICE_CHART : SEED[id]) || null;
const hasChart = id => { const c = chartOf(id); return !!(c && c.t && c.t.trim()); };

/* ---------- chords ---------- */
const SH=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], FL=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'], MX=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const IDX={C:0,'B#':0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,Fb:4,'E#':5,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11};
const CRE=/^([A-G])([#b]?)((?:maj|min|dim|aug|sus|add|m|M|\+|°|ø|\d|\(|\)|#|b)*)(?:\/([A-G])([#b]?))?$/;
const isChord = t => CRE.test(t);
const FLATKEYS = new Set(['F','Bb','Eb','Ab','Db','Gb','Dm','Gm','Cm','Fm','Bbm','Ebm']);
function names(key, n){
  if(!key) return MX;
  const m = key.match(/^([A-G][#b]?)(m?)/); if(!m) return MX;
  const r = (IDX[m[1]] + n + 120) % 12;
  return FLATKEYS.has(FL[r]+m[2]) || FLATKEYS.has(FL[r]) && !m[2] ? FL : SH;
}
function tp(c, n, nm){
  if(!n) return c;
  const m = c.match(CRE); if(!m) return c;
  let out = nm[(IDX[m[1]+m[2]] + n + 120) % 12] + m[3];
  if(m[4]) out += '/' + nm[(IDX[m[4]+m[5]] + n + 120) % 12];
  return out;
}

/* chord box shapes: string 6 → 1, -1 = muted */
const OPEN={C:[-1,3,2,0,1,0],C7:[-1,3,2,3,1,0],Cmaj7:[-1,3,2,0,0,0],Cadd9:[-1,3,2,0,3,0],D:[-1,-1,0,2,3,2],Dm:[-1,-1,0,2,3,1],D7:[-1,-1,0,2,1,2],Dm7:[-1,-1,0,2,1,1],Dsus4:[-1,-1,0,2,3,3],Dsus2:[-1,-1,0,2,3,0],Dmaj7:[-1,-1,0,2,2,2],E:[0,2,2,1,0,0],Em:[0,2,2,0,0,0],E7:[0,2,0,1,0,0],Em7:[0,2,2,0,3,0],Esus4:[0,2,2,2,0,0],E7sus4:[0,2,0,2,0,0],F:[1,3,3,2,1,1],Fmaj7:[-1,-1,3,2,1,0],G:[3,2,0,0,0,3],G7:[3,2,0,0,0,1],A:[-1,0,2,2,2,0],Am:[-1,0,2,2,1,0],A7:[-1,0,2,0,2,0],Am7:[-1,0,2,0,1,0],Asus4:[-1,0,2,2,3,0],Asus2:[-1,0,2,2,0,0],A7sus4:[-1,0,2,0,3,0],Amaj7:[-1,0,2,1,2,0],B7:[-1,2,1,2,0,2],Bm7b5:[-1,2,3,2,3,-1]};
const ESH={'':[0,2,2,1,0,0],m:[0,2,2,0,0,0],'7':[0,2,0,1,0,0],m7:[0,2,0,0,0,0],sus4:[0,2,2,2,0,0],'5':[0,2,2,-1,-1,-1],maj7:[0,-1,1,1,0,-1]};
const ASH={'':[-1,0,2,2,2,0],m:[-1,0,2,2,1,0],'7':[-1,0,2,0,2,0],m7:[-1,0,2,0,1,0],maj7:[-1,0,2,1,2,0],sus4:[-1,0,2,2,3,0],sus2:[-1,0,2,2,0,0],'5':[-1,0,2,2,-1,-1],'7sus4':[-1,0,2,0,3,0]};
function shape(name){
  if(name.includes('/')) return null;
  const m = name.match(CRE); if(!m) return null;
  const r = IDX[m[1]+m[2]];
  let q = m[3].replace(/^min/,'m').replace(/^(M7|maj)$/,'maj7');
  const key = SH[r] + q, alt = FL[r] + q;
  if(OPEN[key]) return {f:OPEN[key], barre:0};
  if(OPEN[alt]) return {f:OPEN[alt], barre:0};
  const c = [];
  if(ESH[q]) c.push({s:ESH[q], o:(r-4+12)%12});
  if(ASH[q]) c.push({s:ASH[q], o:(r-9+12)%12});
  if(!c.length) return null;
  c.sort((a,b)=>a.o-b.o);
  const {s,o} = c[0];
  return {f:s.map(v=>v<0?-1:v+o), barre:o};
}
function box(name){
  const sh = shape(name); if(!sh) return '';
  const pos = sh.f.filter(v=>v>0), mx = Math.max(0,...pos), mn = pos.length?Math.min(...pos):1;
  const b = mx<=4 ? 1 : mn;
  const X = i => 9 + i*9.2, Y = r => 16 + r*12;
  let g = '';
  for(let i=0;i<6;i++) g += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(5)}" stroke-width="1"/>`;
  for(let r=0;r<=5;r++) g += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(5)}" y2="${Y(r)}" stroke-width="${r===0&&b===1?3:1}"/>`;
  if(b>1) g += `<text x="${X(5)+4}" y="${Y(0)+9}">${b}</text>`;
  if(sh.barre && sh.barre>=b){
    const idx = sh.f.map((v,i)=>v===sh.barre?i:-1).filter(i=>i>=0);
    if(idx.length>1) g += `<rect class="bar" x="${X(idx[0])-3.5}" y="${Y(sh.barre-b)+2.5}" width="${X(idx[idx.length-1])-X(idx[0])+7}" height="7" rx="3.5"/>`;
  }
  sh.f.forEach((v,i)=>{
    if(v<0) g += `<text x="${X(i)-2.6}" y="${Y(0)-4}">x</text>`;
    else if(v===0) g += `<text x="${X(i)-2.6}" y="${Y(0)-4}">o</text>`;
    else g += `<circle cx="${X(i)}" cy="${Y(v-b)+6}" r="3.7"/>`;
  });
  return `<button class="dg" data-sound="${esc(name)}" aria-label="השמעת אקורד ${esc(name)}">${esc(name)}<svg viewBox="0 0 64 80" aria-hidden="true">${g}</svg></button>`;
}

/* ---------- sheet rendering ---------- */
function section(line){
  let m = line.match(/^\s*#\s*(.+)$/); if(m) return m[1].trim();
  m = line.match(/^\s*\{(?:c|comment|soc|sov|start_of_\w+)\s*:?\s*([^}]*)\}\s*$/i); if(m) return m[1].trim() || 'פזמון';
  m = line.match(/^\s*\[([^\]]+)\]\s*$/); if(m && !isChord(m[1].trim())) return m[1].trim();
  if(/^\s*\{(?:eoc|eov|end_of_\w+)\}\s*$/i.test(line)) return '';
  return null;
}
const FILL = /^(x\d+|\d+x|\|+|-+|\/|\.{1,3}|%|N\.C\.|\*|:)$/i;
function chordLine(line){
  const toks = line.trim().split(/\s+/); let n = 0;
  for(const t of toks){
    const s = t.replace(/^[|(:]+|[|):]+$/g,'');
    if(!s || FILL.test(s)) continue;
    if(isChord(s)) { n++; continue; }
    return false;
  }
  return n>0;
}
function chordSpans(line, n, nm, used){
  return line.split(/([^\s|()]+)/).map((p,i)=>{
    if(i%2===0) return esc(p);
    if(isChord(p)){ const c = tp(p,n,nm); used.add(c); return `<b class="ch">${esc(c)}</b>`; }
    return esc(p);
  }).join('');
}
/* A standalone chord row with bar lines: "|: Am G | F E :| x2" becomes a row of bar boxes. */
function barsHtml(line, n, nm, used){
  const rp = line.match(/\s+(?:\(?\s*[xX×]\s*(\d+)\s*\)?|(\d+)\s*[xX×])\s*$/);
  const core = rp ? line.slice(0, rp.index) : line, times = rp ? (rp[1] || rp[2]) : '';
  const parts = core.trim().split(/(\|\|:|\|:|:\|\||:\||\|\||\|)/);
  const bl = p => `<span class="bl${/:/.test(p) ? ' rp' : ''}">${p.includes(':') ? (p.startsWith(':') ? ':‖' : '‖:') : p.length > 1 ? '‖' : ''}</span>`;
  /* each bar keeps its closing bar line (and the row's opening one) so a row never wraps onto a lone line */
  const cells = []; let lead = '';
  parts.forEach((p, i)=>{
    if(i % 2){ if(cells.length) cells[cells.length-1] += bl(p); else lead += bl(p); return; }
    if(p.trim()){ cells.push(lead + `<span class="bar">${chordSpans(p.trim(), n, nm, used)}</span>`); lead = ''; }
  });
  if(times && cells.length) cells[cells.length-1] += `<span class="times">×${esc(times)}</span>`;
  return `<div class="bars" dir="ltr">${cells.map(c=>`<span class="cell">${c}</span>`).join('')}</div>`;
}
/* Guitar tab: a string line such as "B|---3---|". Extraction sometimes moves the
   string name to the end ("| ----- | E"); it is put back in front. */
const TAB = /^\s*([a-gA-G])?\s*\|([\s\d\-|hpbrx\/\\~()]+?)\|?\s*([a-gA-G])?\s*$/;
const isTab = line => { const m = line.match(TAB); return !!m && (m[2].match(/-/g) || []).length >= 6; };
function tabLine(line){
  const m = line.match(TAB), name = m[1] || m[3] || '';
  return name + '|' + m[2].trim().replace(/\|+$/,'') + '|';
}
function render(text, n, nm, used, fix){
  const L = text.replace(/\r/g,'').split('\n'); const out = [];
  if(fix && !section(L.find(l=>l.trim()) || '')) out.push(insBtn(0));
  for(let i=0;i<L.length;i++){
    const line = L[i];
    if(!line.trim()){ out.push('<div class="sp"></div>'); continue; }
    if(isTab(line)){
      const rows = []; while(i < L.length && isTab(L[i])) rows.push(tabLine(L[i++])); i--;
      out.push(`<pre class="gtab" dir="ltr" tabindex="0" aria-label="טאב לגיטרה">${esc(rows.join('\n'))}</pre>`); continue;
    }
    const sec = section(line);
    if(fix && sec) out.push(insBtn(i));
    if(sec !== null){ if(sec) out.push(`<div class="sec" dir="auto">${esc(sec)}</div>`); continue; }
    if(/\[[^\]]+\]/.test(line) && line.match(/\[([^\]]+)\]/g).some(b=>isChord(b.slice(1,-1).trim()))){
      if(fix){ out.push(fixLine(i, line, used)); continue; }
      const parts = line.split(/\[([^\]]+)\]/); let h = parts[0] ? `<span class="cp"><b class="ch"></b><span>${esc(parts[0])}</span></span>` : '';
      for(let j=1;j<parts.length;j+=2){
        const c = isChord(parts[j].trim()) ? tp(parts[j].trim(),n,nm) : parts[j]; used.add(c);
        h += `<span class="cp"><b class="ch">${esc(c)}</b><span>${esc(parts[j+1]||' ')}</span></span>`;
      }
      out.push(`<div class="ly">${h}</div>`); continue;
    }
    if(chordLine(line)){
      const nx = L[i+1];
      if(nx && nx.trim() && section(nx)===null && !chordLine(nx) && !isTab(nx) && !/\[[^\]]+\]/.test(nx)){
        out.push(`<div class="pairs"><div class="pair"><div class="cl">${chordSpans(line,n,nm,used)}</div><div class="ly">${esc(nx)}</div></div></div>`); i++;
      } else {
        const row = line.includes('|') ? barsHtml(line,n,nm,used) : `<div class="cl" dir="ltr">${chordSpans(line,n,nm,used)}</div>`;
        out.push(fix ? `<div class="instr" data-instr="${i}" role="button" tabindex="0" title="עריכת הקטע">${row}</div>` : row);
      }
      continue;
    }
    out.push(fix && !/\[[^\]]+\]/.test(line) ? fixLine(i, line, used) : `<div class="ly">${esc(line)}</div>`);
  }
  if(fix) out.push(insBtn(L.length));
  return out.join('');
}

/* ---------- chord fixing: move, rename, add and delete chords on the sheet ---------- */
let fixSel = null, fixUndo = [], chPending = null, fixDrag = null, fixDragged = false;
function splitLine(line){
  const chords = []; let text = '', last = 0, m; const re = /\[([^\]]+)\]/g;
  while((m = re.exec(line))){ text += line.slice(last, m.index); chords.push({pos:text.length, name:m[1]}); last = re.lastIndex; }
  return {text: text + line.slice(last), chords};
}
function joinLine(ln){
  ln.chords = ln.chords.map((c,i)=>({c,i})).sort((a,b)=>a.c.pos-b.c.pos || a.i-b.i).map(x=>x.c);
  let out = '', at = 0;
  for(const c of ln.chords){ c.pos = Math.max(0, Math.min(ln.text.length, c.pos)); out += ln.text.slice(at, c.pos) + '[' + c.name + ']'; at = c.pos; }
  return out + ln.text.slice(at);
}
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
    const next = {...localCharts, [id]:{t, k:c.k||'', capo:c.capo||0, at:Date.now(), by:null}};
    if(!LS.set('charts', next)) return;
    fixUndo.push({id, prev: localCharts[id] || null}); if(fixUndo.length > 100) fixUndo.shift();
    localCharts = next;
  }
  return true;
}
function fixUndoLast(){
  const u = fixUndo.pop(); if(!u) return toast('אין מה לבטל');
  const next = {...localCharts}; if(u.prev) next[u.id] = u.prev; else delete next[u.id];
  if(!LS.set('charts', next)) return;
  localCharts = next; fixSel = null;
  if(u.id === st.cur) drawSheet(true);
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
  let v = $('#chName').value.trim().replace(/[\[\]]/g,''); if(v) v = v[0].toUpperCase() + v.slice(1);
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
  const txt = ids.map(id=>{ const s = byId(id), c = localCharts[id];
    return `{title: ${s.title}}\n{artist: ${s.artist}}\n` + (c.k ? `{key: ${c.k}}\n` : '') + (c.capo ? `{capo: ${c.capo}}\n` : '') + c.t.trim() + '\n'; }).join('\n{new_song}\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type:'text/plain'})); a.download = 'chord-fixes.cho';
  document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  toast(`יוצאו ${ids.length} דפים מתוקנים לקובץ chord-fixes.cho`);
}
/* ---------- instrumental parts: a named section with rows of chords in bars ---------- */
let instrAt = null;
const insBtn = i => `<button type="button" class="insbtn" data-ins="${i}">+ קטע אינסטרומנטלי</button>`;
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
function barRow(raw){
  let line = raw.trim().replace(/\s+/g, ' '); if(!line) return '';
  const rp = line.match(/\s*(?:\(?\s*[xX×]\s*(\d+)\s*\)?|(\d+)\s*[xX×])\s*$/);
  let core = rp ? line.slice(0, rp.index).trim() : line, times = rp ? (rp[1] || rp[2]) : '';
  if(!core.includes('|')) core = core.split(' ').join(' | ');
  if(!/^(\|\|?:?)/.test(core)) core = '| ' + core;
  if(!/(:?\|\|?)$/.test(core)) core += ' |';
  core = core.replace(/\s*(\|\|:|\|:|:\|\||:\||\|\||\|)\s*/g, ' $1 ').trim();
  return core + (times && +times > 1 ? ' x' + times : '');
}
function saveInstr(e){
  e.preventDefault();
  const name = $('#inName').value.trim().replace(/[\[\]{}#]/g, '').slice(0, 40) || 'סולו';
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
    <div class="grp"><button id="fxR" aria-label="הזזה ימינה" ${off}>→</button><button id="fxL" aria-label="הזזה שמאלה" ${off}>←</button></div>
    <button class="btn" id="fxName" ${off}>שינוי אקורד</button><button class="btn" id="fxDel" ${off}>מחיקה</button><button class="btn" id="fxFlip" ${off}>היפוך השורה</button>
    <button class="btn" id="fxUndo" ${fixUndo.length ? '' : 'disabled'}>ביטול פעולה</button><button class="btn" id="fxExport">ייצוא תיקונים</button><button class="btn red" id="fxDone">סיום</button></div>`;
}

/* ---------- list ---------- */
const FILTERS = [['all','הכול'],['he','ישראלי'],['en','לועזי'],['ready','עם דף נגינה'],['src','עם דף מקור'],['hot','הכי מנוגנים']];
function norm(s){ return String(s).toLowerCase().replace(/['’"()?.,!]/g,'').trim(); }
function visible(){
  const q = norm(st.q);
  return all().filter(s=>{
    if(st.f==='he'&&s.lang!=='he') return false;
    if(st.f==='en'&&s.lang!=='en') return false;
    if(st.f==='ready'&&!hasChart(s.id)) return false;
    if(st.f==='src'&&!srcIds.has(s.id)) return false;
    if(st.f==='hot'&&s.plays<2) return false;
    return !q || norm(s.title+' '+s.artist).includes(q);
  }).sort((a,b)=>hasChart(b.id)-hasChart(a.id));
}
/* one stroke icon set, 1em, drawn in the text colour */
const ICON = Object.fromEntries(Object.entries({
  up:'<path d="M6 15l6-6 6 6"/>', down:'<path d="M6 9l6 6 6-6"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus:'<path d="M12 5v14M5 12h14"/>'
}).map(([k,d])=>[k,`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`]));
function rowHtml(s, i){
  const c = chartOf(s.id), inJam = jam.includes(s.id);
  const k = (c && c.t && c.t.trim() ? `<span class="bad k">${esc(c.k||'אקורדים')}</span>` : '')
    + (srcIds.has(s.id) ? ' <span class="bad src">מקור</span>' : '');
  const lead = i!=null ? `<span class="jnum">${i+1}</span>` : '';
  const tail = i!=null
    ? `<button class="mv" data-up="${i}" aria-label="${esc(s.title)} למעלה" ${i?'':'disabled'}>${ICON.up}</button><button class="mv" data-down="${i}" aria-label="${esc(s.title)} למטה" ${i<jam.length-1?'':'disabled'}>${ICON.down}</button><button class="add in" data-rm="${esc(s.id)}" aria-label="להוריד את ${esc(s.title)} מהסטליסט">${ICON.x}</button>`
    : `<button class="add ${inJam?'in':''}" data-jam="${esc(s.id)}" aria-label="${inJam?'בסטליסט':'להוסיף לסטליסט'}" title="${inJam?'כבר בסטליסט':'להוסיף לסטליסט של הערב'}">${inJam?ICON.check:ICON.plus}</button>`;
  return `<li class="row ${i!=null?'tape':''} ${st.cur===s.id?'cur':''}">${lead}<button class="open" data-open="${esc(s.id)}"><b><bdi>${esc(s.title)}</bdi> ${k}</b><span>${i!=null ? energyMark(s.id) : ''}${esc(s.artist)}</span></button>${tail}</li>`;
}
function energyMark(id){
  const e = Setlist.energyOf(id);
  return `<i class="en" data-e="${e}" role="img" aria-label="${ENERGY_NAME[e]}" title="${ENERGY_NAME[e]}"><i></i><i></i><i></i></i>`;
}
function drawList(){
  for(const [id, tab] of [['tLib','lib'],['tJam','jam'],['tRec','rec']]){ $('#'+id).classList.toggle('on', st.tab===tab); $('#'+id).setAttribute('aria-selected', st.tab===tab); }
  $('#jc').textContent = jam.length ? `(${jam.length})` : '';
  $('#findBox').hidden = st.tab==='jam' || (st.tab==='rec' && !rec.jams.length);
  $('#chips').hidden = st.tab!=='lib';
  const qv = st.tab==='rec' ? rec.q : st.q;
  if($('#q').value !== qv) $('#q').value = qv;
  $('#q').placeholder = st.tab==='rec' ? 'חיפוש לפי תאריך או שם…' : 'חיפוש שיר או אמן…';
  $('#q').setAttribute('aria-label', st.tab==='rec' ? 'חיפוש הקלטה' : 'חיפוש שיר או אמן');
  document.querySelector('.meta').hidden = st.tab==='jam';
  if(st.tab==='rec') return drawRec();
  if(st.tab==='lib'){
    if(st.f==='src' && !srcIds.size) st.f='all';
    $('#chips').innerHTML = FILTERS.filter(([k])=>k!=='src'||srcIds.size).map(([k,l])=>`<button class="chip ${st.f===k?'on':''}" data-f="${k}">${l}</button>`).join('');
    const v = visible(), withSrc = v.filter(s=>srcIds.has(s.id)).length;
    $('#count').textContent = `${v.length} שירים · ${v.filter(s=>hasChart(s.id)).length} עם דף נגינה` + (withSrc ? ` · ${withSrc} עם דף מקור` : '');
    $('#list').innerHTML = v.length ? v.map(s=>rowHtml(s)).join('') : `<li class="empty">לא נמצא. אפשר להוסיף אותו עם "שיר חדש" למעלה.</li>`;
  } else {
    const js = jam.map(byId).filter(Boolean);
    $('#count').textContent = '';
    $('#list').innerHTML = jamTools(js) + (js.length ? jamRows(js) : `<li class="empty">הסטליסט ריק. "ג׳אם של 3 שעות" בונה ערב שלם, או מוסיפים שירים עם + ברשימה ובדף השיר.</li>`);
  }
}

/* ---------- sheet ---------- */
const enc = encodeURIComponent;
function drawSheet(keepScroll){
  const s = byId(st.cur), el = $('#sheet');
  if(!s){
    el.innerHTML = `<div class="welcome"><h1>בוחרים שיר ומתחילים לנגן</h1><p class="by">${all().length} שירים מהפלייליסט. חיפוש מימין, או "מה מנגנים?" למעלה.</p></div>`;
    return;
  }
  const c = chartOf(s.id), n = trMap[s.id]||0, nm = names(c&&c.k, n), used = new Set();
  const body = c && c.t && c.t.trim() ? (st.fix ? render(c.t, 0, names(c.k, 0), used, true) : render(c.t, n, nm, used)) : '';
  const key = c && c.k ? tp(c.k, n, nm) : '';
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
  el.innerHTML = `
    <div class="head">
      <button class="back" id="back">ספריית שירים</button>
      <div class="songline"><div class="ttl"><h1 dir="auto">${esc(s.title)}</h1><div class="by">${esc(s.artist)}</div></div>
      <button id="jamT" class="btn setbtn">${ji>=0?ICON.check+' בסטליסט':ICON.plus+' לסטליסט'}</button></div>${ji>=0 && byId(jam[ji+1]) ? `<button class="next" data-open="${esc(jam[ji+1])}"><span>הבא</span><b dir="auto">${esc(byId(jam[ji+1]).title)}</b></button>` : ''}
      <div class="songinfo"><span class="chartkind">${credit}</span>${key && view!=='source'?`<span>${hasSrc?'סולם דף האקורדים':'סולם'} <b dir="ltr">${esc(key)}</b></span>`:''}${c?.capo && view!=='source'?`<span>קאפו ${esc(c.capo)}</span>`:''}</div>
    </div>
    <div class="bar"><div class="ctl">${seg}
      <div class="grp" ${view==='source'?'hidden':''}><button id="trD" aria-label="חצי טון למטה">−</button><span class="v" id="trV">${n?'סולם '+esc(key||n):'סולם מקורי'}</span><button id="trU" aria-label="חצי טון למעלה">+</button></div>
      <button id="scr" class="btn scrollbtn" aria-pressed="${st.scrolling}">${st.scrolling?'עצירה':'גלילה'}</button>
      <div class="grp spdgrp"><button id="spD" aria-label="גלילה איטית יותר" ${durMap[s.id]?'disabled':''}>−</button><span class="v" id="spV">${speedLabel(s.id)}</span><button id="spU" aria-label="גלילה מהירה יותר" ${durMap[s.id]?'disabled':''}>+</button></div>
      <div class="grp" ${view==='source'?'hidden':''}><button id="fsD" aria-label="הקטנת הכתב">א−</button><button id="fsU" aria-label="הגדלת הכתב">א+</button></div>
      <button id="stageT" class="btn ${st.stage?'on':''}" aria-pressed="${st.stage}">${st.stage?'יציאה ממסך מלא':'מסך מלא'}</button>
      ${body && view!=='source' ? `<button id="fixT" class="btn ${st.fix?'on':''}" aria-pressed="${!!st.fix}">תיקון אקורדים</button>` : ''}
      <button id="edit" class="btn">${body?'עריכה':'הוספת מילים ואקורדים'}</button>
      <details class="settings" ${showSettings?'open':''}><summary>תצוגה</summary><div class="settingsbox">
      <label for="dur">אורך השיר</label><input id="dur" inputmode="numeric" autocomplete="off" placeholder="3:45" value="${fmtDur(durMap[s.id])}" aria-describedby="durHint">
      <p class="hint" id="durHint">${durMap[s.id]?'הגלילה מותאמת לאורך השיר ומסתיימת איתו.':'עם אורך השיר הגלילה מסתיימת יחד איתו. בלי אורך, המהירות נקבעת בכפתורי + ו־− (גם במקלדת) ונשמרת לשיר הזה.'}</p>
      <button class="btn ${st.diag?'on':''}" aria-pressed="${st.diag}" id="dgT">תרשימי אקורדים</button><button class="btn ${st.two?'on':''}" aria-pressed="${st.two}" id="twoT">שני טורים</button>
      <p class="hint">מקלדת ודוושה</p><p class="keys" dir="rtl"><kbd>רווח</kbd> גלילה · <kbd>←</kbd><kbd>→</kbd> שיר הבא/הקודם · <kbd>PgDn</kbd><kbd>PgUp</kbd> עמוד (דוושה) · <kbd>+</kbd><kbd>−</kbd> מהירות</p></div></details>
    </div><p class="keys stagekeys" dir="rtl"><kbd>רווח</kbd> גלילה · <kbd>←</kbd><kbd>→</kbd> שיר הבא/הקודם · <kbd>PgDn</kbd><kbd>PgUp</kbd> עמוד (דוושה) · <kbd>+</kbd><kbd>−</kbd> מהירות</p></div>
    <div class="body view-${view}" style="--fs:${st.fs}px">
    ${hasSrc && view!=='chart' ? `<section class="srcpane" id="srcpane" aria-label="דף מקור"></section>` : ''}
    <div class="chartpane" ${view==='source'?'hidden':''}>
    ${body && st.diag && diagrams?`<aside class="chordrack"><h2>אקורדים לשיר</h2><p>לחצו על אקורד להאזנה</p><div class="diag">${diagrams}</div></aside>`:''}
    <div class="score">${body?`<div class="txt ${st.two?'two':''}" dir="${s.lang==='en'?'ltr':'rtl'}">${body}</div>`:'<p class="note">אפשר להוסיף לשיר מילים ואקורדים משלכם בעריכה, או לייבא דף נגינה שיש לכם רשות להשתמש בו.</p>'}</div>
    </div>
    <footer>${links}</footer></div>${ji>=0 ? navHtml(ji) : ''}${st.fix && body ? fixBar() : ''}`;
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
  try { docs = await SP.loadSource(id); } catch(e) { docs = null; }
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
      <div class="grp zoom"><button id="zmD" aria-label="הקטנת הדף" ${st.zoom<=1?'disabled':''}>−</button><button id="zmU" aria-label="הגדלת הדף" ${st.zoom>=2.5?'disabled':''}>+</button></div>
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
    try { objects.push(JSON.parse(await f.text())); } catch(e) { out.textContent = `הקובץ ${f.name} אינו JSON תקין.`; return; }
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

/* ---------- jam recordings (local folder, see jams.js) ---------- */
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
function jamName(j){ return j.title || (j.date && j.date.d ? 'ג׳אם' : ''); }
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
    ? `<li class="trk">${j.tracks.map((t,k)=>link(t, `<bdi>${esc(t.name)}</bdi>`, 'part'+(t.path===rec.opened?' on':''))).join('')}</li>` : '';
  return `<li class="row recrow ${on?'cur':''}">${link(j.tracks[0], `<b>${esc(jamWhen(j))}</b><span>${esc(sub)}</span>`, 'open')}<span class="plays" aria-hidden="true">▶</span></li>${parts}`;
}
function drawRec(){
  if(!rec.jams.length){ $('#count').textContent=''; $('#list').innerHTML = '<li class="empty">אין עדיין הקלטות.</li>'; return; }
  const v = recVisible(), tracks = v.reduce((a,{j})=>a+j.tracks.length,0);
  $('#count').textContent = (v.length===1 ? 'ג׳אם אחד' : `${v.length} ג׳אמים`) + ' · ' + (tracks===1 ? 'הקלטה אחת' : `${tracks} הקלטות`);
  let yr = null, html = '';
  for(const {j} of v){
    const y = (j.date && j.date.y) || Math.floor(j.sort/10000) || 'בלי תאריך';
    if(y !== yr){ yr = y; html += `<li class="yr">${y}</li>`; }
    html += recRowHtml(j);
  }
  $('#list').innerHTML = (v.length ? html : '<li class="empty">לא נמצא ג׳אם כזה.</li>')
    + (DRIVE_FOLDER ? `<li class="jtools"><a class="btn" href="https://drive.google.com/drive/folders/${DRIVE_FOLDER}" target="_blank" rel="noopener">כל ההקלטות בגוגל דרייב</a></li>` : '');
}

function recInit(){
  rec.jams = JR.buildJams(JR.fromIndex(window.JAM_RECORDINGS));
}

function navHtml(i){
  const p = byId(jam[i-1]), nx = byId(jam[i+1]);
  return `<div class="nav">
    <button id="prevS" ${p?'':'disabled'}><small>הקודם</small><b>${p?esc(p.title):'—'}</b></button>
    <button id="nextS" ${nx?'':'disabled'}><small>הבא בתור (${i+1}/${jam.length})</small><b>${nx?esc(nx.title):'סוף הג׳אם'}</b></button></div>`;
}
function openSong(id, opts={}){
  if(!byId(id)) return;
  if(st.cur !== id){ st.doc = 0; st.page = 0; st.fix = false; fixSel = null; }
  st.cur = id; stopScroll();
  if(jam.includes(id)){ jamHist = Setlist.record(jamHist, today(), id); LS.set('hist', jamHist); }
  if(location.hash !== '#song-'+id) history.replaceState(null,'','#song-'+id);
  document.body.classList.add('reading');
  drawSheet(); drawList();
  const r = document.querySelector('.row.cur'); if(r && !opts.noListScroll) r.scrollIntoView({block:'nearest'});


}

/* ---------- auto scroll ---------- */
let raf=0, acc=0, last=0, scrollStart=0, scrollRun=0, scrollPageStarted=0, pauseTimer=0;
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
  } catch(e) {}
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
  if(!doc || st.page >= doc.pages.length-1){ stopScroll(); return; }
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
async function startScroll(){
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

/* ---------- jam queue ---------- */

function saveJam(){
  LS.set('jam', jam); drawList();
  if(st.cur) drawSheet(true);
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
      <button class="btn" id="jPlan">ג׳אם חדש של 3 שעות</button><button class="btn" id="jFill">להוסיף 5 אקראיים</button>
      <button class="btn" id="jShuf" ${js.length>1?'':'disabled'}>ערבוב</button><button class="btn" id="jClear">ניקוי הסטליסט</button></div></details></div></li>`;
}
/* Rows grouped into sets of about an hour, each with its length; a break sits between sets. */
function jamRows(js){
  const secs = js.map(s=>songSec(s.id)), starts = Setlist.sets(secs, 60);
  return js.map((s,i)=>{
    const si = starts.indexOf(i);
    if(si < 0 || starts.length < 2) return rowHtml(s,i);
    const end = starts[si+1] ?? js.length, len = secs.slice(i,end).reduce((a,b)=>a+b,0);
    return (si ? `<li class="brk" aria-hidden="true">הפסקה</li>` : '') + `<li class="set"><b>סט ${si+1}</b><span>${end-i} שירים · ${fmtLen(len)}</span></li>` + rowHtml(s,i);
  }).join('');
}
/* Replace the setlist and offer to take it back. */
function setJam(next, msg){
  const prev = jam.slice(); jam = next; saveJam();
  toast(msg, ()=>{ jam = prev; saveJam(); toast('הסטליסט חזר'); });
}
/* A three-hour evening: energy arc, mostly songs the band plays a lot, a few new ones, nothing from the last jams. */
function planJam(){
  const r = Setlist.plan(all(), {minutes:180, hasChart, durOf:id=>durMap[id]||0, hist:jamHist, today:today()});
  if(!r.ids.length) return toast('אין מספיק שירים לבנות ג׳אם');
  setJam(r.ids, `נבנה ג׳אם של ${r.ids.length} שירים`);
}
function closeMore(){ const m=document.querySelector('.more'); if(m) m.open=false; }
function toggleJam(id){ const i=jam.indexOf(id); if(i>=0) jam.splice(i,1); else jam.push(id); saveJam(); toast(i>=0?'ירד מהסטליסט':'נוסף לסטליסט'); }

/* ---------- editor ---------- */
let audioContext;
async function playChord(name){
  const fingering = shape(name);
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

function openEditor(){
  const s = byId(st.cur); if(!s) return;
  const c = chartOf(s.id) || {};
  $('#edTitle').textContent = `אקורדים: ${s.title}`;
  $('#edKey').value = c.k||''; $('#edCapo').value = c.capo||''; $('#edText').value = c.t||'';
  $('#edText').style.direction = s.lang==='en'?'ltr':'rtl'; $('#edText').style.textAlign = s.lang==='en'?'left':'right';
  $('#edReset').hidden = !(SEED[s.id] && localCharts[s.id]);
  $('#ed').showModal();
}
async function saveChart(e){
  e.preventDefault();
  const id = st.cur, t = $('#edText').value.slice(0,60000), k = $('#edKey').value.trim().slice(0,8), capo = Math.max(0,Math.min(11,parseInt($('#edCapo').value)||0));
  const doc = {t, k, capo, at:Date.now(), by:null};
  const next = {...localCharts, [id]:doc};
  if(!LS.set('charts',next)) return;
  localCharts = next;
  $('#ed').close();
  toast('דף הנגינה נשמר בדפדפן הזה');
  drawSheet(true); drawList();
}
async function resetChart(){
  const next = {...localCharts};
  delete next[st.cur];
  if(!LS.set('charts',next)) return;
  localCharts = next;
  $('#ed').close();
  drawSheet(true); drawList();
}

/* ---------- misc ---------- */
let tt=0;
let toastUndo = null;
function toast(m, undo){
  const t=$('#toast'); toastUndo = undo || null;
  t.innerHTML = esc(m) + (undo ? ' <button class="undo" id="toastUndo">ביטול</button>' : '');
  t.classList.toggle('act', !!undo); t.classList.add('show'); clearTimeout(tt);
  tt=setTimeout(()=>{ t.classList.remove('show','act'); toastUndo=null; t.querySelector('.undo')?.remove(); }, undo ? 7000 : 2600);
}
function randomSong(){
  const pool = visible(); const ready = pool.filter(s=>hasChart(s.id));
  const from = ready.length ? ready : pool;
  if(!from.length) return; let s; do { s = from[Math.floor(Math.random()*from.length)]; } while(from.length>1 && s.id===st.cur);
  openSong(s.id); toast(`יאללה: ${s.title}`);
}

/* ---------- events ---------- */
document.addEventListener('click', e=>{
  const rl = e.target.closest('a[data-recpath]');
  if(rl){ rec.opened = rl.dataset.recpath; LS.set('recopen', rec.opened); setTimeout(drawList); return; }
  const t = e.target.closest('button'); if(!t) return;
  if(e.detail && !t.closest('dialog,.settingsbox,.menu')) t.blur();
  const d = t.dataset;
  if(d.open) return openSong(d.open);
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
    tLib(){ st.tab='lib'; drawList(); }, tJam(){ st.tab='jam'; drawList(); }, tRec(){ st.tab='rec'; drawList(); },
    jPlay(){ if(jam[0]) openSong(jam[0]); }, jPlan(){ closeMore(); planJam(); },
    toastUndo(){ const u=toastUndo; clearTimeout(tt); $('#toast').classList.remove('show','act'); toastUndo=null; if(u) u(); }, jClear(){ closeMore(); setJam([], 'הסטליסט נוקה'); },
    jShuf(){ closeMore(); const next=jam.slice(); for(let i=next.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [next[i],next[j]]=[next[j],next[i]]; } setJam(next, 'הסדר עורבב'); },
    jFill(){ closeMore(); const pool=all().filter(x=>!jam.includes(x.id)&&hasChart(x.id)); const rest=all().filter(x=>!jam.includes(x.id)); for(let k=0;k<5;k++){ const p=(k<3&&pool.length)?pool:rest; if(!p.length)break; const i=Math.floor(Math.random()*p.length); const x=p.splice(i,1)[0]; const ri=rest.indexOf(x); if(ri>=0)rest.splice(ri,1); const pi=pool.indexOf(x); if(pi>=0)pool.splice(pi,1); jam.push(x.id);} saveJam(); },
    back(){ if(st.stage) setStage(false); document.body.classList.remove('reading'); stopScroll(); },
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
    dgT(){ st.diag=!st.diag; drawSheet(true); }, twoT(){ st.two=!st.two; drawSheet(true); },
    jamT(){ toggleJam(s); }, edit: openEditor,
    stageT(){ setStage(!st.stage); },
    full(){ const el=document.documentElement; try{ if(document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen().catch(()=>toast('מסך מלא לא זמין כאן')); }catch(err){ toast('מסך מלא לא זמין כאן'); } },
    prevS(){ const i=jam.indexOf(s); if(i>0) openSong(jam[i-1]); }, nextS(){ const i=jam.indexOf(s); if(i>=0&&jam[i+1]) openSong(jam[i+1]); },
    importBook(){ $('#book').showModal(); },
    srcOpen(){ $('#srcResult').textContent = srcIds.size ? `בדפדפן הזה שמורים דפי מקור ל־${srcIds.size} שירים.` : ''; $('#srcClear').hidden = !srcIds.size; $('#srcDlg').showModal(); },
    srcDone(){ $('#srcDlg').close(); },
    async srcClear(){
      stopScroll();
      try { await SP.clearAll(); await refreshSources(); } catch(e) { $('#srcResult').textContent='המחיקה נכשלה.'; return; }
      $('#srcResult').textContent = 'דפי המקור נמחקו מהדפדפן הזה. דפי האקורדים והעריכות שלכם נשארו.'; $('#srcClear').hidden = true;
      if(st.cur && !byId(st.cur)) openSong(hasChart('x1') ? 'x1' : PRACTICE.id); else { drawList(); if(st.cur) drawSheet(true); }
    },
    pgPrev(){ turnPage(-1); }, pgNext(){ turnPage(1); },
    zmU(){ st.zoom=Math.min(2.5, st.zoom+.5); drawSource(); }, zmD(){ st.zoom=Math.max(1, st.zoom-.5); drawSource(); },
    doneImport(){ $('#book').close(); },
    rand: randomSong, newSong(){ $('#nsForm').reset(); $('#ns').showModal(); },
    edCancel(){ $('#ed').close(); }, nsCancel(){ $('#ns').close(); }, edReset: resetChart,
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
  if(e.target.id==='srcDoc'){ stopScroll(); st.doc=+e.target.value; st.page=0; drawSource(); }
});
document.addEventListener('fullscreenchange', ()=>{ if(!document.fullscreenElement && st.stage) setStage(false); });
narrow.addEventListener('change', ()=>{ if(st.cur && srcIds.has(st.cur) && st.view==='both'){ stopScroll(); drawSheet(true); } });
document.addEventListener('keydown', e=>{
  if(e.target.closest('input,textarea,select,dialog')) return;
  if(e.key==='Escape' && st.stage){ setStage(false); return; }
  if(st.fix && (e.ctrlKey || e.metaKey) && e.key==='z'){ e.preventDefault(); return fixUndoLast(); }
  if(st.fix && fixSel && !e.ctrlKey && !e.metaKey && !e.altKey){
    const rtl = byId(st.cur)?.lang !== 'en';
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){ e.preventDefault(); return fixMove((e.key==='ArrowRight') === rtl ? -1 : 1); }
    if(e.key==='Delete' || e.key==='Backspace'){ e.preventDefault(); return fixDelete(); }
    if(e.key==='Enter'){ e.preventDefault(); return fixRename(); }
    if(e.key==='Escape'){ fixSel = null; return drawSheet(true); }
  }
  if(!e.ctrlKey && !e.metaKey && !e.altKey && st.cur){
    if(e.key==='+' || e.key==='='){ e.preventDefault(); return nudgeSpeed(1); }
    if(e.key==='-' || e.key==='_'){ e.preventDefault(); return nudgeSpeed(-1); }
  }
  if(e.ctrlKey || e.metaKey || e.altKey || !st.cur) return;
  /* Song keys work whatever button was tapped last: hands are on the instrument. */
  /* A focused guitar tab keeps the arrows for panning sideways. */
  if((e.key==='ArrowLeft' || e.key==='ArrowRight') && e.target.closest('.gtab')) return;
  if(e.key==='ArrowLeft'){ e.preventDefault(); return jamStep(1); }
  if(e.key==='ArrowRight'){ e.preventDefault(); return jamStep(-1); }
  /* Page-turn pedals send PageDown/PageUp: a screen down, and past the end the next song. */
  if(e.key==='PageDown' || e.key==='PageUp'){ e.preventDefault(); return pageTurn(e.key==='PageDown' ? 1 : -1); }
  if(e.key===' ' && !e.target.closest('button,summary,a')){ e.preventDefault(); st.scrolling?stopScroll():startScroll(); }
});
/* Going back a scanned page starts at its bottom, once its image has a height. */
function toPageEnd(el){
  const img = $('#srcpane img'), go = ()=>{ el.scrollTop = el.scrollHeight; };
  if(!img || img.complete) go(); else img.addEventListener('load', go, {once:true});
}
function jamStep(d){ const i = jam.indexOf(st.cur), id = i>=0 && jam[i+d]; if(id) openSong(id, {noListScroll:true}); }
/* A screen at a time; at the edge of a scanned page the next page, and past the last one the next song. */
function pageTurn(d){
  const chart = document.querySelector('.chartpane'), src = chart && chart.hidden;
  const pages = src && srcCache.docs && srcCache.docs[st.doc] ? srcCache.docs[st.doc].pages.length : 0;
  const el = $('#sheet'), bar = el.querySelector('.bar'), step = el.clientHeight - (bar ? bar.offsetHeight : 0) - 60;
  const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 4, atTop = el.scrollTop <= 4;
  if(d > 0 && atEnd){ if(st.page < pages-1){ turnPage(1); el.scrollTop = 0; return; } return jamStep(1); }
  if(d < 0 && atTop){ if(src && st.page > 0){ turnPage(-1); toPageEnd(el); return; } return jamStep(-1); }
  el.scrollTop += d*Math.max(120, step);
}
$('#sheet').addEventListener('wheel', ()=>{ if(st.scrolling){ acc=0; } }, {passive:true});
$('#edForm').addEventListener('submit', saveChart);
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
  try { ch.setPointerCapture(e.pointerId); } catch(err) {}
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
$('#nsForm').addEventListener('submit', async e=>{
  e.preventDefault();
  const s = {title:$('#nsTitle').value.trim().slice(0,120), artist:$('#nsArtist').value.trim().slice(0,120), lang:$('#nsLang').value==='en'?'en':'he', at:Date.now(), by:null};
  if(!s.title) return;
  s.id='u-'+crypto.randomUUID(); s.plays=1;
  const next = [s, ...added];
  if(!LS.set('songs',next)) return;
  added = next;
  $('#ns').close();
  st.tab='lib'; st.q=''; st.f='all'; $('#q').value=''; openSong(s.id); openEditor();
});
window.addEventListener('hashchange', ()=>{ const m=location.hash.match(/^#song-([A-Za-z0-9_-]+)$/); if(m && m[1]!==st.cur) openSong(m[1]); });

function parseSongbook(text, fallbackTitle) {
  const entries = [];
  let record;
  function begin() { record = {title:'', artist:'', k:'', capo:0, lines:[]}; }
  function finish() {
    const t = record.lines.join('\n').trim();
    if (t) entries.push({...record, title:record.title || fallbackTitle, t});
    begin();
  }
  begin();
  for (const raw of text.replace(/^\uFEFF/, '').replace(/\r\n?/g,'\n').split('\n')) {
    const line = raw.match(/^\s*\{(title|t|artist|subtitle|key|capo|new_song)\s*:?\s*([^}]*)\}\s*$/i);
    if (!line) { record.lines.push(raw); continue; }
    const name = line[1].toLowerCase(), value = line[2].trim();
    if (name === 'new_song') finish();
    else if (name === 'title' || name === 't') {
      if (record.lines.some(s=>s.trim())) finish();
      record.title = value;
    } else if (name === 'key') record.k = value;
    else if (name === 'capo') record.capo = Math.min(11,Math.max(0,parseInt(value,10)||0));
    else if (name === 'artist' || !record.artist) record.artist = value;
  }
  finish();
  return entries;
}

async function importBooks(files) {
  const next = {...localCharts}, imported = [], skipped = [];
  for (const file of files) {
    const entries = parseSongbook(await file.text(), file.name.replace(/\.[^.]+$/,''));
    if (!entries.length) skipped.push(file.name);
    for (const item of entries) {
      const matches = all().filter(s=>norm(s.title) === norm(item.title));
      const artists = matches.filter(s=>norm(s.artist) === norm(item.artist));
      const match = item.artist ? (artists.length === 1 ? artists[0] : null) : (matches.length === 1 ? matches[0] : null);
      if (!match || next[match.id] || item.t.length > 60000) { skipped.push(item.title); continue; }
      next[match.id] = {t:item.t,k:item.k,capo:item.capo,at:Date.now()};
      imported.push(match.id);
    }
  }
  if (imported.length) {
    localStorage.setItem('jb-charts', JSON.stringify(next));
    localCharts = next;
    openSong(imported[0]);
  }
  $('#importResult').textContent = 'נוספו ' + imported.length + ' דפי נגינה.' +
    (skipped.length ? ' דפים שדולגו עקב התאמה חסרה, עריכה קיימת או קובץ שאינו נתמך: ' + skipped.join(' · ') : '');
}
$('#bookFiles').addEventListener('change', async e=>{
  const input=e.target, files=Array.from(input.files);
  if (!files.length) return;
  input.disabled=true;
  try { await importBooks(files); }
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
drawList();
const hm = location.hash.match(/^#song-([A-Za-z0-9_-]+)$/);
if(hm && byId(hm[1])) openSong(hm[1]);
else openSong(hasChart('x1') ? 'x1' : PRACTICE.id);
recInit();
refreshSources().then(()=>{
  drawList();
  if(hm && byId(hm[1]) && st.cur !== hm[1]) openSong(hm[1]);
  else if(st.cur && srcIds.has(st.cur)) drawSheet(true);
}).catch(()=>{});
}
