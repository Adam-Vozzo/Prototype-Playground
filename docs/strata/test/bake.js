// Voxel-slab bake: 30 one-pixel-deep mask layers. Generators only write MASKS + tint; facings are derived.
export const D = 30;
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
export function noise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),f=x-xi,g=y-yi,u=f*f*(3-2*f),v=g*g*(3-2*g);const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export const fbm=(x,y,s)=>noise(x,y,s)*.55+noise(x*2.1,y*2.1,s+1)*.3+noise(x*4.3,y*4.3,s+2)*.15;
export class Vox{
  constructor(W,H){this.W=W;this.H=H;this.m=new Uint8Array(W*H*D);this.t=new Uint8Array(W*H*D);this.f=new Uint8Array(W*H*D)}
  set(x,y,z,tint=0){x|=0;y|=0;if(x<0||y<0||z<0||x>=this.W||y>=this.H||z>=D)return;const i=(z*this.H+y)*this.W+x;this.m[i]=1;this.t[i]=tint}
  clr(x,y,z){x|=0;y|=0;if(x<0||y<0||z<0||x>=this.W||y>=this.H||z>=D)return;const i=(z*this.H+y)*this.W+x;this.m[i]=0;this.t[i]=0}
  get(x,y,z){return x<0||y<0||x>=this.W||y>=this.H||z<0||z>=D?0:this.m[(z*this.H+y)*this.W+x]}
  box(x,y,w,h,z0,z1,t=0){for(let z=z0;z<=z1;z++)for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,z,t)}
  hole(x,y,w,h,z0,z1){for(let z=z0;z<=z1;z++)for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.clr(x+i,y+j,z)}
  disc(cx,cy,r,z0,z1,t=0,inner=0){for(let z=z0;z<=z1;z++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=i*i+j*j;if(d<=r*r+.5&&d>=inner*inner)this.set(cx+i,cy+j,z,t)}}
  // round pipe: deeper slices are wider up to the axis, so parallax reveals a curved side
  pipeH(x,y,w,r,z,t=0){for(let k=-r;k<=r;k++){const hh=Math.sqrt(r*r-k*k)|0;this.box(x,y-hh,w,hh*2+1,z+k+r,z+k+r,t)}}
  pipeV(x,y,h,r,z,t=0){for(let k=-r;k<=r;k++){const hh=Math.sqrt(r*r-k*k)|0;this.box(x-hh,y,hh*2+1,h,z+k+r,z+k+r,t)}}
  // MASKS IN, BEVELS OUT: light comes from up-left. 3 = lit edge, 2 = face, 1 = shaded edge
  bevel(){const{W,H,m,f}=this;for(let z=0;z<D;z++)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(z*H+y)*W+x;if(!m[i]){f[i]=0;continue}
    const u=y>0?m[i-W]:1,l=x>0?m[i-1]:1,d=y<H-1?m[i+W]:1,r=x<W-1?m[i+1]:1;const ul=(y>0&&x>0)?m[i-W-1]:1;
    f[i]=!u||(!l&&d)?3:(!d||!r)?1:2;}}
  pack(){const n=this.m.length,o=new Uint8Array(n*2);for(let i=0;i<n;i++){o[i*2]=this.f[i];o[i*2+1]=this.t[i]}return o}
}
