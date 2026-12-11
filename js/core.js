const $ = id => document.getElementById(id), ctx = $('c').getContext('2d');
TEAMS.forEach(t => t.players.forEach(p => { p.img = new Image(); p.img.src = encodeURI(p.src); }));
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const keys = {}, stick = { x: 0, y: 0 }, tapped = {};
let game = null, muted = false, audio, cup = null, sel = { team: 0, opp: 1, mode: 'football', bench: 4 };

function beep(f = 440, d = .1) {
  if (muted) return;
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(.12, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + d);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + d);
}
function move(p, x, y, speed, dt) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
  if (d > 1) { const s = Math.min(d, speed * dt); p.x += dx / d * s; p.y += dy / d * s; p.fx = dx / d; p.fy = dy / d; }
}
function input() {
  let x = stick.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  let y = stick.y + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  const d = Math.max(1, Math.hypot(x, y));
  return { x: x / d, y: y / d };
}
function drawPlayer(p, active) {
  const t = p.team, { x, y } = p;
  ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(x, y + 17, 17, 6, 0, 0, 7); ctx.fill();
  if (active) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 16, 23, 10, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = t.color; ctx.strokeStyle = p.gk ? '#fff' : '#000a'; ctx.lineWidth = p.gk ? 3 : 1;
  ctx.beginPath(); ctx.rect(x - 15, y - 8, 30, 24); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = t.ink; ctx.font = 'bold 15px system-ui'; ctx.fillText(p.d.no, x, y + 10);
  const i = p.d.img;
  if (i.complete && i.naturalWidth) { const h = 36, w = h * i.naturalWidth / i.naturalHeight; ctx.drawImage(i, x - w / 2, y - 41, w, h); }
  text(p.d.name, x, y + 31, 11);
}
function text(s, x, y, size = 16) {
  ctx.font = `bold ${size}px system-ui`; ctx.textAlign = 'center'; ctx.lineWidth = 3;
  ctx.strokeStyle = '#000b'; ctx.strokeText(s, x, y); ctx.fillStyle = '#fff'; ctx.fillText(s, x, y);
}
function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function showMenu() {
  game = null; $('play').hidden = true; $('menu').hidden = false;
  const opts = (key, list) => list.map(([v, l]) => `<button data-k="${key}" data-v="${v}" class="${sel[key] == v ? 'on' : ''}">${l}</button>`).join('');
  const teams = TEAMS.map((t, i) => [i, 'Team ' + t.id]), T = TEAMS[sel.team];
  $('menu').innerHTML = `<div class="arena-header"><h1 class="arena-title">PUC CSE-47(F) Friends Football Arena</h1></div>
    <div class="menu-group">${opts('mode', [['football', 'Mini Football'], ['kabaddi', 'Kabaddi']])}</div>
    <p class="menu-label">Your team</p><div class="menu-group">${opts('team', teams)}</div>
    <p class="menu-label">Opponent</p><div class="menu-group">${opts('opp', teams.filter(a => a[0] != sel.team))}</div>
    <div id="roster">${T.players.map((p, i) => `<div class="roster-card" style="--c:${T.color}"><img src="${encodeURI(p.src)}" alt="">${p.name}<br>#${p.no}</div>`).join('')}</div>
    <p class="go-row"><button data-go="quick">Play match</button>${sel.mode == 'football' ? '<button data-go="cup">Play Cup</button>' : ''}</p>`;
}
$('menu').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const { k, v, go } = b.dataset;
  if (k) {
    sel[k] = k == 'mode' ? v : +v;
    if (sel.opp == sel.team) sel.opp = (sel.team + 1) % 4;
    showMenu();
  } else { cup = go == 'cup' ? newCup() : null; start(); }
};
function start() {
  document.activeElement.blur(); $('menu').hidden = true; $('play').hidden = false;
  const opp = cup ? cup.next() : sel.opp, fb = sel.mode == 'football';
  game = fb ? Football(sel.team, opp) : Kabaddi(sel.team, opp);
  $('bA').textContent = fb ? 'Shoot' : 'Tackle / Burst'; $('bB').textContent = fb ? 'Pass / Switch' : 'Switch';
  $('help').textContent = 'Move: WASD or arrows. ' + (fb ? 'Space: shoot. E: pass or switch player.' : 'Raiding: touch defenders, return past the midline, hold Space to burst. Held: tap Space fast. Defending: Space tackles, E switches.');
}
function finish(a, b) { 
  game.over = true;
  game.msg = a > b ? 'YOU WIN!' : a < b ? 'YOU LOSE' : 'DRAW';
  if (cup) game.msg = cup.record(a, b);
  beep(a > b ? 880 : 220, .6);
}
function press(k) { tapped[k] = true; }
addEventListener('keydown', e => {
  if (!game) return;
  if (e.code == 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = true;
  if (!e.repeat) { if (e.code == 'Space') press('a'); if (e.code == 'KeyE') press('b'); if (e.code == 'Enter') advance(); }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
for (const [id, k] of [['bA', 'a'], ['bB', 'b']]) {
  $(id).onpointerdown = e => { e.preventDefault(); press(k); keys['touch' + k] = true; };
  $(id).onpointerup = $(id).onpointercancel = $(id).onpointerleave = () => keys['touch' + k] = false;
}
function joy(e) {
  const r = $('stick').getBoundingClientRect();
  let x = (e.clientX - r.left - 55) / 40, y = (e.clientY - r.top - 55) / 40;
  const d = Math.max(1, Math.hypot(x, y)); stick.x = x / d; stick.y = y / d;
  $('stick').firstChild.style.transform = `translate(${stick.x * 33}px,${stick.y * 33}px)`;
}
$('stick').onpointerdown = e => { $('stick').setPointerCapture(e.pointerId); joy(e); };
$('stick').onpointermove = e => { if ($('stick').hasPointerCapture(e.pointerId)) joy(e); };
$('stick').onpointerup = $('stick').onpointercancel = () => { stick.x = stick.y = 0; $('stick').firstChild.style.transform = ''; };
function advance() {
  if (!game || !game.over) return;
  if (cup && !cup.done) start(); else showMenu();
}
$('c').onclick = advance;
$('back').onclick = showMenu;
$('again').onclick = () => { if (cup && (game.over || cup.done)) cup = newCup(); start(); };
$('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? 'Sound off' : 'Sound on'; $('snd').blur(); };

function newCup() {
  const me = sel.team, rivals = [0, 1, 2, 3].filter(i => i != me), pts = [0, 0, 0, 0], gd = [0, 0, 0, 0];
  const add = (a, b, x, y) => { gd[a] += x - y; gd[b] += y - x; if (x > y) pts[a] += 3; else if (y > x) pts[b] += 3; else { pts[a]++; pts[b]++; } };
  const table = () => [0, 1, 2, 3].sort((a, b) => pts[b] - pts[a] || gd[b] - gd[a] || a - b);
  return {
    round: 0, done: false, finalist: null,
    next() { return this.round < 3 ? rivals[this.round] : this.finalist; },
    record(a, b) {
      if (this.round == 3) { this.done = true; return a > b ? '🏆 CUP CHAMPIONS!' : 'RUNNERS-UP'; }
      add(me, rivals[this.round], a, b);
      const others = rivals.filter((_, i) => i != this.round);
      add(others[0], others[1], Math.floor(rnd(0, 4)), Math.floor(rnd(0, 4)));
      const t = table(), standing = t.map(i => `${TEAMS[i].id} ${pts[i]}`).join('  ');
      if (++this.round < 3) return 'Points: ' + standing;
      if (!t.slice(0, 2).includes(me)) { this.done = true; return 'Knocked out. ' + standing; }
      this.finalist = t[0] == me ? t[1] : t[0];
      return 'FINAL vs Team ' + TEAMS[this.finalist].id + '!';
    }
  };
}
let last = 0;
function loop(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now;
  if (game) {
    if (!game.over) game.update(dt);
    game.draw();
    if (game.over) { ctx.fillStyle = '#000a'; ctx.fillRect(0, 220, 1000, 160); text(game.msg, 500, 295, 36); text('Click / tap or press Enter to continue', 500, 345); }
  }
  tapped.a = tapped.b = false;
  requestAnimationFrame(loop);
}
addEventListener('load', () => { showMenu(); requestAnimationFrame(loop); });