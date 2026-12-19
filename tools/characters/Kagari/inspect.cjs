// Oblique articulations from the actual exported GLB and viewer materials.
const fs=require('node:fs');
const {chromium}=require('playwright-core');
(async()=>{
  const {build}=await import('vite');
  const [bundle]=await build({configFile:false,logLevel:'silent',
    plugins:[{name:'arm-study',enforce:'pre',transform(text,id){
      if(id.endsWith('/characters/study.ts')) return text
        .replace('export async function loadStudy','export function renderer(){return new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}; export async function loadStudy')
        .replace('const half = span * 0.5 / zoom;',`
          const {name:part,shift,extent,isolated,handOnly,mirror}=window.shot;
          // Reflect the second exported hand around the model midline. This
          // keeps lighting, wrist registration and scale identical across columns.
          group.scale.x=mirror?-1:1;
          group.updateMatrixWorld(true);
          if(tPose) {
            if(!arms)throw Error('Missing TPose clip');
            center.set(-541,1129,0).add(new T.Vector3(...shift)).multiplyScalar(.004);
          } else {
            const obj=group.getObjectByName(part);
            if(!obj)throw Error('Missing '+part);
            const box=new T.Box3().setFromObject(obj,true);
            center.copy(box.getCenter(new T.Vector3())).add(new T.Vector3(...shift).multiplyScalar(.004));
          }
          camera.up.copy(up);
          let foundHand=false;
          group.traverse(o=>{
            if(o.isMesh){
              let t=o;
              while(t && t.name!==(window.shot.high?'Sleeve001':'Sleeve')) t=t.parent;
              o.visible=(!isolated||!!t)&&(handOnly
                ? /^(Forearm_and_palm|Nail|Thumb|Index|Middle|Ring|Small)/.test(o.name)
                : !window.shot.hideFan||!/^(Fan_rivet|Rivet_cap|Ebon_rib|Pleated_washi)/.test(o.name));
              if(o.visible&&o.name.startsWith('Forearm_and_palm'))foundHand=true;
            }
          })
          if(handOnly&&!foundHand)throw Error('Missing hand on '+(window.shot.high?'raised':'lowered')+' arm');
          const half = .002*extent;`);
    }}],
    build:{write:false,lib:{entry:'src/prototypes/characters/study.ts',name:'Study',formats:['iife']}}
  });
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.addScriptTag({content:bundle.output[0].code});
    const out=await page.evaluate(async url=>{
      const scene=await Study.loadStudy('Kagari',url);
      const r=Study.renderer();r.autoClear=false;
      const canvas=document.createElement('canvas'); const g=canvas.getContext('2d');
      const sheets={};
      for(const [pose,key,extent,w,h,dx,dy,dz,mode] of [
        [0,'raised',560,400,520,-80,-155,-104,'raw'],[0,'arm',580,420,560,115,180,-85,'raw'],
        [0,'upperGrip',152,430,430,24,-31,0,'raw'],
        [0,'upperNoFan',152,430,430,24,-31,0,'raw'],
        [0,'grip',150,445,440,14,32,0,'raw'],
        [0,'noFan',150,445,440,14,32,0,'raw'],
        [0,'handClay',150,400,411,14,32,0,'clay'],
        [1,'neutral',720,550,445,145,-97,0,'raw'],
        [1,'restGrip',148,430,445,-44,0,0,'raw']
      ]){
        scene.setPose(!!pose);
        const high=key==='raised'||key.startsWith('upper');
        window.shot={high,hideFan:key==='noFan'||key==='upperNoFan',handOnly:key==='restGrip',name:high?'Fan_rivet001':'Fan_rivet',extent,shift:[dx,dy,dz],isolated:true};
        canvas.width=3*w;canvas.height=2*h;r.setSize(w,h,false);
        for(const [i,[a,b]] of [[0,0],[.59,.13],[1.57,0],[-1.57,0],[2.5,-.45],[-.52,.68]].entries()){
          scene.draw(r,new DOMRect(0,0,w,h),mode,a,b);
          g.drawImage(r.domElement,i%3*w,Math.floor(i/3)*h);
        }
        sheets[key]=canvas.toDataURL().split(',')[1];
      }
      // Compare actual TPose meshes with no prop or cuff hiding a mismatch.
      // Lock the crop to the wrist so a shorter hand never gets scaled to fit.
      scene.setPose(true);
      const w=588,h=464,gap=8,header=68,margin=18;
      canvas.width=2*w+gap+2*margin;
      canvas.height=header+3*h+2*gap+margin;
      r.setSize(w,h,false);
      g.fillStyle='#171b25';g.fillRect(0,0,canvas.width,canvas.height);
      for(const [column,title] of ['Lowered hand','Raised hand  ·  mirrored'].entries()){
        const x=margin+column*(w+gap);
        g.fillStyle='#f3d8df';g.font='600 22px system-ui';
        g.fillText(title,x+6,42);
        g.fillStyle='#c4bfcd';g.font='18px system-ui';
        g.fillText('T-pose',x+w-66,42);
        window.shot={high:!!column,mirror:!!column,handOnly:true,isolated:true,extent:116,shift:[-44,0,0]};
        for(const [row,[label,tilt]] of [['Palm',-Math.PI/2],['Back',Math.PI/2],['Edge',0]].entries()){
          const y=header+row*(h+gap);
          scene.draw(r,new DOMRect(0,0,w,h),'clay',0,tilt);
          g.drawImage(r.domElement,x,y);
          g.fillStyle='#533c34';g.font='600 18px system-ui';
          g.fillText(label,x+16,y+30);
        }
      }
      sheets.pair=canvas.toDataURL().split(',')[1];
      scene.dispose();return sheets;
    },'data:model/gltf-binary;base64,'+fs.readFileSync('src/prototypes/characters/Kagari.glb','base64'));
    for(const [key,data] of Object.entries(out))fs.writeFileSync('characters.local/inputs/Kagari/inspection-'+key+'.png',Buffer.from(data,'base64'));
  }finally{await browser.close()}
})();
