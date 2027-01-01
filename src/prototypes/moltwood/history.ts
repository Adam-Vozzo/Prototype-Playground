import { guardians, species } from './bestiary.ts';
import type { Species } from './bestiary.ts';

export interface Watch {
  kind:Species;
  defeated:boolean;
  seconds:number;
  saved?:boolean;
  record?:boolean;
}
interface Memory {
  defeated:number;
  outlasted:number;
  best:number;
}
export type Archive=Partial<Record<Species,Memory>>;
const measures=['defeated','outlasted','best'] as const;

/** Unknown watch entries from another version are irrelevant to the rest
 * of a journal. Keep the matching guardian entries independently. */
export function readArchive(value:unknown):Archive {
  const out:Archive={};
  if(typeof value!=='object'||!value)return out;
  const data=value as Record<string,Memory>;
  for(const kind of [...guardians,'stag'] as const){
    const item=data[kind];
    if(!item || !measures.every(k=>Number.isFinite(item[k])&&item[k]>=0))continue;
    if(!Number.isSafeInteger(item.defeated)||!Number.isSafeInteger(item.outlasted))continue;
    if(!item.defeated && !item.outlasted)continue;
    const {defeated,outlasted,best}=item;
    out[kind]={defeated,outlasted,best:defeated?best:0};
  }
  return out;
}

export function remember(archive:Archive,watch:Watch){
  if(watch.saved || species[watch.kind].role!=='guardian')return false;
  const record=archive[watch.kind]??={defeated:0,outlasted:0,best:0};
  if(watch.defeated){
    if(!record.defeated||watch.seconds<record.best){
      watch.record=true;
      record.best=watch.seconds;
    }
    record.defeated++;
  }else record.outlasted++;
  watch.saved=true;
  return true;
}

export function watchLabel(watch:Watch){
  return species[watch.kind].name + (watch.defeated?' defeated in ':' outlasted for ') +
    watch.seconds.toFixed(1) + ' s' + (watch.record?' · New best':'');
}

export function archiveLabel(archive:Archive,kind:Species){
  const memory=archive[kind];
  if(!memory)return '';
  const labels=[];
  if(memory.defeated)labels.push(memory.defeated+' defeated');
  if(memory.outlasted)labels.push(memory.outlasted+' outlasted');
  if(memory.defeated)labels.push('Best '+memory.best.toFixed(1)+' s');
  return labels.join(' · ');
}
