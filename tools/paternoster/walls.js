// Presses the hero and a crowd into every wall of the boss room, harder than play does. Nobody may end up outside it.
//   node tools/paternoster/shot.mjs --floor 3 --script tools/paternoster/walls.js      (heroOutside and foesOut must be 0)
const {sim,app}=p; app.draw=()=>{}; const h=sim.hero,L=sim.land; const none={mx:0,mz:0,aim:null,tool:false,gun:false,dodge:false,soup:false,use:false,device:[false,false,false],wave:false,bag:false,map:false,pause:false};
for(const q of L.encounters) q.state='done'; for(const f of sim.foes){f.enc=null;f.dead=true;f.st=9;} p.run(.1);
const b=L.encounters.at(-1); let out=0,n=0,foesOut=0,worst=0; const g=L.grid; const open=(x,z)=>g.walk[(Math.floor(z)-g.oz)*g.w+Math.floor(x)-g.ox]===1;
const proto=sim.spawn('sweeper',b.x,b.z,{awake:true}); proto.hp=proto.hpMax=1e9; proto.def=Object.assign(Object.create(proto.def),{mass:80,r:1.6,think(){}}); proto.r=1.6; proto.bite=0;
for(let k=0;k<48;k++){ const a=k*Math.PI/24; h.x=b.x;h.z=b.z; proto.x=b.x-3*Math.sin(a);proto.z=b.z-3*Math.cos(a); app.pilot=()=>({...none,mx:Math.sin(a+Math.sin(k)*.6),mz:Math.cos(a+Math.sin(k)*.6)}); p.run(3);
 for(let i=0;i<60;i++){ // drive it at and over the hero, through walls if it must
  const d=Math.hypot(h.x-proto.x,h.z-proto.z)||1; if(d>.6){proto.x+=(h.x-proto.x)/d*.35;proto.z+=(h.z-proto.z)/d*.35;} p.run(1/60,60); n++; h.hp=h.hpMax; if(!open(h.x,h.z)) out++; worst=Math.max(worst,Math.hypot(h.x-b.x,h.z-b.z)); } }
// crowd: small ones between the big one and the wall
for(let k=0;k<12;k++){ const a=k*Math.PI/6; h.x=b.x;h.z=b.z; const fs=[]; for(let i=0;i<8;i++) fs.push(sim.spawn('sweeper',b.x+Math.sin(a)*3+Math.random(),b.z+Math.cos(a)*3+Math.random(),{awake:true})); fs.forEach(f=>{f.bite=0;f.hp=f.hpMax=1e9;}); for(let i=0;i<120;i++){ for(const f of fs){f.kx=Math.sin(a)*70;f.kz=Math.cos(a)*70;} p.run(1/30,30); h.hp=h.hpMax; for(const f of fs) if(!open(f.x,f.z)) foesOut++; } fs.forEach(f=>{f.dead=true;f.st=9}); p.run(.1);}
return {steps:n,heroOutside:out,worst,foesOut};
