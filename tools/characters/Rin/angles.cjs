// Inspect the delivered GLB at high magnification with the shared lighting and materials.
const fs=require('node:fs')
const {chromium}=require('playwright-core')
;(async()=>{
 const app=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await app.newPage()
  const {build}=await import('vite')
  const [bundle]=await build({configFile:false,logLevel:'silent',
    plugins:[{name:'study-focus',transform(src,id){
      if(id.endsWith('/characters/study.ts'))return src.replace('camera.position.set(-Math.sin(yaw)','center.set(...window.look);camera.position.set(-Math.sin(yaw)')
    }}],build:{write:false,lib:{entry:'tools/characters/Rin/focus.ts',name:'Focus',formats:['iife']}}})
  await p.addScriptTag({content:bundle.output[0].code})
  fs.mkdirSync('characters.local/review/Rin',{recursive:true})
  const shots=await p.evaluate(async(url)=>Focus.shots(url),'data:model/gltf-binary;base64,'+fs.readFileSync('src/prototypes/characters/Rin.glb','base64'))
  for(const [id,data] of Object.entries(shots))fs.writeFileSync('characters.local/review/Rin/'+id+'.png',Buffer.from(data,'base64'))
 }finally{await app.close()}
})()
