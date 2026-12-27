// Plain words for the plan's own marks, for everything on the progress page that is made from the plan: docs.mjs and map.mjs.
const AFTER={'#snarl':'the Snarl comes undone','#dowager':'the Dowager puts down her shears','#pumps':'the pumps start again','#dowager-again':'the Dowager has had her second dance','#pike':'Old Pike has let you past','#arrived':'you arrive in town','#caught':'the dropped stitch is caught','#carder':'the Carder stops','#dyer':'Master Murrey gives up his stay','#provost':'the Provost gives up their stay','#treadler':'the Treadler lifts her foot','#reader':'the Reader stops reading','#row':'the loom takes its one step','#truth':'you read the names','#kite':'the Old Kite lets go','#tinea':'Dam Tinea wakes','#farthing':'Farthing is home','#finisher':'Mr Snell is beaten','#tuned':'the bells are in tune','#left':'the left pedal is free','#right':'the right pedal is free','#end':'the end'};
export const KIND={arch:'An open way',shutter:'A shutter',lift:'A lift',drop:'A drop, one way only',latch:'A shortcut',seal:'A sealed door'};
export const FIND={patch:['a patch','patches'],spool:['a spool','spools'],temper:['a temper','tempers'],pin:['a pin','pins'],pocket:['a pocket','pockets'],page:['a page to read','pages to read'],notion:['a notion','notions'],head:['a head for the Crook','heads for the Crook'],key:['a key','keys']};
export const ROLE={hub:'Crossroads',test:'Test',fight:'Fight',boss:'Boss',secret:'Secret',story:'Story',vista:'View',shaft:'Climb',den:'Den',shop:'Shop',rest:'Rest'};
/** `warn` collects what there are no words for yet. Give `stitches` the plan's list before asking for `needs`. */
export function makeWords(warn){
const W={stitches:{}};
const after=f=>AFTER[f]||(warn.push('no plain words for '+f),'something that happens later');
const bossOf=w=>{const m=w.match(/^(?:\w+ )?[Bb]oss[^:]*: (the )?([A-Z][\w' -]*?)(?=[,.]|$)/);return m&&(m[1]?'The ':'')+m[2]};
const and=(a,w='and')=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' '+w+' '+a[a.length-1];
const cap=s=>s&&s[0].toUpperCase()+s.slice(1);
/** The heads of the Crook a door can ask for: no stitches, but asked for in the same breath. */
const HEADS={weight:{name:'the Loom Weight'}};
const needs=n=>{if(!n)return'';const known=x=>W.stitches[x]??HEADS[x],alts=n.split('|').map(a=>a.split('+')),st=[],fl=[];for(const a of alts){const s=a.filter(known).map(x=>known(x).name);if(s.length)st.push(and(s));for(const x of a)if(x[0]==='#')fl.push(after(x));else if(!known(x))warn.push('need '+x)}
 return cap([st.length?'needs '+and(st,'or'):'',fl.length?'opens once '+and([...new Set(fl)]):''].filter(Boolean).join(', and '))};
return Object.assign(W,{after,bossOf,and,cap,needs})}
