// Design views and a walkable-area check for Overlook 07.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {features,lamps,hosts,player,guest,kiosk,van,local,Terrace,bridgePath,world} from '../../../src/prototypes/lowbeam/meet/layout.ts';
import {route} from '../../../src/prototypes/lowbeam/route.ts';
const dir='lowbeam.local/meet';await mkdir(dir,{recursive:true});
const terrace=new Terrace(),ready=new Set(),open=new Set();
const tag=(x,z)=>x*10000+z;
for(let i=-160;i<=160;i++)for(let j=-80;j<=80;j++){
 const x=i/5,z=j/5,p={x,z};
 if(terrace.resolve(p)&&Math.hypot(p.x-x,p.z-z)<.0001)ready.add(tag(i,j));
}
const q=[tag(Math.round(player.x*5),Math.round(player.z*5))];
for(let i=0;i<q.length;i++){
 const k=q[i];
 if(!ready.has(k)||open.has(k))continue;
 open.add(k);q.push(k+1,k-1,k+10000,k-10000);
}
const marks=[local(kiosk,0,2.85),local(van,0,4.45),...hosts.map(h=>local(h.person,0,1.12)),local(guest,1.95,0)];
for(const {x,z} of marks){
 if(!open.has(tag(Math.round(5*x),Math.round(5*z))))console.log('blocked mark',x,z);
}
let gap=1e3;
for(let i=0;i<route.length;i+=2){
 const p=route.at(i),c=world(0,0,0);
 gap=Math.min(gap,Math.hypot(Math.max(0,Math.abs(p.x-c.x)-16),Math.max(0,Math.abs(p.z-c.z)-32)));
}
console.log({floor:Math.round(open.size/25),open:open.size,ready:ready.size,road:gap});
const svg=[];
svg.push('<svg width="1280" height="820" viewBox="0 0 1280 820" xmlns="http://www.w3.org/2000/svg" style="background:#10171e;font-family:Arial,sans-serif">');
const px=x=>640+x*15,py=z=>335+z*15;
function label(x,y,t,c='#d1e1dc',size=14){svg.push('<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'">'+t+'</text>')}
function line(points,c,w=1){svg.push('<polyline points="'+points.map(a=>a.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>')}
function rect(x,y,w,h,c){svg.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>')}
function circle(x,y,r,c){svg.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>')}
label(34,34,'07   /   Observation deck       ·       parking and walking test     /     64 × 32 m',undefined,18);
label(778,34,'FOOTPRINTS     ·     '+Math.round(open.size/25)+' m² reachable     /     20 cm sample','#d7ec70');
rect(px(-32),py(-16),960,480,'#252e34');
for(let i=-30;i<32;i+=2)line([[px(i),py(-16)],[px(i),py(16)]],'#34434b');
for(let i=-14;i<16;i+=2)line([[px(-32),py(i)],[px(32),py(i)]],'#34434b');
for(let i=-160;i<=160;i++)for(let j=-80;j<=80;j++)if(!open.has(tag(i,j)))rect(px(i/5)-1.5,py(j/5)-1.5,3,3,'#12191e');
for(const [i,f] of features.entries()){
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>local(f,f.width*.5*u,f.depth*.5*v));
 svg.push('<polygon points="'+corners.map(p=>px(p.x)+','+py(p.z)).join(' ')+'" fill="'+['#ebbd71','#378381','#ba8953','#d6eeee','#e25e39','#4283ce','#d6a643','#905ba8','#495975'][i]+'"/>');
 const n=local(f,0,-f.depth*.43);
 if(i>2)line([[px(f.x),py(f.z)],[px(n.x),py(n.z)]],i>8?'#a8c0ca':'#ede7c7',2);
}
for(const [x,y,z,w] of lamps){
 circle(px(x),py(z),y*8,w?'#92dfff13':'#ffae4419');
 circle(px(x),py(z),4,w?'#92dfff':'#ffae44');
}
const names=['Mako','Tetsu','Kei','Yuri','Rei'];
for(const [i,{person:p}] of hosts.entries()){circle(px(p.x),py(p.z),6,'#ffefe1');label(px(p.x)+9,py(p.z)-6,names[i]);}
for(const p of marks)circle(px(p.x),py(p.z),3,'#c3ef4c');
for(const a of [-.75,.75])line([[px(player.x),py(player.z)],[px(player.x+24*Math.sin(player.yaw+a)),py(player.z-24*Math.cos(player.yaw+a))]],'#8d8d60');
circle(px(player.x),py(player.z),6,'#c3ef4c');label(px(player.x)+15,py(player.z)+4,'First view','#e0ee7d');
label(718,81,'↗  Wheel and hotels across the main line','#ffbb76');label(290,222,'Hot bowls');label(433,445,'Sound van');
rect(30,610,1220,1,'#455158');
label(34,643,'Section    /    looking north across the loop ramp, P7, motorway and wheel','#bbbfbf');
rect(235,729,550,64,'#3d4850');rect(201,724,609,5,'#bdd0d2');
rect(73,678,111,11,'#e2b06e');rect(112,689,24,104,'#65564c');rect(982,756,215,12,'#768591');rect(1080,768,21,25,'#58616c');
for(const x of [266,413,601,765]){rect(x,657,2,67,'#77878e');rect(x-6,655,14,4,'#ffd89d')}
for(const x of [346,617]){rect(x,703,79,21,'#789098');rect(x+20,692,42,14,'#4d5d64')}
circle(464,694,5,'#ffebc2');rect(460,699,8,25,'#b05331');
line([[465,695],[1140,610]],'#bdd358');label(1009,745,'Main line');label(499,755,'Parking   +14.23 m');
svg.push('</svg>');const source=svg.join('').replaceAll('fill="undefined"','fill="#576366"');
await writeFile(dir+'/plan.svg',source);
if(!process.argv.includes('--check')){
 const b=await chromium.launch({channel:'chromium',headless:true,args:['--mute-audio']});
 try{const p=await b.newPage({viewport:{width:1280,height:820}});await p.setContent('<style>body{margin:0}</style>'+source);await p.screenshot({path:dir+'/plan.png'});}finally{await b.close();}
}
for(const {x,z} of marks)assert.ok(open.has(tag(Math.round(5*x),Math.round(5*z))),'unreachable point '+JSON.stringify([x,z]));
assert.ok(gap>13&&open.size>ready.size*.997);
