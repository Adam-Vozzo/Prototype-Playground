// Run from the repo root. This writes only the private review directory.
import { build } from 'vite';
import { existsSync, statSync, mkdirSync, readFileSync, writeFileSync, openSync, closeSync, renameSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import inventory, { media } from './inventory.mjs';
import places from './places.mjs';

const here = fileURLToPath(new URL('.',import.meta.url));
const local = resolve('lowbeam.local');
const src = resolve('src/prototypes/lowbeam');
const output = resolve(local,'asset-library');
mkdirSync(output,{recursive:true});
async function bundle(entry) {
  const result = await build({
    root:here, configFile:false, publicDir:false, cacheDir:resolve(output,'.vite'), logLevel:'error',
    // City groves crop two bands of the forest sheet. Express each crop
    // in fractions here so both editions sample the same regions.
    // This transform is confined to the gallery bundle.
    plugins:[{
      name:'gallery-canopy-crop',enforce:'pre',
      transform(source,id){
        if(!id.endsWith('/freeway/city/groves.ts'))return;
        const crops=source.replace(/drawImage\(image,0,(\d+),2048,(\d+),/g,(_,y,height)=>
          'drawImage(image,0,image.height*'+(y/2048)+',image.width,image.height*'+(height/2048)+',');
        if(crops===source||/drawImage\(image,[^)]*2048/.test(crops)){
          throw Error('Check the gallery forest crop against groves.ts');
        }
        return crops;
      }
    }],
    build:{target:'esnext', write:false, outDir:output, emptyOutDir:false,
      lib:{entry:resolve(here,entry),name:'LowbeamLibrary',formats:['iife']},
      rolldownOptions:{output:{codeSplitting:false}}}
  });
  const files = (Array.isArray(result)?result[0]:result).output;
  if (files.length!==1 || files[0].type!=='chunk') throw Error('Expected one offline script for '+entry);
  return files[0].code;
}
let subjects;
const surveyFile=resolve(output,'survey.json');
const stills=process.argv.includes('--stills');
const render=stills||process.argv.includes('--render');
const filter=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(a=>a.toUpperCase());
if(filter.length&&!render)throw Error('Use --render or --stills before a list of model IDs');
if(process.argv.slice(2).some(a=>a.startsWith('--')&&!['--render','--stills','--compact'].includes(a))){
  throw Error('Supported flags are --render, --stills and --compact');
}
if (render || !existsSync(surveyFile)) {
  const { capture }=await import('./capture.mjs');
  writeFileSync(resolve(output,'viewer.js'),await bundle('viewer.js'));
  subjects=await capture(here,output,[...inventory,...places],filter);
} else {
  subjects=JSON.parse(readFileSync(surveyFile,'utf8'));
}
if(stills)console.log('Updated captures and offline scene cache. Re-run without --stills to package.');
else await publishLibrary();
async function publishLibrary(){
  const all = [...subjects,...media(src)];
  const ids = new Set();
  const rows = [];
  const unavailable = [];
  for(const row of all) {
    if(ids.has(row.id)) throw Error('Duplicate ID ' + row.id);
    ids.add(row.id);
    const item = {...row,images:[]};
    const file = resolve(src,row.source);
    if (!existsSync(file)) throw Error(row.id+' missing source '+row.source);
    if (row.kind==='file') item.size = statSync(file).size;
    for(const shot of row.images) {
      const location=resolve(local,shot);
      if(!existsSync(location)) {unavailable.push(row.id+' '+shot); continue;}
      item.images.push(relative(output,location).replaceAll('\\','/'));
    }
    if (item.images.length || item.audio) rows.push(item);
  }
  if (unavailable.length) console.warn('Unavailable views',unavailable.length,unavailable.slice(0,16));
  const review = await bundle('review.js');
  const { inline,compact }=await import('./portable.mjs');
  const css=readFileSync(resolve(here,'review.css'),'utf8')
    .replace(/url\(([^)]+\.woff2)\)/g,(_,path)=>'url('+inline(path)+')');
  const logo=inline('../../src/prototypes/lowbeam/identity/wordmark.svg');
  const paths=[...new Set(rows.flatMap(row=>row.images))];
  const viewer=readFileSync(resolve(output,'viewer.js'),'utf8');
  const data=JSON.stringify(rows).replaceAll('<','\\u003c');
  function template(images,engine,previews={}) {
    const script=source=>source.replaceAll('</script','<\\/script');
    // A function declaration keeps the scene bundle dormant until the user
    // actually opens an interactive view. No eval, local URLs or CDNs.
    return `<!DOCTYPE html>
  <html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Lowbeam · Asset library</title>
  <style>${css}</style></head>
  <body><noscript>Enable JavaScript to browse the asset library.</noscript>
  <script>window.catalogue=${data};window.wordmark="${logo}";window.previews=${JSON.stringify(previews)};window.pictures=${JSON.stringify(images)}</script><!--originals-->
  <script>function startViewer(){${script(engine)};return LowbeamLibrary}</script>
  <script>${script(review)}</script></body></html>`;
  }

  // Keep the previous file intact until every byte of the new one is ready.
  // Stream originals in separate script tags to avoid duplicating hundreds
  // of megabytes while assembling the full resolution edition.
  function publish(name,html,originals=false) {
    const file=resolve(output,name);
    const tmp=file+'.tmp';
    const fd=openSync(tmp,'w');
    try {
      const [before,after]=html.split('<!--originals-->');
      writeFileSync(fd,before);
      if(originals)for(const path of paths){
        writeFileSync(fd,'<script>window.pictures['+JSON.stringify(path)+']="'+inline(path)+'"</script>\n');
      }
      writeFileSync(fd,after);
    } finally {closeSync(fd);}
    renameSync(tmp,file);
    console.log(pathToFileURL(file).href,statSync(file).size,'bytes');
  }
  const reserved=Buffer.byteLength(template({},''));
  const priority=new Set(rows.map(r=>r.images[0]).filter(Boolean));
  const portable=await compact(paths,viewer,{priority,limit:7_930_000-reserved});
  const html=template(portable.images,portable.viewer);
  if(Buffer.byteLength(html)>7_990_000)throw Error('Compact file exceeds preview budget');
  writeFileSync(resolve(output,'inventory.json'),JSON.stringify(rows,null,2));
  publish('index.html',html);
  if(!process.argv.includes('--compact'))publish('index-high.html',template({},viewer,portable.images),true);
  console.log(rows.length,'assets',rows.filter(row=>row.views).length,'interactive',paths.length,'unique images');
}
