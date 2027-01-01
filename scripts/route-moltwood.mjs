// Read-only keyboard policy shared by simulation checks and the private capture script.
// Return a direction and the same discrete actions a player has on the keyboard.
export function route(g, objective = '') {
  g ??= window.moltwood.game;
  const h = g.hero;
  if (g.phase === 'molt') {
    const dawn=objective==='spinner'?['thread','scale']:objective==='leapfrog'?['snout','heel']:null;
    if(dawn && g.day>0){
      const lacking=dawn.filter(key=>!h.parts[key]);
      const want=(lacking.length?lacking:dawn).find(key=>g.options.includes(key));
      if(want)return {choice:g.options.indexOf(want)+1};
      if(lacking.length&&g.rerolls>0)return {redraw:true};
    }
    const preferred = objective.startsWith('tide')&&g.tide ? ['fin','sail','moth','tail','shell','whisker']
      : objective.startsWith('heron') ? ['sail','shell','moth','hood','snout','heel']
      : objective==='crossing' ? ['shell','sail','whisker','hood','thorn'] : dawn ? ['whisker','sail','shell','fin','hood','thorn']
      : objective==='lantern' && g.lantern ? ['hood','whisker','glow','fin','sail','shell']
      : objective==='flowers' ? ['hood','tongue','whisker','glow','sail']
      : objective==='couriers' ? ['crown','whisker','fin','sail','moth']
      : objective==='frost' ? ['shell','sail','hood','glow','fin','moth','whisker'] : [];
    const priorities = [...preferred,'horn','crown','sail','whisker','tail','glow','moth','shell','tongue','thorn','fin','hood'];
    const optimal = priorities.find(part => g.options.includes(part));
    return { choice:g.options.indexOf(optimal) + 1 || 1 };
  }
  if (g.phase === 'won' && !g.winter && g.land.sites.every(p => p.awake)) return { winter:true };
  if (g.phase !== 'roam') return { stop:true };
  const radius = b => Math.hypot(b.x - h.x, b.y - h.y);
  const closest = items => items.sort((a,b)=>radius(a)-radius(b))[0];
  if(objective==='rescue'&&g.refuge&&!g.boss&&!g.winter) {
    const escort=g.refuge.escort;
    const p=g.refuge.call?.animal ?? (escort?.stage==='follow' ?
      closest(g.beasts.filter(b=>!b.peaceful&&b.hp>0&&radius(b)<196)) : null);
    if(p) {
      const d=radius(p)||1;
      const leap=d<(escort?108:61)&&h.recharge<.055;
      return {dx:(p.x-h.x)/d,dy:(p.y-h.y)/d,leap};
    }
  }
  if(objective.startsWith('tide')&&g.tide&&!g.boss&&!g.winter) {
    const t=g.tide;
    const walk=(b,leap=false)=>{
      const r=radius(b)||1;
      return {dx:(b.x-h.x)/r,dy:(b.y-h.y)/r,leap};
    };
    const fish=t.saw;
    if(fish&&objective.endsWith('turn')&&(fish.mode==='warn'||fish.mode==='cut')){
      const d=radius(fish);
      if(fish.mode==='cut'||fish.timer<.34)return walk(fish,h.recharge<.06&&d<(fish.mode==='cut'?106:73));
      if(d<41)return {dx:0,dy:0,leap:false};
      return walk(fish);
    }
    const beds=t.clams.filter(c=>!c.opened);
    const dry=closest(beds.filter(c=>!c.submerged));
    const q=dry??closest(beds);
    const ready=h.recharge<.04;
    const hunter=closest(g.beasts.filter(b=>!b.peaceful&&b.hp>0));
    if(h.level<1&&g.time<1.6)return {dx:1,dy:0,leap:false};
    if(q) {
      const d=radius(q);
      if(q.submerged&&d<160) {
        const bird=closest(g.beasts.filter(b=>b.kind==='heron'&&b.hp>0&&Math.hypot(q.x-b.x,q.y-b.y)<72));
        if(bird) {
          if(bird.mode==='warn'||bird.mode==='rush') {
            const target=bird.target;
            if(Math.hypot(q.x-target.x,q.y-target.y)<24)return {dx:0,dy:-1,leap:false};
          }
          if(d<=7) return {dx:0,dy:1,leap:false};
          return walk(q,d>42&&d<70&&ready);
        }
        const shell=closest(g.beasts.filter(b=>b.kind==='snail'&&b.hp>0&&!b.roll&&Math.hypot(q.x-b.x,q.y-b.y)<110));
        if(shell&&radius(shell)<150) {
          const r=Math.hypot(q.x-shell.x,q.y-shell.y)||1;
          const windup={x:shell.x-(q.x-shell.x)*30/r,y:shell.y-(q.y-shell.y)*30/r};
          if(radius(windup)<14)return walk(q,ready);
          return walk(windup);
        }
        if(d<14)return {dx:0,dy:0,leap:false};
      }
      if(!q.submerged&&d<=22&&!ready)return {dx:0,dy:0,leap:false};
      if(hunter&&radius(hunter)<37&&d>68&&ready)return walk(hunter,true);
      return walk(q,ready&&(d<55||d>175));
    }
  }
  if(objective.startsWith('heron') && g.day>0 && !g.winter && !g.boss) {
    const bird=closest(g.beasts.filter(b=>b.kind==='heron'&&b.hp>0));
    if(bird){
      const d=radius(bird)||1;
      const locked=bird.mode==='warn'||bird.mode==='rush';
      if(locked) {
        const target=bird.target,r=radius(target)||1;
        const urgent=bird.mode==='rush'||bird.timer<.27;
        if(objective==='heron-watch'||h.recharge>.08) {
          return {dx:(h.x-target.x)/r,dy:(h.y-target.y)/r,leap:false};
        }
        if(!urgent && r<20)return {dx:0,dy:0,leap:false};
        const p=r<9?bird:target,a=radius(p)||1;
        return {dx:(p.x-h.x)/a,dy:(p.y-h.y)/a,leap:urgent&&r<61};
      }
      if(d<53)return {dx:(h.y-bird.y)/d,dy:(bird.x-h.x)/d,leap:!!h.parts.fin && h.recharge<.03};
      return {dx:(bird.x-h.x)/d,dy:(bird.y-h.y)/d,leap:false};
    }
  }
  if ((objective==='crossing'||objective==='crossing-ice' && g.winter) && h.level && !g.boss) {
    const headTo=(p,leap=false)=>{
      const d=radius(p)||1;
      return {dx:(p.x-h.x)/d,dy:(p.y-h.y)/d,leap};
    };
    const path=g.crossings.find(t=>t.line.some(p=>radius(p)<220));
    if(path){
      const tip=path.line[path.line.length-1];
      if(radius(tip)>19)return headTo(tip);
      return {dx:0,dy:0,leap:false};
    }
    const rolling=closest(g.beasts.filter(b=>b.roll?.player));
    if(rolling)return headTo(rolling);
    let aim=null, best=-Infinity;
    for (const b of g.beasts) {
      if(b.kind!=='snail'||b.roll||radius(b)>740)continue;
      for(let i=0;i<8;i++){
        const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4);
        const start={x:b.x-x*44,y:b.y-y*44};
        if(start.x<37||start.x>1640||start.y<37||start.y>1280)continue;
        let points=0,run=0;
        for(let j=1;j<=11;j++) {
          const a=b.x+x*j*19,c=b.y+y*j*19;
          if(a<20||a>1660||c<20||c>1300)break;
          if(g.land.terrain[(c>>2)*420+(a>>2)]<0) {
            run++; points+=22+run*1.3;
          } else run=0;
        }
        if(!points)continue;
        const score=points-radius(start)-radius(b)*.28;
        if(score>best){best=score;aim={start,b};}
      }
    }
    if(aim) {
      if(radius(aim.start)<13) return h.recharge<.04?headTo(aim.b,true):{dx:0,dy:0};
      return headTo(aim.start);
    }
  }
  if (objective === 'first-weir' && g.kite?.feather && !g.boss) {
    const p=g.kite.feather,d=radius(p)||1;
    return {dx:(p.x-h.x)/d,dy:(p.y-h.y)/d,leap:false};
  }
  if (objective === 'windfall' && g.orchard.size && !g.boss) {
    const crop=closest([...g.orchard.values()].filter(b=>b.elapsed>=0 && radius(b.landing)<112).map(b=>b.landing));
    const tree=crop || closest([...g.orchard.keys()]);
    if(tree) {
      const d=radius(tree)||1;
      return {dx:(tree.x-h.x)/d,dy:(tree.y-h.y)/d,leap:!crop && d<63 && h.recharge<.03};
    }
  }
  if (objective === 'comet' && !g.day && !g.boss) {
    const p = g.comet;
    const gate = p.stage === 'flying' && p.gates.find(a=>!a.caught);
    const target = p.stage === 'perched' ? closest([p.from,p.to]) : p.stage === 'flying' ? gate || p.to : null;
    if (target) {
      const d = radius(target) || 1;
      const leap = h.recharge < .04 && (d > 132 || target !== gate && d < 52);
      return { dx:(target.x-h.x)/d, dy:(target.y-h.y)/d, leap };
    }
  }
  if (g.lantern && !g.boss && objective==='lantern') {
    const path=g.lantern;
    const kit=path.goal || closest(path.kits.filter(k=>!k.lit));
    if (kit) {
      const target=path.origin ? kit : closest([...g.fruits]);
      if (target) {
        const d=radius(target)||1;
        if(target===kit && d<32) return {dx:0,dy:0,leap:false};
        return {dx:(target.x-h.x)/d,dy:(target.y-h.y)/d,leap:false};
      }
    }
  }
  if (objective==='fox-run' && !g.boss) {
    const warning=closest(g.beasts.filter(b=>b.kind==='fox' && (b.mode==='warn'||b.mode==='rush')));
    if(warning && radius(warning)<130) {
      const side=(h.y-warning.y)*warning.dx-(h.x-warning.x)*warning.dy>0?1:-1;
      return {dx:-side*warning.dy,dy:side*warning.dx,leap:false};
    }
  }
  if (objective==='flowers' && !g.boss && h.parts.hood && h.parts.tongue) {
    const sprout=closest([...g.brambles,...g.blooms]);
    if (sprout && radius(sprout)<130) {
      const d=Math.max(1,radius(sprout));
      const side=d<48?-1:d>112?1:0;
      return {dx:side*(sprout.x-h.x)/d,dy:side*(sprout.y-h.y)/d,leap:false};
    }
  }
  const enemy = closest(g.beasts.filter(b => !b.peaceful));
  if(objective==='spinner' && h.parts.thread && (!g.boss||g.day===2)){
    if(g.dawn.thread || g.dawn.knot) {
      const b=g.dawn.thread??g.dawn.knot,d=Math.max(1,radius(b));
      return {dx:(h.x-b.x)/d,dy:(h.y-b.y)/d,leap:false};
    }
    if(enemy && radius(enemy)<164){
      const d=Math.max(1,radius(enemy));
      const side=d<55&&h.recharge>.04?-1:1;
      return {dx:(enemy.x-h.x)*side/d,dy:(enemy.y-h.y)*side/d,leap:d<118&&h.recharge<.04};
    }
  }
  if(objective==='leapfrog' && !g.boss && g.dawn.scent) {
    const p=g.dawn.scent,d=radius(p)||1;
    if(d<47&&h.recharge>.04)return {dx:0,dy:0,leap:false};
    return {dx:(p.x-h.x)/d,dy:(p.y-h.y)/d,leap:d<61&&h.recharge<.04};
  }
  const meal = closest([...g.fruits]);
  const heal = h.hp < h.max && closest(g.fruits.filter(f => f.kind === 'rose' || f.kind === 'moon'));
  const site = [0, 2, 3, 1].map(i => g.land.sites[i]).find(p => !p.awake);
  const bird = g.flight && (g.flight.joined ? g.flight.home : g.flight.bird);
  const ready = h.recharge <= .065;
  const danger = enemy && radius(enemy) < 65;
  const goal = site || bird;
  const threat = g.boss;
  if (!threat && g.echo && !g.echo.rest && !g.echo.grace && radius(g.echo)<95) {
    const d=radius(g.echo)||1;
    if (ready && (d<63 || g.echo.chase?.age > .65)) {
      return { dx:(g.echo.x-h.x)/d, dy:(g.echo.y-h.y)/d, leap:true };
    }
  }
  const urgent = heal && radius(heal) < (h.hp < 3 ? 173 : 77);
  const region = g.land.zones[(Math.floor(h.y / 4) * 420 + Math.floor(h.x / 4))];
  const label = g.boss?.kind || (g.winter ? 'snow' : ['meadow','weir','orchard','moonfen'][region]);
  const info = { time:g.time, night:!!g.boss, near:g.near?.region, phase:g.phase, label,
    chicks:g.flock.length, sight:g.encounter.strikes.length, warning:enemy?.mode === 'warn' ? enemy.kind : null,
    parries:g.score.parries, roosts:g.land.sites.filter(p=>p.awake).length };
  let target = threat || (goal && radius(goal) < 78 ? goal : urgent ? heal : danger ? enemy : goal || meal || enemy);
  if (!target) return { wait:true };
  let dx = target.x - h.x, dy = target.y - h.y, d = Math.max(1, Math.hypot(dx,dy));
  let leap = ready && (target === site ? d < 56 : target === enemy && d < 75);
  if (threat) {
    const windup = threat.mode === 'warn';
    if(objective==='frost' && threat.kind==='stag' && threat.attack==='rush' &&
      (windup || threat.mode==='rush')) {
      const side=(h.y-threat.y)*threat.dx-(h.x-threat.x)*threat.dy>0?1:-1;
      return {dx:-side*threat.dy,dy:side*threat.dx,leap:false};
    }
    const counter = windup && threat.timer < .37 || threat.mode === 'rush';
    const recovery = threat.mode === 'rest' || threat.mode === 'dazed';
    const limit = h.parts.moth ? 101 : 82;
    leap = ready && d <= limit && (counter || recovery || (!windup && d < 57));
    if (!leap && d < 93 && (!ready || windup || d < 50)) {
      const side = g.time % 9 > 4.5 ? -1 : 1;
      const spread = d < 54 ? -.74 : .10;
      const x = -dy * side + dx * spread, y = dx * side + dy * spread;
      dx = x; dy = y;
    }
    if (g.encounter.strikes.some(p=>p.timer < .38 && radius(p) < p.radius + 8) && ready) leap = true;
    const guard=g.encounter.tactic;
    if (guard) {
      const ward=closest(guard.wards.filter(p=>!p.broken));
      if (ward) {
        dx=ward.x-h.x; dy=ward.y-h.y;
        leap=ready && radius(ward)<limit-9 && guard.age>.28;
      } else if (guard.kind==='gulp') {
        const gold=guard.age>=guard.span*.5 || h.shield || h.parts.thorn;
        const mouthX=threat.x+threat.face*17;
        dx=mouthX-h.x; dy=threat.y-3-h.y;
        const mouthDistance=Math.hypot(dx,dy);
        if (!gold && mouthDistance<80) { dx*=-1; dy*=-1; }
        leap=ready && gold && mouthDistance<limit;
      }
    }
  } else if (danger && objective==='flowers' && h.parts.hood && h.parts.tongue) {
    leap=false;
    if (enemy && radius(enemy)<47) {
      dx=h.x-enemy.x;dy=h.y-enemy.y;
    }
  } else if (danger && target === enemy && enemy.mode === 'warn' && enemy.timer > .36 && d > 28) {
    leap = false;
  }
  if (!threat && !goal && !danger && g.winter && g.timer > 9) {
    const weir = g.land.sites[1];
    dx = weir.x - h.x; dy = weir.y - h.y;
    leap = ready && radius(weir) > 151;
  }
  d = Math.max(5, Math.hypot(dx,dy));
  return { ...info, leap, dx:dx / d, dy:dy / d };
}
