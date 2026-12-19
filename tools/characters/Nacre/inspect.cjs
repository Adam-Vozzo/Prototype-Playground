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
          const {centerAt,extent,handOnly,mirror,high}=window.shot;
          group.scale.x=mirror?-1:1;
          group.updateMatrixWorld(true);
          if(tPose&&!arms)throw Error('Missing TPose clip');
          center.set(centerAt[0]-512,1492-centerAt[1],centerAt[2]).multiplyScalar(1/240);
          camera.up.copy(up);
          let foundHand=false;
          group.traverse(o=>{
            if(!o.isMesh)return;
            const hand=o.name===(high?'Opera_glove001':'Opera_glove');
            if(hand)foundHand=true;
            o.visible=!handOnly||hand;
          });
          if(handOnly&&!foundHand)throw Error('Missing hand');
          const half = extent/480;`);
    }}],
    build:{write:false,lib:{entry:'src/prototypes/characters/study.ts',name:'Study',formats:['iife']}}
  });
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.addScriptTag({content:bundle.output[0].code});
    const out=await page.evaluate(async url=>{
      const scene=await Study.loadStudy('Nacre',url);
      const r=Study.renderer();r.autoClear=false;
      const canvas=document.createElement('canvas'); const g=canvas.getContext('2d');
      const sheets={};
      for(const [pose,key,extent,centerAt,mode,high=false] of [
        [0,'lower',180,[259,772,107],'raw'],
        [0,'gesture',150,[264,779,99],'raw'],
        [0,'raised',180,[768,401,73],'raw',true],
        [0,'lowerClay',151,[259,772,107],'clay'],
        [0,'raisedClay',151,[768,401,73],'clay',true],
        [0,'shoulders',372,[521,453,-7],'raw'],
        [0,'cuffs',594,[521,556,41],'raw'],
        [1,'neutral',485,[512,421,1],'raw'],
      ]){
        scene.setPose(!!pose);
        window.shot={high,handOnly:mode==='clay',extent,centerAt};
        const w=384,h=342;
        canvas.width=3*w;canvas.height=2*h;r.setSize(w,h,false);
        const angles=key==='gesture'
          ? [[.38,.04],[.65,.12],[.85,.14],[.5,-.36],[.9,.55],[1.2,.16]]
          : [[0,0],[.68,.33],[1.57,0],[-1.57,0],[Math.PI,.35],[-.62,-.78]];
        for(const [i,[a,b]] of angles.entries()){
          scene.draw(r,new DOMRect(0,0,w,h),mode,a,b);
          g.drawImage(r.domElement,i%3*w,Math.floor(i/3)*h);
        }
        sheets[key]=canvas.toDataURL().split(',')[1];
      }
      // Compare actual TPose meshes with no cuff hiding a mismatch.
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
        window.shot={high:!!column,mirror:!!column,handOnly:true,extent:120,centerAt:[-10,391,0]};
        for(const [row,[label,tilt]] of [['Palm',-Math.PI/2],['Back',Math.PI/2],['Edge',0]].entries()){
          const y=header+row*(h+gap);
          scene.draw(r,new DOMRect(0,0,w,h),'clay',0,tilt);
          g.drawImage(r.domElement,x,y);
          g.fillStyle='#fff1ff';g.font='600 18px system-ui';
          g.fillText(label,x+16,y+30);
        }
      }
      sheets.pair=canvas.toDataURL().split(',')[1];
      scene.dispose();return sheets;
    },'data:model/gltf-binary;base64,'+fs.readFileSync('src/prototypes/characters/Nacre.glb','base64'));
    for(const [key,data] of Object.entries(out))fs.writeFileSync('characters.local/inputs/Nacre/inspection-'+key+'.png',Buffer.from(data,'base64'));
  }finally{await browser.close()}
})();
