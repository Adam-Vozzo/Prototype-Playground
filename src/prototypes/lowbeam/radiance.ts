import * as T from 'three';
import { randomStream } from './route.ts';

function reflectionMap(roof=false){
 const w=512,h=256,pixels=new Float32Array(w*h*4), rand=randomStream(5867);
 // A modest procedural radiance probe. Cool sky, dark city mass, alternating
 // strips of hot glass and road lamps. A rolling pair of real lights adds
 // changes with position without tracing the whole city every frame.
 for(let i=0;i<w;i++){
   const skyHeight=.06+Math.sin(i*.15)*.028+.024*Math.cos(i*.48);
   const k=Math.cos(i/w*Math.PI*2);
   for(let j=0;j<h;j++){
     const o=(j*w+i)*4,y=j/h-.5, a=Math.abs(k);
     let v=.016, r=.73,b=1.27;
     if(y>skyHeight)v=.12-.163*y;
     if(y<0)v=.055*(1+y*1.8);
     if(y>-.023&&y<skyHeight&&i%4<3&&j%3&&rand()>.6){v=rand()*.68;r=1.4;b=.73;}
     if(a>.31 && a<.98&&Math.abs(y-.22+.09*a)<.007){v=6;r=1.16;b=.78;}
     if(y>.07 && y<.105&&i%64<2){v=4;r=1.65;b=.37;}
     if(Math.abs(y-.009)<.004 && i%93>63){v=.96;r=.63;b=1.44;}
     if(Math.abs(y-.133)<.008 && (i%128)<12) v=2.4;
     if(Math.abs(y+.027)<.003 && i%23<16)v=.27;
     if(roof){
       // Intersect an equirectangular ray with the lining. In a covered
       // section, reflection directions see a dark roof, the bands on the
       // wall and the long cable trays instead of a strip of open sky.
       const cosY=Math.cos(y*Math.PI),rayY=Math.sin(y*Math.PI);
       const dx=Math.max(.001,Math.abs(k)*cosY);
       const wall=6.9/dx,ceil=5.4/Math.max(.001,rayY);
       const floor=1.1/Math.max(.001,-rayY),m=Math.min(wall,ceil,floor);
       const ey=1.1+rayY*m,ex=m*dx;
       v=m===floor?.021:m===wall?.065:.029;r=.82;b=1.04;
       if(m===wall&&ey<2&&ey>1.36){v=.089;r=1.9;b=.44;}
       if(m===wall&&Math.abs(ey-4.84)<.16)v=.015;
       if(m===ceil&&Math.abs(ex-4.61)<.32){v=.63;r=.78;b=1.09;}
       if(m===ceil&&Math.abs(ex-4.6)<.139){v=2.57;r=.79;b=1.17;}
       v*=Math.min(1,64/m);
     }
     pixels[o]=v*r;pixels[o+1]=v;pixels[o+2]=v*b;pixels[o+3]=1;
   }
 }
 const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);
 tex.mapping=T.EquirectangularReflectionMapping;
 tex.needsUpdate=true;
 return tex;
}


// This is also the fallback for browsers without the optional local textures.
export function prefilter(renderer:T.WebGLRenderer){
 const pmrem=new T.PMREMGenerator(renderer);
 const outside=reflectionMap(),covered=reflectionMap(true);
 try{
   const env=pmrem.fromEquirectangular(outside);
   const inside=pmrem.fromEquirectangular(covered);
   return {env,inside};
 }finally{covered.dispose();outside.dispose();pmrem.dispose();}
}

export function bake(){
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false});
 const gl=renderer.getContext();
 const {env,inside}=prefilter(renderer);
 const capture=(target:T.WebGLCubeRenderTarget)=>{
   const size=target.width,width=size*6;
   const packed=new Uint8Array(width*size*4*3);
   const small=new Uint8Array(width*size*2*3);
   for(let face=0;face<6;face++){
     // Image-backed Three cube maps have the x direction reversed. Exchange
     // the x faces and the u coordinate on every face during readback.
     const source=face<2?1-face:face;
     let y0=0;
     for(let level=0;level<target.texture.mipmaps!.length;level++){
       const n=size>>level;
       renderer.setRenderTarget(target,source,level);
       const pixels=new Float32Array(n*n*4);
       gl.readPixels(0,0,n,n,gl.RGBA,gl.FLOAT,pixels);
       const e=gl.getError();
       if(e)throw Error('Probe read failed '+e);
       for(let y=0;y<n;y++)for(let x=0;x<n;x++){
         const i=(y*n+n-x-1)*4;
         const j=((y0+y)*width+face*size+x)*3;
         for(let c=0;c<3;c++){
           const value=pixels[i+c];
           if(!Number.isFinite(value)||value<0)throw Error('Invalid light');
           const h=T.DataUtils.toHalfFloat(value);
           packed[j+c]=h>>8;
           packed[j+c+width*size*6]=h&255;
           small[j+c]=Math.round(255*(Math.min(32,value)/32)**.2);
         }
       }
       y0+=n;
     }
   }
   const encode=(u:Uint8Array)=>{
     let s='';
     for(let i=0;i<u.length;i+=0x4000)s+=String.fromCharCode(...u.subarray(i,i+0x4000));
     return btoa(s);
   };
   return {size,levels:target.texture.mipmaps!.length,packed:encode(packed),small:encode(small)};
 };
 try{return {outside:capture(env),tunnel:capture(inside)};}
 finally{renderer.setRenderTarget(null);env.dispose();inside.dispose();renderer.dispose();}
}
