// Origins for offline HTML can be ephemeral. A quota failure may leave an
// old local copy readable even after the tab has saved newer progress.
export type Tier='local'|'tab'|'none';
export function* copies(key:string){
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
  return done;
}
export function warning(tier:Tier){
  return tier==='none'?'Storage unavailable. This drive is temporary.':
    tier==='tab'?'Storage full or blocked. Progress lasts in this tab only.':'';
}
