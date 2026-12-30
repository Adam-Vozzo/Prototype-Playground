import * as T from 'three';
import { court, sector, centre, trees } from '../../court';
import { pi, light, block, group, form, oval, prism, sweep } from './studio3d';

export const margin = 160;
export const sky = '#183071';
const tau=pi*2, { ring, low, high, halfAngle:half, outer }=court;
const top=56;
const amber='#ffab18', gold='#ffda59', rose='#fd4363', navy='#402863';
const level=(r:number)=>Math.max(0,Math.min(1,(r-low)/(high-low)))*top;
const sin=Math.sin,cos=Math.cos;

function wedge(r:number, R:number,span:number,h:number,edge:number) {
  const p=new T.Shape();
  const n=Math.max(3,Math.ceil(span*R/27));
  for(let j=0;j<=n;j++){
    const a=span*(j/n-.5);
    if(!j)p.moveTo(R*cos(a),R*sin(a));else p.lineTo(R*cos(a),R*sin(a));
  }
  for(let j=n;j>=0;j--){
    const a=span*(j/n-.5);
    p.lineTo(r*cos(a),r*sin(a));
  }
  return prism(p,h,edge);
}
const wrack = new Map<string,T.BufferGeometry>();
export function courtScene(mask:HTMLCanvasElement) {
  const scene=new T.Scene();
  const map=group(scene,0,0,0);
  let seed=372;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const between=(a:number,b:number)=>a+(b-a)*random();
  const pick=(colors:string[])=>colors[Math.floor(colors.length*random())];
  const polar=(r:number,a:number,h=level(r))=>{
    const g=group(map,cos(a)*r,h,sin(a)*r);g.rotation.y=-a;return g;
  };
  function band(r:number,R:number,angle:number,span:number,h:number,depth:number,c:string,edge=0){
    const key=[r,R,span,depth,edge].join('/');
    if(!wrack.has(key))wrack.set(key,wedge(r,R,span,depth,edge));
    const m=form(map,wrack.get(key)!,c,0,h-depth-edge,0);
    m.rotation.y=-angle;
    return m;
  }
  function disk(r:number,h:number,depth:number,c:string) {
    return form(map,new T.CylinderGeometry(r,r,depth,128),c,0,h-depth/2,0);
  }
  disk(outer+23,-91,75,'#343979');
  disk(outer+6,-60,95,'#6756a4');
  disk(outer,-39,61,'#eb7054');
  disk(outer,-11,158,'#655186');
  disk(low+40,-4.5,12,'#34519b');
  // Big quiet tiles, with one inset emblem only. Edges are separate from
  // the bevelled stone coping the player can cross.
  const tileShape=new T.Shape();
  for(let i=0;i<6;i++){
    const a=pi/6+i*pi/3;
    if(!i)tileShape.moveTo(113*cos(a),113*sin(a));
    else tileShape.lineTo(113*cos(a),113*sin(a));
  }
  const tile=prism(tileShape,5,2);
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    const x=(i+(j&1)*.5)*200.91,z=j*174;
    if(Math.hypot(x,z)>803)continue;
    const m=form(map,tile,pick(['#4769bd','#4b70c3','#4e71c4','#456abb','#4c6ec0']),x,-7,z);
    m.castShadow=false;
    if(random()<.44) {
      for(let k=0;k<4;k++) {
        const u=between(-84,-52),v=between(-39,41);
        const r=between(2,9);
        oval(map,'#4268b9',x+u,.4,z+v,r,.6,r*.72);
      }
    }
  }
  for(let i=0;i<2;i++) {
    band(219,229,i*pi,pi,.5,1,'#3a58ad');
    band(206,211,i*pi,pi,.6,1,'#6280cd');
  }
  disk(171,.5,1,'#4463b3');
  for(let i=0;i<8;i++) {
    const g=polar(0,sector*i,0);
    // A broken sunburst around the crossed blades.
    const p=new T.Shape();
    p.moveTo(127,-17);p.lineTo(i%2?166:193,0);p.lineTo(127,17);
    const tri=form(g,prism(p,.4,0),'#5c7cca',0,.8,0);
    tri.castShadow=false;
  }
  for(const s of [-1,1]) {
    const g=polar(0,-pi*.5+s*.72,0);
    const p=new T.Shape();
    p.moveTo(-48,-13);p.lineTo(73,-13);p.lineTo(109,0);p.lineTo(73,13);p.lineTo(-48,13);
    form(g,prism(p,1,0),'#6f8bd2',0,2,0).castShadow=false;
    form(g,block(11,1,68,.4),'#7290d5',-54,3,0);
    form(g,block(40,1,13,.3),'#7290d5',-79,3,0);
    oval(g,'#7290d5',-100,3,0,11,.5,11);
  }
  for(let i=0;i<8;i++){
    const a=i*sector;
    band(ring+26,low,a,half*2,2,3,'#d78b59');
    for(let j=0;j<3;j++)band(ring+29+j*34,ring+58+j*34,a,half*2-.008,4,3,'#fba866',1.4);
    // Terrace edge, supporting bricks and brass caps.
    band(high-2,outer,a,sector+.001,top-5,73,'#c26464',2);
    for(let k=0;k<3;k++){
      const v=a+sector*(k-1)/3;
      band(high+14,outer-22,v,sector/3-.011,top,9,pick(['#f59664','#f58f5e','#fa9c66','#ef8464']),4);
      band(outer-15,outer+8,v,sector/3-.005,top+7,16,'#ffbe68',4);
    }
    for(let j=0;j<8;j++) {
      const b=a+(j-3.5)*sector/8;
      band(ring-24,ring+25,b,sector/8-.013,5,8,j===3||j===4?gold:'#f69b38',2.8);
      if(j===3||j===4)continue;
      const stud=polar(ring,b,6);
      form(stud,block(9,3,9,1),'#ffe392',0,0,0).rotation.y=.78;
    }
    band(635,639,a,sector,.8,4,'#252e7c');
    band(621,626,a,sector,1,2,'#9fc6fe');
    band(ring+23,low+7,a+sector/2,sector-half*2,2,8,'#3275a4');
    band(low-14,high+21,a+sector/2,sector-half*2+.028,top-12,100,'#9b5365',5);
    for(let k=-2;k<=2;k++) {
      const u=a+sector/2+(sector-half*2)*k/5;
      band(low-21,high+10,u,(sector-half*2)/5-.016,top-2,36,'#f47650',6);
      band(low-24,high+7,u,(sector-half*2)/5-.016,top+11,16,'#ffa35a',6);
    }
    // Nine real treads over the continuous collision slope.
    for(let k=0;k<9;k++){
      const r=low+k*20;
      band(r+2,r+17,a,half*2-.009,level(r+17)+4,12,k%3?'#ffae58':'#ffc275',1.7);
      band(r+1,r+4,a,half*2-.009,level(r+17)+4.1,1,'#ffe29b');
    }
    for(const s of [-1,1]) {
      const t=a+s*(half+.009);
      for(let k=0;k<3;k++){
        const r=low+k*60;
        band(r-6,r+62,t,.035,level(r+52)+29,39,'#763e6c',3);
        band(r-6,r+62,t,.034,level(r+52)+35,7,'#ef5572',2.7);
      }
      const post=polar(high+11,t,top);
      form(post,block(50,64,48,6),navy,0,29,0);
      form(post,block(58,23,59,8),amber,0,65,0);
      form(post,block(39,20,39,7),gold,0,79,0);
      const step=polar(low-4,t,0);
      form(step,block(42,48,46,5),navy,0,22,0);
      form(step,block(49,13,51,4),amber,0,49,0);
    }
    const landing=polar(court.landing,a,top+.5);
    form(landing,new T.CylinderGeometry(133,132,3,16),'#d26d5d',0,0,0);
    form(landing,new T.CylinderGeometry(123,122,4,16),'#ffb972',0,.5,0);
    form(landing,new T.CylinderGeometry(111,111,6,16),'#f28d57',0,0,0);
    for(const j of [-1,1]) {
      const chevron=group(landing,-8,4,0);
      form(chevron,block(23,2,74,1),'#ffbf79',0,0,j*26).rotation.y=j*.64;
    }
  }

  // The same broad leaf grows from the four sight-blocking crowns and from
  // the fringe. All faceted leaves taper to an angled tip.
  const leaf = sweep([[0,0,0],[11,31,0],[32,51,0],[51,48,0],[74,29,0]],[4,12,17,13,.8],6,.62);
  const blade = sweep([[0,0,0],[7,25,0],[14,49,0],[27,65,0]],[6,13,10,.5],5,.64);
  const bud=block(18,19,18,6);
  function flower(g:T.Group,x:number,y:number,z:number,tint:string) {
    const f=group(g,x,y,z);
    f.rotation.y=between(-pi,pi);
    for(let n=0;n<5;n++){
      const a=tau*n/5;
      const m=form(f,bud,tint,cos(a)*12,1.4,sin(a)*12);
      m.rotation.y=-a;
    }
    oval(f,gold,0,11,0,9,8,9);
  }
  function grove(g:T.Group,size:number,outer=false){
    g.scale.setScalar(size);
    const trunk=group(g,0,0,0);
    trunk.rotation.y=between(-pi,pi);
    form(trunk,new T.CylinderGeometry(12,21,36,8),'#753871',0,14,0);
    oval(trunk,'#076077',0,25,0,49,34,49);
    for(let j=0;j<11;j++){
      const a=tau*j/11;
      const f=form(trunk,leaf,pick(outer?['#139389','#079380','#16b48d','#067693']:['#48e688','#28c885','#17bb83','#88ef6c']),0,16+18*(j%2),0);
      f.rotation.y=a;f.scale.set(between(.71,.92),between(.94,1.23),between(1.04,1.58));
    }
    if(random()<.8)flower(trunk,0,80,5,pick(['#fa3876','#ff568c',gold]));
  }
  for(const t of trees) {
    const a=Math.atan2(t.y-centre.y,t.x-centre.x);
    grove(polar(901,a,top+8),between(.78,1.03));
  }
  for(let n=0;n<8;n++){
    const a=(n+.5)*sector;
    for(let j=0;j<21;j++){
      const t=a+between(-.225,.225);
      const r=between(704,752);
      const herbs=polar(r,t,4);
      for(let l=0;l<3;l++){
        const tip=form(herbs,blade,pick(['#29b7a4','#198d95','#62d96a','#61e178']),0,-1,0);
        tip.rotation.y=between(-pi,pi);
        tip.scale.setScalar(between(.32,.66));
      }
    }
    for(let j=0;j<8;j++){
      const t=a+between(-.157,.157),r=between(1040,1370);
      const g=polar(r,t,top+.3);
      const w=between(3,16);
      oval(g,pick(['#ffc289','#e07d61','#dc7356']),0,0,0,w,.93,w*between(.41,1.04));
    }
    for(let k=-3;k<4;k++) {
      const t=a+.091*k;
      grove(polar(1516,t,-29),between(1.32,1.87),true);
    }
    for(const s of [-1,1]){
      const g=polar(1459,a+.289*s,26);
      form(g,block(94,111,107,9),'#752f68',0,0,0);
      form(g,block(103,30,119,8),'#fa6574',0,62,0);
      form(g,block(94,16,110,6),gold,0,75,0);
      const h=polar(1328,a+.137*s,top+1);
      for(let i=0;i<4;i++){
        const chip=form(h,block(19,3,11,1),'#d96b55',between(-41,41),0,between(-35,35));
        chip.rotation.y=between(-pi,pi);
      }
    }
    for(let i=0;i<16;i++) {
      const t=a+between(-.19,.19);
      const g=polar(between(1436,1493),t,25);
      for(let k=0;k<4;k++){
        const f=form(g,blade,pick([rose,'#f93e86','#ff67a7','#e73283']),between(-21,23),0,between(-20,20));
        f.rotation.y=between(-pi,pi);f.scale.setScalar(between(.72,1.29));
      }
    }
  }
  // Group repeated stones and plants by geometry. Their colours vary per
  // instance. Lighting and shadows are rendered once, before the first duel.
  const batches=new Map<T.BufferGeometry,T.Mesh<T.BufferGeometry,T.MeshPhongMaterial>[]>();
  map.updateMatrixWorld(true);
  map.traverse(node=>{
    if(!(node instanceof T.Mesh))return;
    if(!batches.has(node.geometry))batches.set(node.geometry,[]);
    batches.get(node.geometry)!.push(node);
  });
  const matte=new T.MeshPhongMaterial({specular:0x0b0a10,shininess:18});
  for(const [shape,batch] of batches){
    const many=new T.InstancedMesh(shape,matte,batch.length);
    many.castShadow=batch[0].castShadow;many.receiveShadow=true;
    batch.forEach((node,i)=>{many.setMatrixAt(i,node.matrixWorld);many.setColorAt(i,node.material.color);});
    scene.add(many);
  }
  scene.remove(map);
  const fog=new T.CanvasTexture(mask);
  fog.flipY=false;fog.generateMipmaps=false;fog.minFilter=T.LinearFilter;
  const extent=court.size+2*margin;
  matte.onBeforeCompile=shader=>{
    shader.uniforms.fogOfWar={value:fog};
    shader.vertexShader='varying vec2 uvSight;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n uvSight=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xz/'+extent+'.0+0.5;');
    // Give visible fighters depth priority over the foreground leaves and
    // stair posts. Only the depth changes. The silhouettes, shadows and
    // gameplay sight checks stay in their original world positions.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z -= projectionMatrix[3][2]*180.0/(gl_Position.w+180.0);');
    shader.fragmentShader='varying vec2 uvSight; uniform sampler2D fogOfWar;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',
      '#include <colorspace_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.068,0.128,0.44),texture2D(fogOfWar,uvSight).a*.325);');
  };
  light(scene,1690);
  scene.background=new T.Color(sky);
  return {scene,fog};
}
