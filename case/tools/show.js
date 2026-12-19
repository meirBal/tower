// מדפיס תיק לבדיקה:  node case/tools/show.js 7
'use strict';
const fs = require('fs'), path = require('path');
const txt = fs.readFileSync(path.join(__dirname, '..', 'js', 'cases.js'), 'utf8');
const data = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
function dec(s) { const b = Buffer.from(s, 'base64').toString('latin1'); let o = ''; for (let k = 0; k < b.length; k++) o += String.fromCharCode(b.charCodeAt(k) ^ (77 + (k % 13))); return JSON.parse(o); }
const id = +(process.argv[2] || 1), c = data.cases.find(x => x.id === id), sol = dec(c.sol);
console.log(`#${c.id} ${c.title} (${c.place}) N=${c.N}`, c.meta);
console.log(c.story.join(' '), '|', c.rule);
const N = c.N;
for (let r = 0; r < N; r++) {
  let line = '';
  for (let k = 0; k < N; k++) { const i = r * N + k, [rm, o] = c.cells[i]; const who = sol.pos.indexOf(i); line += (who >= 0 ? 'P' + who : (o || '..')).padEnd(3) + rm + ' '; }
  console.log(line);
}
c.rooms.forEach((r, k) => console.log(k, r.name));
c.people.forEach((p, k) => console.log(k, p.name, p.g, p.role, p.silent ? '(שותק)' : '', '—', p.say));
c.clues.forEach(x => console.log(' *', x.room != null ? '[' + c.rooms[x.room].name + ']' : '[מפה ' + x.at + ']', x.text));
console.log('solution', sol);
