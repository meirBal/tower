// תיקי חקירה — לוגיקת המשחק והממשק
(function () {
  'use strict';
  const DATA = window.CASES, CASES = DATA.cases;
  const $ = id => document.getElementById(id);
  const ALL_OPEN = /[?&]all=1/.test(location.search); // מצב בדיקה: כל התיקים פתוחים

  // ---------- חפצים: שם, האם אפשר לעמוד, ואיך מציירים ----------
  const OB = {
    ch: { n: 'כיסא', s: 1, e: '🪑', k: 'free' },
    st: { n: 'שרפרף', s: 1, e: '', k: 'round', bg: 'radial-gradient(circle,#d29a5e 38%,#8d5a2b 40%)', sc: 0.55 },
    bd: { n: 'מיטה', s: 1, e: '🛏️', k: 'inset', bg: '#f2e3a0' },
    sf: { n: 'ספה', s: 1, e: '🛋️', k: 'inset', bg: '#c39ae0' },
    ac: { n: 'כורסה', s: 1, e: '💺', k: 'inset', bg: '#eeb0b0' },
    cr: { n: 'מכונית', s: 1, e: '🚗', k: 'inset', bg: '#e3e7ec' },
    rg: { n: 'שטיח', s: 1, e: '', k: 'inset', bg: 'repeating-linear-gradient(45deg,#c0504d 0 5px,#e8b04a 5px 10px)', sc: 0.8 },
    ba: { n: 'אמבטיה', s: 1, e: '🛁', k: 'inset', bg: '#d4f1ff' },
    bn: { n: 'ספסל', s: 1, e: '', k: 'inset', bg: 'repeating-linear-gradient(0deg,#b07a42 0 28%,#8a5a2b 28% 36%)', sc: 0.62 },
    tm: { n: 'הליכון', s: 1, e: '', k: 'inset', bg: 'repeating-linear-gradient(0deg,#3d3d3d 0 4px,#6b6b6b 4px 6px)', sc: 0.7 },
    hy: { n: 'חבילת חציר', s: 1, e: '🌾', k: 'inset', bg: '#e6c35c' },
    bb: { n: 'פוף', s: 1, e: '', k: 'round', bg: 'radial-gradient(circle at 35% 35%,#ffab91,#f4511e)', sc: 0.75 },
    pw: { n: 'בריכה', s: 1, e: '🌊', k: 'inset', bg: '#5ec2f2' },
    tb: { n: 'שולחן', s: 0, e: '', k: 'solid', bg: 'linear-gradient(#b7773c,#9a5e29)' },
    sh: { n: 'מדף ספרים', s: 0, e: '📚', k: 'solid', bg: '#7a3f2b' },
    pl: { n: 'עציץ', s: 0, e: '🪴', k: 'free' },
    tv: { n: 'טלוויזיה', s: 0, e: '📺', k: 'solid', bg: '#3b3b46' },
    sv: { n: 'כיריים', s: 0, e: '🍳', k: 'solid', bg: '#50535c' },
    fr: { n: 'מקרר', s: 0, e: '🧊', k: 'solid', bg: '#e3e9ef' },
    tr: { n: 'עץ', s: 0, e: '🌳', k: 'free' },
    pn: { n: 'פסנתר', s: 0, e: '🎹', k: 'solid', bg: '#26262c' },
    dk: { n: 'שולחן כתיבה', s: 0, e: '💻', k: 'solid', bg: 'linear-gradient(#8a5a3c,#6d4329)' },
    su: { n: 'פסל', s: 0, e: '🗿', k: 'free' },
    cx: { n: 'ארגז', s: 0, e: '📦', k: 'free' },
    sr: { n: 'ארון שרתים', s: 0, e: '🗄️', k: 'solid', bg: '#2d3140' },
    aq: { n: 'אקווריום', s: 0, e: '🐠', k: 'solid', bg: '#4fb8e8' },
    cs: { n: 'דלפק', s: 0, e: '', k: 'solid', bg: 'linear-gradient(#7a5548,#4e342e)' },
    sl: { n: 'מכונת מזל', s: 0, e: '🎰', k: 'free' },
    wm: { n: 'מכונת כביסה', s: 0, e: '🫧', k: 'solid', bg: '#f0f0f0' },
    hs: { n: 'סוס', s: 0, e: '🐴', k: 'free' },
    wh: { n: 'הגה הספינה', s: 0, e: '☸️', k: 'free' },
    mr: { n: 'מראה', s: 0, e: '🪞', k: 'free' },
    pp: { n: 'שולחן פינג-פונג', s: 0, e: '🏓', k: 'solid', bg: '#2e7d32' },
    rl: { n: 'שולחן רולטה', s: 0, e: '🎲', k: 'solid', bg: '#1b5e20' },
    eg: { n: 'מנוע', s: 0, e: '⚙️', k: 'solid', bg: '#5f6368' },
  };

  // ---------- שמירה ----------
  const KEY = 'tiki_v1';
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { store = {}; }
  store.solved = store.solved || {}; store.boards = store.boards || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* מצב פרטי */ } };

  // ---------- עזרים ----------
  const dec = s => { const b = atob(s); let o = ''; for (let k = 0; k < b.length; k++) o += String.fromCharCode(b.charCodeAt(k) ^ (77 + (k % 13))); return JSON.parse(o); };
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmt = t => { const m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  let toastT = 0;
  function toast(msg, ms) { const t = $('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms || 2200); }
  function modal(html, onReady) { $('mcard').innerHTML = html; $('modal').classList.remove('hidden'); $('mcard').scrollTop = 0; if (onReady) onReady($('mcard')); }
  function closeModal() { $('modal').classList.add('hidden'); tutTick(); }
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('modal').dataset.lock) closeModal(); });
  const verb = (g, m, f) => g === 'f' ? f : m;

  // ---------- גאומטריה ובדיקת טענות (אותם חוקים כמו במחולל) ----------
  function prepG(c) {
    const N = c.N, C = N * N, room = c.cells.map(x => x[0]), obj = c.cells.map(x => x[1]);
    const stand = obj.map(o => !o || OB[o].s ? 1 : 0), near = {};
    for (let i = 0; i < C; i++) if (stand[i]) {
      const r = (i / N) | 0, cc = i % N, nb = [];
      if (r > 0) nb.push(i - N); if (r < N - 1) nb.push(i + N); if (cc > 0) nb.push(i - 1); if (cc < N - 1) nb.push(i + 1);
      for (const j of nb) if (obj[j] && obj[j] !== obj[i] && room[j] === room[i]) (near[obj[j]] = near[obj[j]] || {})[i] = 1;
    }
    return { N, C, room, obj, stand, near };
  }
  function holds(G, pr, pos, p) {
    const x = pos[p];
    if (pr.t === 'and') return holds(G, pr.a, pos, p) && holds(G, pr.b, pos, p);
    const N = G.N;
    if (pr.q != null) {
      const y = pos[pr.q], ra = (x / N) | 0, ca = x % N, rb = (y / N) | 0, cb = y % N;
      switch (pr.t) {
        case 'north': return ra < rb; case 'south': return ra > rb; case 'east': return ca > cb; case 'west': return ca < cb;
        case 'same': return G.room[x] === G.room[y]; case 'nsame': return G.room[x] !== G.room[y];
        case 'diag': return Math.abs(ra - rb) === 1 && Math.abs(ca - cb) === 1;
      }
    }
    switch (pr.t) {
      case 'room': return G.room[x] === pr.r; case 'nroom': return G.room[x] !== pr.r;
      case 'on': return G.obj[x] === pr.o && (pr.r == null || G.room[x] === pr.r);
      case 'non': return G.obj[x] !== pr.o;
      case 'near': return !!(G.near[pr.o] && G.near[pr.o][x]); case 'nnear': return !(G.near[pr.o] && G.near[pr.o][x]);
    }
    return false;
  }
  function factOk(G, f, pos, gender) {
    switch (f.t) {
      case 'cnt': return pos.filter(x => G.room[x] === f.r).length === f.k;
      case 'g1': return pos.some((x, i) => G.room[x] === f.r && gender[i] === f.g);
      case 'g0': return !pos.some((x, i) => G.room[x] === f.r && gender[i] === f.g);
      case 'used': return pos.some(x => G.room[x] === f.r && G.obj[x] === f.o);
      case 'unused': return !pos.some(x => G.room[x] === f.r && G.obj[x] === f.o);
      case 'P': return holds(G, f.c, pos, f.p);
    }
    return true;
  }

  // ---------- מצב תיק ----------
  let S = null;           // התיק הפתוח
  let timerId = 0;
  function openCase(id) {
    const c = CASES.find(x => x.id === id); if (!c) return;
    const n = c.people.length, b = store.boards[id] || {};
    S = {
      c, n, N: c.N, G: prepG(c), sol: dec(c.sol),
      pos: b.pos && b.pos.length === n ? b.pos.slice() : new Array(n).fill(-1),
      x: new Set(b.x || []), marks: b.marks && b.marks.length === n ? b.marks.slice() : new Array(n).fill(0),
      found: new Set(b.found || []), opened: new Set(b.opened || []), strikes: b.strikes || 0, elapsed: b.elapsed || 0,
      failed: !!b.failed, won: !!store.solved[id] && !!b.won, sel: -1, mode: 'place', undo: [],
    };
    S.gender = c.people.map(p => p.g);
    $('home').classList.add('hidden'); $('play').classList.remove('hidden');
    $('caseNo').textContent = 'תיק #' + c.id + (c.tutorial ? ' · מודרך' : '');
    $('caseTitle').textContent = c.title;
    setMode('place'); showTab('sus');
    renderAll();
    clearInterval(timerId);
    timerId = setInterval(() => { if (!S || S.won || document.hidden || !$('modal').classList.contains('hidden') && !S.c.tutorial) return; S.elapsed++; $('timer').textContent = fmt(S.elapsed); if (S.elapsed % 5 === 0) persist(); }, 1000);
    const fresh = !b.pos;
    if (S.won) solvedModal();
    else if (fresh || c.tutorial && !store.solved[1]) storyModal(() => { if (c.tutorial && !store.solved[1]) startTutorial(); });
  }
  function persist() {
    if (!S) return;
    store.boards[S.c.id] = { pos: S.pos, x: [...S.x], marks: S.marks, found: [...S.found], opened: [...S.opened], strikes: S.strikes, elapsed: S.elapsed, failed: S.failed, won: S.won };
    save();
  }
  function snap() { S.undo.push({ pos: S.pos.slice(), x: [...S.x], marks: S.marks.slice() }); if (S.undo.length > 150) S.undo.shift(); }
  function changed() { persist(); renderMap(); renderSus(); tutTick(); }

  // ---------- ציור המפה ----------
  let cs = 40, cellEls = [];
  function layout() {
    if (!S) return;
    const land = innerWidth > innerHeight && innerWidth >= 640;
    const coachH = $('coach').classList.contains('hidden') || $('coach').classList.contains('float') ? 0 : $('coach').offsetHeight + 6;
    const used = $('play').querySelector('.bar').offsetHeight + 40 + coachH; // לרוחב: הכלים בצד, לא מעל
    let size = land ? Math.min(innerHeight - used, innerWidth - 420) : Math.min(innerWidth - 16, 560, innerHeight * 0.56);
    cs = Math.max(24, Math.floor((size - 8) / S.N));
    const m = $('map'); m.style.width = m.style.height = (cs * S.N + 8) + 'px';
    $('play').querySelector('.tools').style.maxWidth = land ? '' : (cs * S.N + 8) + 'px';
  }
  function furnEl(o, w, h, cell) {
    const d = OB[o], el = document.createElement('div');
    el.className = 'fu ' + d.k;
    const pad = d.k === 'solid' ? 0.06 : d.k === 'inset' ? 0.12 : 0.1;
    const sc = d.sc || 1, pw = w * cell, ph = h * cell;
    let iw = pw - 2 * pad * cell, ih = ph - 2 * pad * cell;
    if (d.k === 'round') { iw = ih = Math.min(iw, ih) * sc; } else if (d.sc && !d.e) { if (w >= h) ih *= sc; else iw *= sc; }
    el.style.width = iw + 'px'; el.style.height = ih + 'px';
    el.style.left = (pw - iw) / 2 + 'px'; el.style.top = (ph - ih) / 2 + 'px';
    if (d.bg) el.style.background = d.bg;
    if (d.e) { el.textContent = d.e; el.style.fontSize = Math.min(iw, ih) * (d.k === 'free' ? 0.78 : 0.62) + 'px'; }
    if (d.k === 'free' && !d.s) el.style.filter = 'drop-shadow(0 2px 1px rgba(0,0,0,.45))';
    return el;
  }
  function renderMap() {
    layout();
    const c = S.c, N = S.N, m = $('map');
    m.innerHTML = ''; cellEls = [];
    for (let i = 0; i < N * N; i++) {
      const r = (i / N) | 0, k = i % N, [rm] = c.cells[i];
      const el = document.createElement('div');
      el.className = 'cell';
      if (r > 0 && c.cells[i - N][0] !== rm) el.classList.add('wt');
      if (r < N - 1 && c.cells[i + N][0] !== rm) el.classList.add('wb');
      if (k > 0 && c.cells[i - 1][0] !== rm) el.classList.add('wl');
      if (k < N - 1 && c.cells[i + 1][0] !== rm) el.classList.add('wr');
      el.style.cssText = `left:${k * cs}px;top:${r * cs}px;width:${cs}px;height:${cs}px`;
      el.dataset.cell = i;
      el.innerHTML = `<div class="fl fl-${c.rooms[rm].fl}"></div><div class="gl"></div>` + (S.x.has(i) ? `<div class="xm" style="font-size:${cs * 0.55}px">✕</div>` : '');
      m.appendChild(el); cellEls.push(el);
    }
    for (const f of c.furn) {
      const holder = document.createElement('div');
      holder.style.cssText = `position:absolute;left:${f.c * cs}px;top:${f.r * cs}px;width:${f.w * cs}px;height:${f.h * cs}px;pointer-events:none;z-index:1`;
      holder.appendChild(furnEl(f.o, f.w, f.h, cs)); m.appendChild(holder);
    }
    // תוויות חדרים (תיק חדר 📁)
    const fs = Math.max(8, Math.min(12, cs * 0.27));
    c.rooms.forEach((room, ri) => {
      // התווית יושבת בשורה העליונה של החדר שיש בה לפחות 2 משבצות רצופות, ולא חורגת מרוחב החדר
      let spot = null, fallback = null;
      for (let r = 0; r < N && !spot; r++) {
        let run = null;
        for (let k = 0; k < N; k++) if (c.cells[r * N + k][0] === ri) { let e = k; while (e + 1 < N && c.cells[r * N + e + 1][0] === ri) e++; if (!run || e - k + 1 > run.len) run = { r, c0: k, len: e - k + 1 }; k = e; }
        if (run && !fallback) fallback = run;
        if (run && run.len >= 2) spot = run;
      }
      spot = spot || fallback;
      const lab = document.createElement('div');
      lab.className = 'rlab' + (S.opened.has(ri) ? '' : ' new');
      lab.style.cssText = `left:${spot.c0 * cs + 2}px;top:${spot.r * cs + 2}px;font-size:${fs}px;` + (spot.len > 1 ? `max-width:${spot.len * cs - 4}px` : '');
      lab.innerHTML = `📁<span>${esc(room.name)}</span>`;
      lab.dataset.room = ri;
      lab.addEventListener('click', e => { e.stopPropagation(); openRoom(ri); });
      m.appendChild(lab);
    });
    // פתקים על המפה
    c.clues.forEach((cl, ci) => {
      if (cl.at == null) return;
      const sz = Math.max(16, cs * 0.42), r = (cl.at / N) | 0, k = cl.at % N;
      const nt = document.createElement('div');
      nt.className = 'note ' + (S.found.has(ci) ? 'seen' : 'new');
      nt.style.cssText = `width:${sz}px;height:${sz}px;font-size:${sz * 0.6}px;left:${k * cs + cs - sz - 1}px;top:${r * cs + cs - sz - 1}px`;
      nt.textContent = S.found.has(ci) ? '📄' : '🔍'; nt.dataset.note = ci;
      nt.addEventListener('click', e => { e.stopPropagation(); openNote(ci); });
      m.appendChild(nt);
    });
    // אנשים
    const clash = clashes();
    S.pos.forEach((x, p) => {
      if (x < 0) return;
      const P = c.people[p], r = (x / N) | 0, k = x % N, av = cs * 0.7;
      const t = document.createElement('div');
      t.className = 'tok' + (P.victim ? ' victim' : '') + (S.sel === p ? ' sel' : '') + (clash.has(p) ? ' clash' : '');
      t.style.cssText = `left:${k * cs}px;top:${r * cs + cs * 0.06}px;width:${cs}px`;
      t.innerHTML = `<div class="av" style="width:${av}px;height:${av}px;font-size:${av * 0.68}px">${P.av}</div><div class="nm" style="font-size:${Math.max(8, cs * 0.21)}px">${esc(shortName(P.name))}</div>`;
      t.dataset.person = p; t.dataset.from = 'map';
      bindDrag(t, p, 'map');
      m.appendChild(t);
    });
    updateHint();
  }
  const shortName = s => s.replace(/^(מר|גברת) /, '');
  function clashes() {
    const out = new Set(), N = S.N;
    for (let a = 0; a < S.n; a++) for (let b = a + 1; b < S.n; b++) {
      const x = S.pos[a], y = S.pos[b]; if (x < 0 || y < 0) continue;
      if (((x / N) | 0) === ((y / N) | 0) || x % N === y % N) { out.add(a); out.add(b); }
    }
    return out;
  }

  // ---------- פאנלים ----------
  function renderSus() {
    const c = S.c, box = $('tabSus');
    let h = `<div class="ev" style="background:#2a3150;color:#e8e6f0;box-shadow:none">${esc(c.rule)} <small style="color:#a8aec4">· גרור כל דמות למקום שלה · סמן ✔ אמת / ✘ שקר</small></div>`;
    c.people.forEach((P, p) => {
      const placed = S.pos[p] >= 0;
      let say;
      if (P.victim) say = `<div class="say">💀 הקורבן — ${verb(P.g, 'היה', 'הייתה')} לבד בחדר עם הרוצח.</div>`;
      else if (!P.say) say = `<div class="say sil">🤐 ${verb(P.g, 'שותק', 'שותקת')} — אין עדות.</div>`;
      else say = `<div class="say"><q>${esc(P.say)}</q></div>`;
      const tm = P.victim || !P.say ? '' : `<div class="tm"><button class="t ${S.marks[p] === 1 ? 'on' : ''}" data-mark="${p}" data-v="1" aria-label="אמת">✔</button><button class="f ${S.marks[p] === 2 ? 'on' : ''}" data-mark="${p}" data-v="2" aria-label="שקר">✘</button></div>`;
      h += `<div class="card${P.victim ? ' victim' : ''}${S.sel === p ? ' selp' : ''}" id="card${p}"><div class="pav${placed ? ' placed' : ''}" data-person="${p}">${P.av}</div><div class="cb"><div class="cn">${esc(P.name)}<small>${esc(P.role)}</small></div>${say}</div>${tm}</div>`;
    });
    box.innerHTML = h;
    box.querySelectorAll('.pav').forEach(el => bindDrag(el, +el.dataset.person, 'list'));
    box.querySelectorAll('[data-mark]').forEach(b => b.addEventListener('click', () => {
      const p = +b.dataset.mark, v = +b.dataset.v; snap();
      S.marks[p] = S.marks[p] === v ? 0 : v; changed();
    }));
  }
  function renderEv() {
    const c = S.c; let h = '', tot = c.clues.length;
    h += `<h3 style="margin:4px 0 6px;font-size:14px;color:#ffcf4a">📁 תיקי חדרים</h3>`;
    c.rooms.forEach((r, ri) => {
      if (!S.opened.has(ri)) { h += `<div class="ev lock">📁 ${esc(r.name)} — התיק עוד לא נפתח (לחץ על שם החדר במפה)</div>`; return; }
      const cl = c.clues.filter(x => x.room === ri);
      h += `<div class="ev"><span class="src">📁 ${esc(r.name)}</span>${cl.length ? cl.map(x => esc(x.text)).join('<br>') : '<span style="color:#7a7383">לא נמצאו ממצאים מיוחדים.</span>'}</div>`;
    });
    const notes = c.clues.map((x, i) => [x, i]).filter(([x]) => x.at != null);
    h += `<h3 style="margin:12px 0 6px;font-size:14px;color:#ffcf4a">🔍 פתקים מהמפה</h3>`;
    let hidden = 0;
    notes.forEach(([x, i]) => { if (S.found.has(i)) h += `<div class="ev">${esc(x.text)}</div>`; else hidden++; });
    if (hidden) h += `<div class="ev lock">עוד ${hidden} ${hidden === 1 ? 'פתק מחכה' : 'פתקים מחכים'} על המפה 🔍</div>`;
    if (!notes.length) h += `<div class="ev lock">אין פתקים בתיק הזה.</div>`;
    $('tabEv').innerHTML = h;
    $('evCount').textContent = S.found.size + '/' + tot;
  }
  function legendHtml(codes) {
    return '<div class="legend">' + codes.map(o => {
      const d = OB[o], tmp = document.createElement('div'); tmp.appendChild(furnEl(o, 1, 1, 26));
      return `<div><i style="background:#cfc7b4">${tmp.innerHTML}</i><span>${d.n}<b>${d.s ? 'אפשר לעמוד/לשבת' : 'חוסם'}</b></span></div>`;
    }).join('') + '</div>';
  }
  function rulesHtml() {
    return `<ol>
<li>בכל <b>שורה</b> ובכל <b>עמודה</b> עמד בדיוק אדם אחד (גם הקורבן נחשב).</li>
<li>אי אפשר לעמוד על <b>חפץ חוסם</b> (שולחן, מדף, עציץ, ארגז…). על כיסא, מיטה, ספה או במכונית — אפשר.</li>
<li>הרוצח היה <b>לבד בחדר עם הקורבן</b> — אף אחד אחר לא היה בחדר הזה.</li>
<li><b>ראיות</b> (📁 תיקי חדרים, 🔍 פתקים) הן תמיד אמת. ספירת אנשים בחדר כוללת את הקורבן.</li>
<li><b>עדויות:</b> חפים מפשע אומרים אמת — חוץ ממספר המשקרים שכתוב בתיק. הרוצח אף פעם לא אומר אמת: הוא משקר או שותק.</li>
<li>עדות עם "וגם" נכונה רק אם <b>שני</b> החלקים נכונים.</li>
</ol>
<h3>📖 מילון</h3>
<ul>
<li><b>ליד</b> = משבצת צמודה בצד (לא באלכסון), באותו חדר. "ליד מיטה" = צמוד אליה, לא עליה.</li>
<li><b>צפונית ל…</b> = בשורה גבוהה יותר במפה, לא חייב צמוד. <b>מזרח</b> = ימין, <b>מערב</b> = שמאל.</li>
<li><b>במשבצת צמודה באלכסון</b> = אחת מ-4 המשבצות האלכסוניות שנוגעות בפינה.</li>
</ul>
<h3>⚖️ מעצר</h3>
<p>גרור את החשוד ל<b>תא המעצר</b>. השופט דורש: שחזור של כל האנשים במפה, הרוצח והקורבן לבד באותו חדר, וסימון ✘ של <b>כל</b> המשקרים (ורק שלהם). אם יש סתירה — השופט דוחה ומצביע עליה. 3 דחיות = התיק נסגר.</p>
<h3>✋ שליטה</h3>
<p>גרור דמות למשבצת (או לחץ על דמות ואז על משבצת). לחיצה על דמות במפה פעמיים מחזירה אותה. לחיצה ארוכה על משבצת = ✖ (כאן אף אחד לא עמד). לחיצה על חפץ מראה מה הוא.</p>`;
  }
  function renderFile() {
    const c = S.c, codes = [...new Set(c.cells.map(x => x[1]).filter(Boolean))];
    codes.sort((a, b) => OB[b].s - OB[a].s);
    $('tabFile').innerHTML = `<div class="filetxt"><h3>📂 ${esc(c.title)} — ${esc(c.place)}</h3><p>${c.story.map(esc).join(' ')}</p><p><b>${esc(c.rule)}</b></p><h3>🪑 מקרא חפצים במפה</h3>${legendHtml(codes)}<h3>❓ חוקים</h3>${rulesHtml()}</div>`;
  }
  function renderBar() {
    $('timer').textContent = fmt(S.elapsed);
    $('strikes').textContent = S.c.tutorial ? '⚖️ מודרך' : `⚖️ ${3 - S.strikes}/3`;
  }
  function renderAll() { renderMap(); renderSus(); renderEv(); renderFile(); renderBar(); }
  function showTab(t) {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    $('tabSus').classList.toggle('hidden', t !== 'sus'); $('tabEv').classList.toggle('hidden', t !== 'ev'); $('tabFile').classList.toggle('hidden', t !== 'file');
    if (t === 'ev') renderEv();
  }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.tab); });
  function setMode(m) { if (S) S.mode = m; document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); updateHint(); }
  $('modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
  function updateHint() {
    if (!S) return;
    const h = $('hint');
    if (S.mode === 'x') h.textContent = 'מצב סימון: לחיצה על משבצת = ✖ (אף אחד לא עמד כאן)';
    else if (S.sel >= 0) h.textContent = `נבחר: ${S.c.people[S.sel].name} — לחץ על משבצת, או על 🔒 תא המעצר`;
    else h.textContent = 'גרור דמות למשבצת · לחיצה ארוכה = ✖ · לחיצה על חפץ = מה זה';
    $('jail').classList.toggle('armed', S.sel > 0);
  }

  // ---------- תיקי חדרים ופתקים ----------
  function openRoom(ri) {
    const c = S.c, cl = c.clues.map((x, i) => [x, i]).filter(([x]) => x.room === ri);
    S.opened.add(ri); cl.forEach(([, i]) => S.found.add(i)); persist();
    modal(`<h2>📁 ${esc(c.rooms[ri].name)}</h2><div class="folder">${cl.length ? cl.map(([x]) => `<div class="ev">🔎 ${esc(x.text)}</div>`).join('') : '<div class="ev" style="color:#7a7383">החוקרים סרקו את החדר — לא נמצאו ממצאים מיוחדים.</div>'}</div><div class="row"><button class="btn" id="mOk">סגור</button></div>`,
      el => el.querySelector('#mOk').onclick = closeModal);
    renderMap(); renderEv();
  }
  function openNote(ci) {
    S.found.add(ci); persist();
    const x = S.c.clues[ci];
    modal(`<h2>${x.kind === 'body' ? '🩺 דו״ח' : '🔍 פתק'}</h2><div class="ev" style="font-size:16px">${esc(x.text)}</div><div class="row"><button class="btn" id="mOk">סגור</button></div>`, el => el.querySelector('#mOk').onclick = closeModal);
    renderMap(); renderEv();
  }

  // ---------- גרירה / לחיצה ----------
  let drag = null;
  function bindDrag(el, p, from) {
    el.addEventListener('pointerdown', e => {
      if (S.won) return;
      e.preventDefault(); e.stopPropagation();
      drag = { p, from, x0: e.clientX, y0: e.clientY, on: false, el };
      try { el.setPointerCapture(e.pointerId); } catch (er) { /* ישן */ }
    });
    el.addEventListener('pointermove', e => {
      if (!drag || drag.el !== el) return;
      if (!drag.on && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) {
        drag.on = true; const g = $('ghost'); g.textContent = S.c.people[p].av; g.classList.remove('hidden');
        g.style.filter = S.c.people[p].victim ? 'grayscale(1)' : '';
      }
      if (drag.on) { const g = $('ghost'); g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; hover(e.clientX, e.clientY); }
    });
    const end = e => {
      if (!drag || drag.el !== el) return;
      const d = drag; drag = null; $('ghost').classList.add('hidden'); hover(-1, -1);
      if (!d.on) { tapPerson(p, from); return; }
      const t = document.elementFromPoint(e.clientX, e.clientY);
      const cell = t && t.closest('.cell, .tok, .note, .rlab');
      if (t && t.closest('#jail')) { accuse(p); return; }
      const ci = cellAt(e.clientX, e.clientY);
      if (ci >= 0 && cell) { place(p, ci); return; }
      if (from === 'map') { snap(); S.pos[p] = -1; changed(); }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', () => { drag = null; $('ghost').classList.add('hidden'); hover(-1, -1); });
  }
  function cellAt(x, y) {
    const r = $('map').getBoundingClientRect(), bx = x - r.left - 4, by = y - r.top - 4;
    if (bx < 0 || by < 0 || bx >= cs * S.N || by >= cs * S.N) return -1;
    return Math.floor(by / cs) * S.N + Math.floor(bx / cs);
  }
  function hover(x, y) {
    cellEls.forEach(e => e.classList.remove('hot', 'bad'));
    const j = $('jail'); j.classList.remove('hot');
    if (x < 0) return;
    const t = document.elementFromPoint(x, y);
    if (t && t.closest('#jail')) { j.classList.add('hot'); return; }
    const ci = cellAt(x, y);
    if (ci >= 0) cellEls[ci].classList.add(S.G.stand[ci] ? 'hot' : 'bad');
  }
  function tapPerson(p, from) {
    if (from === 'map' && S.sel === p) { snap(); S.pos[p] = -1; S.sel = -1; changed(); return; }
    S.sel = S.sel === p ? -1 : p; setMode('place'); renderMap(); renderSus();
  }
  function place(p, ci) {
    if (!S.G.stand[ci]) { const o = S.c.cells[ci][1]; toast(`אי אפשר לעמוד על ${OB[o].n} 🚫`); return; }
    snap();
    const other = S.pos.indexOf(ci);
    if (other >= 0 && other !== p) S.pos[other] = S.pos[p]; // החלפה
    S.pos[p] = ci; S.x.delete(ci); S.sel = -1; changed();
  }
  // לחיצות על המפה עצמה (משבצות)
  let lp = null;
  $('map').addEventListener('pointerdown', e => {
    if (!S || e.target.closest('.tok, .note, .rlab')) return;
    const ci = cellAt(e.clientX, e.clientY); if (ci < 0) return;
    lp = { ci, x: e.clientX, y: e.clientY, fired: false, t: setTimeout(() => { if (lp) { lp.fired = true; toggleX(lp.ci); if (navigator.vibrate) navigator.vibrate(15); } }, 480) };
  });
  $('map').addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.t); lp = null; } });
  $('map').addEventListener('pointerup', e => {
    if (!lp) return; clearTimeout(lp.t); const l = lp; lp = null;
    if (l.fired || S.won) return;
    const ci = l.ci;
    if (S.mode === 'x') { toggleX(ci); return; }
    if (S.sel >= 0) { place(S.sel, ci); return; }
    const o = S.c.cells[ci][1], room = S.c.rooms[S.c.cells[ci][0]].name;
    toast(o ? `${OB[o].n} · ${room} — ${OB[o].s ? 'אפשר לעמוד/לשבת' : 'חוסם, אי אפשר לעמוד'}` : `רצפה · ${room}`);
  });
  $('map').addEventListener('pointercancel', () => { if (lp) clearTimeout(lp.t); lp = null; });
  $('map').addEventListener('contextmenu', e => e.preventDefault()); // לחיצה ארוכה בטלפון לא תפתח תפריט
  function toggleX(ci) {
    if (S.pos.includes(ci)) { toast('יש כאן דמות — קודם הזז אותה'); return; }
    if (!S.G.stand[ci]) { toast('חפץ חוסם — ממילא אף אחד לא עמד כאן'); return; }
    snap(); S.x.has(ci) ? S.x.delete(ci) : S.x.add(ci); changed();
  }
  $('jail').addEventListener('click', () => { if (S && S.sel >= 0) accuse(S.sel); else toast('גרור לכאן את החשוד שאתה רוצה לעצור'); });
  $('btnUndo').onclick = () => { const u = S.undo.pop(); if (!u) { toast('אין מה לבטל'); return; } S.pos = u.pos; S.x = new Set(u.x); S.marks = u.marks; changed(); };
  $('btnClear').onclick = () => modal(`<h2>🧹 לנקות?</h2><p>כל ההצבות, הסימונים ✖ וסימוני האמת/שקר יימחקו. הראיות שמצאת נשארות.</p><div class="row"><button class="btn red" id="mYes">כן, נקה</button><button class="btn alt" id="mNo">ביטול</button></div>`, el => {
    el.querySelector('#mYes').onclick = () => { snap(); S.pos.fill(-1); S.x.clear(); S.marks.fill(0); closeModal(); changed(); };
    el.querySelector('#mNo').onclick = closeModal;
  });
  $('btnRules').onclick = () => modal(`<h2>❓ איך פותרים תיק</h2><div class="filetxt">${rulesHtml()}</div><div class="row"><button class="btn" id="mOk">הבנתי</button></div>`, el => el.querySelector('#mOk').onclick = closeModal);
  $('btnHow').onclick = () => modal(`<h2>🕵️ תיקי חקירה</h2><div class="filetxt"><p>בכל תיק נרצח מישהו. לפניך מפה, רשימת חשודים עם העדויות שלהם, ותיקי חקירה קטנים בכל חדר. צריך לשחזר איפה עמד כל אחד ברגע הרצח, לגלות מי משקר, ולהכניס את הרוצח לתא המעצר — עם ראיות.</p>${rulesHtml()}<p>התיק הראשון מודרך. משם — רק אתה והראיות. 🕵️</p></div><div class="row"><button class="btn" id="mOk">יאללה</button></div>`, el => el.querySelector('#mOk').onclick = closeModal);
  $('btnBack').onclick = () => { persist(); stopTutorial(); S = null; clearInterval(timerId); showHome(); };

  // ---------- מעצר ותיק תביעה ----------
  function accuse(p) {
    const c = S.c, P = c.people[p];
    if (P.victim) { toast('זה הקורבן… 🙃'); return; }
    S.sel = -1; updateHint();
    const v = S.pos[0], vp = S.pos[p], N = S.N;
    const allPlaced = S.pos.every(x => x >= 0), clash = clashes().size === 0;
    const sameRoom = v >= 0 && vp >= 0 && S.G.room[v] === S.G.room[vp];
    const alone = sameRoom && S.pos.every((x, i) => i === 0 || i === p || x < 0 || S.G.room[x] !== S.G.room[v]);
    const lies = c.people.map((q, i) => S.marks[i] === 2 && q.say ? i : -1).filter(i => i >= 0);
    const accusedOk = !P.say || S.marks[p] === 2;
    const items = [
      [allPlaced, `📍 שחזור מלא: כל ${S.n} האנשים מוצבים במפה (${S.pos.filter(x => x >= 0).length}/${S.n})`],
      [clash, '📏 אין שני אנשים באותה שורה או עמודה'],
      [alone, sameRoom ? `🩸 ${P.name} והקורבן לבד ${roomIn(S.G.room[v])}` : `🩸 ${P.name} והקורבן באותו חדר, בלי אף אחד אחר`],
      [lies.length === c.K, `🗣️ סימנת ✘ על בדיוק ${c.K} ${c.K === 1 ? 'עדות שקרית' : 'עדויות שקריות'} (${lies.length}/${c.K})`],
      [accusedOk, P.say ? `🎭 העדות של ${P.name} מסומנת כשקר — הרוצח אף פעם לא אומר אמת` : `🤐 ${P.name} ${verb(P.g, 'שותק', 'שותקת')} — אין עדות לסתור`],
    ];
    const ready = items.every(x => x[0]);
    modal(`<h2>⚖️ תיק התביעה נגד ${esc(P.name)}</h2><p>השופט יבדוק שהכול מסתדר עם כל הראיות והעדויות.</p><ul class="chk">${items.map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}"><b>${ok ? '✔' : '✘'}</b><span>${esc(t)}</span></li>`).join('')}</ul>
      <div class="row">${ready ? '<button class="btn red" id="mGo">🔨 הגש לשופט</button>' : ''}<button class="btn alt" id="mNo">${ready ? 'עוד לא' : 'חזרה לחקירה'}</button></div>`, el => {
      el.querySelector('#mNo').onclick = closeModal;
      if (ready) el.querySelector('#mGo').onclick = () => judge(p);
    });
    tutTick();
  }
  const roomIn = ri => S.c.rooms[ri].in || 'ב' + S.c.rooms[ri].name;
  function judge(p) {
    const c = S.c, sol = S.sol;
    const correct = S.pos.every((x, i) => x === sol.pos[i]) && p === sol.murderer &&
      c.people.every((q, i) => !q.say || (S.marks[i] === 2) === sol.liars.includes(i));
    if (correct) { win(p); return; }
    const why = findContradiction(p);
    if (c.tutorial) { modal(`<h2>⚖️ השופט: עוד לא</h2><p>${esc(why)}</p><p>במדריך אין עונש — תקן ונסה שוב.</p><div class="row"><button class="btn" id="mOk">חזרה</button></div>`, el => el.querySelector('#mOk').onclick = closeModal); return; }
    S.strikes++;
    if (S.strikes >= 3) {
      S.failed = true; S.strikes = 0; persist(); renderBar();
      modal(`<div class="verdict"><div class="big">📁❌</div><h2>התיק נסגר מחוסר ראיות</h2><p>השופט דחה את התיק שלוש פעמים. ${esc(why)}</p><p>אפשר לפתוח את התיק מחדש — השחזור שלך נשמר, אבל הפעם מקסימום ⭐.</p></div><div class="row"><button class="btn" id="mOk">לפתוח מחדש</button><button class="btn alt" id="mHome">לרשימת התיקים</button></div>`, el => {
        el.querySelector('#mOk').onclick = closeModal; el.querySelector('#mHome').onclick = () => { closeModal(); $('btnBack').onclick(); };
      });
      return;
    }
    persist(); renderBar();
    modal(`<div class="verdict"><div class="big">⚖️</div><h2>השופט דחה את התיק</h2><p>${esc(why)}</p><p>נשארו ${3 - S.strikes} ${3 - S.strikes === 1 ? 'הזדמנות' : 'הזדמנויות'}.</p></div><div class="row"><button class="btn" id="mOk">חזרה לחקירה</button></div>`, el => el.querySelector('#mOk').onclick = closeModal);
  }
  // השופט מצביע על סתירה אחת בשחזור של השחקן (תמיד יש כזו אם התשובה לא נכונה — לתיק יש פתרון יחיד)
  function findContradiction(p) {
    const c = S.c, G = S.G, pos = S.pos, st = c.struct;
    const facts = st.facts.map((f, i) => [f, c.clues[i]]);
    for (const [f, cl] of facts) { const i = c.clues.indexOf(cl); if (S.found.has(i) && !factOk(G, f, pos, S.gender)) return `הראיה "${cl.text}" לא מתקיימת בשחזור שלך.`; }
    for (const t of st.testimony) {
      if (!t) continue;
      const tr = holds(G, t.c, pos, t.p), lie = S.marks[t.p] === 2, P = c.people[t.p];
      if (lie && tr) return `סימנת את העדות של ${P.name} כשקר — אבל לפי השחזור שלך היא נכונה.`;
      if (!lie && !tr) return `לפי השחזור שלך העדות של ${P.name} ("${P.say}") לא נכונה — אבל לא סימנת אותה כשקר.`;
    }
    if (facts.some(([f]) => !factOk(G, f, pos, S.gender))) return 'יש בתיק ראיה שעוד לא מצאת — והיא סותרת את השחזור שלך. חפש בתיקי החדרים ובפתקים.';
    if (p !== S.sol.murderer) return `משהו בתיק נגד ${c.people[p].name} לא מחזיק.`;
    return 'משהו בשחזור לא מסתדר עם הראיות.';
  }
  function win(p) {
    const c = S.c;
    S.won = true;
    const stars = S.failed ? 1 : 3 - S.strikes;
    store.solved[c.id] = Math.max(store.solved[c.id] || 0, stars);
    persist();
    const next = CASES.find(x => x.id === c.id + 1);
    const P = c.people[p];
    modal(`<div class="verdict"><div class="big">🔒👮</div><h2>אשמה! ${esc(P.name)} ${verb(P.g, 'נעצר', 'נעצרה')}</h2><div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><p>${esc(P.role)} ${verb(P.g, 'היה', 'הייתה')} לבד עם ${esc(c.people[0].name)}. התיק נסגר בזמן ${fmt(S.elapsed)}.</p>${c.tutorial ? '<p>מעולה, בלש! מכאן אתה לבד. התיקים הבאים קשים הרבה יותר: כמה משקרים, חשודים ששותקים, ומפות גדולות. 🕵️</p>' : ''}</div>
      <div class="row">${next ? '<button class="btn" id="mNext">לתיק הבא ←</button>' : ''}<button class="btn alt" id="mHome">לרשימת התיקים</button></div>`, el => {
      $('modal').dataset.lock = '1';
      if (next) el.querySelector('#mNext').onclick = () => { delete $('modal').dataset.lock; closeModal(); stopTutorial(); openCase(next.id); };
      el.querySelector('#mHome').onclick = () => { delete $('modal').dataset.lock; closeModal(); $('btnBack').onclick(); };
    });
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
    stopTutorial(); renderAll();
  }
  function solvedModal() {
    const st = store.solved[S.c.id] || 0;
    modal(`<h2>📁 תיק #${S.c.id} סגור</h2><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(3 - st)}</div><p>פתרת את התיק הזה. אפשר להסתכל על השחזור, או לפתור אותו שוב מאפס (הכוכבים שלך נשמרים).</p><div class="row"><button class="btn alt" id="mLook">צפייה בשחזור</button><button class="btn" id="mAgain">🔄 לפתור מחדש</button></div>`, el => {
      el.querySelector('#mLook').onclick = closeModal;
      el.querySelector('#mAgain').onclick = () => {
        Object.assign(S, { pos: new Array(S.n).fill(-1), x: new Set(), marks: new Array(S.n).fill(0), strikes: 0, elapsed: 0, failed: false, won: false, undo: [] });
        persist(); closeModal(); renderAll();
        if (S.c.tutorial) startTutorial();
      };
    });
  }
  function storyModal(after) {
    const c = S.c;
    modal(`<h2>📂 תיק #${c.id}: ${esc(c.title)}</h2><p>${c.story.map(esc).join('</p><p>')}</p><p><b>${esc(c.rule)}</b></p><p style="color:#6b6574;font-size:13px">מפה ${c.N}×${c.N} · ${c.people.length - 1} חשודים · ${c.rooms.length} חדרים · ${c.clues.length} ראיות</p><div class="row"><button class="btn" id="mGo">🕵️ התחל חקירה</button></div>`, el => el.querySelector('#mGo').onclick = () => { closeModal(); if (after) after(); });
  }

  // ---------- מסך בית ----------
  function showHome() {
    $('play').classList.add('hidden'); $('home').classList.remove('hidden');
    const solvedN = Object.keys(store.solved).length, starsN = Object.values(store.solved).reduce((a, b) => a + b, 0);
    $('homeStats').innerHTML = `<span>📁 ${solvedN}/${CASES.length} תיקים</span><span>⭐ ${starsN}/${CASES.length * 3}</span>`;
    let nextId = (CASES.find(c => !store.solved[c.id]) || {}).id;
    let h = '';
    for (const [a, b, name] of DATA.chapters) {
      h += `<div class="chapter"><h2>${esc(name)} <small>תיקים ${a}–${b}</small></h2><div class="tiles">`;
      for (const c of CASES.filter(x => x.id >= a && x.id <= b)) {
        const open = ALL_OPEN || c.id === 1 || store.solved[c.id - 1] || store.solved[c.id];
        const st = store.solved[c.id];
        const inprog = !st && store.boards[c.id] && store.boards[c.id].pos && store.boards[c.id].pos.some(x => x >= 0);
        h += `<button class="tile${open ? '' : ' locked'}${st ? ' done' : ''}${c.id === nextId && open ? ' next' : ''}" data-case="${c.id}">${c.tutorial ? '<span class="tag">מדריך</span>' : inprog ? '<span class="tag" style="background:#3b82f6">בתהליך</span>' : ''}<b>${open ? c.id : '🔒'}</b><span class="tt">${open ? esc(c.title) : c.N + '×' + c.N}</span><span class="st">${st ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : open ? c.N + '×' + c.N + ' · ' + c.K + ' ' + (c.K === 1 ? 'משקר' : 'משקרים') : ''}</span></button>`;
      }
      h += '</div></div>';
    }
    $('chapters').innerHTML = h;
    $('chapters').querySelectorAll('.tile').forEach(t => t.onclick = () => {
      if (t.classList.contains('locked')) { toast('🔒 קודם תסגור את התיק הקודם'); return; }
      openCase(+t.dataset.case);
    });
  }

  // ---------- מדריך (תיק 1) ----------
  // מספרי המשבצות של תיק 1: דנה 0, מיכל 5, הקורבן 11 (מכונית), יוסי 14. כיסאות המטבח: 3, 6.
  const T1 = { dana: 1, yossi: 2, michal: 3, kitchen: 1 };
  let tut = null;
  const TSTEPS = [
    { t: 'ברוך הבא לתחנה, בלש! 🕵️ זה התיק הראשון שלך — נפתור אותו יחד, צעד אחרי צעד.' },
    { t: 'המטרה: לשחזר איפה עמד כל אחד ברגע הרצח, לגלות מי משקר — ולהכניס את הרוצח לתא המעצר, עם ראיות.', hl: () => $('map') },
    { t: 'חוק 1: בכל שורה ובכל עמודה עמד בדיוק אדם אחד (גם הקורבן). חוק 2: אי אפשר לעמוד על שולחן, מדף, עציץ, כיריים או ארגז. על כיסא, מיטה, ספה או במכונית — אפשר.', hl: () => $('map') },
    { t: 'חוק 3: הרוצח היה לבד בחדר עם הקורבן. חוק 4: ראיות תמיד אמת. חוק 5: בתיק הזה בדיוק חשוד אחד משקר — והרוצח אף פעם לא אומר אמת.', hl: () => $('tabSus').querySelector('.ev') },
    { t: 'כל חדר הוא תיק חקירה קטן. לחץ על 📁 המטבח במפה כדי לפתוח את התיק שלו.', hl: () => $('map').querySelector('.rlab[data-room="1"]'), wait: () => S.opened.has(T1.kitchen) && $('modal').classList.contains('hidden') },
    { t: 'אבק על כל הכיסאות במטבח — ושאר המטבח זה שולחן וכיריים, שאי אפשר לעמוד עליהם. כלומר: המטבח היה ריק! סמן ✖ על שני הכיסאות: לחיצה ארוכה על כל כיסא (או מצב "✖ סימון" ולחיצה).', hl: () => $('map'), wait: () => S.x.has(3) && S.x.has(6) },
    { t: 'עכשיו תקרא את העדות של יוסי: "ישבתי על כיסא במטבח". אבל אף אחד לא ישב שם — יוסי משקר! סמן את העדות שלו ✘.', hl: () => $('card' + T1.yossi), tab: 'sus', wait: () => S.marks[T1.yossi] === 2 },
    { t: 'רק חשוד אחד משקר — אז דנה ומיכל אומרות אמת. סמן לשתיהן ✔. (והרוצח תמיד משקר — כלומר יוסי הוא הרוצח!)', hl: () => $('card' + T1.dana), tab: 'sus', wait: () => S.marks[T1.dana] === 1 && S.marks[T1.michal] === 1 },
    { t: 'על המפה יש פתק 🔍 — דו״ח הפתולוג. לחץ עליו.', hl: () => $('map').querySelector('.note'), wait: () => S.found.has(2) && $('modal').classList.contains('hidden') },
    { t: 'הגופה נמצאה במכונית (העמודה הימנית). הרוצח היה לבד איתה בחניה. יוסי לא יכול להיות באותה עמודה עם הקורבן, ועל הארגז אי אפשר לעמוד — נשארה משבצת אחת בחניה. גרור את יוסי לשם.', hl: () => $('card' + T1.yossi).querySelector('.pav'), tab: 'sus', wait: () => S.pos[T1.yossi] === 14 },
    { t: 'יוסי תפס את השורה התחתונה — אז הקורבן במכונית, בשורה מעליו. גרור את מר גולד לשם.', hl: () => $('card0').querySelector('.pav'), tab: 'sus', wait: () => S.pos[0] === 11 },
    { t: 'נשארו שתי השורות העליונות ושתי העמודות השמאליות. דנה שכבה על המיטה — בעמודה השמאלית. מיכל בחדר השינה, אז היא בעמודה השנייה — ושם יש רק משבצת אחת שאפשר לעמוד עליה (העציץ חוסם). זה גם קובע את השורה של דנה. הצב את שתיהן.', hl: () => $('map'), wait: () => S.pos[T1.michal] === 5 && S.pos[T1.dana] === 0 },
    { t: 'השחזור הושלם! עכשיו גרור את יוסי ל-🔒 תא המעצר (או לחץ עליו ואז על התא).', hl: () => $('jail'), wait: () => !$('modal').classList.contains('hidden') && !!$('mcard').querySelector('.chk') },
    { t: 'זה תיק התביעה: השופט דורש שחזור מלא, את הרוצח והקורבן לבד באותו חדר, וסימון של המשקר. הכול ✔ — לחץ "הגש לשופט".', top: 1, wait: () => S.won },
  ];
  function startTutorial() { tut = { i: 0 }; showStep(); }
  function stopTutorial() { if (!tut) return; tut = null; document.querySelectorAll('.coach-hl').forEach(e => e.classList.remove('coach-hl')); $('coach').classList.add('hidden'); $('hint').classList.remove('hidden'); if (S) renderMap(); }
  function showStep() {
    document.querySelectorAll('.coach-hl').forEach(e => e.classList.remove('coach-hl'));
    if (!tut || !S || !S.c.tutorial) return;
    const st = TSTEPS[tut.i]; if (!st) { stopTutorial(); return; }
    if (st.tab) showTab(st.tab);
    $('coachTxt').textContent = st.t;
    $('coachNext').classList.toggle('hidden', !!st.wait);
    $('coach').classList.remove('hidden');
    $('coach').classList.toggle('float', !!st.top); // מעל חלון תיק התביעה; אחרת — בתוך המסך, מתחת למפה
    $('hint').classList.toggle('hidden', !st.top);
    renderMap(); // הבועה תופסת מקום — מחשבים מחדש את גודל המפה, ורק אז מסמנים
    const el = st.hl && st.hl();
    if (el) { el.classList.add('coach-hl'); if (el.scrollIntoView && el.closest('.tabbody')) el.scrollIntoView({ block: 'nearest' }); }
  }
  function tutTick() {
    if (!tut || !S) return;
    const st = TSTEPS[tut.i];
    if (st && st.wait && st.wait()) { tut.i++; showStep(); return; }
    if (st) { const el = st.hl && st.hl(); if (el && !el.classList.contains('coach-hl')) showStep(); }
  }
  $('coachNext').onclick = () => { if (!tut) return; tut.i++; showStep(); };
  $('coachSkip').onclick = stopTutorial;

  addEventListener('resize', () => { if (S) renderMap(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  // לבדיקות אוטומטיות
  window.TIKI = { openCase, state: () => S, place, accuse, judge, toggleX, openRoom, openNote, store: () => store, mark: (p, v) => { S.marks[p] = v; changed(); }, tut: () => tut };
  showHome();
})();
