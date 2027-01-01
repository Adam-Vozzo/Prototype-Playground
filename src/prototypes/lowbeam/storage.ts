// Origins for offline HTML can be ephemeral. A quota failure may leave an
// old local copy readable even after the tab has saved newer progress.
export type Tier='local'|'tab'|'none';
// A file preview may expose neither Storage API. Retain the latest copy
// across prototype changes in this document, without claiming it is durable.
const memory=new Map<string,string>();
export function* copies(key:string){
  if(typeof window!=='undefined'&&memory.has(key))yield memory.get(key)!;
  for(const slot of ['localStorage','sessionStorage'] as const){
    try{
      const value=globalThis[slot].getItem(key);
      if(value!==null)yield value;
    }catch{ /* check the second storage area independently */ }
  }
}
export function write(key:string,value:string):Tier{
  let done:Tier='none';
  try{sessionStorage.setItem(key,value);done='tab';}catch{ /* private mode */ }
  try{localStorage.setItem(key,value);done='local';}catch{ /* unavailable or over quota */ }
  if(typeof window!=='undefined'){
    if(done==='none')memory.set(key,value);
    else memory.delete(key);
  }
  return done;
}
export function warning(tier:Tier){
  return tier==='none'?'Saving blocked. Progress lasts until you reload.':
    tier==='tab'?'Storage full or blocked. Progress lasts in this tab only.':'';
}
