// Browser-native thumbnails. Use data URLs through decode so a local
// capture never depends on file-origin exceptions or a running server.
import { chromium } from 'playwright';
import { readFileSync,writeFileSync,existsSync,mkdirSync } from 'node:fs';
import { resolve,extname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dir=resolve('lowbeam.local/asset-library');
const types={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
export function inline(path) {
  const bytes=readFileSync(resolve(dir,path));
  return 'data:'+types[extname(path).toLowerCase()]+';base64,'+bytes.toString('base64');
}
export async function compact(paths,viewer,{priority=new Set(),limit=7_600_000}={}) {
  const cache=resolve(dir,'cache');
  mkdirSync(cache,{recursive:true});
  let browser,page;
  const thumbs={};
  async function encode(input,width,quality,path) {
    const tag=createHash('sha256').update(input).update(width+'-'+quality).digest('hex');
    const file=resolve(cache,tag+'.webp');
    if(path)thumbs[path]=tag+'.webp';
    if(!existsSync(file)) {
      if(!page){
        browser=await chromium.launch({channel:'chromium',headless:true,
          args:['--mute-audio','--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
        page=await browser.newPage();
      }
      const bytes=await page.evaluate(async ([url,max,q])=>{
        const img=new Image();
        img.src=url;await img.decode();
        const k=max?Math.min(1,max/img.width,max/img.height):1;
        const c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(k*img.width));c.height=Math.max(1,Math.round(k*img.height));
        const ctx=c.getContext('2d');
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(img,0,0,c.width,c.height);
        return c.toDataURL('image/webp',q).split(',')[1];
      },[input,width,quality]);
      writeFileSync(file,Buffer.from(bytes,'base64'));
    }
    return 'data:image/webp;base64,'+readFileSync(file).toString('base64');
  }
  const images={};
  try {
    // The compact bundle uses proportional coordinates for both the tree
    // atlas and the cloud map. Other atlases retain their pixel geometry.
    const canopy=inline('../../src/prototypes/lowbeam/ridge/forest/canopy.webp');
    const clouds=inline('../../src/prototypes/lowbeam/ridge/horizon/clouds.webp');
    const atlases=viewer.match(/data:image\/webp;base64,[A-Za-z0-9+/=]{180000,}/g)||[];
    for(const url of new Set(atlases)){
      const atlas=url===clouds?await encode(url,768,.36):url===canopy?await encode(url,1024,.39):await encode(url,0,.14);
      viewer=viewer.replaceAll(url,atlas);
    }
    console.log('3D script size',viewer.length);
    const size=()=>Buffer.byteLength(JSON.stringify(images))+Buffer.byteLength(viewer);
    for(const [i,name] of paths.entries()){
      const uri=inline(name);
      images[name]=name.endsWith('.svg')?uri:await encode(uri,352,.53,name);
      if(i%160===0)console.log(i,'/',paths.length);
    }
    // Keep primary thumbnails readable. If the catalogue grows past the
    // preview limit, shrink the largest alternate views first.
    let bytes=size();
    for(const [width,q,includeCovers] of [[288,.44,false],[240,.37,false],[304,.45,true],[212,.35,false],[266,.42,true]]){
      if(bytes<=limit)break;
      const candidates=paths.filter(x=>!x.endsWith('.svg')&&priority.has(x)===includeCovers)
        .sort((a,b)=>images[b].length-images[a].length);
      for(const name of candidates) {
        if(bytes<=limit)break;
        const smaller=await encode(inline(name),width,q,name);
        bytes+=smaller.length-images[name].length;
        images[name]=smaller;
      }
    }
    writeFileSync(resolve(dir,'thumbnail-map.json'),JSON.stringify(thumbs));
    console.log('Preview data',size(),'of',limit,'bytes');
    return {images,viewer};
  } finally {
    await browser?.close();
  }
}
if(fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  const items=JSON.parse(readFileSync(resolve(dir,'inventory.json'),'utf8'));
  const paths=[...new Set(items.flatMap(x=>x.images))];
  await compact(paths,readFileSync(resolve(dir,'viewer.js'),'utf8'));
}
