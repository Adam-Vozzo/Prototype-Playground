/** Somebody who clicks fast: a talk closed and opened again before its panel has faded must be there, and answer. */
const d = await drive({draw:!!window.snapshot, stitches:'running tacking ladder catch bell'}); await d.start('thrums.heap'); const out=[];
const e={...g.player, pos:g.player.pos.clone(), node:new (g.player.node.constructor)(), kind:'nobody', yaw:0, radius:.5, height:1};
const el=()=>document.querySelector('.ul-talk'); const L=()=>[{who:'A',text:'One.'},{who:'A',text:'Two.'}];
for (const gap of [0,60,150,260]) {
  void g.ui.talk(e,L()); await d.wait(.6); for(let i=0;i<4;i++){ document.querySelector('.ul-talk-more')?.click(); } 
  const shut=!g.ui.talking; if(gap) await new Promise(r=>setTimeout(r,gap)); void g.ui.talk(e,L()); await new Promise(r=>setTimeout(r,500)); await d.wait(.6);
  const q=el(); out.push({gap,shut,there:!!q,out:q?.classList.contains('is-out'),inert:q?.hasAttribute('inert'),seen:q?getComputedStyle(q).opacity:null});
  for(let i=0;i<4;i++) document.querySelector('.ul-talk-more')?.click(); await new Promise(r=>setTimeout(r,400)); out.push({left:!!el(),busy:g.ui.busy});
}
return JSON.stringify(out);
