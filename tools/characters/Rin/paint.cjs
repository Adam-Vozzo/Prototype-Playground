// Run `node tools/characters/Rin/paint.cjs` to repaint the face and shirt.
const {chromium} = require('playwright-core')
const fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try {
  const page=await browser.newPage()
  const images=await page.evaluate(()=>{
   const c=document.createElement('canvas'),g=c.getContext('2d'),images={}
   function save(n){images[n]=c.toDataURL().split(',')[1]}
   function dot(color,x,y,w,h=w,a=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()
   }
   function path(color,d){g.fillStyle=color;g.fill(new Path2D(d))}
   function shade(z,...p){p.forEach((v,i)=>z.addColorStop(i/(p.length-1),v));return z}
   function grad(y,h,...p){return shade(g.createLinearGradient(0,y,0,h),...p)}
   function glow(x,y,r,...p){return shade(g.createRadialGradient(x,y,0,x,y,r),...p)}
   c.width=c.height=1024;g.scale(4,4);g.translate(128,-32)
   g.fillStyle=grad(161,279,'#ba795f','#ffdcd2','#fff2f1','#fff8f4','#fcece6'); g.fillRect(-128,32,256,256)
   dot(glow(0,233,70,'#fffaff','#fff8fd00'),0,233,73)
   for(let s of [-1,1]){
    g.save();g.scale(s,1)
    dot(glow(49,226,32,'#eb959f5b','#e5797d00'),49,226,32)
    dot(glow(42,203,38,'#4d284a44','#45132300'),42,203,38)
    path('#432b38','M16 197Q30 183 67 164 Q37 187 16 197')
    path('#9e6366','M17 215Q31 188 73 185 Q65 238 28 222Z')
    path('#201624','M16 215 Q30 194 66 186 L75 178 L73 188 L79 184 L71 195 Q65 221 50 224 Q34 228 24 219 Q57 232 64 193 Q31 203 16 215')
    const eye='M19 214 Q30 202 64 193 Q57 237 19 214'
    path(grad(193,222,'#9285a4','#f7eef2','#fff'),eye)
    g.save();g.clip(new Path2D(eye))
    dot('#541b37',39,200,16.7,18)
    dot(grad(196,217,'#802038','#f33843','#ff7262','#ffb59b'),39,200,15,16.5)
    for(let i=-5;i<=5;i++)dot('#ffc48a80',39+Math.sin(i*.19)*12,200+Math.cos(i*.19)*13,.5,2,-i*.19)
    dot('#511532',39,200,6,9)
    dot('#250e27',39,200,3.6,6.3)
    dot('#fff',39-s*7,201,2.6)
    dot('#ffcfbc',39+s*6,209,1.45)
    path('#280e2232','M14 217 Q30 202 72 195V179H14Z')
    g.restore()
    path('#381c29','M19 214 Q31 199 62 192 L66 188 Q39 193 19 214')
    for(let i=0;i<4;i++)path('#de87885e','M'+(37+i*4)+' 229l-3 5 1-1z')
    g.restore()
   }
   path('#cc80701b','M-2 225L-5 245L0 248L4 245Z')
   path('white','M-1 232L1 231L1 245L-1 244Z')
   path('#a3575c','M-14 257 Q-4 258 -2 258 Q3 259 14 257 Q3 262 -14 257')
   dot('#fff4f5',1,262,5,1)
   save('Ire')
   c.width=1024;c.height=512;g.scale(2,2)
   g.fillStyle=grad(0,256,'#cbcddf','#f5f9ff','#fff','#f5f8ff','#cdd6ed')
   g.fillRect(0,0,512,256)
   const ink='#849bbc'
   dot(ink,256,146,48,15);dot('#f3f7ff',256,146,46,13);dot(ink,256,146,43,12)
   path('#f5faff','M224 140 L257 147 285 138 272 145 262 147 279 148 257 154 247 153 260 151 238 147Z')
   g.fillStyle=ink; g.textAlign='center';g.font='italic 900 10px Arial';g.fillText('SOULS DIVISION',256,175)
   save('Jersey')
   c.width=512;c.height=1024
   // The brush tips vary smoothly along each lock. Their UV phase changes by strand.
   g.fillStyle=grad(0,1024,'#0c0b0d','#161310','#0b090b','#1c1811','#0c0b0c','#221e1d','#615240')
   g.fillRect(0,0,512,1024)
   let seed=283
   const rand=()=>(seed=(seed*16807)%2147483647)/2147483647
   for (let j=0;j<2;j++)for(let i=0;i<32;i++){
    const x=rand()*512, y=j?997:454+rand()*44, w=j?8+rand()*28:11+rand()*35, h=j?120+rand()*230:126+rand()*148
    g.fillStyle=j?grad(y-h,y+24,'#f3c89400','#cfb57621','#e6c58352'):grad(y-h,y+h,'#d7ad6900','#dab86e2a','#dabb754a','#f4df9f57','#edcc8300')
    g.beginPath()
    g.moveTo(x,y-h*(1+rand()*.38))
    g.lineTo(x-w,y+20)
    g.lineTo(x+2,y+h*(.41+.45*rand()))
    g.lineTo(x+w,y-32)
    g.fill()
   }
   for(let i=0;i<28;i++){
    let x=rand()*512
    dot('#100d0b21',x,540,3+rand()*12,420+rand()*160)
   }
   save('Fringe')
   return images
  })
  for(let [n,b] of Object.entries(images))fs.writeFileSync(__dirname+'/'+n+'.png',Buffer.from(b,'base64'))
 }finally {await browser.close()}
})()
