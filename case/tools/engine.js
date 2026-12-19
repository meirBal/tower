// תיקי חקירה — מנוע הלוגיקה (רץ ב-node, משמש את המחולל ואת הבודק).
// מפה: N×N משבצות; כל משבצת: חדר + חפץ (או ריק). אנשים: 0 = הקורבן, 1..N-1 = חשודים.
// חוקים: אדם אחד בכל שורה ועמודה · אי אפשר לעמוד על חפץ חוסם · הרוצח לבד בחדר עם הקורבן ·
// ראיות מז"פ תמיד אמת · חפים מפשע אומרים אמת, חוץ מ-K משקרים (הרוצח תמיד בין המשקרים או השותקים).
'use strict';

const OBJ = {
  // חפצים שאפשר לעמוד/לשבת עליהם
  ch: { n: 'כיסא', stand: 1, v: 'sit', on: 'על כיסא' },
  st: { n: 'שרפרף', stand: 1, v: 'sit', on: 'על שרפרף' },
  bd: { n: 'מיטה', stand: 1, v: 'lie', on: 'על מיטה' },
  sf: { n: 'ספה', stand: 1, v: 'sit', on: 'על ספה' },
  ac: { n: 'כורסה', stand: 1, v: 'sit', on: 'על כורסה' },
  cr: { n: 'מכונית', stand: 1, v: 'sit', on: 'בתוך מכונית' },
  rg: { n: 'שטיח', stand: 1, v: 'stand', on: 'על שטיח' },
  ba: { n: 'אמבטיה', stand: 1, v: 'be', on: 'בתוך אמבטיה' },
  bn: { n: 'ספסל', stand: 1, v: 'sit', on: 'על ספסל' },
  tm: { n: 'הליכון', stand: 1, v: 'stand', on: 'על הליכון' },
  hy: { n: 'חבילת חציר', stand: 1, v: 'sit', on: 'על חבילת חציר' },
  bb: { n: 'פוף', stand: 1, v: 'sit', on: 'על פוף' },
  pw: { n: 'בריכה', stand: 1, v: 'be', on: 'בתוך הבריכה' },
  // חפצים חוסמים
  tb: { n: 'שולחן', stand: 0 }, sh: { n: 'מדף ספרים', stand: 0 }, pl: { n: 'עציץ', stand: 0 },
  tv: { n: 'טלוויזיה', stand: 0 }, sv: { n: 'כיריים', stand: 0 }, fr: { n: 'מקרר', stand: 0 },
  tr: { n: 'עץ', stand: 0 }, pn: { n: 'פסנתר', stand: 0 }, dk: { n: 'שולחן כתיבה', stand: 0 },
  su: { n: 'פסל', stand: 0 }, cx: { n: 'ארגז', stand: 0 }, sr: { n: 'ארון שרתים', stand: 0 },
  aq: { n: 'אקווריום', stand: 0 }, cs: { n: 'דלפק', stand: 0 }, sl: { n: 'מכונת מזל', stand: 0 },
  wm: { n: 'מכונת כביסה', stand: 0 }, hs: { n: 'סוס', stand: 0 }, wh: { n: 'הגה הספינה', stand: 0 },
  mr: { n: 'מראה', stand: 0 }, pp: { n: 'שולחן פינג-פונג', stand: 0 }, rl: { n: 'שולחן רולטה', stand: 0 },
  eg: { n: 'מנוע', stand: 0 },
};
const VERB = { sit: ['ישבתי', 'ישב', 'ישבה'], lie: ['שכבתי', 'שכב', 'שכבה'], stand: ['עמדתי', 'עמד', 'עמדה'], be: ['הייתי', 'היה', 'הייתה'] };
const BE = ['הייתי', 'היה', 'הייתה'];
const DIRS = { north: 'צפונית', south: 'דרומית', east: 'מזרחית', west: 'מערבית' };

// ---------- גאומטריה של מפה ----------
function prep(map) {
  const N = map.N, C = N * N;
  const room = map.cells.map(c => c.r), obj = map.cells.map(c => c.o || '');
  const stand = new Uint8Array(C);
  for (let i = 0; i < C; i++) stand[i] = !obj[i] || OBJ[obj[i]].stand ? 1 : 0;
  const nb4 = i => { const r = (i / N) | 0, c = i % N, o = []; if (r > 0) o.push(i - N); if (r < N - 1) o.push(i + N); if (c > 0) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
  // "ליד חפץ" = משבצת צמודה בצד (לא באלכסון), באותו חדר, ולא על החפץ עצמו
  const near = {};
  for (let i = 0; i < C; i++) if (stand[i]) for (const j of nb4(i)) if (obj[j] && obj[j] !== obj[i] && room[j] === room[i]) (near[obj[j]] = near[obj[j]] || new Set()).add(i);
  return { N, C, room, obj, stand, near, R: map.rooms.length };
}

// ---------- הערכת טענה על אדם p ----------
// pred: {t:'room',r} {t:'nroom',r} {t:'on',o,r?} {t:'non',o} {t:'near',o} {t:'nnear',o}
//       {t:'north'|'south'|'east'|'west', q} {t:'same',q} {t:'nsame',q} {t:'diag',q} {t:'and',a,b}
function unaryHolds(G, pred, x) {
  switch (pred.t) {
    case 'room': return G.room[x] === pred.r;
    case 'nroom': return G.room[x] !== pred.r;
    case 'on': return G.obj[x] === pred.o && (pred.r == null || G.room[x] === pred.r);
    case 'non': return G.obj[x] !== pred.o;
    case 'near': return !!(G.near[pred.o] && G.near[pred.o].has(x));
    case 'nnear': return !(G.near[pred.o] && G.near[pred.o].has(x));
  }
  throw new Error('not unary ' + pred.t);
}
function binHolds(G, t, a, b) {
  const N = G.N, ra = (a / N) | 0, ca = a % N, rb = (b / N) | 0, cb = b % N;
  switch (t) {
    case 'north': return ra < rb; case 'south': return ra > rb;
    case 'east': return ca > cb; case 'west': return ca < cb;
    case 'same': return G.room[a] === G.room[b]; case 'nsame': return G.room[a] !== G.room[b];
    case 'diag': return Math.abs(ra - rb) === 1 && Math.abs(ca - cb) === 1;
  }
  throw new Error('not binary ' + t);
}
const isBin = t => t === 'north' || t === 'south' || t === 'east' || t === 'west' || t === 'same' || t === 'nsame' || t === 'diag';
function predHolds(G, pred, pos, p) {
  if (pred.t === 'and') return predHolds(G, pred.a, pos, p) && predHolds(G, pred.b, pos, p);
  if (isBin(pred.t)) return binHolds(G, pred.t, pos[p], pos[pred.q]);
  return unaryHolds(G, pred, pos[p]);
}
// ראיה אובייקטיבית: {t:'cnt',r,k} {t:'g1',r,g} {t:'g0',r,g} {t:'used',o,r} {t:'unused',o,r} {t:'P',p,c}
function factHolds(G, f, pos, gender) {
  switch (f.t) {
    case 'cnt': { let k = 0; for (const x of pos) if (G.room[x] === f.r) k++; return k === f.k; }
    case 'g1': return pos.some((x, i) => G.room[x] === f.r && gender[i] === f.g);
    case 'g0': return !pos.some((x, i) => G.room[x] === f.r && gender[i] === f.g);
    case 'used': return pos.some(x => G.room[x] === f.r && G.obj[x] === f.o);
    case 'unused': return !pos.some(x => G.room[x] === f.r && G.obj[x] === f.o);
    case 'P': return predHolds(G, f.c, pos, f.p);
  }
  throw new Error('fact ' + f.t);
}

// בדיקת פתרון מלא מול כל החוקים. מחזיר {ok, liars, murderer}
function checkFull(G, cs, pos) {
  const N = G.N, n = pos.length;
  const rows = new Set(), cols = new Set();
  for (const x of pos) { if (!G.stand[x]) return { ok: false }; rows.add((x / N) | 0); cols.add(x % N); }
  if (rows.size !== n || cols.size !== n) return { ok: false };
  for (const f of cs.facts) if (!factHolds(G, f, pos, cs.gender)) return { ok: false };
  const vr = G.room[pos[0]], inV = [];
  for (let i = 1; i < n; i++) if (G.room[pos[i]] === vr) inV.push(i);
  if (inV.length !== 1) return { ok: false };
  const murderer = inV[0], liars = [];
  for (const t of cs.testimony) if (t && !predHolds(G, t.c, pos, t.p)) liars.push(t.p);
  if (liars.length !== cs.K) return { ok: false };
  if (cs.testimony[murderer] && !liars.includes(murderer)) return { ok: false };
  return { ok: true, liars, murderer };
}

// ---------- פותר אילוצים ----------
// כל השערה = (קבוצת משקרים H, רוצח M). תחתיה הכול אילוצים רגילים: חד-מקומיים, דו-מקומיים וספירות חדר.
function unarySet(G, pred, neg) {
  const s = new Uint8Array(G.C);
  for (let i = 0; i < G.C; i++) if (G.stand[i]) s[i] = unaryHolds(G, pred, i) !== !!neg ? 1 : 0;
  return s;
}
function addPred(G, K, p, pred, neg) {
  // מוסיף לטבלת האילוצים K את הטענה pred על p (או את שלילתה)
  if (pred.t === 'and') {
    if (!neg) { addPred(G, K, p, pred.a, false); addPred(G, K, p, pred.b, false); return; }
    const a = pred.a, b = pred.b, ba = isBin(a.t), bb = isBin(b.t);
    if (!ba && !bb) { const sa = unarySet(G, a), sb = unarySet(G, b), s = new Uint8Array(G.C); for (let i = 0; i < G.C; i++) s[i] = G.stand[i] && !(sa[i] && sb[i]) ? 1 : 0; K.un.push({ p, s }); return; }
    if (ba && bb && a.q !== b.q) throw new Error('compound with two partners');
    const q = ba ? a.q : b.q;
    const fa = ba ? (x, y) => binHolds(G, a.t, x, y) : (x) => unaryHolds(G, a, x);
    const fb = bb ? (x, y) => binHolds(G, b.t, x, y) : (x) => unaryHolds(G, b, x);
    K.bin.push({ p, q, f: (x, y) => !(fa(x, y) && fb(x, y)) });
    return;
  }
  if (isBin(pred.t)) { const t = pred.t; K.bin.push({ p, q: pred.q, f: neg ? (x, y) => !binHolds(G, t, x, y) : (x, y) => binHolds(G, t, x, y) }); return; }
  K.un.push({ p, s: unarySet(G, pred, neg) });
}
function baseConstraints(G, cs) {
  const K = { un: [], bin: [], cnt: [], g1: [], used: [] };
  const n = cs.gender.length;
  for (const f of cs.facts) {
    if (f.t === 'P') addPred(G, K, f.p, f.c, false);
    else if (f.t === 'cnt') K.cnt.push({ r: f.r, k: f.k });
    else if (f.t === 'g1') K.g1.push({ r: f.r, g: f.g });
    else if (f.t === 'used') { const s = new Uint8Array(G.C); for (let i = 0; i < G.C; i++) s[i] = G.room[i] === f.r && G.obj[i] === f.o ? 1 : 0; K.used.push({ s }); }
    else if (f.t === 'g0') { for (let p = 0; p < n; p++) if (cs.gender[p] === f.g) { const s = new Uint8Array(G.C); for (let i = 0; i < G.C; i++) s[i] = G.stand[i] && G.room[i] !== f.r ? 1 : 0; K.un.push({ p, s }); } }
    else if (f.t === 'unused') { const s = new Uint8Array(G.C); for (let i = 0; i < G.C; i++) s[i] = G.stand[i] && !(G.room[i] === f.r && G.obj[i] === f.o) ? 1 : 0; for (let p = 0; p < n; p++) K.un.push({ p, s }); }
  }
  return K;
}
function combos(arr, k) { const out = []; const rec = (i, cur) => { if (cur.length === k) { out.push(cur.slice()); return; } for (let j = i; j < arr.length; j++) { cur.push(arr[j]); rec(j + 1, cur); cur.pop(); } }; rec(0, []); return out; }
function hypotheses(cs) {
  const n = cs.gender.length, speakers = [], silent = [];
  for (let p = 1; p < n; p++) (cs.testimony[p] ? speakers : silent).push(p);
  const out = [];
  for (const H of combos(speakers, cs.K)) for (const M of H.concat(silent)) out.push({ H, M });
  return out;
}
function hypConstraints(G, cs, base, hyp) {
  const K = { un: base.un.slice(), bin: base.bin.slice(), cnt: base.cnt, g1: base.g1, used: base.used };
  const n = cs.gender.length;
  for (let p = 1; p < n; p++) { const t = cs.testimony[p]; if (t) addPred(G, K, p, t.c, hyp.H.includes(p)); }
  for (let p = 1; p < n; p++) K.bin.push({ p: 0, q: p, f: p === hyp.M ? (x, y) => G.room[x] === G.room[y] : (x, y) => G.room[x] !== G.room[y] });
  return K;
}
function initDomains(G, n, K) {
  const D = [];
  for (let p = 0; p < n; p++) D.push(Uint8Array.from(G.stand));
  for (const u of K.un) { const d = D[u.p]; for (let i = 0; i < G.C; i++) if (!u.s[i]) d[i] = 0; }
  return D;
}
const cloneD = D => D.map(d => d.slice());
function propagate(G, K, D, stats) {
  const N = G.N, C = G.C, n = D.length;
  let changed = true, rounds = 0;
  while (changed) {
    changed = false; rounds++;
    // מקום יחיד: מוחק את השורה והעמודה אצל כל השאר
    for (let p = 0; p < n; p++) {
      let cnt = 0, x = -1; const d = D[p];
      for (let i = 0; i < C; i++) if (d[i]) { cnt++; x = i; if (cnt > 1) break; }
      if (cnt === 0) return false;
      if (cnt === 1) {
        const r = (x / N) | 0, c = x % N;
        for (let q = 0; q < n; q++) if (q !== p) { const e = D[q]; for (let k = 0; k < N; k++) { const a = r * N + k, b = k * N + c; if (e[a]) { e[a] = 0; changed = true; } if (e[b]) { e[b] = 0; changed = true; } } }
      }
    }
    // יחיד נסתר: שורה/עמודה שרק אדם אחד יכול למלא
    for (let r = 0; r < N; r++) {
      let who = -1, k = 0;
      for (let p = 0; p < n && k < 2; p++) { const d = D[p]; for (let c = 0; c < N; c++) if (d[r * N + c]) { who = p; k++; break; } }
      if (k === 0) return false;
      if (k === 1) { const d = D[who]; for (let i = 0; i < C; i++) if (d[i] && ((i / N) | 0) !== r) { d[i] = 0; changed = true; } }
    }
    for (let c = 0; c < N; c++) {
      let who = -1, k = 0;
      for (let p = 0; p < n && k < 2; p++) { const d = D[p]; for (let r = 0; r < N; r++) if (d[r * N + c]) { who = p; k++; break; } }
      if (k === 0) return false;
      if (k === 1) { const d = D[who]; for (let i = 0; i < C; i++) if (d[i] && i % N !== c) { d[i] = 0; changed = true; } }
    }
    // עקביות קשתות לאילוצים דו-מקומיים
    for (const b of K.bin) {
      const dp = D[b.p], dq = D[b.q];
      for (let x = 0; x < C; x++) if (dp[x]) {
        const rx = (x / N) | 0, cx = x % N; let ok = false;
        for (let y = 0; y < C; y++) if (dq[y] && ((y / N) | 0) !== rx && y % N !== cx && b.f(x, y)) { ok = true; break; }
        if (!ok) { dp[x] = 0; changed = true; }
      }
      for (let y = 0; y < C; y++) if (dq[y]) {
        const ry = (y / N) | 0, cy = y % N; let ok = false;
        for (let x = 0; x < C; x++) if (dp[x] && ((x / N) | 0) !== ry && x % N !== cy && b.f(x, y)) { ok = true; break; }
        if (!ok) { dq[y] = 0; changed = true; }
      }
    }
    // ספירת אנשים בחדר
    for (const k of K.cnt) {
      const must = [], may = [];
      for (let p = 0; p < n; p++) { let any = false, all = true; const d = D[p]; for (let i = 0; i < C; i++) if (d[i]) { if (G.room[i] === k.r) any = true; else all = false; } if (any) { may.push(p); if (all) must.push(p); } }
      if (must.length > k.k || may.length < k.k) return false;
      if (must.length === k.k) for (const p of may) if (!must.includes(p)) { const d = D[p]; for (let i = 0; i < C; i++) if (d[i] && G.room[i] === k.r) { d[i] = 0; changed = true; } }
      if (may.length === k.k) for (const p of may) { const d = D[p]; for (let i = 0; i < C; i++) if (d[i] && G.room[i] !== k.r) { d[i] = 0; changed = true; } }
    }
    for (const k of K.g1) {
      const cand = [];
      for (let p = 0; p < n; p++) if (G.gender[p] === k.g) { const d = D[p]; for (let i = 0; i < C; i++) if (d[i] && G.room[i] === k.r) { cand.push(p); break; } }
      if (cand.length === 0) return false;
      if (cand.length === 1) { const d = D[cand[0]]; for (let i = 0; i < C; i++) if (d[i] && G.room[i] !== k.r) { d[i] = 0; changed = true; } }
    }
    for (const u of K.used) {
      const cand = [];
      for (let p = 0; p < n; p++) { const d = D[p]; for (let i = 0; i < C; i++) if (d[i] && u.s[i]) { cand.push(p); break; } }
      if (cand.length === 0) return false;
      if (cand.length === 1) { const d = D[cand[0]]; for (let i = 0; i < C; i++) if (d[i] && !u.s[i]) { d[i] = 0; changed = true; } }
    }
  }
  if (stats) stats.rounds += rounds;
  return true;
}
const solved = D => D.every(d => { let k = 0; for (const v of d) if (v && ++k > 1) return false; return k === 1; });
const posOf = D => D.map(d => d.indexOf(1));
function search(G, K, D, limit, out) {
  if (!propagate(G, K, D)) return 0;
  let best = -1, bs = 1e9;
  for (let p = 0; p < D.length; p++) { let k = 0; for (const v of D[p]) if (v) k++; if (k > 1 && k < bs) { bs = k; best = p; } }
  if (best < 0) { if (out) out.push(posOf(D)); return 1; }
  let tot = 0;
  for (let i = 0; i < G.C && tot < limit; i++) if (D[best][i]) {
    const E = cloneD(D); E[best].fill(0); E[best][i] = 1;
    tot += search(G, K, E, limit - tot, out);
  }
  return tot;
}
// כמה פתרונות יש לתיק (עד limit). out מקבל את הפתרונות.
function countSolutions(G, cs, limit = 2, out) {
  G.gender = cs.gender;
  const base = baseConstraints(G, cs), n = cs.gender.length;
  let tot = 0;
  for (const h of hypotheses(cs)) {
    const K = hypConstraints(G, cs, base, h);
    tot += search(G, K, initDomains(G, n, K), limit - tot, out);
    if (tot >= limit) break;
  }
  return tot;
}
// דירוג קושי "אנושי": הפצה בלבד (A), או הפצה + "נניח ש..." ברמה אחת (B). אחרת: דורש ניחוש (C).
function sac(G, K, D, stats) {
  let changed = true;
  while (changed) {
    changed = false;
    if (!propagate(G, K, D)) return false;
    for (let p = 0; p < D.length; p++) for (let i = 0; i < G.C; i++) if (D[p][i]) {
      let k = 0; for (const v of D[p]) if (v) k++;
      if (k === 1) break;
      const E = cloneD(D); E[p].fill(0); E[p][i] = 1;
      if (!propagate(G, K, E)) { D[p][i] = 0; stats.sac++; changed = true; if (!propagate(G, K, D)) return false; }
    }
  }
  return true;
}
function grade(G, cs) {
  G.gender = cs.gender;
  const base = baseConstraints(G, cs), n = cs.gender.length, hs = hypotheses(cs);
  const st = { hyps: hs.length, deadA: 0, deadB: 0, open: 0, sac: 0, sacTrue: 0, rounds: 0, solvedA: false };
  let survivors = [];
  for (const h of hs) {
    const K = hypConstraints(G, cs, base, h), D = initDomains(G, n, K);
    if (!propagate(G, K, D, st)) { st.deadA++; continue; }
    survivors.push({ h, K, D });
  }
  if (survivors.length === 1 && solved(survivors[0].D)) { st.level = 'A'; st.solvedA = true; return st; }
  const left = [];
  for (const s of survivors) { const before = st.sac; if (!sac(G, s.K, s.D, st)) { st.deadB++; continue; } s.sac = st.sac - before; left.push(s); }
  if (left.length === 1 && solved(left[0].D)) { st.level = 'B'; st.sacTrue = left[0].sac; return st; }
  st.open = left.length; st.level = 'C';
  return st;
}

module.exports = { OBJ, VERB, BE, DIRS, prep, predHolds, factHolds, checkFull, countSolutions, grade, isBin, unaryHolds };
