import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
export async function enableRecording(p){
 await p.addInitScript(()=>{
   const inner=AudioNode.prototype.connect;
   let stream,rec,source;
   const chunks=[];
   AudioNode.prototype.connect=function(n,...args){
     if(n===this.context.destination&&!stream){
       stream=this.context.createMediaStreamDestination();
       inner.call(this,stream);
     }
     return inner.call(this,n,...args);
   };
   window.record=()=>{
     const video=document.querySelector('canvas.lb-street').captureStream(24);
     const tracks=video.getTracks();
     if(stream)tracks.push(...stream.stream.getAudioTracks());
     source=new MediaStream(tracks);
     rec=new MediaRecorder(source,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:3900000,audioBitsPerSecond:192000});
     rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.start(500);
   };
   window.done=async()=>{
     if(!rec)return '';
     const end=new Promise(resolve=>rec.onstop=resolve);
     rec.stop();await end;
     const count=source.getAudioTracks().length;
     source.getTracks().forEach(t=>t.stop());
     const blob=new Blob(chunks);let offset=0;
     window.readPart=async()=>{
       const part=blob.slice(offset,offset+900000);offset+=900000;
       if(!part.size)return '';
       const file=new FileReader();
       const done=new Promise(resolve=>file.onload=()=>resolve(file.result.split(',')[1]));
       file.readAsDataURL(part);return done;
     };
     return {audioTracks:count,total:blob.size};
   };
 });
}
export async function recordTo(p,path){
   const recording=await p.evaluate(()=>window.done());
   assert.equal(recording.audioTracks,1);
   let offset=0;
   for(;;){
     const next=await p.evaluate(()=>window.readPart());if(!next)break;
     const bytes=Buffer.from(next,'base64');await writeFile(path,bytes,{flag:offset?'a':'w'});offset+=bytes.length;
   }
   assert.equal(offset,recording.total);
   return recording;
}
export async function followCompass(p,label,run){
   const entry=await p.evaluate(async ({label,run})=>{
     const marker=document.querySelector('.lb-compass svg'),use=document.querySelector('.lb-spot');
     const pressed=new Set(),info=[];let prev=0,last=-1;
     const toggle=(code,on)=>{
       if(pressed.has(code)===on)return;
       if(on)pressed.add(code);else pressed.delete(code);
       const event=new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true});
       window.dispatchEvent(event);
     };
     const clear=()=>{for(const s of Array.from(pressed))toggle(s,false);};
     const begin=performance.now(),target=label!=='Night orders';
     let peak=0,faults=0,n=0;
     return new Promise(resolve=>{
       function steer(now){
         if(prev){
           peak=Math.max(peak,now-prev);if(now-prev>34)faults++;
         }
         prev=now;n++;
         const visible=use.hidden?'':use.querySelector('span').textContent;
         const angle=parseFloat(marker.style.transform.split('(')[1])||0;
         const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
         const elapsed=(now-begin)/1000;
         if(elapsed-last>.55){
           info.push([Math.round(elapsed*100)/100,Math.round(bearing*100)/100,document.querySelector('.lb-compass small').textContent,visible]);last=elapsed;
         }
         if(visible===label||elapsed>28){
           clear();resolve({label,elapsed,peak,faults,n,arrived:visible===label,info});return;
         }
         toggle('ArrowLeft',bearing<-.044);
         toggle('ArrowRight',bearing>.044);
         toggle('ShiftLeft',run);
         toggle('KeyW',Math.abs(bearing)<.38);
         if(target&&marker.closest('.lb-compass').hidden){clear();resolve({error:'hidden guide'});return;}
         requestAnimationFrame(steer);
       }
       requestAnimationFrame(steer);
     });
   },{label,run});
 return entry;
}
