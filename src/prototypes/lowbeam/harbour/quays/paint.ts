import * as T from 'three'
import { output, random, type Environment } from '../surfaces'
import type { Skin } from '../geometry'
import { arc } from '../water'
import { timetable, type workLights } from './line'

// One mip chain for the painted loading yard, steel shutters and rolling stock.
// The loading apron has four texels across and three deep per metre. Draw
// the contact patches in yard coordinates so they stay put as the car turns.
const size = 1024
export const apron = { x: 20, z: -1036, w: 256, d: 96 }
export const bays = [[98.1,-1034.78], [122.3,-1034.78], [144.2,-1036.03], [169.6,-1036.03]]
export const floods = [[85,-1015], [131.6,-1020], [162,-1001], [232,-1014]]
export const stacks = [[88,-995,1,2],[101,-995,0,1],[114,-995,3,1],[88,-992,2,2],
  [101,-992,3,1],[114,-992,2,1],[137,-986,0,2],[150,-986,1,1],[137,-983,2,1],
  [96,-971,3,2],[109,-971,1,2],[122,-971,2,1],[109,-968,0,2],[122,-968,1,1]]
export const lane = -1007.7

const panel = (x: number, y: number, w: number, h: number, style = 0, gain = 1): Skin =>
  ({ u: x/size, v: 1-(y+h)/size, cols: w/size, rows: h/size, style, gain })

export const floor = (l:number,r:number,n:number,f:number) =>
  panel((l-apron.x)*4,(n-apron.z)*3,(r-l)*4,(f-n)*3,1)
export const access = (a:number,b:number,n:number,f:number) => panel(a*5,296+n*1.88,(b-a)*5,(f-n)*1.88)
export const shutter = (id: number) => panel(8+id*192,400,176,136)
export const bayNumber = (id: number) => panel(784+(id%2)*120,400+68*Math.floor(id/2),112,64)
export const freight = panel(8,548,416,128)
export const container = panel(440,548,576,128)
export const cab = panel(8,854,188,156,3)
export const cabFitting = panel(0,0,0,0,3,0)
export const gangway = panel(0,0,0,0,4,0)
export const office = panel(216,854,532,126)
export const saloon = panel(216,864,532,88)
export const upperDeck = panel(696,864,-440,88)
export const mill = panel(762,854,254,104)

// Each passenger pane has four texels of frame either side. The doors and
// end posts keep their own UVs. Only the eight identical-width strips move.
const panes = [18,98,350,430,516,596,848,928]
// From the leading car back. 0 is empty, 3 is a pair, 5 stands by a door.
const seating = [
  [0,1,0,3,0,0,2,0],
  [4,0,6,0,1,0,0,7],
  [0,5,2,0,0,4,3,0],
  [0,0,0,7,0,0,1,0],
  [2,6,0,0,3,0,0,4],
  [7,0,1,4,0,5,0,0],
  [0,3,0,0,6,2,0,1],
  [0,0,4,0,0,0,7,0],
]
const offsets = seating.flatMap(row=>row.map((pane,i)=>panes[pane]-panes[i]))

export function carriage() {
  const strips: {from:number,to:number,skin:Skin}[] = []
  let left=8
  function strip(right:number, seat=-1) {
    if(right>left)strips.push({
      from:(left-512)/1008, to:(right-512)/1008,
      skin:panel(left,692,right-left,148,2,seat),
    })
    left=right
  }
  for(const [i,x] of panes.entries()){
    strip(x)
    strip(x+80,i)
  }
  strip(1016)
  return strips
}

function paint(ctx: CanvasRenderingContext2D, poles: ReturnType<typeof workLights>) {
  const rand = random(70889)
  const fill = (x:number, y:number, w:number, h:number, colour:string | CanvasGradient) => {
    ctx.fillStyle=colour
    ctx.fillRect(x,y,w,h)
  }
  function falloff(x:number,y:number,w:number,h:number,colour:string) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(w,h)
    const pool=ctx.createRadialGradient(0,0,0,0,0,1)
    pool.addColorStop(0,colour)
    pool.addColorStop(.38,colour+'88')
    pool.addColorStop(1,colour+'00')
    fill(-1,-1,2,2,pool)
    ctx.restore()
  }
  function label(text:string,x:number,y:number,px:number,colour:string) {
    ctx.fillStyle=colour
    ctx.font='bold '+px+'px Arial, sans-serif'
    ctx.fillText(text,x,y)
  }

  fill(0,0,size,size,'#14191e')
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,1024,288)
  ctx.clip()
  ctx.scale(4,3)
  ctx.translate(-apron.x,-apron.z)
  fill(apron.x,apron.z,256,96,'#18202b')
  fill(71,-1036,110,24,'#333943')
  fill(71,-1002,108,44,'#232c33')
  fill(20,lane-4.4,256,8.8,'#181e25')
  for (let i=0; i<8; i++) fill(72+14*i,-1036,.2,33,'#131920')
  for (const x of [81,131.5,175]) {
    for(let i=0; i<16; i++) fill(x,-1035+i*1.25,2.15,.36,'#a7844c')
  }
  for (const s of [-1,1]) {
    fill(20,lane+s*3.88,256,.26,'#9d926e')
    fill(20,lane+s*2.92,256,.84,'#0d10174d')
    fill(20,lane+s*1.16,256,.84,'#0d10174d')
  }
  for (let x=20; x<276; x+=6.5) fill(x,lane,3.6,.21,'#b2af9f')
  for (const [i,[x,z]] of bays.entries()) {
    for (const dir of [-1,1]) {
      fill(x+dir*2.52,z+2,.19,15.4,'#d3af73')
      fill(x+dir*1.31,z+2,.59,10,'#11141c85')
    }
    fill(x-2.4,z+17.4,5,.25,'#a8926e')
    fill(x-8.7,z,17.4,3.3,'#14161f')
    falloff(x,z+3.2,9,12,'#bb7640')
    falloff(x+.2,z+4.1,2.8,10,i===2?'#9fbcb0':'#cb9255')
    if (i===1||i===3) falloff(x,z+7,4.5,10,'#090e14')
  }
  for (const [i,[x,z]] of floods.entries()) {
    falloff(x+2,z+3,23,22,i%2?'#627e88':'#875639')
    falloff(x+2,z+6,1.45,12,i%2?'#809696':'#b46834')
  }
  for (const x of [80,132]) {
    falloff(x+2,-965,16,18,'#896039')
    fill(x,-978,.33,25,'#786141')
    fill(x+1,-978,.17,25,'#a9926f')
  }
  for(const [x,z] of stacks){
    fill(x-6.21,z-1.25,12.4,3.2,'#080b11')
    fill(x-6.64,z-.76,13.41,3.34,'#0c0e13a6')
  }
  for(let x=90; x<=162; x+=4){
    fill(x,-983,.18,6,'#77736a')
    fill(x,-964,.24,9,'#877b61')
  }
  for(const z of [-979,-953]) fill(76,z,89,.27,'#a48559')
  for(const [x,z] of [bays[1],bays[3]]) falloff(x,z+10.1,3.1,8.6,'#0a0c13')
  for (let i=0; i<2200; i++) {
    fill(20+rand()*256,-1036+rand()*96,.14+rand()*2,.24+rand(),rand()>.5?'#ada59a12':'#080a1833')
  }
  ctx.restore()

  // The two waterfront aprons share 200 m of road markings. Draw across
  // the long axis at higher resolution so the fine kerbs hold up at speed.
  ctx.save()
  ctx.translate(0,296)
  ctx.beginPath()
  ctx.rect(0,0,1000,94)
  ctx.clip()
  ctx.scale(5,94/50)
  fill(0,0,200,50,'#262d33')
  fill(0,7,200,12,'#151b24')
  for(const v of [8.64,11.57,14.12,17.08])fill(0,v,200,.81,'#080d163e')
  fill(0,19.61,200,3.8,'#3d4143')
  for(let u=0;u<200;u+=6){
    fill(u,12.84,3.77,.34,'#aba89d')
    fill(u,24.22,.29,17.41,'#827a65')
    fill(u,41.35,6.1,.28,'#b9a77b')
    fill(u,21,.93,.71,'#181d25')
  }
  for(const v of [7.45,18.48])fill(0,v,200,.33,'#bab495')
  for(const u of [45,146]){
    for(let i=0;i<7;i++)fill(u,8+1.52*i,4.8,.56,'#c4b8a3')
    fill(u-2.4,7.6,.47,5.29,'#9a958b')
    fill(u+6.6,13.1,.47,5.29,'#9a958b')
    falloff(u+2,15,14.4,13,'#94532b')
    falloff(u+6,16,8,.97,'#c17b35')
  }
  for(let u=23;u<200;u+=27){
    falloff(u,47,18,25,'#556f83')
    falloff(u,45,8,.74,'#7797a3')
  }
  for(let i=0;i<1000;i++) fill(rand()*200,rand()*50,.2+rand()*2,.32+rand()*.6,
    rand()>.5?'#9a96901c':'#070b1657')
  ctx.restore()

  for(let i=0;i<4;i++){
    const x=8+i*192
    ctx.save()
    ctx.beginPath()
    ctx.rect(x,400,176,136)
    ctx.clip()
    const colour=i===2?'#83a19e':i===0?'#96552b':'#644632'
    fill(x,400,176,136,colour)
    for(let j=0; j<134; j+=7) fill(x,400+j,176,2,'#10151b9c')
    falloff(x+88,403,105,146,i===2?'#d0ebd8':'#eba459')
    fill(x,400,176,8,'#080d15')
    fill(x,518,176,18,'#101923')
    for (let j=14; j<172; j+=38) fill(x+j,454,28,13,'#242829')
    ctx.restore()
    const tx=784+(i%2)*120,ty=400+Math.floor(i/2)*68
    fill(tx,ty,112,64,i<2?'#874921':'#1b5d64')
    label('0'+(i+5),tx+16,ty+54,62,'#f2d59e')
  }

  fill(8,548,416,128,'#a6b4b8')
  fill(8,631,416,18,'#124a54')
  fill(8,653,416,6,'#c17c3b')
  label('港 南 製 鉄',39,611,46,'#233a48')
  for(let x=8; x<420; x+=12)fill(x,548,3,128,'#090f1628')
  fill(440,548,576,128,'#cacaca')
  for(let x=448; x<1008; x+=17) {
    fill(x,554,9,116,'#8c9090')
    fill(x,554,3,116,'#6a696c')
  }
  fill(455,560,32,18,'#ffcf68')
  label('81',908,648,52,'#ebebdc')

  // Alternating deep windows and sliding leaf pairs. Sparse commuters,
  // suspended straps and the far window line sit under the fluorescent strip.
  fill(8,692,1008,148,'#5f6b6e')
  fill(8,700,1008,72,'#15232d')
  fill(8,774,1008,20,'#10565c')
  fill(8,798,1008,7,'#d79241')
  for(let i=0; i<6; i++){
    const x=20+i*166, door=i===1||i===4
    if(door){
      fill(x-2,695,159,144,'#14212a')
      fill(x,698,155,139,'#586a6f')
      fill(x+76,698,4,136,'#17252a')
      fill(x,821,155,9,'#23333c')
    }
    for(let j=0; j<2; j++){
      const u=x+80*j+(door?14:2), w=door?47:72
      const glow=ctx.createLinearGradient(0,708,0,765)
      glow.addColorStop(0,'#fbf3cb')
      glow.addColorStop(.18,'#cae8d6')
      glow.addColorStop(.76,'#82a8a4')
      glow.addColorStop(1,'#415758')
      fill(u,708,w,56,glow)
      fill(u+3,723,w-6,3,'#597374')
      fill(u+2,754,w-4,8,'#395258')
      fill(u+8,711,3,19,'#638480')
    }
  }
  // The neck follows the lean, the shoulders stay over the seat. Keep
  // every coat below the light strip and cut it off at the near sill.
  function rider(pane:number, seat:number, y:number, lean:number, width:number,
      coat:string, outline:'short'|'bob'|'cap'|'bun'='short') {
    const x=panes[pane]+seat, head=x+lean
    ctx.fillStyle=coat
    ctx.beginPath()
    ctx.moveTo(x-width,764)
    ctx.quadraticCurveTo(x-width+1,y+11,head-4,y+9)
    ctx.lineTo(head-3,y+4)
    ctx.lineTo(head+3,y+4)
    ctx.lineTo(head+4,y+9)
    ctx.quadraticCurveTo(x+width,y+11,x+width,764)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(head,y,4+width*.15,5+width*.21,lean*.07,0,Math.PI*2)
    ctx.fill()
    if(outline==='bob'){
      ctx.beginPath()
      ctx.moveTo(head-6,y-2)
      ctx.lineTo(head-8,y+9)
      ctx.quadraticCurveTo(head,y+12,head+7,y+8)
      ctx.lineTo(head+6,y-2)
      ctx.fill()
    }else if(outline==='cap'){
      fill(head-10,y-4,16,3,coat)
    }else if(outline==='bun'){
      ctx.beginPath()
      ctx.arc(head+5,y-6,3.7,0,Math.PI*2)
      ctx.fill()
    }
  }
  rider(1,25,747,2,14,'#263e44','bob')
  rider(2,51,752,-6,15,'#24353c','cap')
  rider(3,24,744,4,13,'#21363b')
  rider(3,54,749,-3,12,'#375155','bun')
  rider(4,38,750,6,13,'#304a4f')
  rider(5,55,731,-3,15,'#20353d','bun')
  rider(6,29,753,-2,11,'#435c5d')
  rider(7,48,743,0,16,'#27383f')
  fill(8,854,188,156,'#344750')
  fill(13,861,178,93,'#0e1722')
  fill(26,866,152,16,'#371c0c')
  label('港  南    07',56,879,14,'#ffba65')
  fill(16,888,172,6,'#536672')
  fill(99,881,6,78,'#2c4146')
  fill(8,965,188,12,'#237477')
  fill(8,980,188,6,'#ebae54')
  fill(216,854,532,126,'#52565a')
  fill(216,864,532,88,'#181d22')
  for(let i=0;i<13;i++){
    const x=222+i*40
    if(i===4||i===10)continue
    const hue=i<5?'#769b9d':i<10?'#b18855':'#424949'
    fill(x,871,36,70,hue)
    fill(x,873,36,9,'#edf4da82')
    fill(x,895,36,4,'#344046')
    fill(x,927,32,14,'#181d22bd')
    if(i%3===0)fill(x+7,909,24,28,'#303a3c')
  }
  fill(762,854,254,104,'#222a31')
  fill(766,865,10,76,'#c2823f')
  label('港南製鉄',793,915,48,'#ffcd8d')
  label('M I N A T O    S T E E L',797,941,17,'#9eb8ba')
  // The railway never doubles back in X. Store a thin strip of illumination
  // in the atlas, with a peak under each real mast, in world coordinates.
  fill(216,986,807,38,'#000000')
  for(const {x,colour} of poles) falloff(x-84,1004,15,16,colour===arc?'#c2deff':'#ffac6c')
}

function atlas(poles: ReturnType<typeof workLights>) {
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const context=canvas.getContext('2d')
  if(context)paint(context,poles)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export function finish(env: Environment, poles: ReturnType<typeof workLights>) {
  const map=atlas(poles)
  const {phase,speed,spacing,pitch,coaches}=timetable
  const trucks={value:new T.Vector2()}
  const material=new T.ShaderMaterial({
    uniforms:{...env, yard:{value:map},trucks},
    vertexShader:`
      attribute vec4 surface;
      attribute vec3 tint;
      varying vec4 tile;
      varying vec3 eye, pigment;
      #ifdef USE_INSTANCING
        const int seatOffset[${offsets.length}]=int[${offsets.length}](${offsets.join(',')});
      #endif
      void main(){
        vec4 vertex=vec4(position,1.);
        tile=surface;
        pigment=tint;
        #ifdef USE_INSTANCING
          vertex=instanceMatrix*vertex;
          if(surface.z==2.){
            if(surface.w>=0.){
              int seat=(gl_InstanceID%${seating.length})*${panes.length}+int(surface.w);
              tile.x+=float(seatOffset[seat])/${size}.;
            }
            tile.w=.75+.17*sin(float(gl_InstanceID)*3.9);
          }
          if(surface.z==3. || surface.z==4.){
            // Cull the entire unwanted fitting, including its side returns.
            bool outside=position.x>0. ? gl_InstanceID==0 : gl_InstanceID==${coaches-1};
            if(outside!=(surface.z==3.)){
              gl_Position=vec4(2.,2.,2.,1.);
              return;
            }
            if(surface.w>0.)tile.z=0.;
          }
        #endif
        vec4 world=modelMatrix*vertex;
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform sampler2D yard;
      uniform vec2 trucks;
      uniform vec3 mist;
      uniform float density, clock;
      varying vec3 eye, pigment;
      varying vec4 tile;
      vec3 highLight(float x){
        return textureLod(yard,vec2(x-84.,20.)/1024.,0.).rgb;
      }
      void main(){
        vec3 col=pigment;
        if(tile.z>=0. && tile.z<2.5){
          col*=texture2D(yard,tile.xy).rgb*tile.w;
          vec3 p=cameraPosition-eye;
          if(tile.z>.5 && tile.z<1.5){
            // Short pools in front of the two moving vans, occlusion under
            // the axles and a diffuse red return behind each tailboard.
            vec2 x=(p.x-trucks)*vec2(1.,-1.);
            vec2 z=p.z-vec2(${lane-1.95},${lane+1.95});
            vec2 mask=exp(-x*x*.054-z*z*.38);
            col*=1.-.82*max(mask.x,mask.y);
            vec2 front=exp(-.027*(x-8.)*(x-8.)-.16*z*z);
            vec2 tail=exp(-.14*(x+4.)*(x+4.)-.57*z*z);
            col+=vec3(.23,.27,.26)*(front.x+front.y)+vec3(.18,.012,.004)*(tail.x+tail.y);
          }
          if(tile.z>1.5){
            // The coach picks up the city's warm and cool light in sequence.
            vec3 key=highLight(p.x);
            // Window rows 708–764 on the canvas count up from the
            // bottom in texture space. Keep the sills and passengers dark.
            float row=tile.y*1024.;
            float gleam=smoothstep(260.,293.,row)*(1.-smoothstep(313.,321.,row));
            col=col*(.72+key*.47)+key*(.041+.062*gleam);
            col+=vec3(.005,.009,.011)*gleam;
          }
        }else if(tile.z>5.5){
          vec3 key=highLight(cameraPosition.x-eye.x);
          float edge=abs(abs(tile.x-.5)-.41);
          float stripe=1.-smoothstep(.012,.046,edge);
          float drain=1.-smoothstep(.005,.047,abs(tile.x-.96));
          float joint=1.-smoothstep(.0,.27,abs(mod(tile.y+3.,6.)-3.));
          col=col*(.68+.4*tile.x-.4*drain-.26*joint);
          col+=vec3(.035,.034,.032)*stripe+key*(.051+.084*stripe);
        }else if(tile.z>4.5){
          // Deck joint, cable tray and spill from the train windows. Rail
          // distance is interpolated from the same table used by the bogies.
          vec3 key=highLight(cameraPosition.x-eye.x);
          float u=mod(clock*${speed.toFixed(2)}+${phase.toFixed(1)}+9.-tile.x,${spacing.toFixed(1)});
          float onTrain=smoothstep(0.,4.,u)*(1.-smoothstep(${(pitch*coaches-3).toFixed(1)},${(pitch*coaches).toFixed(1)},u));
          float windows=onTrain*(.58+.42*smoothstep(.2,1.6,mod(u,${pitch.toFixed(2)})));
          float joint=smoothstep(.0,.27,abs(mod(tile.x+3.,6.)-3.));
          float shelf=1.-smoothstep(.03,.13,abs(tile.y-.19));
          col*=.76+.24*joint;
          col+=key*(.02+.038*shelf)+vec3(.051,.073,.071)*shelf;
          col+=windows*vec3(.024,.041,.04)*smoothstep(-.51,.42,tile.y);
        }
        float d=length(eye);
        if(d>645.){
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(smoothstep(645.,850.,d)>grain) discard;
        }
        gl_FragColor=vec4(mix(mist,col,exp(-density*density*d*d)),1.);
        ${output}
      }`
  })
  return {material,trucks:trucks.value,dispose(){map.dispose();material.dispose()}}
}
