// 🎮 בחר משחק — המסך הראשון בכתובת הראשית. נטען מ-index.html של מגדל האגדות בשורה אחת:
//   <script src="games/hub.js"></script>
// "מגדל האגדות" סוגר את המסך ומשאיר את מסך הפתיחה של המגדל. "מבוכים" לוחץ על כפתור המבוכים של המגדל.
// שאר המשחקים — קישור לתיקייה שלהם. לכל משחק יש כפתור "🎮 כל המשחקים" שחוזר לכאן.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const GAMES = [
    { e: '🏰', n: 'מגדל האגדות', d: 'הגנת מגדל: גיבור, חיילים, קסמים ושלושה עולמות', c: '#7a4a12,#3a2208', go: () => close() },
    { e: '🗝️', n: 'מבוכים', d: 'מבוך, מלכודות ואוצרות — שיא יומי', c: '#5b3fa8,#2e1f63', go: () => { close(); $('btnDungeon').click(); }, lock: () => $('btnDungeon') && $('btnDungeon').classList.contains('locked') ? '🔒 נפתח בגל 50 במגדל' : '' },
    { e: '⚔️', n: 'כיבוש הממלכות', d: 'אסטרטגיה: לבד נגד בוטים או עם חברים', c: '#8b1f2a,#45101a', href: 'conquest/' },
    { e: '🔥', n: 'מהמדורה למעצמה', d: 'הישרדות מעידן האבן ועד טירת ה-AI', c: '#b5530f,#5a2306', href: 'fire/' },
    { e: '⚡', n: 'מסע האלקטרון', d: 'הרפתקת לימוד: התקני מוליכים למחצה', c: '#2f4fb8,#16255e', href: 'semi/' },
    { e: '🕵️', n: 'תיקי חקירה', d: '50 תיקי רצח: מי משקר, ומי הרוצח', c: '#1f6f8b,#123c55', href: 'case/' },
  ];
  const css = `#hub{position:fixed;inset:0;z-index:1000;background:radial-gradient(ellipse at top,#2a2350,#14121f 70%);color:#f4f1ea;
  font-family:"Rubik","Assistant","Segoe UI",Arial,sans-serif;direction:rtl;overflow-y:auto;display:flex;flex-direction:column;align-items:center;
  padding:calc(12px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;touch-action:pan-y}
#hub *{box-sizing:border-box}
#hub h1{margin:2px 0 2px;font-size:clamp(24px,6vmin,40px);color:#ffd34d;text-shadow:0 3px 0 #7a4a12}
#hub p.hs{margin:0 0 10px;color:#a9a3b8;font-size:14px}
#hub .hg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;max-width:820px}
@media (orientation:landscape){#hub .hg{grid-template-columns:repeat(3,minmax(0,1fr))}}
#hub .hc{position:relative;display:flex;gap:10px;align-items:center;text-align:right;border-radius:16px;padding:12px;min-height:84px;color:#fff;text-decoration:none;
  border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 0 rgba(0,0,0,.45),0 8px 20px rgba(0,0,0,.35);cursor:pointer;font:inherit;transition:transform .08s}
#hub .hc:active{transform:translateY(3px)}
#hub .hc .he{font-size:clamp(30px,8vmin,44px);flex:0 0 auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}
#hub .hc b{display:block;font-size:17px}
#hub .hc small{display:block;font-size:12.5px;color:rgba(255,255,255,.8);line-height:1.3;margin-top:2px}
#hub .hc .hl{display:inline-block;margin-top:4px;font-size:11px;background:rgba(0,0,0,.35);border-radius:999px;padding:1px 8px;color:#ffd34d}
#hub .hc.locked{filter:saturate(.45) brightness(.8)}`;
  let hub = null;
  function open() {
    if (!document.getElementById('hubCss')) { const s = document.createElement('style'); s.id = 'hubCss'; s.textContent = css; document.head.appendChild(s); }
    hub = document.createElement('div'); hub.id = 'hub';
    hub.innerHTML = `<h1>🎮 בחר משחק</h1><p class="hs">כל המשחקים במקום אחד</p><div class="hg">${GAMES.map((g, i) => {
      const lock = g.lock ? g.lock() : '';
      const inner = `<span class="he">${g.e}</span><span><b>${g.n}</b><small>${g.d}</small>${lock ? `<span class="hl">${lock}</span>` : ''}</span>`;
      const st = `background:linear-gradient(160deg,${g.c})`;
      return g.href ? `<a class="hc" href="${g.href}" style="${st}">${inner}</a>` : `<button class="hc${lock ? ' locked' : ''}" data-i="${i}" style="${st}">${inner}</button>`;
    }).join('')}</div>`;
    hub.querySelectorAll('button.hc').forEach(b => { b.onclick = () => GAMES[+b.dataset.i].go(); });
    // לחיצה על קישור למשחק אחר לא צריכה להפעיל את מסך-מלא/נעילת-רוחב של המגדל
    hub.addEventListener('pointerdown', e => { if (e.target.closest('a.hc')) e.stopPropagation(); }, true);
    // מחוץ ל-body: ה-body של המגדל מסתובב לרוחב בטלפון לאורך, והמסך הזה מתאים את עצמו לכל כיוון
    document.documentElement.appendChild(hub);
  }
  function close() { if (hub) { hub.remove(); hub = null; } }
  // כפתור חזרה במסך הפתיחה של המגדל
  const line = document.querySelector('#screenStart .pvpline');
  if (line && !$('btnGames')) {
    const b = document.createElement('button');
    b.className = 'act'; b.id = 'btnGames'; b.textContent = '🎮 כל המשחקים';
    b.onclick = open;
    line.insertBefore(b, line.firstChild);
  }
  open();
})();
