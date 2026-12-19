// בודק עצמאי: חיפוש בכוח (בלי הפותר של המחולל) שמוודא שלכל תיק יש בדיוק פתרון אחד, והוא הפתרון השמור.
// הרצה: node case/tools/verify.js [מתיק] [עד תיק]
'use strict';
const fs = require('fs'), path = require('path');
const txt = fs.readFileSync(path.join(__dirname, '..', 'js', 'cases.js'), 'utf8');
const data = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
const STAND = new Set(['ch', 'st', 'bd', 'sf', 'ac', 'cr', 'rg', 'ba', 'bn', 'tm', 'hy', 'bb', 'pw']);
function dec(s) { const b = Buffer.from(s, 'base64').toString('latin1'); let o = ''; for (let k = 0; k < b.length; k++) o += String.fromCharCode(b.charCodeAt(k) ^ (77 + (k % 13))); return JSON.parse(o); }

function verify(c) {
  const N = c.N, C = N * N, n = c.people.length;
  const room = c.cells.map(x => x[0]), obj = c.cells.map(x => x[1]);
  const stand = obj.map(o => !o || STAND.has(o));
  const nearOf = (o, x) => { const r = (x / N) | 0, k = x % N; const nb = []; if (r) nb.push(x - N); if (r < N - 1) nb.push(x + N); if (k) nb.push(x - 1); if (k < N - 1) nb.push(x + 1); return obj[x] !== o && nb.some(j => obj[j] === o && room[j] === room[x]); };
  const gender = c.people.map(p => p.g);
  const ev = (pr, pos, p) => {
    if (pr.t === 'and') return ev(pr.a, pos, p) && ev(pr.b, pos, p);
    const x = pos[p];
    if (pr.q != null) {
      const y = pos[pr.q]; const ra = (x / N) | 0, ca = x % N, rb = (y / N) | 0, cb = y % N;
      return { north: ra < rb, south: ra > rb, east: ca > cb, west: ca < cb, same: room[x] === room[y], nsame: room[x] !== room[y], diag: Math.abs(ra - rb) === 1 && Math.abs(ca - cb) === 1 }[pr.t];
    }
    return { room: () => room[x] === pr.r, nroom: () => room[x] !== pr.r, on: () => obj[x] === pr.o && (pr.r == null || room[x] === pr.r), non: () => obj[x] !== pr.o, near: () => nearOf(pr.o, x), nnear: () => !nearOf(pr.o, x) }[pr.t]();
  };
  const who = pr => { const s = new Set(); const rec = q => { if (q.t === 'and') { rec(q.a); rec(q.b); } else if (q.q != null) s.add(q.q); }; rec(pr); return s; };
  const facts = c.struct.facts, test = c.struct.testimony;
  // סדר הצבה: מי שיש עליו הכי הרבה ראיות קודם
  const deg = new Array(n).fill(0);
  facts.forEach(f => { if (f.t === 'P') { deg[f.p] += 3; who(f.c).forEach(q => deg[q]++); } });
  test.forEach(t => { if (t) { deg[t.p]++; who(t.c).forEach(q => deg[q]++); } });
  deg[0] += 2;
  const order = [...Array(n).keys()].sort((a, b) => deg[b] - deg[a]);
  const posIdx = new Array(n).fill(-1); order.forEach((p, k) => { posIdx[p] = k; });
  const ready = (set, k) => [...set].every(q => posIdx[q] <= k);
  // אילו בדיקות אפשר לעשות אחרי שהוצב האדם ה-k בסדר
  const checksAt = order.map(() => ({ facts: [], test: [] }));
  facts.forEach(f => { if (f.t === 'P') { const s = who(f.c); s.add(f.p); const k = Math.max(...[...s].map(q => posIdx[q])); checksAt[k].facts.push(f); } });
  test.forEach(t => { if (!t) return; const s = who(t.c); s.add(t.p); const k = Math.max(...[...s].map(q => posIdx[q])); checksAt[k].test.push(t); });
  const speakers = test.filter(Boolean).length;
  const sols = [], pos = new Array(n).fill(-1), usedR = new Array(N).fill(false), usedC = new Array(N).fill(false);
  let nodes = 0;
  const rec = (k, lies, truths) => {
    if (sols.length > 1) return;
    if (k === n) {
      for (const f of facts) {
        if (f.t === 'cnt' && pos.filter(x => room[x] === f.r).length !== f.k) return;
        if (f.t === 'g1' && !pos.some((x, i) => room[x] === f.r && gender[i] === f.g)) return;
        if (f.t === 'used' && !pos.some(x => room[x] === f.r && obj[x] === f.o)) return;
      }
      const inV = []; for (let i = 1; i < n; i++) if (room[pos[i]] === room[pos[0]]) inV.push(i);
      if (inV.length !== 1) return;
      const m = inV[0]; const liars = [];
      test.forEach(t => { if (t && !ev(t.c, pos, t.p)) liars.push(t.p); });
      if (liars.length !== c.K) return;
      if (test[m] && !liars.includes(m)) return;
      sols.push({ pos: pos.slice(), murderer: m, liars }); return;
    }
    const p = order[k];
    for (let x = 0; x < C; x++) {
      if (!stand[x]) continue; const r = (x / N) | 0, cc = x % N; if (usedR[r] || usedC[cc]) continue;
      nodes++;
      // ראיות שליליות על כל אדם
      let ok = true;
      for (const f of facts) {
        if (f.t === 'unused' && room[x] === f.r && obj[x] === f.o) { ok = false; break; }
        if (f.t === 'g0' && room[x] === f.r && gender[p] === f.g) { ok = false; break; }
        if (f.t === 'cnt' && room[x] === f.r) { let cnt = 1; for (const y of pos) if (y >= 0 && room[y] === f.r) cnt++; if (cnt > f.k) { ok = false; break; } }
      }
      if (!ok) continue;
      pos[p] = x;
      // הקורבן: לכל היותר אדם אחד נוסף בחדר שלו
      if (pos[0] >= 0) { let k2 = 0; for (let i = 1; i < n; i++) if (pos[i] >= 0 && room[pos[i]] === room[pos[0]]) k2++; if (k2 > 1) { pos[p] = -1; continue; } }
      for (const f of checksAt[k].facts) if (!ev(f.c, pos, f.p)) { ok = false; break; }
      let l = lies, t2 = truths;
      if (ok) for (const t of checksAt[k].test) { if (ev(t.c, pos, t.p)) t2++; else l++; }
      if (ok && l <= c.K && t2 <= speakers - c.K) { usedR[r] = usedC[cc] = true; rec(k + 1, l, t2); usedR[r] = usedC[cc] = false; }
      pos[p] = -1;
    }
  };
  rec(0, 0, 0);
  return { sols, nodes };
}

const from = +(process.argv[2] || 1), to = +(process.argv[3] || 50);
let bad = 0;
for (const c of data.cases.filter(x => x.id >= from && x.id <= to)) {
  const t0 = Date.now(), { sols, nodes } = verify(c), s = dec(c.sol);
  const ok = sols.length === 1 && JSON.stringify(sols[0].pos) === JSON.stringify(s.pos) && sols[0].murderer === s.murderer && JSON.stringify(sols[0].liars.sort((a, b) => a - b)) === JSON.stringify(s.liars);
  // כל ראיה בטקסט מתאימה לראיה במבנה (אותו מספר) ולכל מי שמדבר יש עדות
  const textOk = c.clues.length === c.struct.facts.length && c.people.every((p, i) => !!p.say === !!c.struct.testimony[i]);
  if (!ok || !textOk) bad++;
  console.log(`#${c.id} ${ok && textOk ? 'OK ' : 'BAD'} solutions=${sols.length} nodes=${nodes} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
console.log(bad ? `${bad} BAD` : 'ALL OK');
process.exit(bad ? 1 : 0);
