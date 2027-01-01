import { build } from 'vite';
import { inlet } from '../src/prototypes/lowbeam/inlet.ts';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const files=['node_modules/three/LICENSE','node_modules/lucide/LICENSE','node_modules/@fontsource/oxanium/LICENSE'];
const credits=['Lowbeam · North Quay. Original 3D art, lettering, circuit and game.','Last Ferry, Glass Signal, Open Channel, High Water, Sunward, handset and body contact recordings made for this game with Sound. Mechanical audio synthesized in Web Audio.',...await Promise.all(files.map(f=>readFile(f,'utf8')))].join('\n\n');
const directory='lowbeam.local';
const embed=async(type,file)=>'data:'+type+';base64,'+(await readFile(file)).toString('base64');
const opening=inlet(await embed('image/webp','src/prototypes/lowbeam/contact.webp'),
  await embed('font/woff2','node_modules/@fontsource/oxanium/files/oxanium-latin-700-normal.woff2'));
async function bundle(test){
 const result=await build({
  configFile:false,publicDir:false,logLevel:'warn',mode:test?'test':'production',
  define:{'import.meta.env.PORTABLE_SHELL':'true'},
  build:{write:false,target:'es2022',minify:'oxc',
    lib:{entry:'src/prototypes/lowbeam/index.ts',name:'Lowbeam',formats:['iife']},
    rolldownOptions:{output:{codeSplitting:false}}}
 });
 const out=(Array.isArray(result)?result[0]:result).output;
 if(out.length!==1||out[0].type!=='chunk')throw Error('An offline asset was left out');
 const code=out[0].code.replaceAll('</script','<\\/script');
 if(!code.includes('data:audio/')||!code.includes('data:font/'))throw Error('Audio or font missing');
 const text=`<!doctype html><html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#090f15"><link rel="icon" href="data:,">
 <title>Lowbeam · North Quay</title><style>body{margin:0;background:#090f15}#port{position:fixed;inset:0;overflow:hidden}</style></head>
 <body><div id="port">${opening}</div><script>${code}
 const target=document.querySelector('#port');
 Promise.resolve().then(()=>Lowbeam.mount(target,{slug:'lowbeam',signal:new AbortController().signal})).catch(error=>{
   console.error(error);target.style.cssText='font:18px system-ui;padding:2em;color:white';target.textContent='Lowbeam could not open. Check that your browser supports WebGL 2 and hardware acceleration, then reload.';
 });
 </script><!--\n${credits.replaceAll('-->','—>')}\n--></body></html>`;
 const file=directory+(test?'/studio/index.html':'/Lowbeam.html');
 await writeFile(file,text);
 console.log(file, (Buffer.byteLength(text)/1048576).toFixed(2)+' MiB');
}
await mkdir(directory+'/studio',{recursive:true});
if(!process.argv.includes('--studio-only'))await bundle(false);
if(!process.argv.includes('--game-only'))await bundle(true);
