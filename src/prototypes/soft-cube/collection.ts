import * as THREE from 'three';
import { radiance } from './skins/radiance';
import type { SkinDef } from './skins/types';
import { scatter } from './scatter';

type Recipe = [label:string, base:string, accent:string, field:string];
const recipes: Record<string,Recipe[]> = {
  'Earth': [
    ['Malachite','053a33','6bffc2',`
      float r=length(p.xy+vec2(.32,.18))+.2*p.z;
      float vein=r*36.+7.*n+1.8*sin(p.y*6.+t*.4);
      ink=.32+.25*sin(vein)+.17*sin(vein*2.7)+.28*spot(sin(vein*.44),45.);`],
    ['Carrara','83828b','fff7eb',`
      float vein=sin(p.x*2.7+p.z*2.+p.y+4.*n+.5*sin(11.*n));
      ink=.91-.79*spot(vein,130.)-.28*spot(vein+.19,240.)-.12*noise;
      shine+=wave*spot(vein,80.);`],
    ['Rose quartz','ab416e','ffd9de',`
      vec3 q=floor((p+ray*.27)*5.+n);
      ink=.32+.42*grain(q.xy+q.z)+.28*sin(7.*n+p.x*2.);
      shine+=pow(grain(floor(uv*98.)),26.)*1.3;`],
    ['Sandstone','79372c','ffc473',`
      float band=p.y*34.+5.*sin(p.x*2.+p.z)+4.*n;
      ink=.48+.22*sin(band)+.16*sin(band*2.36)+.24*noise;`],
    ['Geode','2c1446','c9a3ff',`
      float r=length(uv+.13*sin(uv.yx*5.))+.15*n;
      ink=.18+smoothstep(.39,.62,r)*(.32+.28*cos(r*38.));
      shine+=spot(r-.54,380.)+pow(grain(floor(uv*19.)),8.)*(1.-smoothstep(.48,.76,r));`],
    ['Burl wood','4c2112','edaa64',`
      float rings=length(vec2(length(p.xz)-.37,p.y*.42))+.15*n;
      ink=.52+.21*sin(rings*54.)+.13*sin(rings*87.)+.19*grain(uv*vec2(6.,95.));`],
  ],
  'Living': [
    ['Coral','9b2445','ffab88',`
      vec2 q=uv*6.+n;
      float pore=length(fract(q)-.5);
      ink=.3+.44*smoothstep(.1,.39,pore)+.24*cos(pore*16.+t+q.x);
      shine+=spot(pore-.27,500.)*.3;`],
    ['Fern','06352d','b1e96b',`
      vec2 q=uv+.14*sin(uv.yx*3.+t*.65);
      float rib=abs(sin(24.*(q.y-.6*abs(q.x))));
      ink=.28+.5*n+.4*spot(rib,26.)+.55*spot(q.x,470.)-.27*abs(q.x);`],
    ['Tiger','231920','ff9339',`
      float s=p.x*16.+p.z*5.+4.*sin(p.y*3.+t*.52)+5.*n;
      ink=smoothstep(-.65,.14,sin(s)+.25*cos(s*2.1))*(.7+.27*noise);`],
    ['Butterfly','241857','48dcff',`
      vec2 q=vec2(abs(uv.x),uv.y);
      float wing=atan(q.y,q.x+.01)*9.+n;
      ink=.5+.34*cos(wing)+.2*sin(28.*length(q)-t*2.);
      ink*=smoothstep(.03,.26,abs(sin(wing)));shine+=rim*1.2;`],
    ['Honeycomb','852e0c','ffe251',`
      vec2 q=uv*5.,s=vec2(1.,1.732);
      vec2 a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5;
      vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
      float d=max(cell.x,dot(cell,vec2(.5,.866)));
      ink=.13+.6*smoothstep(.32,.48,d)+.26*n;
      shine+=spot(d-.44,2300.)*(.5+wave);`],
    ['Bloom','5d214e','ffadce',`
      float a=atan(uv.y,uv.x+.001),r=length(uv);
      float petals=r*17.+2.6*cos(a*6.+r*4.-t);
      ink=.45+.3*cos(petals)+.25*sin(a*6.+t*.8);
      shine+=.8*exp(-r*5.);`],
  ],
  'Light': [
    ['Solar flare','ae2605','ffb731',`
      float fire=grain(uv*5.+vec2(2.*n,-t*1.6));
      ink=fire; shine+=pow(fire,.8)*(.38+power)+spot(fire-.55,390.)*.48;`],
    ['Neon grid','161139','32faff',`
      vec2 grid=abs(fract(uv*5.+vec2(.0,t*.32))-.5);
      float line=min(grid.x,grid.y);
      ink=spot(line,1400.);shine+=ink*(.55+.45*sin(uv.y*6.-t*3.));`],
    ['Pulse','220b39','ff448b',`
      float osc=uv.y-.44*sin(uv.x*8.-t*4.)*cos(uv.x*3.+t);
      ink=spot(osc,38.);shine+=2.*spot(osc,800.)+spot(abs(osc)-.28,1000.)*.4;`],
    ['Fireflies','062826','deff67',`
      vec2 q=uv*5.+.24*sin(t+uv.yx*3.);
      float seed=grain(floor(q)+.3);
      float d=length(fract(q)-.5-.26*vec2(cos(seed*21.),sin(seed*43.)));
      ink=.16*n;shine+=3.*spot(d,360.)*pow(.5+.5*cos(t*3.+seed*39.),2.);`],
    ['Spectrum','211548','faffff',`
      float hue=dot(p,vec3(2.,3.,1.))+t+2.*n;
      base=.38+.36*cos(hue+vec3(.0,2.094,4.188));
      ink=.17*spot(sin(hue*5.),46.);shine+=rim*.5;`],
    ['Black hole','09081c','ffca80',`
      vec2 q=vec2(dot(p,U),dot(p,W));
      float r=length(q);
      float disc=length(q*vec2(.78,2.8))-.7;
      ink=0.;shine+=smoothstep(.4,.5,r)*(2.*spot(r-.5,450.)+.85*spot(disc,28.)*(.45+n));
      base*=smoothstep(.39,.5,r);`],
  ],
  'Studio': [
    ['Terrazzo','f1dfc6','204959',`
      vec2 q=uv*8.+.28*sin(uv.yx*16.);float seed=grain(floor(q)+.13);
      vec2 a=turn(seed*15.)*(fract(q)-.5);
      ink=1.-smoothstep(.16,.19,max(abs(a.x)*(.34+seed),abs(a.y+.36*a.x)));
      if(seed>.56)accent=vec3(.75,.16,.08);if(seed<.23)accent=vec3(.95,.58,.06);`],
    ['Porcelain','e3ecfa','13439e',`
      float line=sin(p.y*17.+3.*sin(uv.x*6.+t*.28)+2.*sin(p.z*6.));
      ink=spot(line,16.)+.45*spot(line-.55,45.);
      shine+=rim*.29;`],
    ['Houndstooth','252330','f3e8cd',`
      vec2 q=turn(.64)*uv*8.;
      vec2 f=fract(q);
      ink=mod(floor(q.x)+floor(q.y)+step(.5,f.x)*step(f.y,f.x)+step(.5,f.y)*step(f.x,f.y),2.);`],
    ['Carbon','11151e','606a76',`
      vec2 q=turn(.74)*uv*19.;
      float alt=mod(floor(q.x)+floor(q.y),2.);
      float strand=mix(q.x,q.y,alt);
      ink=(.4+.13*sin(38.*strand)+.23*alt)*sin(3.14159*fract(strand));`],
    ['Confetti','45115f','ffd650',`
      vec2 q=uv*11.+vec2(.0,t*.57);float seed=grain(floor(q));
      vec2 f=turn(seed*32.+t)*(fract(q)-.5);
      ink=1.-smoothstep(.18,.21,max(abs(f.x)*1.8,abs(f.y)*.6));
      accent=.55+.45*cos(seed*31.+vec3(.0,2.,4.));`],
    ['Mosaic','13355a','51dbcf',`
      vec2 q=uv*7.+.12*sin(uv.yx*9.);
      vec2 f=abs(fract(q)-.5);
      ink=grain(floor(q)+.2);
      shine+=.72*smoothstep(.43,.49,max(f.x,f.y));`],
  ],
  'Dreams': [
    ['Ink','100e2d','8d76f6',`
      float dye=grain(uv*2.6+4.*n+sin(uv.yx*4.+t));
      ink=smoothstep(.22,.73,dye);shine+=.65*spot(dye-.42,1500.);`],
    ['Bubblegum','d43176','ffbcdf',`
      float puff=grain(uv*4.+sin(t+uv.yx));
      ink=.22+.62*puff;shine+=.38*spot(puff-.64,120.);`],
    ['Mint swirl','0e746c','deffed',`
      float swirl=atan(uv.y,uv.x+.001)*5.+length(uv)*10.-t*2.;
      ink=smoothstep(-.36,.36,sin(swirl+2.*n));`],
    ['Cloud','397bb0','ffffff',`
      float mist=grain(uv*3.+n+vec2(t*.45,.0));
      ink=smoothstep(.22,.69,mist+.19*n);shine+=.22*ink;`],
    ['Oil slick','210e37','f9cffc',`
      float film=9.*n+5.*dot(N,V)+sin(uv.x*7.+t)+t*.72;
      base=.25+.24*cos(film+vec3(0.,2.,4.)); ink=.28*spot(sin(film*2.),48.);`],
    ['Echo','0f2244','9dfffc',`
      float radius=length(uv+vec2(.3*sin(t),.23*cos(t)));
      ink=.23+.22*sin(radius*26.-t*5.);
      shine+=spot(sin(radius*13.-t*2.5),65.)*(.3+.7*n);`],
  ],
};

export const collection: SkinDef[] = Object.entries(recipes).flatMap(([category,items],family)=>
  items.map(([label,dark,light,pattern],index)=>{
    const base=new THREE.Color('#'+dark), accent=new THREE.Color('#'+light);
    const rgb=(c:THREE.Color)=>'vec3('+c.toArray().map(x=>x.toFixed(5)).join(',')+')';
    const id=label.toLowerCase().replaceAll(' ','-');
    return {
      id,label,category,environment:5+family,order:200+family*10+index,swatch:id==='spectrum'||id==='oil-slick'
        ? 'linear-gradient(135deg,#ee6591,#9369db,#38ccc2,#ffbf56)'
        : `linear-gradient(135deg,#${light},#${base.clone().lerp(accent,.28).getHexString()} 44%,#${dark})`,
      create(ctx){
        const skin=radiance(ctx,{
          tint:accent.getHex(),emission:accent.toArray().map(v=>v*(family===2 ? .24 : .034)) as [number,number,number],
          feel:[
            {mass:1.36,restitution:.33,squash:.36,stretch:.018},
            {mass:.74,restitution:.61,sink:.18,jellyFreq:12},
            {mass:.63,restitution:.84,stretch:.08},
            {mass:1.12,restitution:.51,squash:.63},
            {mass:.89,restitution:.32,sink:.32,jellyFreq:9,stretch:.095},
          ][family],
          surface:[
            'displacement=.009*sin(dot(vPos,vec3(15.,23.,18.)))*power-.035*ripple;',
            'displacement=.017*sin(vPos.y*6.+t*2.)*cos(vPos.z*4.+t)+.063*ripple;',
            'displacement=.076*ripple+.009*sin(d*8.-t*4.);',
            'displacement=.046*ripple;',
            'displacement=.03*cos(t*2.+vPos.x*4.)*sin(vPos.z*4.+t)+.088*ripple;',
          ][family],
          field:`
            vec3 base=${rgb(base)},accent=${rgb(accent)};
            vec2 uv=vec2(p.x+.54*p.z,p.y-.43*p.z);
            uv+=wave*.13*sin(uv.yx*6.+age*13.);
            float noise=grain(uv*185.);
            float n=grain(uv*2.7+${family===0||family===3?'0.':'t*.19'}+.68*sin(uv.yx*3.));
            float ink=0.,shine=0.;
            ${pattern}
            float diffuse=.55+.41*dot(N,normalize(vec3(-.48,1.,.56)));
            col=mix(base,accent,clamp(ink,0.,1.))*diffuse;
            col+=accent*(shine+wave*1.4);
            col+=vec3(1.,.94,.88)*pow(max(0.,dot(N,normalize(V+vec3(-.3,1.,.4)))),58.)*.65;
          `,
        });
        return scatter(ctx,skin,family,index,accent,base);
      },
    };
  })
);
