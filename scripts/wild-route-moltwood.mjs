// Keyboard pilot for a returning player. Chooses one family, visits its marked
// site, then deliberately tries the lesson using only movement and pounces.
export function wildRoute(g,family,ordinary) {
  const h=g.hero,w=g.wild;
  const choice={
    Hunter:['horn','tongue','tail'],
    Skipper:['moth','sail','fin'],
    Gatherer:['whisker','hood','glow'],
    Keeper:['shell','thorn','crown'],
  }[family];
  const home=g.land.sites[{Gatherer:0,Skipper:1,Hunter:2,Keeper:3}[family]];
  const served=choice.reduce((n,t)=>n+h.parts[t],0)>=3;
  if(g.phase==='molt') {
    const best=choice.find(t=>g.options.includes(t));
    if(best)return {choice:g.options.indexOf(best)+1};
    if(!served && g.rerolls>0)return {redraw:true};
  }
  if(g.phase!=='roam'||!w||g.boss||w.count)return ordinary(g);
  const distance=p=>Math.hypot(p.x-h.x,p.y-h.y);
  const near=items=>items.sort((a,b)=>distance(a)-distance(b))[0];
  const to=(p,leap=false)=>{
    const d=distance(p)||1;
    return {dx:(p.x-h.x)/d,dy:(p.y-h.y)/d,leap:!!leap&&h.recharge<.04};
  };
  const rest={dx:0,dy:0,leap:false};
  if(served&&!w.form) {
    const d=distance(home);
    if(home.awake&&d<23)return rest;
    if(!home.awake && d<32 && h.recharge>.02)return rest;
    return to(home,d>156||!home.awake&&d<50);
  }
  if(!w.form)return ordinary(g);
  if(family==='Hunter') {
    if(w.print && distance(w.print)>32)return h.recharge>.02?rest:to(w.print,true);
    return {dx:h.x>1000?-1:1,dy:0,leap:h.recharge<.01};
  }
  if(family==='Skipper') {
    if(w.feather)return to(w.feather);
    return {dx:h.x>1000?-1:1,dy:0,leap:h.recharge<.01};
  }
  if(family==='Keeper') {
    const hazard=near(g.beasts.filter(b=>!b.peaceful));
    if(hazard)return distance(hazard)<73?rest:to(hazard);
  }
  if(family==='Gatherer') {
    const bud=near(g.blooms.filter(b=>b.sun));
    if(bud)return to(bud,distance(bud)<56);
    const fruit=near([...g.fruits]); if(fruit)return to(fruit);
  }
  return ordinary(g);
}
