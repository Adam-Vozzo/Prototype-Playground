import type * as T from 'three';
import {decodeProbe,environment} from './workshop/environment.ts';
import {prefilter} from './radiance.ts';
import harbour from './outside.webp?url';
import tunnel from './tunnel.webp?url';

type Faces=ReturnType<typeof decodeProbe>;
let cached:Faces[]|undefined;
let pending:Promise<void>|undefined;

// These maps come from the two same radiance functions as the live route.
// Keep their mip data so a restored context can re-upload both environments.
export function prepareLight(){
 return pending??=Promise.all([harbour,tunnel].map(async url=>{
   const image=new Image();
   image.src=url;
   await image.decode();
   if(image.naturalWidth!==1536||image.naturalHeight!==512)throw Error('Invalid road map');
   return decodeProbe(image);
 })).then(results=>{cached=results;}).catch(()=>{pending=undefined;});
}

function map(faces:Faces,name:string){
 const texture=environment(faces);
 texture.name=name;
 return {texture,dispose(){texture.dispose();}};
}

export function roadLighting(renderer:T.WebGLRenderer) {
 if(!cached)return prefilter(renderer);
 return {env:map(cached[0],'North Quay · lights'),inside:map(cached[1],'Narrows · lights')};
}
