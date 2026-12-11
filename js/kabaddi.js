function Kabaddi(me, opp) {
  const teams = [TEAMS[me], TEAMS[opp]], score = [0, 0], outs = [[], []], next = [0, 0], empty = [0, 0];
  const squads = teams.map((team, s) => team.players.map((d, i) => ({ d, team, s, i, fx: 0, fy: 0 })));
  let raids = 0, side, raider, defs, active, time, breath, tags, bonus, baulk, hold, holders, entered, pause, banner = '', dir, depth;
  const home = p => ({ x: 500 + (p.s ? 1 : -1) * [150, 260, 320, 260, 150][p.i], y: 130 + p.i * 85 });
  const alive = s => squads[s].filter(p => !outs[s].includes(p));
  function setup() {
    side = raids % 2;
    const a = alive(side); raider = a[next[side]++ % a.length]; defs = alive(1 - side);
    squads.flat().forEach(p => Object.assign(p, home(p), { cool: 0 }));
    raider.x = 500 + (side ? 25 : -25); raider.y = 300;
    dir = side ? -1 : 1; active = side ? defs[0] : raider;
    time = 30; breath = 100; tags = new Set(); holders = new Set(); bonus = baulk = entered = false; hold = 0; pause = 1.6;
    banner = `${raider.d.name} raids${empty[side] >= 2 ? ' (DO OR DIE)' : ''}`;
  }
  const out = p => { if (!outs[p.s].includes(p)) outs[p.s].push(p); };
  function award(s, n) { score[s] += n; for (let i = 0; i < n; i++) outs[s].shift(); } 
  function end(success) {
    const d = 1 - side;
    if (success) {
      const n = tags.size + (bonus ? 1 : 0);
      tags.forEach(out);
      if (n) { award(side, n); banner = `Raid scores ${n}`; empty[side] = 0; }
      else if (empty[side] >= 2) { out(raider); award(d, 1); banner = 'Do-or-die failed: raider out'; empty[side] = 0; }
      else { empty[side]++; banner = 'Empty raid'; }
    } else {
      const n = defs.length <= 2 ? 2 : 1;
      out(raider); award(d, n); empty[side] = 0; banner = `${n == 2 ? 'SUPER TACKLE' : 'Raider out'}: +${n}`;
      if (bonus) { score[side]++; banner += ', bonus +1'; }
    }
    for (const s of [0, 1]) if (!alive(s).length) { score[1 - s] += 2; outs[s] = []; banner = `ALL OUT! Team ${teams[1 - s].id} +2`; }
    raids++; pause = 2; raider = null; beep(success ? 600 : 250, .3);
  }
  setup();
  return {
    over: false,
    update(dt) {
      if (pause > 0) {
        pause -= dt;
        if (pause <= 0 && !raider) {
          if (raids >= 10 && raids % 2 == 0 && (score[0] != score[1] || raids >= 16)) return finish(score[0], score[1]);
          setup();
        }
        return;
      }
      banner = '';
      const v = input(), mine = side == 0, burst = mine && (keys.Space || keys.toucha);
      time -= dt; breath -= dt * (burst && !hold ? 9 : 3);
      if (time <= 0 || breath <= 0) return end(false);
      depth = (raider.x - 500) * dir;
      if (hold) {
        hold += dt * (22 + 14 * holders.size);
        if (mine && tapped.a) hold -= 9;
        if (!mine && tapped.a) hold += 9;
        if (!mine && Math.random() < dt * 6) hold -= 6;
        raider.x -= dir * dt * clamp(80 - hold, 0, 80) / holders.size;
        holders.forEach(p => move(p, raider.x + dir * 20, raider.y + (p.i - 2) * 8, 200, dt));
        if ((raider.x - 500) * dir <= 0) { holders.forEach(p => tags.add(p)); return end(true); }
        if (hold >= 100) return end(false);
        hold = Math.max(1, hold);
      } else if (mine) {
        move(raider, raider.x + v.x * 50, raider.y + v.y * 50, (burst ? 250 : 165) * Math.hypot(v.x, v.y), dt);
      } else {
        const t = defs.filter(p => !tags.has(p)).sort((a, b) => dist(a, raider) - dist(b, raider))[0];
        if (!t || tags.size >= 2 || breath < 45 || (tags.size && time < 20)) move(raider, 500 - dir * 40, raider.y, 185, dt);
        else move(raider, depth < 200 ? 500 + dir * 215 : t.x, t.y, 150, dt);
      }
      raider.y = clamp(raider.y, 75, 525); raider.x = clamp(raider.x, 105, 895);
      depth = (raider.x - 500) * dir;
      if (depth >= 190) baulk = true;
      if (depth > 10) entered = true;
      if (!bonus && !hold && depth >= 270 && defs.length >= 4) { bonus = true; beep(900); }
      if (!mine && tapped.b) active = defs[(defs.indexOf(active) + 1) % defs.length];
      for (const p of defs) {
        p.cool -= dt;
        if (holders.has(p)) continue;
        const d = dist(p, raider), user = !mine && p == active;
        if (user) { if (v.x || v.y) move(p, p.x + v.x * 50, p.y + v.y * 50, 185, dt); }
        else {
          const h = home(p);
          if (hold || (depth > 150 && d < 140)) move(p, raider.x, raider.y, hold ? 130 : 75, dt);
          else if (d < 90) move(p, p.x * 2 - raider.x, p.y * 2 - raider.y, 70, dt);
          else move(p, h.x, h.y + (raider.y - 300) * .25, 80, dt);
        }
        p.x = mine ? clamp(p.x, 515, 885) : clamp(p.x, 115, 485); p.y = clamp(p.y, 75, 525);
        const reach = dist(p, raider);
        if (depth > 0 && reach < 34 && !tags.has(p)) { tags.add(p); p.cool = .5; beep(520); }
        const tackle = user ? tapped.a && reach < 55 : reach < 36 && p.cool <= 0 && (hold || Math.random() < dt * (depth > 150 ? 1.8 : .9));
        if (depth > 0 && tackle) { if (!hold) { hold = 20; beep(140, .2); } holders.add(p); tags.add(p); }
      }
      if (entered && depth <= 0) end(baulk || tags.size > 0); 
    },
    draw() {
      ctx.fillStyle = '#16263f'; ctx.fillRect(0, 0, 1000, 600);
      ctx.fillStyle = '#c9783c'; ctx.fillRect(100, 60, 800, 480);
      ctx.fillStyle = '#9c5b30'; ctx.fillRect(100, 60, 800, 50); ctx.fillRect(100, 490, 800, 50);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(100, 60, 800, 480);
      line(100, 110, 900, 110); line(100, 490, 900, 490); line(500, 60, 500, 540);
      for (const s of [-1, 1]) {
        line(500 + s * 190, 110, 500 + s * 190, 490); line(500 + s * 270, 110, 500 + s * 270, 490);
        text('BAULK', 500 + s * 190, 505, 11); text('BONUS', 500 + s * 270, 525, 11);
      }
      text('LOBBY', 140, 90, 12); text('MIDLINE', 500, 55, 12);
      if (raider) { 
        ctx.strokeStyle = '#ffe9'; ctx.lineWidth = 4;
        defs.forEach((p, i) => { const q = defs[i + 1]; if (q && dist(p, q) < 110) line(p.x, p.y + 4, q.x, q.y + 4); });
      }
      squads.flat().filter(p => !outs[p.s].includes(p)).sort((a, b) => a.y - b.y).forEach(p => {
        if (side == 0 && p == active) {
          ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 22, 9, 0, 0, 7); ctx.stroke();
        }
        drawPlayer(p, p == active);
      });
      if (raider) {
        text('RAIDER', raider.x, raider.y - 46, 12);
        ctx.fillStyle = '#0008'; ctx.fillRect(300, 12, 400, 20);
        ctx.fillStyle = breath > 30 ? '#4cd964' : '#ff453a'; ctx.fillRect(300, 12, 4 * Math.max(0, breath), 20);
        text('KABADDI breath', 500, 28, 14);
        if (hold) { ctx.fillStyle = '#ff9f0a'; ctx.fillRect(300, 36, 4 * Math.min(100, hold), 10); text(side ? 'Tap Tackle to hold!' : 'Tap Burst to escape!', 500, 66); }
        text(`Touches ${tags.size}${bonus ? ' + bonus' : ''}`, 820, 30);
      }
      text(`Out: ${outs[0].map(p => p.d.name).join(', ') || '-'}`, 250, 575, 13); text(`Out: ${outs[1].map(p => p.d.name).join(', ') || '-'}`, 750, 575, 13);
      if (banner) text(banner, 500, 170, 34);
      $('hud').textContent = `Team ${teams[0].id}  ${score[0]} : ${score[1]}  Team ${teams[1].id}  |  ${this.over ? 'Full time' : raids < 10 ? 'Raid ' + (raids + 1) + '/10' : 'Tie-break'}  |  ${Math.ceil(Math.max(0, time))}s`;
    }
  };
}
