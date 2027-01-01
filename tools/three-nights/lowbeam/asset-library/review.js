import { Search, Flag, Download, Copy, X, ChevronLeft, ChevronRight, ListFilter, Image, ZoomIn, ZoomOut, RotateCcw, AudioLines, Box, Layers, Sun, Pin } from 'lucide';
import { icon } from '../../../../src/lib/icon.ts';
import { setBusy } from '../../../../src/lib/feedback.ts';

const all=window.catalogue;
const wordmark=window.wordmark;
const picture=path=>window.pictures[path];
const preview=path=>window.previews?.[path]||picture(path);
const writeHash=hash=>{try{history.replaceState(null,'',location.href.split('#')[0]+hash);}catch{/* Sandboxed HTML previews have opaque origins. */}};
const key='lowbeam.asset-review.1';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const svg=(name,size=18)=>icon(name,size).outerHTML;
const icons={flag:svg(Flag,16),audio:svg(AudioLines,46),copy:svg(Copy,16)};
let notes={}, temporary=false;
try { notes=JSON.parse(localStorage.getItem(key)||'{}'); } catch { temporary=true; }
const attention=item=>notes[item.id]?.flag||!!notes[item.id]?.text?.trim()||!!notes[item.id]?.pin;
const categories=[...new Set(all.map(x=>x.category))];
for(const item of all){
  if(item.alias && notes[item.alias] && !notes[item.id])notes[item.id]=notes[item.alias];
}
let cat='', flagged=false, interactive=false, results=[], current=null, shot=0;
document.body.insertAdjacentHTML('afterbegin',`
<header>
  <img src="${wordmark}" alt="Lowbeam" class="mark">
  <label class="search">${svg(Search)}<input type="search" id="query" aria-label="Search assets" placeholder="Search by name, ID or source" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
  <div class="buttons">
    <button id="flagged" aria-pressed="false">${icons.flag} Review <b id="count">0</b></button>
    <button id="export" class="primary">${svg(Download,17)} Export notes</button>
  </div>
</header>
<main>
  <aside>
    <p class="eyebrow">Collection</p>
    <nav id="nav" aria-label="Asset categories"></nav>
    <label for="category" class="mobile">Collection</label>
    <select id="category" class="mobile"></select>
  </aside>
  <section>
    <div class="intro"><h1 id="title">Asset library</h1><span id="total" role="status"></span></div>
    <div class="controls">
      <p id="subtitle">Open a model to inspect it. Flag it or add a note for review.</p>
      <button id="models" aria-pressed="false">${svg(Box,16)} 3D only</button>
      <label for="group">${svg(ListFilter,16)} Group <select id="group"></select></label>
    </div>
    <div id="review" hidden>
      <div class="controls">
        <label for="summary">Your review</label>
        <button id="copyNotes">${icons.copy} Copy review</button>
      </div>
      <textarea id="summary" rows="5" readonly></textarea>
      <p id="retention"></p>
    </div>
    <div id="grid"></div>
  </section>
</main>
<dialog id="detail" aria-labelledby="name">
  <div class="dtop">
    <button id="close">${svg(X)} Close</button>
    <div class="buttons">
      <button id="previous" title="Left arrow">${svg(ChevronLeft)} Prev</button>
      <span id="position"></span>
      <button id="next" title="Right arrow">Next ${svg(ChevronRight)}</button>
    </div>
  </div>
  <div class="inspect">
    <div class="photos">
      <div id="stage"></div>
      <div id="views"></div>
      <div class="tools" id="zoomtools">
        <button id="live" aria-pressed="false">${svg(Box,16)} Explore 3D</button>
        <button id="out">${svg(ZoomOut,16)} Out</button>
        <button id="reset">${svg(RotateCcw,16)} Fit</button>
        <button id="in">${svg(ZoomIn,16)} In</button>
        <span id="scale">100%</span>
        <button id="isolate" hidden aria-pressed="false">${svg(Layers,16)} Solo layer</button>
        <button id="bright" hidden aria-pressed="false">${svg(Sun,16)} Brighter</button>
        <button id="pin" hidden>${svg(Pin,16)} Pin view</button>
      </div>
      <p id="caption"></p><p id="archive">Archived captures may show an earlier interface or model.</p>
    </div>
    <div class="side">
      <p class="eyebrow" id="path"></p>
      <h2 id="name"></h2>
      <p id="description"></p>
      <p class="buttons">
        <button id="ref">${icons.copy} Copy ID <b id="code"></b></button>
        <button id="flag" aria-pressed="false">${icons.flag} Flag</button>
      </p>
      <div id="pinned" class="buttons" hidden><button id="recall">${svg(Pin,16)} Saved view</button><button id="unpin">Remove pin</button></div>
      <label for="note">Review notes</label>
      <textarea rows="5" id="note" placeholder="What needs work?"></textarea>
      <p id="saved"></p>
      <p class="eyebrow">Source</p>
      <code id="source"></code>
    </div>
  </div>
  <div role="status" class="toast" id="notice"></div>
</dialog>
<div role="status" class="toast" id="status"></div>
`);
let timer;
function message(text){
  const box=$('detail').open?$('notice'):$('status');
  box.textContent=text;
  clearTimeout(timer);
  timer=setTimeout(()=>box.textContent='',3000);
}
function save(id,change) {
  notes[id]={...notes[id],...change};
  if(!notes[id].flag&&!notes[id].text?.trim()&&!notes[id].pin) delete notes[id];
  try {localStorage.setItem(key,JSON.stringify(notes));temporary=false;} catch {temporary=true;}
  if(temporary&&!current&&attention(all.find(a=>a.id===id)))message('Temporary review. Copy or export it before closing.');
  counts();
  if(current) updateNote();
}
function counts(){
  const n=all.filter(attention).length;
  $('count').textContent=n;
  $('export').disabled=!n;
  $('export').title=n?'Download a text file with IDs, notes and source paths':'Add a flag or note to export';
  $('flagged').setAttribute('aria-pressed',flagged);
}
function reviewText(){
  return ['Lowbeam review', ...all.filter(attention).map(row=>{
    const {flag,text,pin}=notes[row.id];
    return [row.id+'  '+row.name+'  /  '+row.category+'  /  '+row.group+(flag?'  [FLAG]':''),
      row.source,pin?'Camera '+JSON.stringify(pin):'',text?.trim()].filter(Boolean).join('\n');
  })].join('\n\n');
}

function summary(){
  const any=all.some(attention);
  $('review').hidden=!flagged||!any;
  if(flagged&&any){
    $('summary').value=reviewText();
    $('retention').textContent=temporary?'This preview can’t save changes. Copy or export before closing.':'Saved in this browser. Copy the review to share it.';
  }
}
function exportReview() {
  if(temporary&&!flagged){
    flagged=true;interactive=false;$('query').value='';select('');
  }
  const data=reviewText();
  const href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=href;
  link.download='lowbeam-review.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(href),20000);
  message(temporary?'If the download is blocked, use Copy review.':'Download requested for lowbeam-review.txt');
}
function select(next) {
  cat=next;
  const list=['',...categories];
  $('nav').innerHTML=list.map(v=>`<button data-cat="${esc(v)}" aria-pressed="${v===cat}">${esc(v||'All assets')} <b>${all.filter(x=>!v||x.category===v).length}</b></button>`).join('');
  $('category').innerHTML=list.map(v=>`<option value="${esc(v)}">${esc(v||'All assets')}</option>`).join('');
  $('category').value=cat;
  const groups=[...new Set(all.filter(x=>!cat||x.category===cat).map(x=>x.group))];
  $('group').innerHTML='<option value="">All groups</option>'+groups.map(v=>`<option>${esc(v)}</option>`).join('');
  render();
  scrollTo(0,0);
}
function render(){
  counts();
  summary();
  $('models').setAttribute('aria-pressed',interactive);
  $('subtitle').textContent=flagged?'Your flags, notes and pinned views appear here.':'Open a model to inspect it. Flag it or add a note for review.';
  const tokens=$('query').value.toLowerCase().trim().split(/\s+/);
  results=all.filter(x=>(!interactive||x.views)&&(!cat||x.category===cat)&&(!flagged||attention(x))&&(!$('group').value||x.group===$('group').value)&&
    tokens.every(q=>[x.id,x.alias,x.name,x.source,x.category,x.group,x.description,notes[x.id]?.text].join(' ').toLowerCase().includes(q)));
  $('title').textContent=flagged?'Review list':cat||'Asset library';
  $('total').textContent=results.length+(results.length===1?' asset':' assets');
  $('grid').innerHTML=results.map((r,i)=>`
    <article>
      <button class="open" data-id="${r.id}">
        <span class="preview ${r.kind||''}">${r.audio?icons.audio:`<img src="${preview(r.images[0])}" loading="${i<6?'eager':'lazy'}" alt="" decoding="async">`}
          ${r.views?`<small class="tag">${svg(Box,14)} 3D</small>`:r.kind?'':'<small class="tag">Archive</small>'}
          ${notes[r.id]?.pin||notes[r.id]?.text?.trim()?`<small class="marked">${notes[r.id]?.pin?svg(Pin,14):''} Review</small>`:''}
          ${r.images.length>1?`<small>${svg(Image,14)} ${r.images.length}</small>`:''}
        </span>
        <span class="body"><span class="label"><b>${esc(r.id)}</b> ${esc(r.group)}</span>
        <strong>${esc(r.name)}</strong></span>
      </button>
      <button class="quick" data-flag="${r.id}" aria-pressed="${!!notes[r.id]?.flag}" aria-label="Flag ${esc(r.name)}">${icons.flag} Flag</button>
    </article>`).join('')||`<div class="empty"><h2>${flagged?'No matching review items':'No assets found'}</h2><p>Try another search or return to the full collection.</p><button id="clear">Show all assets</button></div>`;
}
function updateNote(){
  $('flag').setAttribute('aria-pressed',!!notes[current.id]?.flag);
  $('pinned').hidden=!notes[current.id]?.pin;
  $('saved').textContent=temporary?'Temporary notes. Export before closing.':attention(current)?'Added to review. Saved in this browser.':'Notes add this asset to your review automatically.';
}
let scale=1,x=0,y=0,drag;
function zoom(n,dx=0,dy=0){
  scale=Math.max(1,Math.min(8,n));
  const stage=$('stage');
  const limitX=stage.clientWidth*(scale-1)/2, limitY=stage.clientHeight*(scale-1)/2;
  x=Math.min(limitX,Math.max(-limitX,x+dx));
  y=Math.min(limitY,Math.max(-limitY,y+dy));
  if(stage.firstElementChild)stage.firstElementChild.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  stage.classList.toggle('pan',scale>1);
  $('out').disabled=scale<=1;
  $('in').disabled=scale>=8;
  $('scale').textContent=Math.round(scale*100)+'%';
}
let engine,inspector,live=false,revision=0,idle;
function stopLive(){
  revision++;
  live=false;
  $('live').setAttribute('aria-pressed',false);
  $('scale').hidden=false;
  $('isolate').hidden=$('bright').hidden=$('pin').hidden=true;
  $('isolate').setAttribute('aria-pressed',false);
  $('bright').setAttribute('aria-pressed',false);
  clearTimeout(idle);
  idle=setTimeout(()=>{inspector?.dispose();inspector=null;},45000);
}
function show(index){
  stopLive();
  shot=index;
  $('live').hidden=!current.views;
  const image=current.images[index];
  $('stage').innerHTML=current.audio?icons.audio:`<img draggable="false" src="${picture(image)}" alt="${esc(current.name)} view ${index+1}">`;
  $('views').innerHTML=current.images.length>1?current.images.map((url,i)=>`<button data-view="${i}" aria-label="View ${i+1}" aria-pressed="${index===i}"><img src="${preview(url)}" alt=""></button>`).join(''):'';
  $('zoomtools').hidden=!!current.audio;
  $('caption').textContent=current.kind==='file'?(current.audio?'Audio file · ':'Source file · ')+Math.ceil(current.size/1024)+' KB':
    (image.includes('/asset-library/')||image.startsWith('renders/')?'Model render':'Archived view')+' '+(index+1)+' of '+current.images.length+'  /  '+image.replace(/^\.\.\//,'');
  $('archive').hidden=!!current.kind||!!current.views?.[index];
  const view=current.views?.[index];
  if(view)$('caption').textContent='Model render '+(index+1)+' of '+current.views.length+'  /  '+(view.location||current.group);
  zoom(1);
}
async function explore(saved){
  const button=$('live');
  if(button.disabled)return;
  if(live&&!saved){show(shot);return;}
  const subject=current;
  const index=subject.views[saved?.index]?saved.index:subject.views[shot]?shot:0;
  show(index);
  clearTimeout(idle);
  const version=revision;
  setBusy(button,true);
  $('caption').textContent='Preparing the 3D scene. Close the view to cancel.';
  try {
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    if(version!==revision)return;
    engine??=window.startViewer();
    inspector??=engine.createInspector();
    const active=saved?.eye?{...subject,views:subject.views.map((v,i)=>i===index?{...v,...saved}:v)}:subject;
    await inspector.show(active,index);
    if(version!==revision)return;
    live=true;
    button.setAttribute('aria-pressed',true);
    $('stage').replaceChildren(inspector.canvas);
    $('caption').textContent='Drag to orbit. Right-drag or use two fingers to pan. Scroll or pinch to zoom.';
    $('scale').hidden=true;
    $('isolate').hidden=subject.scene!=='freeway';
    $('bright').hidden=$('pin').hidden=false;
    $('in').disabled=$('out').disabled=false;
    if(saved?.isolated)$('isolate').click();
    if(saved?.boost)$('bright').click();
  } catch(e) {
    console.warn(e);
    inspector?.dispose();inspector=null;
    if(version===revision)$('caption').textContent='3D unavailable here. Try opening this HTML in Chrome or Edge. The images and notes still work.';
  } finally {setBusy(button,false);}
}
function open(id){
  current=all.find(r=>r.id===id);
  const index=results.indexOf(current);
  if(!current||index<0)return;
  $('position').textContent=(index+1)+' / '+results.length;
  $('previous').disabled=$('next').disabled=results.length===1;
  $('path').textContent=current.category+' / '+current.group;
  $('name').textContent=current.name;
  $('description').textContent=current.description||'';
  $('code').textContent=id;
  $('source').textContent=current.source;
  $('source').title='src/prototypes/lowbeam/'+current.source;
  $('note').value=notes[id]?.text||'';
  updateNote();
  if(!$('detail').open)$('detail').showModal();
  $('detail').scrollTop=0;
  writeHash('#'+id);
  show(0);
}
function step(n){open(results[(results.indexOf(current)+n+results.length)%results.length].id);}
$('query').oninput=()=>{render();scrollTo(0,0);};
$('group').onchange=render;
$('category').onchange=e=>select(e.target.value);
$('nav').onclick=e=>{const btn=e.target.closest('button');if(btn)select(btn.dataset.cat);};
$('models').onclick=()=>{interactive=!interactive;render();scrollTo(0,0);};
$('flagged').onclick=()=>{flagged=!flagged;interactive=false;$('query').value='';select('');};
$('copyNotes').onclick=async()=>{
  const button=$('copyNotes');
  setBusy(button,true);
  try {
    await navigator.clipboard.writeText($('summary').value);
    message('Copied your review');
  } catch {
    $('summary').focus();
    $('summary').select();
    message('Review selected. Use your copy shortcut.');
  } finally {setBusy(button,false);}
};
$('export').onclick=exportReview;
$('grid').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const {id,flag}=btn.dataset;
  if(id)open(id);
  if(flag){
    save(flag,{flag:!notes[flag]?.flag});
    btn.setAttribute('aria-pressed',!!notes[flag]?.flag);
    if(flagged)render();
  }
  if(btn.id==='clear'){flagged=interactive=false;$('query').value='';select('');}
};
$('views').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const index=Number(b.dataset.view);
  if(live&&current.views?.[index])explore({index});
  else show(index);
};
$('close').onclick=()=>$('detail').close();
$('detail').onclose=()=>{
  const id=current.id;
  stopLive();
  current=null;
  writeHash('');
  render();
  document.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true});
};
$('previous').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('flag').onclick=()=>save(current.id,{flag:!notes[current.id]?.flag});
$('note').oninput=e=>save(current.id,{text:e.target.value});
$('ref').onclick=async()=>{
  const btn=$('ref');setBusy(btn,true);
  try {await navigator.clipboard.writeText(current.id);message('Copied '+current.id);}
  catch {
    const range=document.createRange();range.selectNodeContents($('code'));
    getSelection().removeAllRanges();getSelection().addRange(range);
    message('ID selected. Use your copy shortcut.');
  } finally {setBusy(btn,false);}
};
$('live').onclick=()=>explore();
$('bright').onclick=()=>{
  const on=$('bright').getAttribute('aria-pressed')!=='true';
  $('bright').setAttribute('aria-pressed',on);inspector.light(on);
};
$('isolate').onclick=()=>{
  const on=$('isolate').getAttribute('aria-pressed')!=='true';
  $('isolate').setAttribute('aria-pressed',on);inspector.layer(on);
};
$('pin').onclick=()=>{
  save(current.id,{pin:{index:shot,...inspector.coordinates()}});
  message('View pinned to your review');
};
$('recall').onclick=()=>explore(notes[current.id].pin);
$('unpin').onclick=()=>save(current.id,{pin:undefined});
$('in').onclick=()=>live?inspector.move(1/1.5):zoom(scale*1.5);
$('out').onclick=()=>live?inspector.move(1.5):zoom(scale/1.5);
$('reset').onclick=()=>live?inspector.reset():zoom(1);
$('stage').onwheel=e=>{if(live||current.audio||e.ctrlKey)return;e.preventDefault();zoom(scale*(e.deltaY<0?1.2:1/1.2));};
$('stage').onpointerdown=e=>{if(scale>1){drag=e;$('stage').setPointerCapture(e.pointerId);}};
$('stage').onpointermove=e=>{if(drag){zoom(scale,e.clientX-drag.clientX,e.clientY-drag.clientY);drag=e;}};
$('stage').onlostpointercapture=()=>drag=null;
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')||e.metaKey||e.altKey||e.ctrlKey||!current)return;
  if(e.key==='ArrowRight')step(1);
  if(e.key==='ArrowLeft')step(-1);
  if(e.key.toLowerCase()==='f')$('flag').click();
});
select('');
const initial=all.find(item=>item.id===location.hash.slice(1)||item.alias===location.hash.slice(1));
if(initial)open(initial.id);
