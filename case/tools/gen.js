// תיקי חקירה — מחולל 50 התיקים.  הרצה:  node case/tools/gen.js  [מתיק] [עד תיק]
// כל תיק נבדק בפותר: פתרון אחד בלבד, ורמת קושי מתאימה לשלב. הפלט: case/js/cases.js
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./engine');
const { SZ, ROOMS, SETTINGS, NAMES_M, NAMES_F, SURNAMES, AV_M, AV_F, SOURCES } = require('./data');
const { OBJ, VERB, BE, DIRS } = E;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const shuffle = (rnd, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ri = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

// ---------- שלבי קושי ----------
function tierOf(i) {
  if (i <= 4) return { N: 5, K: 1, R: [3, 4], level: 'A', silent: 0, comp: 0, minSac: 0, pW: 1.4, rel: 0.1, pRoom: 0.45 };
  if (i <= 8) return { N: 6, K: 1, R: [4, 5], level: 'A', silent: 0, comp: 0.1, minSac: 0, pW: 1.1, rel: 0.2, pRoom: 0.5 };
  if (i <= 14) return { N: 6, K: i % 2 ? 1 : 2, R: [4, 5], level: 'B', silent: i >= 12 ? 1 : 0, comp: 0.15, minSac: 1, pW: 0.9, rel: 0.3, pRoom: 0.55 };
  if (i <= 22) return { N: 7, K: 2, R: [5, 6], level: 'B', silent: i % 3 === 0 ? 1 : 0, comp: 0.2, minSac: 2, pW: 0.7, rel: 0.35, pRoom: 0.6 };
  if (i <= 32) return { N: i % 2 ? 7 : 8, K: 2, R: [5, 7], level: 'B', silent: i % 2, comp: 0.25, minSac: 3, pW: 0.6, rel: 0.4, pRoom: 0.62 };
  if (i <= 42) return { N: 8, K: i % 3 === 0 ? 3 : 2, R: [6, 7], level: 'B', silent: 1, comp: 0.28, minSac: 4, pW: 0.5, rel: 0.45, pRoom: 0.65 };
  return { N: 9, K: 3, R: [7, 8], level: 'B', silent: i % 2 ? 1 : 2, comp: 0.3, minSac: 5, pW: 0.4, rel: 0.5, pRoom: 0.68 };
}
const CHAPTERS = [[1, 4, 'שוטר בהכשרה'], [5, 8, 'בלש מתחיל'], [9, 14, 'בלש'], [15, 22, 'מפקח'], [23, 32, 'רב-פקד'], [33, 42, 'ניצב'], [43, 50, 'מפכ״ל']];

// ---------- מפה ----------
function makeRegions(rnd, N, R) {
  let regs = [{ r: 0, c: 0, h: N, w: N }];
  const want = R + (rnd() < 0.6 ? 1 : 0); // לפעמים מחלקים לעוד אזור ומאחדים שניים לצורת L
  let guard = 0;
  while (regs.length < want && guard++ < 100) {
    regs.sort((a, b) => b.h * b.w - a.h * a.w);
    const cand = regs.filter(g => g.h >= 3 || g.w >= 3);
    if (!cand.length) break;
    const g = cand[0];
    const vert = g.w > g.h ? true : g.h > g.w ? false : rnd() < 0.5; // vert = חיתוך בין עמודות
    const len = vert ? g.w : g.h;
    if (len < 3) continue;
    const cut = len >= 4 ? ri(rnd, 2, len - 2) : (rnd() < 0.5 ? 1 : 2);
    regs = regs.filter(x => x !== g);
    if (vert) regs.push({ r: g.r, c: g.c, h: g.h, w: cut }, { r: g.r, c: g.c + cut, h: g.h, w: g.w - cut });
    else regs.push({ r: g.r, c: g.c, h: cut, w: g.w }, { r: g.r + cut, c: g.c, h: g.h - cut, w: g.w });
  }
  const cellOf = new Array(N * N);
  regs.forEach((g, k) => { for (let r = g.r; r < g.r + g.h; r++) for (let c = g.c; c < g.c + g.w; c++) cellOf[r * N + c] = k; });
  // איחוד שני אזורים שכנים (אם יש יותר מדי) — נותן חדרים בצורת L
  let ids = regs.map((_, k) => k);
  while (ids.length > R) {
    const pairs = [];
    for (let i = 0; i < N * N; i++) { const r = (i / N) | 0, c = i % N; if (c < N - 1 && cellOf[i] !== cellOf[i + 1]) pairs.push([cellOf[i], cellOf[i + 1]]); if (r < N - 1 && cellOf[i] !== cellOf[i + N]) pairs.push([cellOf[i], cellOf[i + N]]); }
    const size = k => cellOf.filter(x => x === k).length;
    pairs.sort((a, b) => (size(a[0]) + size(a[1])) - (size(b[0]) + size(b[1])));
    const [a, b] = pairs[Math.floor(rnd() * Math.min(3, pairs.length))];
    for (let i = 0; i < cellOf.length; i++) if (cellOf[i] === b) cellOf[i] = a;
    ids = [...new Set(cellOf)];
  }
  const remap = new Map(); let next = 0;
  return cellOf.map(k => { if (!remap.has(k)) remap.set(k, next++); return remap.get(k); });
}
function furnish(rnd, N, cellRoom, roomKeys) {
  const C = N * N, obj = new Array(C).fill(''), furn = [];
  const R = roomKeys.length;
  for (let k = 0; k < R; k++) {
    const cells = []; for (let i = 0; i < C; i++) if (cellRoom[i] === k) cells.push(i);
    const area = cells.length, def = ROOMS[roomKeys[k]];
    const free = () => cells.filter(i => !obj[i]).length;
    const minStand = Math.max(2, Math.ceil(area * 0.5));
    const budget = Math.max(1, Math.round(area * 0.5));
    let placed = 0;
    const list = [];
    for (const [o, mn, mx] of def.items) { const n = ri(rnd, mn, mx); for (let t = 0; t < n; t++) list.push({ o, req: t < mn }); }
    const order = list.filter(x => x.req).concat(shuffle(rnd, list.filter(x => !x.req)));
    for (const it of order) {
      if (placed >= budget && !it.req) break;
      const sizes = shuffle(rnd, SZ[it.o] || [[1, 1]]).concat([[1, 1]]);
      let ok = false;
      for (const [h, w] of sizes) {
        const spots = shuffle(rnd, cells).filter(i => {
          const r = (i / N) | 0, c = i % N; if (r + h > N || c + w > N) return false;
          for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) { const j = (r + dr) * N + c + dc; if (cellRoom[j] !== k || obj[j]) return false; }
          return true;
        });
        for (const s of spots) {
          const r = (s / N) | 0, c = s % N, blocks = !OBJ[it.o].stand;
          const after = free() - (blocks ? h * w : 0);
          const standLeft = cells.filter(i => !obj[i] || OBJ[obj[i]].stand).length - (blocks ? h * w : 0);
          if (blocks && (standLeft < minStand || after < 1)) continue;
          for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) obj[(r + dr) * N + c + dc] = it.o;
          furn.push({ o: it.o, r, c, h, w }); placed += h * w; ok = true; break;
        }
        if (ok) break;
      }
    }
  }
  return { obj, furn };
}
function makeMap(rnd, N, R, setting) {
  for (let tries = 0; tries < 200; tries++) {
    const cellRoom = makeRegions(rnd, N, R);
    const nR = Math.max(...cellRoom) + 1;
    const sizes = []; for (let k = 0; k < nR; k++) sizes.push(cellRoom.filter(x => x === k).length);
    if (Math.min(...sizes) < 3) continue;
    const keys = shuffle(rnd, setting.rooms).slice(0, nR);
    if (keys.length < nR) continue;
    const { obj, furn } = furnish(rnd, N, cellRoom, keys);
    // כל שורה וכל עמודה חייבות משבצת פנויה, וכל חדר לפחות 2
    const stand = i => !obj[i] || OBJ[obj[i]].stand;
    let bad = false;
    for (let r = 0; r < N && !bad; r++) { let k = 0; for (let c = 0; c < N; c++) if (stand(r * N + c)) k++; if (k < 2) bad = true; }
    for (let c = 0; c < N && !bad; c++) { let k = 0; for (let r = 0; r < N; r++) if (stand(r * N + c)) k++; if (k < 2) bad = true; }
    if (bad) continue;
    const blocked = obj.filter(o => o && !OBJ[o].stand).length;
    if (blocked < N * N * 0.18 || blocked > N * N * 0.42) continue;
    return { N, cells: cellRoom.map((r, i) => ({ r, o: obj[i] })), furn, rooms: keys.map(k => ({ key: k, name: ROOMS[k].name, in: ROOMS[k].in, to: ROOMS[k].to, fl: ROOMS[k].fl })) };
  }
  throw new Error('map failed');
}

// ---------- פתרון אקראי ----------
function placeSolution(rnd, G) {
  const N = G.N;
  for (let t = 0; t < 500; t++) {
    const cols = shuffle(rnd, [...Array(N).keys()]), cells = [];
    // שיבוץ שורה-שורה עם חזרה לאחור
    const used = new Set();
    const rec = r => { if (r === N) return true; for (const c of shuffle(rnd, cols)) { if (used.has(c)) continue; const i = r * N + c; if (!G.stand[i]) continue; used.add(c); cells.push(i); if (rec(r + 1)) return true; used.delete(c); cells.pop(); } return false; };
    if (!rec(0)) continue;
    const byRoom = {}; for (const i of cells) (byRoom[G.room[i]] = byRoom[G.room[i]] || []).push(i);
    const pairs = Object.values(byRoom).filter(a => a.length === 2);
    if (!pairs.length) continue;
    const pr = shuffle(rnd, pick(rnd, pairs));
    const rest = shuffle(rnd, cells.filter(i => !pr.includes(i)));
    return [pr[0], pr[1], ...rest]; // 0 = קורבן, 1 = הרוצח (נערבב תפקידים אחר כך)
  }
  return null;
}

// ---------- טענות ----------
function objsOnMap(G) { const s = new Set(G.obj.filter(Boolean)); return [...s]; }
function relPreds(G, pos, p, others) {
  const out = [];
  for (const q of others) {
    for (const t of ['north', 'south', 'east', 'west']) out.push({ t, q });
    out.push({ t: 'same', q }, { t: 'nsame', q }, { t: 'diag', q });
  }
  return out;
}
function allPreds(G, map, pos, p, n, withRel) {
  // כל הטענות האפשריות על p (אמת ושקר)
  const out = [], objs = objsOnMap(G);
  for (let r = 0; r < G.R; r++) { out.push({ t: 'room', r }); out.push({ t: 'nroom', r }); }
  for (const o of objs) {
    if (OBJ[o].stand) { out.push({ t: 'on', o }); out.push({ t: 'non', o }); for (let r = 0; r < G.R; r++) if (G.obj.some((x, i) => x === o && G.room[i] === r) && G.obj.filter(x => x === o).length > 1) out.push({ t: 'on', o, r }); }
    if (G.near[o]) { out.push({ t: 'near', o }); out.push({ t: 'nnear', o }); }
  }
  if (withRel) { const others = []; for (let q = 0; q < n; q++) if (q !== p) others.push(q); out.push(...relPreds(G, pos, p, others)); }
  return out;
}
// כמה משבצות מקיימות טענה חד-מקומית (לסינון טענות "ריקות")
function unaryCount(G, pred) { let k = 0; for (let i = 0; i < G.C; i++) if (G.stand[i] && E.unaryHolds(G, pred, i)) k++; return k; }
function predWeight(G, pred, truth, T) {
  const bin = E.isBin(pred.t);
  if (bin) {
    if (pred.q === 0 && (pred.t === 'same' || pred.t === 'nsame' || pred.t === 'diag')) return 0; // טענות על הקורבן שחושפות יותר מדי
    return T.rel * (pred.t === 'diag' ? 0.6 : 1);
  }
  const k = unaryCount(G, pred), stand = G.stand.reduce((a, b) => a + b, 0);
  if (k === 0 || k === stand) return 0;
  const neg = pred.t[0] === 'n';
  let w = { room: 1.2, nroom: 0.8, on: 1.3, non: 0.4, near: 1.1, nnear: 0.5 }[pred.t] || 0.5;
  if (neg && !truth) w *= 1.4; // "לא נכנסתי ל..." — שקר קלאסי
  return w;
}
function wpick(rnd, items, wf) {
  let tot = 0; const ws = items.map(x => { const w = Math.max(0, wf(x)); tot += w; return w; });
  if (tot <= 0) return null;
  let u = rnd() * tot; for (let i = 0; i < items.length; i++) { u -= ws[i]; if (u <= 0) return items[i]; }
  return items[items.length - 1];
}
function makeTestimony(rnd, G, map, pos, p, n, liar, T) {
  const preds = allPreds(G, map, pos, p, n, rnd() < T.rel + 0.2);
  const truthOf = pr => E.predHolds(G, pr, pos, p);
  const want = !liar;
  if (rnd() < T.comp) {
    // עדות כפולה: אצל דובר אמת שני החלקים נכונים; אצל שקרן חלק אחד נכון ואחד לא
    const un = preds.filter(x => !E.isBin(x.t));
    const a = wpick(rnd, un.filter(x => truthOf(x)), x => predWeight(G, x, true, T));
    const bPool = preds.filter(x => x !== a && (liar ? !truthOf(x) : truthOf(x)) && !(x.t === a.t && x.r === a.r && x.o === a.o));
    const b = wpick(rnd, bPool, x => predWeight(G, x, !liar, T));
    if (a && b) return rnd() < 0.5 ? { t: 'and', a, b } : { t: 'and', a: b, b: a };
  }
  return wpick(rnd, preds.filter(x => truthOf(x) === want), x => predWeight(G, x, want, T));
}
function factPool(G, map, pos, gender, n, T) {
  const out = [];
  const roomPeople = r => pos.map((x, i) => [x, i]).filter(([x]) => G.room[x] === r).map(([, i]) => i);
  for (let r = 0; r < G.R; r++) {
    const ppl = roomPeople(r);
    out.push({ f: { t: 'cnt', r, k: ppl.length }, w: ppl.length === 0 ? 1.0 : 1.3 });
    for (const g of ['m', 'f']) {
      const has = ppl.some(i => gender[i] === g);
      out.push({ f: has ? { t: 'g1', r, g } : { t: 'g0', r, g }, w: has ? 0.9 : 0.7 });
    }
    const objs = [...new Set(G.obj.filter((o, i) => o && OBJ[o].stand && G.room[i] === r))];
    for (const o of objs) {
      const used = pos.some(x => G.room[x] === r && G.obj[x] === o);
      out.push({ f: { t: used ? 'used' : 'unused', o, r }, w: used ? 0.9 : 0.8 });
    }
  }
  for (let p = 0; p < n; p++) {
    const preds = allPreds(G, map, pos, p, n, true).filter(pr => E.predHolds(G, pr, pos, p));
    for (const c of preds) {
      let w = predWeight(G, c, true, T) * T.pW * (p === 0 ? 0.8 : 0.5) * (E.isBin(c.t) ? 0.5 : 1);
      if (p === 0 && E.isBin(c.t) && c.t !== 'nsame' && c.t !== 'north' && c.t !== 'south' && c.t !== 'east' && c.t !== 'west') w = 0;
      if (c.t === 'room') w *= 0.5; // "היה בחדר X" חושף הרבה
      if (w > 0) out.push({ f: { t: 'P', p, c }, w });
    }
  }
  return out;
}

// ---------- טקסט ----------
function nm(X, q) { return X.people[q].name; }
function sayPred(pr, f, X) {
  const R = X.rooms;
  switch (pr.t) {
    case 'room': return `${BE[f]} ${R[pr.r].in}`;
    case 'nroom': return `${['לא נכנסתי', 'לא נכנס', 'לא נכנסה'][f]} ${R[pr.r].to}`;
    case 'on': { const o = OBJ[pr.o]; return `${VERB[o.v][f]} ${o.on}${pr.r != null ? ' ' + R[pr.r].in : ''}`; }
    case 'non': { const o = OBJ[pr.o]; return `לא ${VERB[o.v][f]} ${o.on}`; }
    case 'near': return `${BE[f]} ליד ${OBJ[pr.o].n}`;
    case 'nnear': return `לא ${BE[f]} ליד אף ${OBJ[pr.o].n}`;
    case 'north': case 'south': case 'east': case 'west': return `${BE[f]} ${DIRS[pr.t]} ל${nm(X, pr.q)}`;
    case 'same': return `${BE[f]} באותו חדר עם ${nm(X, pr.q)}`;
    case 'nsame': return `לא ${BE[f]} באותו חדר עם ${nm(X, pr.q)}`;
    case 'diag': return `${BE[f]} במשבצת צמודה ל${nm(X, pr.q)}, באלכסון`;
    case 'and': return `${sayPred(pr.a, f, X)}, וגם ${sayPred(pr.b, f, X)}`;
  }
}
function sayBody(pr, X) {
  const R = X.rooms;
  switch (pr.t) {
    case 'room': return `הגופה נמצאה ${R[pr.r].in}`;
    case 'nroom': return `הגופה לא נמצאה ${R[pr.r].in}`;
    case 'on': return `הגופה נמצאה ${OBJ[pr.o].on}${pr.r != null ? ' ' + R[pr.r].in : ''}`;
    case 'non': return `הגופה לא נמצאה ${OBJ[pr.o].on}`;
    case 'near': return `הגופה נמצאה ליד ${OBJ[pr.o].n}`;
    case 'nnear': return `הגופה לא נמצאה ליד אף ${OBJ[pr.o].n}`;
    case 'north': case 'south': case 'east': case 'west': return `הגופה נמצאה ${DIRS[pr.t]} ל${nm(X, pr.q)}`;
    case 'nsame': return `${nm(X, pr.q)} לא ${X.people[pr.q].g === 'f' ? 'הייתה' : 'היה'} באותו חדר עם הגופה`;
  }
  throw new Error('body ' + pr.t);
}
function sayFact(fc, X, rnd) {
  const R = X.rooms;
  switch (fc.t) {
    case 'cnt': return fc.k === 0 ? `אין שום עקבות — אף אחד לא היה ${R[fc.r].in}.` : fc.k === 1 ? `טביעות נעליים: בדיוק אדם אחד היה ${R[fc.r].in}.` : `טביעות נעליים: בדיוק ${fc.k} אנשים היו ${R[fc.r].in}.`;
    case 'g1': return fc.g === 'f' ? `נמצא עקב שבור של נעל נשים — לפחות אישה אחת הייתה ${R[fc.r].in}.` : `נמצאה טביעת נעל גברים, מידה 45 — לפחות גבר אחד היה ${R[fc.r].in}.`;
    case 'g0': return fc.g === 'f' ? `כל הטביעות ${R[fc.r].in} גדולות — אף אישה לא הייתה שם.` : `כל הטביעות ${R[fc.r].in} קטנות — אף גבר לא היה שם.`;
    case 'used': { const o = OBJ[fc.o]; return `סימנים טריים: מישהו ${VERB[o.v][1]} ${o.on} ${R[fc.r].in}.`; }
    case 'unused': { const o = OBJ[fc.o]; return `שכבת אבק שלמה: אף אחד לא ${VERB[o.v][1]} ${o.on} ${R[fc.r].in}.`; }
    case 'P': {
      if (fc.p === 0) return `דו״ח הפתולוג: ${sayBody(fc.c, X)}.`;
      const g = X.people[fc.p].g === 'f' ? 2 : 1;
      return `${fc.src}: ${nm(X, fc.p)} ${sayPred(fc.c, g, X)}.`;
    }
  }
}

// ---------- בניית תיק ----------
function people(rnd, n, setting) {
  const usedN = new Set(), out = [];
  const vg = rnd() < 0.5 ? 'm' : 'f';
  const sur = pick(rnd, SURNAMES), vr = pick(rnd, setting.victim);
  out.push({ name: (vg === 'm' ? 'מר ' : 'גברת ') + sur, g: vg, role: vr[vg === 'm' ? 0 : 1], av: '💀', victim: 1 });
  const roles = shuffle(rnd, setting.roles);
  let fem = 0;
  for (let p = 1; p < n; p++) {
    let g = rnd() < 0.5 ? 'm' : 'f';
    if (p === n - 1 && fem === 0) g = 'f'; if (p === n - 1 && fem === n - 2) g = 'm';
    if (g === 'f') fem++;
    let name; do { name = pick(rnd, g === 'm' ? NAMES_M : NAMES_F); } while (usedN.has(name)); usedN.add(name);
    const role = roles[(p - 1) % roles.length][g === 'm' ? 0 : 1];
    out.push({ name, g, role, av: pick(rnd, g === 'm' ? AV_M : AV_F) });
  }
  return out;
}
function prepMap(map) { return E.prep(map); }

// מייצר כמה מועמדים תקינים ובוחר את זה שהקושי שלו הכי קרוב ליעד של השלב
function score(m) { return m.deadB * 2 + m.sacTrue + m.facts * 0.3; }
function targetOf(i) { return i <= 8 ? 0 : 4 + (i - 9) * 1.0; }
function buildCase(i, seedBase, want = 8, all) {
  const cands = [];
  for (let attempt = 0; attempt < 600 && cands.length < want; attempt++) {
    const c = tryCase(i, seedBase, attempt);
    if (c) { cands.push(c); if (all) all.push(c.meta); }
  }
  if (!cands.length) throw new Error('case ' + i + ' failed');
  const t = targetOf(i);
  cands.sort((a, b) => Math.abs(score(a.meta) - t) - Math.abs(score(b.meta) - t));
  return cands[0];
}
function tryCase(i, seedBase, attempt) {
  const T = tierOf(i);
  const setting = SETTINGS[(i * 7 + 3) % SETTINGS.length];
  {
    const rnd = rng(seedBase * 7919 + i * 104729 + attempt * 31337);
    const N = T.N, n = N;
    const R = ri(rnd, T.R[0], T.R[1]);
    let map; try { map = makeMap(rnd, N, R, setting); } catch (e) { return null; }
    const G = prepMap(map);
    const pos0 = placeSolution(rnd, G); if (!pos0) return null;
    const ppl = people(rnd, n, setting);
    // pos0[0] = קורבן, pos0[1] = מי שאיתו בחדר (הרוצח). מערבבים את סדר החשודים כדי שהרוצח לא יהיה תמיד ראשון.
    const order = shuffle(rnd, [...Array(n - 1).keys()].map(k => k + 1));
    const pos = new Array(n); pos[0] = pos0[0]; order.forEach((p, k) => { pos[p] = pos0[k + 1]; });
    const murderer = order[0];
    const gender = ppl.map(x => x.g);
    const suspects = order.slice();
    // שותקים: לפעמים גם הרוצח עצמו
    const silent = new Set();
    for (let s = 0; s < T.silent; s++) silent.add(rnd() < 0.35 && !silent.has(murderer) ? murderer : pick(rnd, suspects.filter(x => !silent.has(x))));
    const speakers = suspects.filter(x => !silent.has(x));
    const liars = new Set();
    if (!silent.has(murderer)) liars.add(murderer);
    for (const x of shuffle(rnd, speakers)) if (liars.size < T.K && !liars.has(x)) liars.add(x);
    if (liars.size !== T.K) return null;
    const testimony = new Array(n).fill(null);
    let bad = false;
    for (const p of speakers) { const c = makeTestimony(rnd, G, map, pos, p, n, liars.has(p), T); if (!c) { bad = true; break; } testimony[p] = { p, c }; }
    if (bad) return null;
    // מאגר ראיות → מוסיפים עד שיש פתרון יחיד → מסירים מיותרות
    const pool = factPool(G, map, pos, gender, n, T);
    // סדר הוספה: חצי-חצי בין ראיות חדר (📁) לראיות על אנשים (🔍), לפי השלב
    const ordered = [], rp = pool.filter(x => x.f.t !== 'P'), pp = pool.filter(x => x.f.t === 'P');
    while (rp.length || pp.length) {
      const src = rp.length && (!pp.length || rnd() < T.pRoom) ? rp : pp;
      const x = wpick(rnd, src, y => y.w); if (!x) { src.length = 0; continue; }
      ordered.push(x.f); src.splice(src.indexOf(x), 1);
    }
    const cs = { gender, K: T.K, testimony, facts: [] };
    let cnt = E.countSolutions(G, cs, 2);
    let k = 0;
    while (cnt > 1 && k < ordered.length) { cs.facts.push(ordered[k++]); if (cs.facts.length % 2 === 0 || k === ordered.length) cnt = E.countSolutions(G, cs, 2); else cnt = 2; }
    if (cnt > 1) cnt = E.countSolutions(G, cs, 2);
    if (cnt !== 1) return null;
    const remOrder = cs.facts.map(f => [f, rnd() + (f.t === 'P' ? -0.45 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    for (const f of remOrder) {
      const keep = cs.facts; cs.facts = keep.filter(x => x !== f);
      if (E.countSolutions(G, cs, 2) !== 1) cs.facts = keep;
    }
    const chk = E.checkFull(G, cs, pos);
    if (!chk.ok || chk.murderer !== murderer) throw new Error('solution check failed ' + i);
    const gr = E.grade(G, cs);
    if (T.level === 'A' && gr.level !== 'A') return null;
    if (T.level === 'B' && (gr.level === 'C' || (gr.level === 'A' && i > 8) || gr.sac < T.minSac)) return null;
    if (cs.facts.length < 2) return null;
    if ((gr.sacTrue || 0) > 60 || gr.deadB > 10) return null; // מעבר לזה זה כבר ניחוש מייגע, לא חשיבה
    return finish(i, rnd, T, setting, map, G, ppl, pos, murderer, [...liars], silent, cs, gr, attempt);
  }
}

function finish(i, rnd, T, setting, map, G, ppl, pos, murderer, liars, silent, cs, gr, attempt) {
  const X = { rooms: map.rooms, people: ppl };
  ppl.forEach((pp, p) => {
    if (p === 0) { pp.say = null; return; }
    const t = cs.testimony[p];
    pp.say = t ? sayPred(t.c, 0, X) : null;
    if (silent.has(p)) pp.silent = 1;
  });
  // ראיות חדר → תיק החדר. ראיות על אנשים → פתקים על המפה (על משבצות חוסמות)
  const blockedCells = shuffle(rnd, map.cells.map((c, k) => k).filter(k => map.cells[k].o && !OBJ[map.cells[k].o].stand));
  let bi = 0;
  const clues = cs.facts.map((f, k) => {
    if (f.t === 'P' && f.p !== 0) f.src = pick(rnd, SOURCES);
    const text = sayFact(f, X, rnd);
    if (f.t === 'P') return { text, at: blockedCells[bi++ % blockedCells.length], kind: f.p === 0 ? 'body' : 'person' };
    return { text, room: f.r, kind: f.t };
  });
  const title = pick(rnd, setting.titles);
  const v = ppl[0], vf = v.g === 'f';
  const story = [
    pick(rnd, setting.open),
    `${v.name}, ${v.role}, ${vf ? 'נמצאה מתה' : 'נמצא מת'}. ${ppl.length - 1} חשודים היו ב${setting.place} באותו רגע.`,
  ];
  const sil = [...silent];
  const lines = [`בתיק הזה בדיוק ${T.K === 1 ? 'חשוד אחד משקר' : T.K + ' חשודים משקרים'}${sil.length ? ', ו' + sil.map(p => ppl[p].name).join(' ו') + (sil.length === 1 ? (ppl[sil[0]].g === 'f' ? ' שותקת' : ' שותק') : sil.every(p => ppl[p].g === 'f') ? ' שותקות' : ' שותקים') : ''}.`];
  return {
    id: i, title, place: setting.place, story, rule: lines[0], N: map.N, K: T.K,
    rooms: map.rooms.map(r => ({ name: r.name, in: r.in, fl: r.fl })),
    cells: map.cells.map(c => [c.r, c.o || '']), furn: map.furn,
    people: ppl.map(p => ({ name: p.name, g: p.g, role: p.role, av: p.av, victim: p.victim || 0, say: p.say, silent: p.silent || 0 })),
    clues,
    sol: enc({ pos, murderer, liars: liars.slice().sort((a, b) => a - b) }),
    meta: { level: gr.level, sac: gr.sac, sacTrue: gr.sacTrue || 0, deadA: gr.deadA, deadB: gr.deadB, hyps: gr.hyps, facts: cs.facts.length, attempt },
    struct: { testimony: cs.testimony, facts: cs.facts.map(f => { const g = Object.assign({}, f); delete g.src; return g; }) },
  };
}
// הסתרה קלה של הפתרון (כדי שלא יציץ בטעות בקוד)
function enc(o) { const s = JSON.stringify(o); let out = ''; for (let k = 0; k < s.length; k++) out += String.fromCharCode(s.charCodeAt(k) ^ (77 + (k % 13))); return Buffer.from(out, 'latin1').toString('base64'); }

// ---------- תיק 1 — מודרך, בנוי ביד ----------
function case1() {
  const N = 4;
  const rooms = ['bedroom', 'kitchen', 'living', 'garage'].map(k => ({ key: k, name: ROOMS[k].name, in: ROOMS[k].in, to: ROOMS[k].to, fl: ROOMS[k].fl }));
  const roomOf = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
  const furn = [{ o: 'bd', r: 0, c: 0, h: 2, w: 1 }, { o: 'pl', r: 0, c: 1, h: 1, w: 1 }, { o: 'tb', r: 0, c: 2, h: 1, w: 1 }, { o: 'ch', r: 0, c: 3, h: 1, w: 1 }, { o: 'ch', r: 1, c: 2, h: 1, w: 1 }, { o: 'sv', r: 1, c: 3, h: 1, w: 1 },
    { o: 'sh', r: 2, c: 0, h: 1, w: 1 }, { o: 'rg', r: 2, c: 1, h: 1, w: 1 }, { o: 'sf', r: 3, c: 0, h: 1, w: 2 }, { o: 'cx', r: 2, c: 2, h: 1, w: 1 }, { o: 'cr', r: 2, c: 3, h: 2, w: 1 }];
  const obj = new Array(16).fill('');
  for (const f of furn) for (let dr = 0; dr < f.h; dr++) for (let dc = 0; dc < f.w; dc++) obj[(f.r + dr) * N + f.c + dc] = f.o;
  const map = { N, rooms, furn, cells: roomOf.map((r, i) => ({ r, o: obj[i] })) };
  const G = E.prep(map);
  const ppl = [
    { name: 'מר גולד', g: 'm', role: 'בעל הווילה', av: '💀', victim: 1 },
    { name: 'דנה', g: 'f', role: 'האחיינית', av: '👩‍🦰' },
    { name: 'יוסי', g: 'm', role: 'הנהג', av: '🧔' },
    { name: 'מיכל', g: 'f', role: 'המשרתת', av: '👩🏽' },
  ];
  const testimony = [null, { p: 1, c: { t: 'on', o: 'bd' } }, { p: 2, c: { t: 'on', o: 'ch', r: 1 } }, { p: 3, c: { t: 'room', r: 0 } }];
  const facts = [{ t: 'unused', o: 'ch', r: 1 }, { t: 'cnt', r: 3, k: 2 }, { t: 'P', p: 0, c: { t: 'on', o: 'cr' } }];
  const cs = { gender: ppl.map(p => p.g), K: 1, testimony, facts };
  const sols = []; const cnt = E.countSolutions(G, cs, 3, sols);
  if (cnt !== 1) throw new Error('case1 not unique: ' + cnt);
  const pos = sols[0], chk = E.checkFull(G, cs, pos);
  const X = { rooms, people: ppl };
  ppl.forEach((pp, p) => { pp.say = p && testimony[p] ? sayPred(testimony[p].c, 0, X) : null; });
  const gr = E.grade(G, cs);
  return {
    id: 1, title: 'הנהג, האחיינית והמשרתת', place: 'וילה', tutorial: 1,
    story: ['ערב קריאת הצוואה בווילה הסתיים בצרחה.', 'מר גולד, בעל הווילה, נמצא מת. 3 חשודים היו בווילה באותו רגע.'],
    rule: 'בתיק הזה בדיוק חשוד אחד משקר.', N, K: 1,
    rooms: rooms.map(r => ({ name: r.name, in: r.in, fl: r.fl })), cells: map.cells.map(c => [c.r, c.o]), furn,
    people: ppl.map(p => ({ name: p.name, g: p.g, role: p.role, av: p.av, victim: p.victim || 0, say: p.say, silent: 0 })),
    clues: [
      { text: sayFact(facts[0], X), room: 1, kind: 'unused' },
      { text: sayFact(facts[1], X), room: 3, kind: 'cnt' },
      { text: sayFact(facts[2], X), at: 10, kind: 'body' },
    ],
    sol: enc({ pos, murderer: chk.murderer, liars: chk.liars }),
    meta: { level: gr.level, sac: gr.sac, hyps: gr.hyps, facts: 3 },
    struct: { testimony, facts },
  };
}

// ---------- ראשי ----------
function main() {
  const from = +(process.argv[2] || 1), to = +(process.argv[3] || 50);
  const outFile = path.join(__dirname, '..', 'js', 'cases.js');
  let prev = {};
  if (fs.existsSync(outFile)) { try { const txt = fs.readFileSync(outFile, 'utf8'); const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); for (const c of j.cases) prev[c.id] = c; } catch (e) { prev = {}; } }
  for (let i = from; i <= to; i++) {
    const t0 = Date.now();
    const c = i === 1 ? case1() : buildCase(i, 2026);
    prev[i] = c;
    console.log(`#${i} N=${c.N} K=${c.K} rooms=${c.rooms.length} facts=${c.meta.facts} level=${c.meta.level} sac=${c.meta.sac} hyps=${c.meta.hyps} try=${c.meta.attempt ?? '-'} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    write(outFile, prev);
  }
}
function write(outFile, prev) {
  const cases = Object.values(prev).sort((a, b) => a.id - b.id);
  const data = { version: 1, chapters: CHAPTERS, cases };
  fs.writeFileSync(outFile, '// נוצר אוטומטית ע״י tools/gen.js — לא לערוך ביד (אפשר לשנות טקסטים, לא את הלוגיקה)\nwindow.CASES = ' + JSON.stringify(data) + ';\n');
}
if (require.main === module) main();
module.exports = { buildCase, case1, tierOf, sayPred, sayFact };
