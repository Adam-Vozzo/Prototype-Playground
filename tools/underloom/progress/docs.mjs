// Turns the studies and the plan into rows for the progress page. Recipe in docs/underloom/handover/progress-page.md. Reads the last commit, writes only into the system's temporary folder.
//   node docs.mjs          build; prints the db_write_files call for whatever changed
//   node docs.mjs --sent   after that call went through: remember it
import fs from 'node:fs';import path from 'node:path';import {execFileSync as run} from 'node:child_process';import {createHash} from 'node:crypto';
const HERE=import.meta.dirname,WORK=path.join((await import('node:os')).tmpdir(),'underloom-progress'),GIT=process.env.REPO||path.join(HERE,'../../..'),REPO=WORK+'/snapshot',D=REPO+'/docs/underloom/',OUT=WORK+'/docs/',SENT=OUT+'sent.json';
const SLUG=process.env.UNDERLOOM_PAGE||'(the page: ask the owner for its link)';
fs.mkdirSync(OUT,{recursive:true});
const sent=fs.existsSync(SENT)?JSON.parse(fs.readFileSync(SENT)):{};
const hash=s=>createHash('sha1').update(s).digest('hex').slice(0,12);
if(process.argv[2]==='--sent'){for(const f of JSON.parse(fs.readFileSync(OUT+'pending.json')))sent[f.id]={hash:f.hash,version:(sent[f.id]?.version||0)+1};fs.writeFileSync(SENT,JSON.stringify(sent,null,1));fs.writeFileSync(OUT+'pending.json','[]');console.log('remembered');process.exit()}
const warn=[];
/* always the last commit, never the half-finished edits of whoever is working */
fs.rmSync(REPO,{recursive:true,force:true});fs.mkdirSync(REPO,{recursive:true});fs.writeFileSync(REPO+'.tar',run('git',['-C',GIT,'archive','HEAD','docs/underloom','src/prototypes/underloom','tools/underloom'],{maxBuffer:4e8}));run('tar',['-xf',REPO+'.tar','-C',REPO]);fs.rmSync(REPO+'.tar');

/* ---------- what each document is, in two sentences, and what its authors could not open ---------- */
const DOCS=[
 {id:'research-prime',file:'research/metroid-prime.md',title:'Metroid Prime',about:'How its world is put together',
  took:'Every new ability has to reopen ground you already know, and each place is turned inside out once by something big that happens there. Half of Prime\'s main route goes through rooms you have already seen, so ours may use no more than about a third.',
  gaps:'The whole video was read from its transcript; its graphs were not seen. The Reddit discussion could not be opened.'},
 {id:'research-souls',file:'research/dark-souls.md',title:'Dark Souls',about:'How one world folds back on itself',
  took:'The world loops back to the town again and again, with a first long lift home after about three hours. Dark Souls stops looping in its last third, which is the fault everyone names, so ours keeps going to the end.',
  gaps:'The video would not play, but its full transcript was read; its diagram was not seen. The developers\' interview, the 3D map viewers and Reddit could not be opened.'},
 {id:'research-knight',file:'research/hollow-knight-silksong.md',title:'Hollow Knight and Silksong',about:'Pacing, upgrades and money',
  took:'The game opens narrow, spreads wide in the middle and narrows again. You start with less than the prototype gave you, and earn the rest; and there are always a few places you could go next.',
  gaps:'Read a second time, first-hand: Steam\'s own figures for how far people get, the makers\' interviews and Mark Brown\'s essay. The fan wiki was not opened, so prices and bench counts are still second-hand.'},
 {id:'research-rain',file:'research/rain-world.md',title:'Rain World',about:'How a place feels alive without you',
  took:'Every animal eats something, fears something, and gets on with its life whether you are there or not. What everyone notices is how they move; and an animal a room depends on must never have wandered off.',
  gaps:'Both of the makers\' talks have now been read in full from their transcripts. The fan wiki was not opened, so the odds, gate prices and reputation limits are second-hand.'},
 {id:'research-agency',file:'research/agency.md',title:'Whose route is it?',about:'The Hollow Knight video you sent, and what it changed',
  took:'Guide people for a while, then open many roads at once: two ways into every place, two uses for every new ability, a warning instead of a lock wherever that will do. The plan was too much of a corridor, and has been opened up.',
  gaps:'The whole video was read from its transcript; its drawn maps were not seen. The figures come from pretend players, not people.'},
 {id:'research-cohesion',file:'research/cohesion.md',title:'What makes it one solid place',about:'Metroid Prime and Dark Souls, after your note about platforms in the sky',
  took:'It isn\'t roofs, it\'s ground: the land goes on to a cliff, a wall or water, there is never nothing below the horizon, and a border between two places is a walk and not a door.',
  gaps:'The drawn maps inside the two videos could not be seen, because YouTube asks for a human check; their full words were read. The Reddit thread and the fan wikis stay unread.'},
 {id:'research-worlds',file:'research/other-worlds.md',title:'Other worlds',about:'How long, where people stop, finding your way, cameras',
  took:'More people leave on the road to the second goal than at the first boss. Hours should come from fights worth a second go, things that were there all along, and people who have changed.',
  gaps:'Our 10 to 12 hours of story is a careful guess that rests mostly on one comparison, with Metroid Prime. Steam shows where people stop, never why.'},
 {id:'research-art',file:'research-art.md',title:'Look and drawing style',about:'Written for the prototype',
  took:'One family of colour owns each place and the fog does most of the work, with one huge flat shape in every view. Only a threat ever glows red.',
  gaps:'Colours were measured from compressed trailer pictures, so they are close, not exact. Some pages were read only as search excerpts.'},
 {id:'research-systems',file:'research-systems.md',title:'How things move and react',about:'Written for the prototype',
  took:'Starting numbers for jumping, fighting, the camera and how an animal notices you. Fire, water, spark and silk act the same way on everything, so you can try things nobody planned.',
  gaps:'Most wikis and developers\' blogs were blocked and read as search excerpts. Only three Wikipedia articles were opened.'},
 {id:'plan-world',file:'world.md',title:'The world, written out',about:'Story, people, animals, bosses, looks and sound'}];

/* ---------- words for the plan's own marks ---------- */
const AFTER={'#arrived':'you arrive in town','#caught':'the dropped stitch is caught','#carder':'the Carder stops','#dyer':'Master Murrey gives up his stay','#provost':'the Provost gives up their stay','#treadler':'the Treadler lifts her foot','#reader':'the Reader stops reading','#row':'the loom takes its one step','#truth':'you read the names','#kite':'the Old Kite lets go','#tinea':'Dam Tinea wakes','#farthing':'Farthing is home','#finisher':'Mr Snell is beaten','#tuned':'the bells are in tune','#left':'the left pedal is free','#right':'the right pedal is free','#end':'the end'};
const after=f=>AFTER[f]||(warn.push('no plain words for '+f),'something that happens later');
const FIX={ // file-specific rewording, so nothing reads like code
 'world.md':[[/ \(a note on the blue door, `dye\.tidemark`\)/,' (a note on the blue door)'],[/ \(a complaint stuffed in a bell, `harness\.stopped`\)/,' (a complaint stuffed in a bell)'],[/ \(`treadles\.lowroad`\)/,''],[/ \(`cards\.misfile`\)/,''],[/Snell's bench is in `dye\.dryingloft`; his umbrella is in `treadles\.chapel`, under water/,'Snell\'s bench is in the drying loft of the Dyeworks; his umbrella is in the sunk chapel, under water'],[/\*\*Every page has a `room` line\*\* in `story\/pages\.ts` saying what must be true in the room it's found in\. Build it so\./,'Every page says what must be true in the room it is found in, and the room is built so.'],[/: `world\/land\.ts`, `world\/frame\.ts` and `world\/vistas\.ts`, by `architect`; the light and the sky by `look`\./,'.'],[/^The design of the full game\.[\s\S]*?\n\n/m,'The design of the full game. Every place has its own page in the plan, with its rule, its history, its mood and what changes it, and every room has its idea in a sentence.\n\n'],[/```[\s\S]*?```/,'@@MAP@@'],[/ \(`world\/vistas\.ts`\)/,''],[/from where its plan's `sees` says/,'from the spots its page names'],[/ \(in `reed\.hook`\)/,' (in the last room)'],[/are in the plan's `life`/,'are on each place\'s page'],[/Prose rules from \[design\.md\]\(design\.md\) §4 hold:/,'The prototype\'s rules for writing hold:'],[/Style rules in \[research-art\.md\]\(research-art\.md\)/,'Style rules are in [the art study](go:research-art)'],[/What each does is in its event in the plan\./,'What each does is on the page of the place it lives in.'],[/The palettes are in `areas\/palettes\.ts`:/,'The palettes:'],[/visible on the model from `#caught` on/,'visible from then on'],[/(\d) `(#\w+)` /g,(_,n,f)=>n+', once '+after(f)+': '],[/(after|until) `(#\w+)`/g,(_,w,f)=>w+' '+after(f)]],
 'research/metroid-prime.md':[[/ Companions: .*$/m,''],[/kept as data, which is how this file's tables were made/,'kept as data, which is how the tables here were made'],[/computed for this file from/,'worked out for this study from']],
 'research/hollow-knight-silksong.md':[[/ Companion to \[.*?\]\(.*?\)\./,'']],
 'research/dark-souls.md':[[/What the owner's video argues/,'What the video argues'],[/the owner's video \(/,'the video you sent (']],
 'research/rain-world.md':[[/It adds to \[research-systems\.md\]\(\.\.\/research-systems\.md\)/,'It adds to [the study of how things move and react](go:research-systems)'],[/ \(`docs\/tiles[^`]*`\)/,'']],
 'research-art.md':[[/ Reference stills stay out of the repo\./,''],[/`L` is luma/,'L is brightness'],[/This repo's Vey has 3,978 triangles and one 256 × 256 atlas \(`[^`]*`\)\./,'One of our own earlier characters has 3,978 triangles and one 256 × 256 texture.'],[/`FogExp2` density/,'Fog density'],[/\*\*This repo:\*\* Vey, Marrow, Rook and the rest of the Gloaming cast belong to that story\./,'**Our own earlier prototypes:** their characters belong to their stories.'],[/- \[ \] /g,'- '],[/because the page itself was blocked in this session/,'because the page itself was blocked']],
 'research-systems.md':[[/blocked from this container/,'blocked here'],[/One `Creature` class with a data table `[^`]*`\. No player-specific code: the hero is just another row\./,'One kind of creature underneath, with a table of who feels what about whom, and how strongly. Nothing special for the player: the hero is just another row.'],[/`max\(prey, threat, rival, noise, den, curiosity\)`, then one of the states `[^`]*`/,'the strongest of prey, threat, rival, noise, den and curiosity wins, and the animal then idles, forages, investigates, stalks, chases, grabs, drags home, flees or sleeps'],[/Ghost record `[^`]*`/,'A ghost remembers where you were, how fast you were going, when you were last seen and how sure the animal is'],[/for example `1 - distance \/ maxDistance`/,'for example how near it is, as a share of the furthest it could be'],[/Lock-on score = `[^`]*`/,'Lock-on counts nearness three times, the middle of the screen twice and threat once'],[/tags such as `([^`]*)`/,'tags such as $1'],[/\*\*Stim bus:\*\* everything emits `[^`]*`\. Objects and creatures subscribe by tag\. Noise and light are stims too\./,'**Things tell each other:** everything announces what it is doing, where, how far it carries and how strongly. Objects and creatures listen for what concerns them. Noise and light count too.'],[/`light \* \(0\.6[^`]*`/,'Light, more if moving, less if crouched'],[/`visibility \* [^`]*`/,'Faster the nearer and clearer you are, 0.8 s at best'],[/One `applyStim\(target, stim\)` function and one tag table\. No pairwise object scripts\./,'One set of rules for all of it, and no special cases for pairs of things.'],[/Jump maths: set height `h` and time to apex `t`, then \[`g = 2h \/ t\^2`\]\(([^)]*)\) and `v0 = 2h \/ t`\./,'Jump maths: choose how high and how long to the top, and [gravity and take-off speed follow from those two]($1).']]};
const HOME={'cohesion.md':['research-cohesion','the study of solid places'],'agency.md':['research-agency','the study of whose route it is'],'other-worlds.md':['research-worlds','the study of other worlds'],'metroid-prime.md':['research-prime','the Metroid Prime study'],'dark-souls.md':['research-souls','the Dark Souls study'],'rain-world.md':['research-rain','the Rain World study'],'hollow-knight-silksong.md':['research-knight','the Hollow Knight study'],'research-systems.md':['research-systems','the study of how things move'],'research-art.md':['research-art','the art study'],'world.md':['plan-world','the world document'],'regions.md':['plan-world','the building guide']};
const homes=s=>s.replace(/\[([^\]]+)\]\((?:\.\.?\/)*(?:research\/)?([\w-]+\.md)\)/g,(m,t,f)=>HOME[f]?'['+(/\.md$/.test(t)?HOME[f][1]:t)+'](go:'+HOME[f][0]+')':m)
 .replace(/`node tools\/underloom\/plan\/wander\.mjs`/g,'A script').replace(/`node tools\/underloom\/plan\/touch\.mjs`/g,'A script').replace(/`(?:node )?tools\/underloom\/plan\.mjs`/g,'the planning script').replace(/`(?:world\/)?frame\.ts`/g,'the frame').replace(/`(?:world\/)?vistas\.ts`/g,'the views').replace(/`world\/land\.ts`/g,'the land').replace(/after `#row`/gi,m=>m[0]==='A'?'After the loom has moved':'after the loom has moved').replace(/`#row`/g,'the loom\'s one step').replace(/`(sees|kept|flip|open|architect|look)`/g,'$1');
const inlineFix=s=>homes(s).replace(/\bthis file\b/g,'this study').replace(/\bthis repo\b/gi,'our own work').replace(/\bthe repo\b/gi,'our own files');

/* ---------- Markdown to blocks the page can draw without any markup ---------- */
const inl=(s,where)=>{const o=[];const add=x=>{if(typeof x==='string'&&typeof o[o.length-1]==='string')o[o.length-1]+=x;else if(x!=='')o.push(x)};
 const link=(m)=>{const [,t,u]=m;if(u.startsWith('go:'))return['go',u.slice(3),...inl(t,where)];if(/^https:/.test(u))return['a',u,...inl(t,where)];if(/^http:/.test(u))return['a','https'+u.slice(4),...inl(t,where)];warn.push(where+': link without a home: '+m[0]);return null};
 while(s){let m;
  if(m=s.match(/^`([^`]+)`/)){const c=m[1];if(/^#[0-9a-f]{6}$/i.test(c))add(['sw',c]);else if(/^\[.*\]$/.test(c))add(['t',c]);else if(/^[<>=~#]+$/.test(c))add(c);else{warn.push(where+': code words: '+c);add(c)}s=s.slice(m[0].length);continue}
  if(m=s.match(/^\[((?:[^\[\]]|\[[^\]]*\])+)\]\(((?:[^()\s]|\([^)]*\))+)\)/)){const l=link(m);add(l||m[1]);s=s.slice(m[0].length);continue}
  if((m=s.match(/^\[(?:[A-Z](?:[ ,]+(?:from )?[A-Z0-9:,. -]*)?|[A-Z] from [A-Z])\]/))){add(['t',m[0]]);s=s.slice(m[0].length);continue}
  if(m=s.match(/^\*\*((?:[^*]|\*(?!\*))+)\*\*/)){add(['b',...inl(m[1],where)]);s=s.slice(m[0].length);continue}
  if(m=s.match(/^\*([^*\s][^*]*)\*/)){add(['i',...inl(m[1],where)]);s=s.slice(m[0].length);continue}
  if(m=s.match(/^\\([|*_\[\]])/)){add(m[1]);s=s.slice(2);continue}
  m=s.match(/^[^`\[*\\]+/)||[s[0]];add(m[0]);s=s.slice(m[0].length)}
 return o};
const cells=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(c=>c.trim());
const parse=(md,where)=>{const L=md.split('\n'),o=[];let i=0,title='',n=0;const X=s=>inl(s.trim(),where);
 const item=/^(\s*)(?:[-*]|(\d+)\.)\s+(.*)$/;
 while(i<L.length){const l=L[i];let m;
  if(!l.trim()||/^---+$/.test(l)){i++;continue}
  if(l==='@@MAP@@'){o.push({t:'map'});i++;continue}
  if(/^```/.test(l)){const b=[];i++;while(i<L.length&&!/^```/.test(L[i]))b.push(L[i++]);i++;o.push({t:'pre',x:b.join('\n')});continue}
  if(m=l.match(/^(#+)\s+(.*)/)){if(m[1].length===1)title=m[2];else o.push({t:'h',l:m[1].length,x:X(m[2]),id:'p'+(++n)});i++;continue}
  if(/^\s*\|/.test(l)){const h=cells(l),r=[];i+=2;while(i<L.length&&/^\s*\|/.test(L[i]))r.push(cells(L[i++]).map(X));o.push({t:'tb',h:h.map(X),r});continue}
  if(m=l.match(item)){const ord=!!m[2],b={t:ord?'ol':'ul',i:[]};if(ord&&+m[2]!==1)b.s=+m[2];
   while(i<L.length&&(m=L[i].match(item))&&!!m[2]===ord){let s=m[3];i++;while(i<L.length&&L[i].trim()&&!item.test(L[i])&&!/^\s*\||^#|^```/.test(L[i]))s+=' '+L[i++].trim();b.i.push(X(s));let j=i;while(j<L.length&&!L[j].trim())j++;if(j<L.length&&item.test(L[j])&&!!L[j].match(item)[2]===ord)i=j}
   o.push(b);continue}
  let s=l;i++;while(i<L.length&&L[i].trim()&&!item.test(L[i])&&!/^\s*\||^#|^```|^@@/.test(L[i]))s+=' '+L[i++].trim();o.push({t:'p',x:X(s)})}
 return{title,b:o}};
const when=f=>new Date(+run('git',['-C',GIT,'log','-1','--format=%ct','--',f]).toString()*1e3).toISOString().slice(0,16)+'Z';
const rows={},index={research:[]};
for(const d of DOCS){let md=fs.readFileSync(D+d.file,'utf8');for(const[a,b]of FIX[d.file]||[]){const was=md;md=md.replace(a,b);if(md===was)warn.push(d.file+': rewording no longer fits: '+a)}
 const {b}=parse(inlineFix(md),d.file),at=when('docs/underloom/'+d.file),mins=Math.max(1,Math.round(md.replace(/\]\([^)]*\)/g,']').split(/\s+/).length/210));
 rows[d.id]={title:d.title,about:d.about,at,mins,gaps:d.gaps||'',body:JSON.stringify(b)};
 if(d.took)index.research.push({id:d.id,title:d.title,about:d.about,took:d.took,gaps:d.gaps,mins,at});else index.world={id:d.id,title:d.title,about:d.about,mins,at}}

/* ---------- the plan ---------- */
const P=REPO+'/src/prototypes/underloom/world/plan/';
const {pathToFileURL}=await import('node:url'),{regions}=await import(pathToFileURL(P+'index.ts').href),{stitches,heads}=await import(pathToFileURL(P+'stitches.ts').href);
let walk;try{walk=JSON.parse(run(process.execPath,[REPO+'/tools/underloom/plan.mjs','--json'],{maxBuffer:1e8,stdio:['ignore','pipe','ignore']}))}catch(e){walk=JSON.parse(e.stdout)}
const species={};for(const m of fs.readFileSync(D+'world.md','utf8').matchAll(/^\| \*\*(\w+)\*\* \| [^|]* \| ([^|]*) \|/gm))species[m[1].toLowerCase()]={name:m[1],line:m[2].trim()};
const low=n=>n.replace(/^The /,'the '),names={};for(const r of regions)for(const k in r.rooms)names[r.id+'.'+k]=r.rooms[k].name;
const bossOf=w=>{const m=w.match(/^(?:\w+ )?[Bb]oss[^:]*: (the )?([A-Z][\w' -]*?)(?=[,.]|$)/);return m&&(m[1]?'The ':'')+m[2]};
const and=(a,w='and')=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+w+' '+a[a.length-1];
const needs=n=>{if(!n)return'';const alts=n.split('|').map(a=>a.split('+')),st=[],fl=[];for(const a of alts){const s=a.filter(x=>stitches[x]).map(x=>stitches[x].name);if(s.length)st.push(and(s));for(const x of a)if(x[0]==='#')fl.push(after(x));else if(!stitches[x])warn.push('need '+x)}
 return cap([st.length?'needs '+and(st,'or'):'',fl.length?'opens once '+and([...new Set(fl)]):''].filter(Boolean).join(', and '))};
const cap=s=>s&&s[0].toUpperCase()+s.slice(1);
const flat=(s,r)=>{const ids=Object.keys(r.rooms).join('|'),said=k=>low(r.rooms[k].name);
 s=s.replace(/^It is the flip\./,'This is the change itself.');
 s=s.replace(new RegExp(`\\b([Ii]n|over|through) ((?:(?:${ids}), )*(?:${ids}) and (?:${ids}))\\b`,'g'),(_,w,l)=>w+' '+and(l.split(/, | and /).map(said)));
 return s.replace(/After (#\w+)/g,(_,f)=>'After '+after(f)).replace(/#\w+/g,f=>{return after(f)})};
const flips=r=>{const o=[];let rest=r.flip;const parts=rest.split(/(?=(?:^|(?<=\. ))#\w+: )/);for(const p of parts){const m=p.match(/^(#\w+): ([\s\S]*)/);o.push(m?{when:cap('once '+after(m[1])),what:cap(flat(m[2].trim(),r))}:{when:'',what:flat(p.trim(),r)})}return o};
const KIND={arch:'An open way',shutter:'A shutter',lift:'A lift',drop:'A drop, one way only',latch:'A shortcut',seal:'A sealed door'};
const q=(x,r)=>x.includes('.')?x:r.id+'.'+x,links={},ways={};
for(const r of regions)for(const d of r.doors){const a=q(d.a,r),b=q(d.b,r),ra=a.split('.')[0],rb=b.split('.')[0];if(ra===rb)continue;
 const base={how:KIND[d.kind],looks:d.looks||''};
 const from=d.kind==='latch'?q(d.from,r):'';
 const put=(R,room,toR,toRoom,need,note)=>(ways[R]??=[]).push({room:names[room],to:toR,toRoom:names[toRoom],...base,needs:needs(need),note});
 const shut='Opened from '+(from?low(names[from]):'');
 put(ra,a,rb,b,d.needs,from?(from===a?'You open it from this side':shut):'');
 if(d.kind==='drop')(ways[rb]??=[]).push({room:names[b],to:ra,toRoom:names[a],how:'Where a drop lands',looks:'',needs:'',note:'No way back up'});else put(rb,b,ra,a,d.back===undefined?d.needs:d.back,from?(from===b?'You open it from this side':shut):'');
 const k=[ra,rb].sort().join('-'),l=links[k]??={a:ra,b:rb,s:'one'};const st=d.kind==='drop'?'one':d.kind==='latch'||d.needs?'gate':'open';if(['one','gate','open'].indexOf(st)>['one','gate','open'].indexOf(l.s))l.s=st}

/* hour by hour */
const T=walk.runs.typical,hm=s=>Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0'),long=s=>{const m=Math.round(s/60);return Math.floor(m/60)+' hours'+(m%60?' '+m%60+' minutes':'')};
const hours=Array.from({length:Math.ceil(T.seconds/3600)},()=>({seg:[],got:[]})),first={};let prev=0;
for(const s of[...T.steps,{room:T.steps.at(-1).room,clock:T.seconds}]){const r=s.room.split('.')[0];first[r]??=prev;let a=prev;while(a<s.clock){const h=Math.floor(a/3600),e=Math.min(s.clock,(h+1)*3600),g=hours[h].seg,p=g.at(-1);if(p&&p.r===r)p.m+=e-a;else g.push({r,m:e-a});a=e}prev=s.clock}
const firstLine=w=>{const p=w.split(/(?<=\.) /);return(p[0].length<24&&p[1]?p[0]+' '+p[1]:p[0])};const evs={};for(const r of regions)for(const k in r.rooms)for(const e of r.rooms[k].events||[])evs[e.flag]={...e,room:r.id+'.'+k};
for(const h of hours){let t=0;for(const g of h.seg){const a=Math.round(t/60);t+=g.m;g.m=Math.round(t/60)-a}}
for(const g of T.gains){const h=hours[Math.min(hours.length-1,Math.floor(g.clock/3600))],where=names[g.room],r=g.room.split('.')[0];
 if(g.kind==='stitch')h.got.push({k:'ability',at:hm(g.clock),name:stitches[g.what].name,line:stitches[g.what].gives,where,r});
 else{const e=evs[g.what],b=e&&bossOf(e.what);if(b)h.got.push({k:'boss',at:hm(g.clock),name:b,line:'',where,r});else if(e)h.got.push({k:'event',at:hm(g.clock),name:firstLine(e.what),line:'',where,r})}}

/* the drawing: cut through the middle, north on the left; what stands east or west of the cut is folded out beside it */
const COL={n:[8,92],m:[114,202],e:[224,306],s:[326,392]},GAP=16,top=Math.max(...regions.map(r=>r.box.max[1]))+8,H=top-Math.min(...regions.map(r=>r.box.min[1]))+10;
const boxes=regions.map(r=>{const c=i=>(r.box.min[i]+r.box.max[i])/2,side=c(0)<-90?'west':c(0)>90?'east':'',z=c(2),w=Math.abs(z)<90&&r.id!=='creel',col=side==='west'?'n':side==='east'?'e':w?'m':z<0?'n':'s';return{id:r.id,side,col,x:COL[col][0],w:COL[col][1]-COL[col][0],y:top-r.box.max[1]+GAP/2,b:top-r.box.min[1]-GAP/2}}).sort((a,b)=>a.y-b.y);
for(const c of'nmes'){let p=null;for(const b of boxes.filter(b=>b.col===c)){if(p&&b.y<p.b+GAP)b.y=p.b+GAP;p=b}}
if(process.env.BOXES)console.error(boxes.map(b=>[b.id,b.col,Math.round(b.y),Math.round(b.b)].join(' ')).join('\n'),H);
const S=4,GW=100,GH=Math.ceil(H/S),used=new Int16Array(GW*GH),block=new Int8Array(GW*GH);
boxes.forEach((b,i)=>{for(let y=Math.floor(b.y/S);y<=Math.floor(b.b/S);y++)for(let x=Math.floor(b.x/S);x<=Math.floor((b.x+b.w)/S);x++)block[y*GW+x]=i+1});
const route=(A,B)=>{ // cheapest path round the boxes; prefers few bends and room of its own
 const a=boxes.findIndex(b=>b.id===A)+1,b=boxes.findIndex(x=>x.id===B)+1,N=GW*GH,dist=new Float64Array(N*4).fill(1e9),from=new Int32Array(N*4).fill(-1),Q=[],dx=[1,0,-1,0],dy=[0,1,0,-1];
 const ok=(p,x,y)=>{let n=0;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]])for(const k of[1,2,3])if(block[(y+v*k)*GW+x+u*k]===p&&(u?x+u:y+v)>=0)n|=0;return true};
 const push=(d,s)=>{let i=Q.length;Q.push([d,s]);while(i){const p=(i-1)>>1;if(Q[p][0]<=d)break;Q[i]=Q[p];i=p}Q[i]=[d,s]},pop=()=>{const r=Q[0],l=Q.pop();if(Q.length){let i=0;for(;;){let c=2*i+1;if(c>=Q.length)break;if(c+1<Q.length&&Q[c+1][0]<Q[c][0])c++;if(Q[c][0]>=l[0])break;Q[i]=Q[c];i=c}Q[i]=l}return r};
 for(let y=1;y<GH-1;y++)for(let x=1;x<GW-1;x++)if(block[y*GW+x]===a)for(let k=0;k<4;k++){const X=x+dx[k],Y=y+dy[k];if(block[Y*GW+X]!==a){ // leave from away from the corners
   const bx=boxes[a-1],px=x*S+2,py=y*S+2,c=k%2?Math.min(px-bx.x,bx.x+bx.w-px):Math.min(py-bx.y,bx.b-py),d=(c<12?30:0)-c*.06+used[y*GW+x]*9;const s=(y*GW+x)*4+k;if(d<dist[s]){dist[s]=d;push(d,s)}}}
 let end=-1;while(Q.length){const[d,s]=pop();if(d>dist[s])continue;const c=s>>2,k=s&3,x=c%GW,y=c/GW|0;if(block[c]===b){end=s;break}
  for(let n=0;n<4;n++){if((n+2)%4===k)continue;if(block[c]===a&&n!==k)continue;const X=x+dx[n],Y=y+dy[n];if(X<0||Y<0||X>=GW||Y>=GH)continue;const t=Y*GW+X,h=block[t];if(h&&h!==b)continue;
   let e=d+1+(n!==k?7:0)+used[t]*3;if(h===b){const bx=boxes[b-1],px=X*S+2,py=Y*S+2,cc=n%2?Math.min(px-bx.x,bx.x+bx.w-px):Math.min(py-bx.y,bx.b-py);if(n!==k)continue;e+=(cc<12?30:0)-cc*.06}
   const v=t*4+n;if(e<dist[v]){dist[v]=e;from[v]=s;push(e,v)}}}
 if(end<0){warn.push('no way to draw '+A+' to '+B);return[]}
 const pts=[];for(let s=end;s>=0;s=from[s])pts.push([(s>>2)%GW,(s>>2)/GW|0]);pts.reverse();for(const[x,y]of pts){for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)used[(y+v)*GW+x+u]+=u||v?1:2}
 return pts.filter((p,i)=>!i||i===pts.length-1||(pts[i-1][0]-p[0])*(pts[i+1][1]-p[1])!==(pts[i-1][1]-p[1])*(pts[i+1][0]-p[0])).map(([x,y])=>[x*S+2,y*S+2])};
const span=l=>{const f=i=>boxes.find(b=>b.id===i),a=f(l.a),b=f(l.b);return Math.hypot(a.x-b.x,(a.y+a.b-b.y-b.b)/2)};
const smooth=p=>{if(!p.length)return'';let s='M'+p[0].join(' ');for(let i=1;i<p.length-1;i++){const[a,b,c]=[p[i-1],p[i],p[i+1]],r=Math.min(6,Math.hypot(a[0]-b[0],a[1]-b[1])/2,Math.hypot(c[0]-b[0],c[1]-b[1])/2),t=(u)=>{const l=Math.hypot(u[0]-b[0],u[1]-b[1]);return[b[0]+(u[0]-b[0])/l*r,b[1]+(u[1]-b[1])/l*r].map(v=>Math.round(v*10)/10)};s+='L'+t(a).join(' ')+'Q'+b.join(' ')+' '+t(c).join(' ')}return s+'L'+p.at(-1).join(' ')};
const lines=Object.values(links).sort((a,b)=>span(a)-span(b)).map(l=>({a:l.a,b:l.b,s:l.s,d:smooth(route(l.a,l.b))}));

const FIND={patch:['a patch','patches'],spool:['a spool','spools'],temper:['a temper','tempers'],pin:['a pin','pins'],pocket:['a pocket','pockets'],page:['a page to read','pages to read'],notion:['a notion','notions'],head:['a head for the Crook','heads for the Crook'],key:['a key','keys']};
const ROLE={hub:'Crossroads',test:'Test',fight:'Fight',boss:'Boss',secret:'Secret',story:'Story',vista:'View',shaft:'Climb',den:'Den',shop:'Shop',rest:'Rest'};
const plan={at:when('src/prototypes/underloom/world/plan'),rooms:walk.rooms,doors:walk.doors,
 run:{typical:long(T.seconds),rush:long(walk.runs.rush.seconds),all:long(walk.runs.all.seconds),seen:T.explored?.length||new Set(T.steps.map(s=>s.room)).size},hours,
 map:{h:Math.round(H),boxes:boxes.map(b=>({id:b.id,side:b.side,x:b.x,w:b.w,y:Math.round(b.y),h:Math.round(b.b-b.y)})),lines},
 regions:regions.map(r=>{const life={},gives=[],fights=[],finds={};
  const rooms=Object.entries(r.rooms).map(([k,x])=>{for(const s in x.life||{}){if(!species[s])warn.push('species '+s);life[s]=(life[s]||0)+x.life[s]}
   const it=(x.items||[]),st=it.filter(i=>i.kind==='stitch').map(i=>i.what||i.id);
   for(const s of st){const p=stitches[s];gives.push({name:p.name,gives:p.gives,opens:p.opens,fight:p.fight,how:p.how,room:x.name})}
   const n={};for(const i of it)if(FIND[i.kind])n[i.kind]=(n[i.kind]||0)+1;for(const f in n)finds[f]=(finds[f]||0)+n[f];
   const ev=(x.events||[]).map(e=>{const b=bossOf(e.what);if(b)fights.push({name:b,what:cap(e.what.replace(/^[^:]*: /,'')).replace(b+'. ',''),kind:cap(e.what.match(/^([^:]*):/)[1]),room:x.name});return b?{boss:b}:{what:e.what}});
   return{name:x.name,role:ROLE[x.role]||'',idea:x.idea,mins:x.mins,bed:!!x.bed,ev,gives:st.map(s=>stitches[s].name),life:Object.entries(x.life||{}).map(([s,n])=>({name:species[s]?.name||cap(s),n})),finds:Object.entries(n).map(([f,c])=>c>1?c+' '+FIND[f][1]:FIND[f][0])}});
  return{id:r.id,title:r.title,subtitle:r.subtitle,tint:'#'+r.tint.toString(16).padStart(6,'0'),rule:r.rule,was:r.was,mood:r.mood,flip:flips(r),sees:r.sees.map(s=>{const m=s.match(/^(\w+): (.*)$/);return m&&r.rooms[m[1]]?{from:r.rooms[m[1]].name,what:cap(m[2])}:{from:'',what:s}}),
   hour:first[r.id]==null?'':hm(first[r.id]),spent:T.byRegion[r.id]?Math.round((T.byRegion[r.id].new+T.byRegion[r.id].back)/60):0,rooms,gives,fights,life:Object.entries(life).map(([s,n])=>({name:species[s]?.name||cap(s),line:species[s]?.line||'',n})),finds:Object.entries(finds).map(([f,c])=>c>1?c+' '+FIND[f][1]:FIND[f][0]),ways:ways[r.id]||[]}})};
rows.plan={at:plan.at,title:'The plan',body:JSON.stringify(plan)};
index.plan={rooms:walk.rooms,doors:walk.doors,typical:plan.run.typical,at:plan.at};index.regions=Object.fromEntries(regions.map(r=>[r.id,Object.keys(r.rooms).length]));
index.at=[...DOCS.map(d=>rows[d.id].at),plan.at].sort().at(-1);
rows.index=index;

/* ---------- what still reads like code, what changed, and the call to send ---------- */
const seen=JSON.stringify(rows);for(const m of seen.matchAll(/[^"]{0,40}(#[a-z]{3,}\b(?<!#[0-9a-f]{6})|\b[\w-]+\.(?:md|ts|mjs|json)\b|\bsrc\/|\bdocs\/)[^"]{0,20}/g))if(!/https:/.test(m[0]))warn.push('still reads like code: '+m[0]);
const pending=[],files=[];for(const id in rows){const s=JSON.stringify(rows[id]),h=hash(s);fs.writeFileSync(OUT+id+'.json',s);const old=sent[id];console.log((old?.hash===h?'same     ':old?'changed  ':'new      ')+id.padEnd(18)+Math.round(s.length/1024)+' KB');if(old?.hash!==h){pending.push({id,hash:h});files.push({op:'set',path:'docs/'+id,file_path:OUT+id+'.json',...(old?{ifVersion:old.version}:{})})}}
fs.writeFileSync(OUT+'pending.json',JSON.stringify(pending));
for(const w of new Set(warn))console.log('LOOK  '+w);
console.log(files.length?'\ndb_write_files '+JSON.stringify({slug:SLUG,files}):'\nNothing to send.');
