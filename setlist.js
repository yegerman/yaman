/* Evening planner: builds a jam of a given length with an energy arc, a mix of
   the songs the band always plays and a few it rarely or never played, and
   without repeating what recent jams already played. Pure functions only. */
(function (root) {
  'use strict';

  /* 1 quiet / ballad, 2 mid tempo, 3 upbeat. Songs not listed count as 2. */
  const ENERGY = {
    h1:3,h2:3,h3:2,h4:2,h5:3,h6:3,h7:2,h8:3,h9:3,h10:2,h11:2,h12:2,h13:2,h14:2,h15:2,h16:2,h17:1,h18:3,h19:2,h20:1,
    h21:2,h22:3,h23:2,h24:2,h25:1,h26:1,h27:2,h28:2,h29:2,h30:3,h31:2,h32:1,h33:2,h34:1,h35:2,h36:3,h37:2,h38:3,h39:2,h40:1,
    h41:3,h42:2,h43:2,h44:1,h45:3,h46:2,h47:1,h48:2,h49:1,h50:2,h51:2,h52:1,h53:2,h54:3,h55:2,h56:2,h57:1,h58:2,h59:3,h60:1,
    h61:3,h62:2,h63:1,h64:2,h65:3,h66:3,h67:2,h68:1,h69:2,h70:1,h71:2,h72:2,h73:2,h74:2,h75:2,h76:1,h77:2,h78:1,h79:3,h80:2,
    h81:1,h82:1,h83:1,h84:2,h85:1,h86:1,h87:2,x1:3,
    e1:3,e2:3,e3:2,e4:1,e5:2,e6:2,e7:2,e8:1,e9:3,e10:2,e11:3,e12:2,e13:2,e14:1,e15:1,e16:1,e17:3,e18:2,e19:2,e20:1,
    e21:1,e22:2,e23:2,e24:2,e25:2,e26:2,e27:1,e28:2,e29:3,e30:3,e31:3,e32:3,e33:2,e34:2,e35:1,e36:3,e37:1,e38:2,e39:1,e40:2,
    e41:1,e42:2,e43:2,e44:1,e45:1,e46:1,e47:1,e48:1,e49:2,e50:3,e51:2,e52:1,e53:1,e54:1,e55:1,e56:2,e57:2,e58:1,e59:1,e60:2,
    e61:1,e62:3,e63:2,e64:3,e65:1,e66:1,e67:1,e68:1,e69:1,e70:2,e71:1,e72:1,e73:3,e74:2,e75:1,e76:2,e77:1,e78:2,e79:2,e80:3,
    e81:3,e82:1,e83:3,e84:2,e85:2,e86:2,e87:3,e88:3,e89:3,e90:2,e91:1,
    'book-drive1':1,'book-drive6':1,'book-drive10':1,'book-drive14':2,'book-drive19':1,'book-drive24':2,'book-drive30':2,
    'book-drive33':1,'book-drive38':1,'book-drive43':2,'book-drive47':1,'book-drive53':1,'book-drive56':1,'book-drive60':1,
    'book-drive65':2,'book-drive75':1,'book-drive81':2,'book-drive87':1,'book-drive94':1,'book-drive99':2,'book-drive114':3,
    'book-drive121':2,'book-drive127':2,'book-drive135':3,'book-drive144':1,'book-drive147':2,'book-drive172':1,'book-drive187':2,
    'book-drive195':2,'book-proud':3,'book-drive203':3,'book-drive229':2,'book-drive235':3,'book-drive240':3,'book-drive245':3,
    'book-drive251':2,'book-drive255':1,'book-show4':2,'book-show8':1,'book-show14':1,'book-show17':2,'book-show24':2,
    'book-show36':3,'book-show42':3,'book-show52':3,'book-show69':3,'book-show73':2,'book-show85':3,'book-show91':2
  };
  const energyOf = id => ENERGY[id] || 2;

  const SONG_SEC = 270, GAP_SEC = 45;

  /* Target energy along the evening (t from 0 to 1): warm up, first peak,
     a quiet sing-along stretch in the middle, a second bigger peak, and a
     calmer landing at the end. */
  function targetEnergy(t) {
    if (t < 0.08) return 2;
    if (t < 0.22) return t < 0.15 ? 2 : 3;
    if (t < 0.34) return 3;
    if (t < 0.42) return 2;
    if (t < 0.55) return 1;
    if (t < 0.65) return 2;
    if (t < 0.88) return 3;
    if (t < 0.96) return 2;
    return 1;
  }

  /* How many past jams (most recent first, today excluded) contain the song,
     and how far back it was last played. */
  function history(hist, today) {
    const past = (Array.isArray(hist) ? hist : []).filter(h => h && h.d !== today && Array.isArray(h.ids))
      .sort((a, b) => (a.d < b.d ? 1 : -1));
    const count = {}, ago = {};
    past.forEach((h, i) => new Set(h.ids).forEach(id => {
      count[id] = (count[id] || 0) + 1;
      if (ago[id] === undefined) ago[id] = i;
    }));
    return { count, ago, jams: past.length };
  }

  /* core: what the band plays a lot; fresh: not played in the remembered jams;
     regular: the rest. Before any jam is remembered nothing counts as fresh,
     so the first plan sticks to the playlist. */
  function kind(song, h) {
    const n = h.count[song.id] || 0;
    if ((song.plays || 1) >= 2 || n >= 3) return 'core';
    if (!n && h.jams) return 'fresh';
    return 'regular';
  }

  /* Staples may come back next week; other songs rest for a few jams. */
  function recency(id, k, h) {
    const a = h.ago[id];
    if (a === undefined) return 1;
    return (k === 'core' ? [0.45, 0.8] : [0.03, 0.2, 0.5])[a] ?? 1;
  }

  const FALLBACK = { core: ['core', 'regular', 'fresh'], regular: ['regular', 'core', 'fresh'], fresh: ['fresh', 'regular', 'core'] };

  function pickWeighted(items, rand) {
    const total = items.reduce((s, x) => s + x.w, 0);
    if (!(total > 0)) return null;
    let r = rand() * total;
    for (const x of items) { r -= x.w; if (r <= 0) return x; }
    return items[items.length - 1];
  }

  function shuffle(a, rand) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* Decide in advance which slot takes which kind, spreading the new songs
     out and keeping them away from the opening and the last songs. */
  function kindPlan(n, avail, rand) {
    const fresh = Math.min(avail.fresh, Math.max(1, Math.round(n * 0.15)));
    const core = Math.min(avail.core, Math.round(n * 0.55));
    const plan = new Array(n).fill('regular');
    const inner = [];
    for (let i = 2; i < n - 2; i++) inner.push(i);
    const step = inner.length / Math.max(1, fresh);
    for (let k = 0; k < fresh && inner.length; k++) {
      const at = inner[Math.min(inner.length - 1, Math.floor(step * k + rand() * step))];
      plan[at] = 'fresh';
    }
    const open = shuffle(plan.map((v, i) => i).filter(i => plan[i] !== 'fresh'), rand);
    [0, 1, n - 2, n - 1].forEach(i => { const j = open.indexOf(i); if (j >= 0) { open.splice(j, 1); open.unshift(i); } });
    open.slice(0, core).forEach(i => { plan[i] = 'core'; });
    return plan;
  }

  /**
   * songs: [{id, title, artist, lang, plays}]
   * opts: { minutes, hasChart(id), durOf(id) seconds or 0, hist: [{d, ids}], today, rand }
   * Returns { ids, seconds, mix: {core, regular, fresh} }.
   */
  function plan(songs, opts) {
    const o = Object.assign({ minutes: 180, hasChart: () => true, durOf: () => 0, hist: [], today: '', rand: Math.random }, opts);
    const rand = o.rand, h = history(o.hist, o.today);
    const seen = new Set();
    let pool = songs.filter(s => s && s.id && !seen.has(s.id) && seen.add(s.id) && o.hasChart(s.id));
    if (pool.length < 12) pool = songs.filter(s => s && s.id);
    const items = pool.map(s => ({ s, e: energyOf(s.id), k: kind(s, h), sec: (o.durOf(s.id) || SONG_SEC) + GAP_SEC }));

    const budget = o.minutes * 60;
    const avgSec = items.reduce((a, x) => a + x.sec, 0) / Math.max(1, items.length);
    const n = Math.min(items.length, Math.max(1, Math.round(budget / avgSec)));
    const avail = { core: 0, regular: 0, fresh: 0 };
    items.forEach(x => avail[x.k]++);
    const kinds = kindPlan(n, avail, rand);

    const out = [], used = new Set();
    const freshQuota = kinds.filter(k => k === 'fresh').length;
    let seconds = 0, freshUsed = 0;
    for (let i = 0; seconds < budget - avgSec / 2 && used.size < items.length; i++) {
      const t = Math.min(1, seconds / budget), want = targetEnergy(t);
      const slotKind = kinds[Math.min(i, kinds.length - 1)];
      const last = out.slice(-2), recentArtists = out.slice(-6).map(x => x.s.artist);
      /* Only songs that bring the evening closer to its length, not past it by more than they help. */
      const left = budget - seconds;
      const cand = items.filter(x => !used.has(x.s.id) && x.sec < 2 * left).map(x => {
        const d = Math.abs(x.e - want);
        let w = [1, 0.15, 0.02][d];
        w *= recency(x.s.id, x.k, h);
        if (x.k === 'core') w *= 1 + Math.min(3, (x.s.plays || 1) - 1 + (h.count[x.s.id] || 0) * 0.3);
        if (last.length === 2 && last.every(y => y.s.lang === x.s.lang)) w *= 0.15;
        if (recentArtists.some(a => a && artistKey(a) === artistKey(x.s.artist))) w *= 0.04;
        return { x, w };
      });
      /* Once the new-song quota is spent, new songs only fill in when nothing familiar is left. */
      const familiar = cand.filter(c => c.x.k !== 'fresh');
      const open = freshUsed < freshQuota || !familiar.length ? cand : familiar;
      /* Take the slot's own kind when it has a fitting song, else the next kind. */
      let pick = null;
      for (const k of FALLBACK[slotKind]) {
        const own = open.filter(c => c.x.k === k);
        if (own.reduce((a, c) => a + c.w, 0) >= 0.9) { pick = pickWeighted(own, rand); break; }
      }
      if (!pick) pick = pickWeighted(open, rand);
      if (!pick) break;
      if (pick.x.k === 'fresh') freshUsed++;
      used.add(pick.x.s.id); out.push(pick.x); seconds += pick.x.sec;
    }
    const mix = { core: 0, regular: 0, fresh: 0 };
    out.forEach(x => mix[x.k]++);
    return { ids: out.map(x => x.s.id), seconds, mix };
  }

  const artistKey = a => String(a).split('/')[0].trim().toLowerCase();

  /* Remember what was played tonight: one entry per date, last 12 dates. */
  function record(hist, today, id) {
    const list = Array.isArray(hist) ? hist.filter(h => h && Array.isArray(h.ids)) : [];
    let e = list.find(h => h.d === today);
    if (!e) { e = { d: today, ids: [] }; list.push(e); }
    if (!e.ids.includes(id)) e.ids.push(id);
    return list.sort((a, b) => (a.d < b.d ? -1 : 1)).slice(-12);
  }

  /* Kind of each song in a list, for the setlist summary. */
  function kinds(songs, hist, today) {
    const h = history(hist, today), out = {};
    songs.forEach(s => { out[s.id] = kind(s, h); });
    return out;
  }

  /* Split a running order into sets of about an hour, with a break between them.
     Returns the index each set starts at; a short evening stays one set. */
  function sets(secs, setMin) {
    const total = secs.reduce((a, b) => a + b, 0), n = Math.round(total / ((setMin || 60) * 60));
    if (n < 2) return [0];
    const starts = [0], per = total / n;
    let run = 0;
    secs.forEach((sec, i) => {
      if (i && starts.length < n && run >= per * starts.length - sec / 2) starts.push(i);
      run += sec;
    });
    return starts;
  }

  /* "Surprise me": a random song that was not played yet this evening and is not the one
     on screen. Once the whole pool was played, any song but the current one. */
  function surprise(pool, done, cur, rand) {
    const has = id => (done.has ? done.has(id) : done.includes(id));
    const other = pool.filter(s => s.id !== cur);
    const fresh = other.filter(s => !has(s.id));
    const from = fresh.length ? fresh : other.length ? other : pool;
    if (!from.length) return null;
    return from[Math.floor((rand || Math.random)() * from.length)];
  }

  const api = { plan, record, kinds, sets, surprise, energyOf, targetEnergy, history, ENERGY, SONG_SEC, GAP_SEC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Setlist = api;
})(typeof window !== 'undefined' ? window : globalThis);
