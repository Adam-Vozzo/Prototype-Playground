const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage()
  p.on('pageerror',console.log)
  await p.addInitScript(()=>{window.WebSocket=class{addEventListener(){}send(){}close(){}}})
  await p.goto('http://127.0.0.1:5173/tools/characters/NightHunter/turn.html')
  await p.waitForFunction(()=>!!window.go,null,{timeout:35000})
  for(const k of process.argv.slice(2)){
   const data=await p.evaluate(k=>window.go(k),k)
   fs.writeFileSync(path.join(__dirname,k==='hud'?'../../../src/prototypes/last-service/hunter.webp':'../../../docs/last-service/hunter/'+k+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
  }
 }finally{await browser.close()}
})()
