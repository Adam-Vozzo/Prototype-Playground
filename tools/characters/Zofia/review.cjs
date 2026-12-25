const {chromium}=require('playwright')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--no-sandbox']});
const page=await browser.newPage({viewport:{width:1600,height:960}});
page.on('pageerror',e=>console.log(e));page.on('console',e=>console.log(e.text()));
await page.goto('http://localhost:5173/src/prototypes/last-service/zofia.ts')
await page.evaluate(async()=>{
const T=await import('/node_modules/three/build/three.module.js')
const {zofia}=await import('/src/prototypes/last-service/zofia.ts')
const heroine=await zofia()
const scene=new T.Scene(),r=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
r.setSize(1600,960);document.body.replaceChildren(r.domElement);document.body.style.margin=0
scene.add(heroine.root,new T.HemisphereLight(0xfff7e3,0xbfacbe,1.72))
const sun=new T.DirectionalLight(0xffdcbd,1.88);sun.position.set(-2,3,-3);scene.add(sun)
scene.background=new T.Color(0x38353e)
const clay=new T.MeshStandardMaterial({color:0xb8a591,side:T.DoubleSide})
window.turn=(mode)=>{
r.setScissorTest(true)
for(let i=0;i<8;i++){
const hand=mode==='gloves', near=mode==='close',h=hand?.24:near?.72:mode==='neutral'?2.19:2.04,w=h*400/480,y=near?1.53:.935
const c=new T.OrthographicCamera(-w*.5,w*.5,h*.5,-h*.5,.01,10)
const a=i*Math.PI/4
heroine.pose(near?i*.7:0,0,mode==='neutral'||hand?'neutral':'idle')
scene.overrideMaterial=mode==='clay'||(hand&&i%4>1)?clay:null
c.position.set(Math.sin(a)*3,y,-Math.cos(a)*3)
if(near&&i===3)c.position.set(0,5,-.001)
if(near&&i===5)c.position.set(1,.74,-1)
c.lookAt(0,y,0)
if(hand){
 const x=i<4?.786:-.786
 c.position.set(x,1.39+[1,-1,1,0][i%4],i%4===3?-1:0);c.lookAt(x,1.39,0)
}
r.setViewport(i%4*400,i<4?480:0,400,480);r.setScissor(i%4*400,i<4?480:0,400,480);r.render(scene,c)
}
}
})
for(const mode of process.argv.slice(2)){
await page.evaluate(m=>window.turn(m),mode)
await page.screenshot({path:__dirname+'/../../../docs/last-service/zofia/'+mode+'.jpg',quality:94})
}
await browser.close()
})().catch(e=>{console.log(e);process.exit(1)})
