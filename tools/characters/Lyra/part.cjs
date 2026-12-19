const { chromium } = require('playwright-core');
const fs = require('node:fs');
const part = process.argv[2];
const dir = 'characters.local/review/Lyra/' + part + '/';
const frame = { head:[680,137,0,290,252,3], shoes:[829,1261,0,285,218,3], wings:[349,724,0,1340,1300,0.72], body:[748,688,0,530,1346,1], hands:[624,684,107,202,206,4] }[part];
(async()=>{
const { build }=await import('vite');
const [bundle]=await build({configFile:false, logLevel:'silent', build:{write:false,lib:{entry:__dirname+'/part.ts',name:'Viewer',formats:['iife']}}});
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage();
 p.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await p.addScriptTag({content:bundle.output[0].code});
 const frames=await p.evaluate(args=>Viewer.show(...args),['data:model/gltf-binary;base64,'+fs.readFileSync(dir+'part.glb').toString('base64'),process.argv.length>3?process.argv.slice(3).map(Number):frame]);
 for(const [key,value] of Object.entries(frames)) fs.writeFileSync(dir+key+'.png',Buffer.from(value,'base64'));
 console.log(dir,Object.keys(frames));
}finally{await b.close()}
})();
