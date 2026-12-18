const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const Chords = require('../chords.js');
function loadImport(charts = {}) {
  const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  const start = app.indexOf('function importBooks(');
  const end = app.indexOf("$('#bookFiles').addEventListener", start);
  assert.ok(start >= 0 && end > start);
  const calls = { writes: [], opened: [], status: { textContent: '' } };
  const sandbox = {
    localCharts: charts,
    all: () => [
      { id: 'a', title: 'Test Song', artist: 'Test Artist' },
      { id: 'b', title: 'Test Song', artist: 'Other Artist' },
      { id: 'c', title: 'Another Song', artist: 'Test Artist' }
    ],
    norm: s => s.toLowerCase().trim(),
    parseSongbook: Chords.parseSongbook,
    pushShared: () => {},
    LS: { set: (k, v) => { calls.writes.push(['jb-' + k, JSON.parse(JSON.stringify(v))]); return true; } },
    openSong: id => calls.opened.push(id),
    $: () => calls.status
  };
  vm.runInNewContext(app.slice(start, end), sandbox);
  return { ...calls, run: (files, over) => sandbox.importBooks(files, over), parse: Chords.parseSongbook };
}

test('parses multi-song files with CRLF, key, and capo', () => {
  const { parse } = loadImport();
  const entries = parse('\uFEFF{title: Test Song}\r\n{artist: Test Artist}\r\n{key: Am}\r\n{capo: 2}\r\n[Am]Original example\r\n{new_song}\r\n{title: Another Song}\r\n[G]Example two', '');
  assert.equal(entries.length, 2);
  assert.equal(entries[0].k, 'Am');
  assert.equal(entries[0].capo, 2);
  assert.equal(entries[1].title, 'Another Song');
});

test('matches by artist, skips ambiguous names and preserves existing edits', async () => {
  const { run, writes, opened } = loadImport({ c: { t: 'My existing edit' } });
  await run([{ name: 'synthetic.cho', text: async () =>
    '{title: Test Song}\n[Am]Ambiguous\n{new_song}\n{title: Another Song}\n[G]Do not overwrite\n{new_song}\n{title: Test Song}\n{artist: Other Artist}\n[C]Correct match' }]);
  assert.deepEqual(opened, ['b']);
  assert.equal(writes.length, 1);
  const [key, saved] = writes[0];
  assert.equal(key, 'jb-charts');
  assert.equal(saved.a, undefined);
  assert.equal(saved.b.t, '[C]Correct match');
  assert.equal(saved.c.t, 'My existing edit');
});

test('an import of updated fixes can replace existing edits when asked', async () => {
  const { run, writes } = loadImport({ c: { t: 'Old edit' } });
  await run([{ name: 'fixes.cho', text: async () => '{title: Another Song}\n{artist: Test Artist}\n[G]Newer fix' }], true);
  assert.equal(writes[0][1].c.t, '[G]Newer fix');
});

/* ---------- local source pages (synthetic data only) ---------- */
function loadSources() {
  const sandbox = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sources.js'), 'utf8'), sandbox);
  return sandbox.SourcePages;
}
const b64 = bytes => Buffer.from(bytes).toString('base64');
const decode64 = s => Buffer.from(s, 'base64').toString('binary');
const fakeWebp = b64([0x52, 0x49, 0x46, 0x46, 8, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]);
const fakePng = 'data:image/png;base64,' + b64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const norm = s => String(s).toLowerCase().trim();

test('reads a source package and keeps inline images only', () => {
  const SP = loadSources();
  const pkg = SP.parsePackage([
    { 'e3': [{ label: 'Synthetic deck', start: 4, end: 6, pages: [fakeWebp, fakePng, 'https://example.com/page.webp'] }] },
    [{ id: 'book-t1', title: 'Synthetic Song', artist: 'Nobody', lang: 'en' }, { id: 'bad id!', title: 'x' }]
  ], decode64);
  assert.equal(pkg.songs.length, 1);
  assert.equal(pkg.sources.e3[0].pages.length, 2);
  assert.equal(pkg.sources.e3[0].pages[0].type, 'image/webp');
  assert.equal(pkg.sources.e3[0].pages[1].type, 'image/png');
  assert.equal(pkg.stats.bad, 2);
  assert.equal(SP.decodePage('javascript:alert(1)', decode64), null);
});

test('plans an import without touching the library or personal charts', () => {
  const SP = loadSources();
  const library = [
    { id: 'e3', title: 'Existing Song', artist: 'Band' },
    { id: 'h9', title: 'Same Name', artist: 'Singer' }
  ];
  const snapshot = JSON.stringify(library);
  const doc = { label: 'Synthetic', start: 1, end: 1, pages: [{ type: 'image/png', bytes: new Uint8Array(1) }] };
  const plan = SP.planImport({
    songs: [
      { id: 'book-a', title: 'Same Name', artist: 'Singer', lang: 'en' },
      { id: 'book-b', title: 'Brand New', artist: 'Someone', lang: 'en' },
      { id: 'book-c', title: 'No Pages', artist: 'Someone', lang: 'en' }
    ],
    sources: { e3: [doc], 'book-a': [doc], 'book-b': [doc], orphan: [doc] }
  }, library, norm);
  assert.deepEqual([...Object.keys(plan.sources)].sort(), ['book-b', 'e3', 'h9']);
  assert.deepEqual([...plan.songs.map(s => s.id)], ['book-b']);
  assert.equal(plan.remapped, 1);
  assert.deepEqual([...plan.skipped], ['orphan']);
  assert.equal(JSON.stringify(library), snapshot);
});

test('source pages never use localStorage or fetch', () => {
  const src = fs.readFileSync(path.join(__dirname, '../sources.js'), 'utf8');
  assert.doesNotMatch(src, /localStorage\.|fetch\(|XMLHttpRequest/);
  const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  const start = app.indexOf('/* ---------- source pages ---------- */');
  const end = app.indexOf('function navHtml', start);
  assert.ok(start > 0 && end > start);
  const block = app.slice(start, end);
  assert.doesNotMatch(block, /localStorage\.|LS\.set\('charts'|fetch\(/);
});

function appSection(start, end, sandbox) {
  const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
  vm.runInNewContext(app.slice(app.indexOf(start), app.indexOf(end, app.indexOf(start))), sandbox);
  return sandbox;
}

test('duration rejects invalid seconds and accepts supported song lengths', () => {
  const sandbox = appSection('const fmtDur', 'const narrow', {});
  assert.equal(sandbox.parseDur('3:45'), 225);
  assert.equal(sandbox.parseDur('3'), 180);
  assert.equal(sandbox.parseDur('3:99'), 0);
  assert.equal(sandbox.parseDur('30:01'), 0);
  assert.equal(sandbox.parseDur('0:20'), 20);
});

test('failed chart save keeps the editor open and preserves the previous chart', async () => {
  const previous = {a:{t:'Existing chart'}};
  const fields = {
    '#edText':{value:'Replacement chart'}, '#edKey':{value:'Am'},
    '#edCapo':{value:'0'}, '#edNote':{value:''}, '#edRoles':{value:''}, '#ed':{close(){ throw new Error('Must stay open'); }}
  };
  const sandbox = appSection('function saveChart', 'function resetChart', {
    st:{cur:'a'}, localCharts:previous, $:key=>fields[key], chartOf:id=>previous[id], by:()=>'', pushShared(){}, bandOn:false,
    LS:{set:()=>false}, toast(){throw new Error('Must not report success');}
  });
  await sandbox.saveChart({preventDefault(){}});
  assert.equal(sandbox.localCharts, previous);
  assert.equal(previous.a.t, 'Existing chart');
});

test('a late source request cannot overwrite a newer request for the same song', async () => {
  const requests = [];
  const sandbox = appSection('let srcCache =', 'function drawSource', {
    SP:{loadSource:()=>new Promise(resolve=>requests.push(resolve))},
    URL:{revokeObjectURL(){}, createObjectURL:blob=>blob},
    st:{cur:'a'}, drawSource(){}
  });
  const first = sandbox.loadSourceFor('a');
  const middle = sandbox.loadSourceFor('b');
  const latest = sandbox.loadSourceFor('a');
  requests[2]([{pages:['latest']}]);
  await latest;
  requests[0]([{pages:['old']}]);
  requests[1]([{pages:['middle']}]);
  await Promise.all([first,middle]);
  assert.equal(vm.runInNewContext('srcCache.docs[0].pages[0]', sandbox), 'latest');
});

test('scrolling advances through source pages and stops after the final page', async () => {
  const sheet = {scrollTop:0, getBoundingClientRect:()=>({top:0}), querySelector:()=>({offsetHeight:40})};
  let rendered=0, stopped=0;
  const sandbox = {
    st:{cur:'a',doc:0,page:0,scrolling:true}, jam:[], srcCache:{docs:[{pages:['one','two']}]},
    viewFor:()=> 'source', durMap:{}, spdMap:{},
    $:key=>key==='#sheet'?sheet:key==='#srcpane'?{getBoundingClientRect:()=>({top:100})}:
      key==='#srcpane img'?{decode:async()=>{}}:null,
    drawSource(){rendered++;}, requestAnimationFrame(){return 1;},
    cancelAnimationFrame(){stopped++;}, clearTimeout(){}, performance:{now:()=>0}
  };
  appSection('let raf=0', '/* ---------- live:', sandbox);
  await sandbox.advanceScroll();
  assert.equal(sandbox.st.page,1);
  assert.equal(rendered,1);
  assert.equal(sandbox.st.scrolling,true);
  await sandbox.advanceScroll();
  assert.equal(sandbox.st.scrolling,false);
  assert.equal(stopped,1);
});

function loadJams() {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../jams.js'), 'utf8'), sandbox);
  return sandbox.JamRecordings;
}

test('reads jam dates, names and typos from file and folder names', () => {
  const J = loadJams();
  const date = (n, y) => { const r = J.parseJamName(n, y); return [r.date && [r.date.d, r.date.m, r.date.y], r.label]; };
  assert.deepEqual(date('14.9.18 א.MP3'), [[14, 9, 2018], 'א']);
  assert.deepEqual(date("ג'אם 12.9.19.mp3"), [[12, 9, 2019], '']);
  assert.deepEqual(date('26-27.12.25 טיול'), [[27, 12, 2025], 'טיול']);
  assert.deepEqual(date('19.11.26 גאם בנוכחות מלאה'), [[19, 11, 2026], 'בנוכחות מלאה']);
  assert.deepEqual(date('2.4.26 jemuledet'), [[2, 4, 2026], 'jemuledet']);
  assert.deepEqual(date('ג׳אם עם חברים 6.6.mp3', 2019), [[6, 6, 2019], 'עם חברים']);
  assert.deepEqual(date('30.120 A.MP3'), [[30, 1, 2020], 'A']);
  assert.deepEqual(date('פסח 2019'), [[null, null, 2019], 'פסח 2019']);
  assert.equal(J.parseJamName('ערב שירה').date, null);
});

test('groups recordings into jams by date, newest first', () => {
  const J = loadJams();
  const jams = J.buildJams([
    { path: '6.9.18 ב.MP3' }, { path: '6.9.18 א.MP3' },
    { path: '3.12.26 /jem 3.12.26.mp3' },
    { path: '21.4.22 פסח/b.mp3' }, { path: '21.4.22 פסח/a.mp3' },
    { path: 'notes.pdf' }, { path: 'deck/slides.ppsx' }
  ]);
  assert.equal(jams.length, 3);
  assert.deepEqual(Array.from(jams, j => j.date.y), [2026, 2022, 2018]);
  assert.equal(jams[1].title, 'פסח');
  assert.deepEqual(Array.from(jams[1].tracks, t => t.name), ['a', 'b']);
  assert.equal(jams[2].title, '');
  assert.deepEqual(Array.from(jams[2].tracks, t => t.path), ['6.9.18 א.MP3', '6.9.18 ב.MP3']);
});

test('the published index plays from Drive and skips anything that is not an id or audio', () => {
  const J = loadJams();
  const entries = J.fromIndex({ files: [
    { path: '1.1.26/a.mp3', id: 'abcDEF123_-xyz', modified: 5 },
    { path: 'slides.ppsx', id: 'abcDEF123_-xyz' },
    { path: 'b.mp3', id: 'https://evil.example/x' },
    { path: 'c.mp3' }
  ] });
  assert.deepEqual(Array.from(entries, e => e.path), ['1.1.26/a.mp3']);
  assert.equal(entries[0].url, 'https://drive.google.com/file/d/abcDEF123_-xyz/view');
  assert.equal(J.fromIndex(undefined).length, 0);
});

test('the published index file parses and lists only audio with Drive ids', () => {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../recordings.js'), 'utf8'), sandbox);
  const data = sandbox.window.JAM_RECORDINGS;
  assert.ok(data.files.length > 0);
  const J = loadJams();
  assert.equal(J.fromIndex(data).length, data.files.length);
});

test('guitar tab lines are recognized and bar rows are not', () => {
  const sb = Chords;
  assert.ok(sb.isTab('B|---3---2---|'));
  assert.match(Chords.render('e|---0---|\nB|---1---|\nG|---0---|', 0, Chords.SH, new Set()), /<pre class="gtab"[^>]*>e\|---0---\|\nB\|---1---\|\nG\|---0---\|<\/pre>/);
  assert.equal(sb.tabLine('| -------0----- | E'), 'E|-------0-----|');
  assert.equal(sb.tabLine('E|------1 2------|'), 'E|------1 2------|');
  assert.equal(sb.tabRun(['|--------------|', 'Verse'], 0), null, 'a lone divider is not tab');
  assert.doesNotMatch(Chords.render('|--------------|\nVerse', 0, Chords.SH, new Set()), /gtab/);
  assert.equal(sb.tabRun(['e|-----0-----|', 'Verse'], 0).length, 1, 'a named string line is tab');
  assert.equal(sb.tabRun(['|---0---|', '|---1---|', '|---2---|', '|---3---|'], 0).length, 4);
  for (const l of ['| Am G | F E |', '|: Am | G :| x2', 'Am | G | F', 'בית | פזמון']) assert.equal(sb.isTab(l), false, l);
});
