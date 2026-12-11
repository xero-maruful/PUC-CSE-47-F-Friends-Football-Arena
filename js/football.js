function Football(me, opp) {
  const teams = [TEAMS[me], TEAMS[opp]], players = [], ball = {}, score = [0, 0];
  const spots = [[75, 300], [220, 155], [220, 445], [340, 235], [340, 365]];
  teams.forEach((team, s) => {
    team.players.forEach((d, i) => players.push({ d, team, s, gk: i == 0, i }));
  });
  let time = 120, pause = 1, banner = 'KICK OFF', owner = null, active = players[3], golden = false;
  const goalX = s => s ? 50 : 950;
  function kickoff(s) {
    players.forEach(p => { const [x, y] = spots[p.i]; Object.assign(p, { x: p.s ? 1000 - x : x, y, fx: p.s ? -1 : 1, fy: 0, cool: 0, hold: 0 }); });
    owner = players[s * 5 + 3]; owner.x = s ? 530 : 470;
    Object.assign(ball, { x: 500, y: 300, vx: 0, vy: 0 });
  }
  function kick(p, x, y, power) {
    const d = Math.hypot(x - p.x, y - p.y) || 1;
    ball.x = p.x + (x - p.x) / d * 20; ball.y = p.y + (y - p.y) / d * 20;
    ball.vx = (x - p.x) / d * power; ball.vy = (y - p.y) / d * power;
    owner = null; p.cool = .45; beep(180, .08);
  }
  function pass(p) { 
    const value = m => (m.x - p.x) * (p.s ? -1 : 1) + Math.min(...players.filter(o => o.s != p.s).map(o => dist(o, m))) * 2;
    const m = players.filter(q => q.s == p.s && q != p && !q.gk).sort((a, b) => value(b) - value(a))[0];
    kick(p, m.x, m.y, clamp(dist(p, m) * 1.8, 330, 650));
  }
  const shoot = p => kick(p, goalX(p.s), 300 + rnd(-62, 62), 720);
  const near = s => players.filter(p => p.s == s && !p.gk).sort((a, b) => dist(a, ball) - dist(b, ball));
  kickoff(0);
  return {
    over: false,
    update(dt) {
      if (pause > 0) { pause -= dt; return; }
      banner = '';
      if (!golden) time -= dt;
      if (time <= 0) {
        time = 0;
        if (cup && cup.round == 3 && score[0] == score[1]) { golden = true; banner = 'GOLDEN GOAL'; pause = 1.5; return; }
        return finish(score[0], score[1]);
      }
      if (owner && owner.s == 0 && !owner.gk) active = owner;
      else if (tapped.b) { const n = near(0); active = n[0] == active ? n[1] : n[0]; }
      const chasers = [near(0)[0], near(1)[0]];
      for (const p of players) {
        p.cool -= dt;
        const dir = p.s ? -1 : 1, speed = p.s ? 150 : 160;
        if (p == active) {
          const v = input(); if (v.x || v.y) move(p, p.x + v.x * 50, p.y + v.y * 50, 195, dt);
          if (owner == p && tapped.a) shoot(p); else if (owner == p && tapped.b) pass(p);
        } else if (p.gk) {
          move(p, p.s ? 925 : 75, clamp(ball.y, 238, 362), 135, dt);
          if (owner == p && (p.hold += dt) > .7) pass(p);
        } else if (owner == p) {
          p.hold += dt;
          const foe = players.find(o => o.s != p.s && dist(o, p) < 55);
          move(p, goalX(p.s), 300 + (p.i - 2) * 70, speed * .9, dt);
          if (Math.abs(goalX(p.s) - p.x) < 260) shoot(p); else if (p.hold > .5 && (foe || p.hold > 2.5)) pass(p);
        } else if (p == chasers[p.s] && (!owner || owner.s != p.s)) {
          if (!owner || !owner.gk) move(p, ball.x, ball.y, speed, dt);
        } else {
          const attack = owner && owner.s == p.s;
          move(p, clamp(ball.x + dir * (attack ? [0, 130, 90, 230, 170][p.i] : -[0, 150, 200, 60, 110][p.i]), 130, 870), [0, 130, 470, 240, 360][p.i] + (ball.y - 300) * .3, speed * .85, dt);
        }
        p.x = clamp(p.x, 65, 935); p.y = clamp(p.y, 65, 535);
      }
      for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) { 
        const a = players[i], b = players[j], d = dist(a, b);
        if (d && d < 28) { const k = (28 - d) / d / 2, x = (b.x - a.x) * k, y = (b.y - a.y) * k; a.x -= x; a.y -= y; b.x += x; b.y += y; }
      }
      for (const p of players) {
        if (p == owner || p.cool > 0 || dist(p, ball) > (p.gk ? 30 : 23)) continue;
        if (owner) { if (owner.gk) continue; owner.cool = .8; }
        owner = p; p.hold = 0; p.cool = .25;
      }
      if (owner) { ball.x = owner.x + owner.fx * 18; ball.y = owner.y + 10 + owner.fy * 10; ball.vx = ball.vy = 0; }
      else {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        const f = Math.pow(.45, dt); ball.vx *= f; ball.vy *= f;
        if (ball.y < 58 || ball.y > 542) { ball.vy *= -.8; ball.y = clamp(ball.y, 58, 542); }
      }
      if (ball.x < 50 || ball.x > 950) {
        if (ball.y > 230 && ball.y < 370) {
          const s = ball.x > 950 ? 0 : 1; score[s]++;
          banner = `GOAL! Team ${teams[s].id}`; pause = 2; beep(660, .5);
          kickoff(1 - s); if (golden) finish(score[0], score[1]);
        } else { ball.vx *= -.8; ball.x = clamp(ball.x, 50, 950); }
      }
    },
    draw() {
      for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#2c7a3f' : '#318545'; ctx.fillRect(i * 100, 0, 100, 600); }
      ctx.strokeStyle = '#fffc'; ctx.lineWidth = 3;
      ctx.strokeRect(50, 50, 900, 500); line(500, 50, 500, 550); ctx.beginPath(); ctx.arc(500, 300, 70, 0, 7); ctx.stroke();
      ctx.strokeRect(50, 180, 130, 240); ctx.strokeRect(820, 180, 130, 240);
      ctx.fillStyle = '#fff4'; ctx.fillRect(15, 230, 35, 140); ctx.fillRect(950, 230, 35, 140);
      ctx.strokeRect(15, 230, 35, 140); ctx.strokeRect(950, 230, 35, 140);
      [...players].sort((a, b) => a.y - b.y).forEach(p => drawPlayer(p, p == active));
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, 7); ctx.fill(); ctx.stroke();
      if (banner) text(banner, 500, 140, 46);
      $('hud').textContent = `Team ${teams[0].id}  ${score[0]} : ${score[1]}  Team ${teams[1].id}  |  ${golden ? 'Golden goal' : Math.floor(Math.ceil(time) / 60) + ':' + String(Math.ceil(time) % 60).padStart(2, '0')}`;
    }
  };
}