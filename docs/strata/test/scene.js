import {Vox,D,rng,noise,fbm} from './bake.js';
// v2: composition first (few big masses, echoed in depth), then damage, drips, growth, hanging things
export function makeScene(W,H,seed){
  const T0=performance.now(),R=rng(seed),v=new Vox(W,H);const ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)];
  const portrait=H>W, floorY=Math.floor(H*(.78+R()*.05));
  // skin: draw a slab with an inset face, seams and shallow relief. Face detail is quiet: relief of 1-2 slices only
  const slab=(x,y,w,h,z0,z1,o={})=>{v.box(x,y,w,h,z0,z1);
    const s=o.s||ri(14,22);for(let j=s;j<h-4;j+=s)v.hole(x+3,y+j,w-6,1,z0,z0+1);for(let j=0;j*s<h;j++)for(let i=(j&1?s:s*1.7)|0;i<w-4;i+=s*2)v.hole(x+i,y+j*s,1,Math.min(s,h-j*s),z0,z0+1)};
  // hanging vessel: the motif. ribs, collar, portholes, taper
  const vessel=(cx,top,r,h,z)=>{const dep=Math.min(8,29-z);for(let k=0;k<=dep;k++){const rr=r-Math.abs(k-dep/2)*.5|0;v.box(cx-rr,top,rr*2+1,h,z+k,z+k);for(let j=0;j<r*.7;j++){const q=rr*(1-j/(r*.75))|0;v.box(cx-q,top+h+j,q*2+1,1,z+k,z+k)}}
    for(let y=top;y<top+h;y+=Math.max(9,h/5|0))v.box(cx-r-2,y,r*2+5,4,Math.max(0,z-1),z+dep);
    const pr=Math.max(3,r/5|0);for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){const px=cx+i*pr*2.9|0,py=top+14+j*(pr*2.9)|0;if(py+pr>top+h-6)continue;v.disc(px,py,pr,z,z+3,0,0);for(let zz=z;zz<z+4;zz++)for(let b=-pr;b<=pr;b++)for(let a=-pr;a<=pr;a++)if(a*a+b*b<(pr-1)*(pr-1))v.clr(px+a,py+b,zz)}
    v.box(cx-r*.5|0,0,3,top,z+3,z+5);v.box(cx+r*.5|0,0,3,top,z+3,z+5)};
  const truss=(x0,y,w,h,z)=>{v.box(x0,y,w,3,z,z+5);v.box(x0,y+h,w,3,z,z+5);for(const q of[z,z+5])for(let i=0;i<w;i++){const t=i%(2*h),o=t<h?t:2*h-t;v.box(x0+i,y+o,2,2,q,q)}};
  const mast=(x,z,r)=>{v.pipeV(x,0,H,r,z);for(let y=ri(10,40);y<H;y+=ri(36,70))v.box(x-r-2,y,r*2+5,6,z,Math.min(29,z+r*2))};
  // --- far plane 20-29: pale columns, trusses, echoes
  for(let k=0;k<(portrait?3:5);k++)mast(ri(10,W-10),ri(22,24),ri(2,3));for(let k=0;k<2;k++)truss(ri(-20,W*.4|0),ri(H*.15|0,H*.7|0),ri(W*.4|0,W),ri(12,18),23);
  {const w=ri(46,80),x=ri(0,W-w),y=ri(H*.45|0,H*.6|0);slab(x,y,w,H-y,21,29);slab(x+ri(20,60),y+30,w,H,22,29)}
  // --- the dominant structure on the play plane, off-centre and cut by the top edge; echoes behind it
  const cx=(W*(R()<.5?.36:.62)+ri(-12,12))|0,r=portrait?ri(34,42):ri(42,52),h=ri(H*.34|0,H*.44|0),top=ri(8,30);
  const dir=cx>W/2?-1:1;vessel(cx+dir*r*2.5|0,top+ri(6,26),r*.72|0,h*.72|0,12);vessel(cx+dir*r*4.1|0,top+ri(10,40),r*.5|0,h*.5|0,21);if(!portrait)vessel(cx-dir*r*2.1|0,top+ri(-10,20),r*.5|0,h*.55|0,20);
  truss(-10,top-2,W+20,16,14);vessel(cx,top,r,h,3);v.box(0,top-10,W,9,4,9);
  // --- frame masses: one side full height, floor heavy, both ragged in big steps
  const side=dir>0?0:1;let y=0;while(y<H){const sh=ri(24,60),sw=ri(40,72)+(y>H*.55?ri(10,40):0);const x=side?W-sw:0;slab(x,y,sw,sh,ri(1,3),9);y+=sh}
  {let x=0;while(x<W){const w=ri(34,90),t=floorY+ri(-10,16);slab(x,t,w,H-t,ri(1,3),9);slab(x+ri(-12,12),t-ri(4,22),w,H-t+22,11,19);x+=w}}
  // play-plane ledges bracketed off the side wall, then thin climbing poles
  for(let k=0;k<(portrait?3:2);k++){const y=ri(H*.36|0,floorY-34),w=ri(50,90),x=side?W-60-w:60-0;truss(side?x:x-6,y,w,9,4)}
  // --- erosion: nibble from air inwards, gradient across the scene
  const g=dir;const wear=(x,y)=>fbm(x*.03,y*.03,seed+20)*(.55+.75*(g>0?x/W:1-x/W));
  for(let pass=0;pass<3;pass++)for(let z=0;z<D;z++)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=(z*H+y)*W+x;if(v.m[i]!==1)continue;if(v.m[i-1]&&v.m[i+1]&&v.m[i-W]&&v.m[i+W])continue;const n=wear(x,y);if(n>.44&&noise(x*.42,y*.42,seed+31+(z/4|0))>.60+(.5-n)*.5)v.m[i]=0}
  // thin members go in after erosion, or wear chews them into dashes
  for(let k=0;k<6;k++){const x=ri(30,W-30),y0=ri(H*.2|0,H*.5|0);v.box(x,y0,2,H-y0,5,5)}
  for(let k=0;k<3;k++){const y=ri(H*.3|0,floorY-20),x=ri(20,W-120);v.box(x,y,ri(60,150),2,15,15)}
  // --- drips: bottom edges smear down; tops get a fine burr. This is what melts blocks together
  for(let k=0;k<W*46;k++){const x=ri(1,W-3),z=ri(0,D-1),y=ri(2,H-30);if(!v.get(x,y,z)||v.get(x,y+1,z))continue;const n=wear(x,y);const len=1+R()*R()*(4+15*n);for(let j=1;j<len;j++)v.set(x,y+j,z)}
  for(let k=0;k<W*60;k++){const x=ri(1,W-3),z=ri(0,D-1),y=ri(3,H-2);if(!v.get(x,y,z)||v.get(x,y-1,z))continue;const h=1+R()*R()*R()*11;let px=x;const b=(R()-.5)*.6;for(let j=1;j<h;j++){px+=b;v.set(px,y-j,z,0)}}
  // --- roots under overhangs: wandering strands, near-black, clustered
  for(let k=0;k<2600;k++){const x=ri(4,W-4),z=ri(0,26),y=ri(4,H*.8|0);if(!v.get(x,y,z)||v.get(x,y+1,z)||v.get(x,y+10,z))continue;if(fbm(x*.04,y*.03,seed+77)<.47)continue;let px=x,b=0;const len=10+R()*R()*85;for(let j=0;j<len;j++){b+=(R()-.5)*.5;b*=.86;px+=b;v.set(px,y+j,z);if(j<len*.5)v.set(px+1,y+j,z)}}
  // --- accent growth: small, clustered, only from floors
  for(let c=0;c<4;c++){const cx=ri(20,W-20),z=pick([0,2,4,12]);for(let q=0;q<9;q++){const x=cx+ri(-18,18);let y=ri(H*.4|0,H*.6|0),n=0;while(y<H-2&&!(v.get(x,y,z+2>9&&z<10?9:z+2)&&!v.get(x,y-1,z+2)))if(++y>=H-2)break;if(y>=H-3)continue;let px=x,py=y,an=-1.57+(R()-.5)*.8,cu=(R()-.5)*.09,s=ri(10,30);for(let j=0;j<s;j++){px+=Math.cos(an);py+=Math.sin(an);an+=cu;v.set(px,py,z,4+Math.min(11,j/s*12|0));if(j>s*.6&&j%3==0){v.set(px+1,py,z,14);v.set(px-1,py,z,14)}}}}
  // --- cables: both ends found on real surfaces, or off frame
  const anchor=()=>{for(let t=0;t<200;t++){const x=ri(4,W-4),y=ri(4,H*.55|0),z=ri(1,24);if(v.get(x,y,z)&&!v.get(x,y+1,z))return{x,y,z}}};
  for(let k=0;k<13;k++){const a=anchor(),b=anchor();if(!a||!b||Math.abs(a.x-b.x)<50)continue;const n=Math.abs(b.x-a.x),s=Math.sign(b.x-a.x),sag=n*(.12+R()*.32);for(let i=0;i<=n;i++){const t=i/n,yy=a.y+(b.y-a.y)*t+sag*4*t*(1-t),zz=Math.round(a.z+(b.z-a.z)*t);const nt=(i+1)/n,y2=a.y+(b.y-a.y)*nt+sag*4*nt*(1-nt);for(let q=Math.min(yy,y2)|0;q<=Math.max(yy,y2);q++)v.set(a.x+s*i,q,zz);if(R()<.06)v.set(a.x+s*i,yy+2,zz)}}
  v.bevel();
  const ropes=[];for(let k=0;k<900&&ropes.length<22;k++){const x=ri(5,W-5),y=ri(5,H*.6|0),z=ri(0,16);if(v.get(x,y,z)&&!v.get(x,y+1,z)&&!v.get(x,y+24,z))ropes.push({x,y,z,len:ri(20,90),ph:R()*6.28,leaf:R()<.35})}
  return{v,ropes,ms:performance.now()-T0};
}
