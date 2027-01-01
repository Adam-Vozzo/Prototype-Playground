import type { Branch } from './places.ts';

export const commissions = {
  inlet: {
    title:'High tide', target:8,
    task:'Have the tern deliver 8 loads of at least 24 drops.',
    hint:'Buy larger baskets. Leave a heap for the next dive.',
  },
  cinder: {
    title:'Wildfire', target:10,
    task:'Trigger 10 fiery eighth blows with your own strikes.',
    hint:'Hold the bell before hiring extra ringers. Seven sparks mark the next blaze.',
  },
  ice: {
    title:'Frost flower', target:6,
    task:'Let 6 echoes catch at least 64 loose drops each.',
    hint:'Ring through both seconds of the delay. Leave the new heap for the moth.',
  },
  city: {
    title:'Night express', target:5,
    task:'Perfectly signal 5 trains and deliver each at least half full.',
    hint:'Open Load train. Tap the bell as the owl lifts its green lamp.',
  },
} as const;

export const DIVE_GOAL=24, ECHO_GOAL=64;
export class Commissions {
  progress: Record<Branch,number> = {inlet:0,cinder:0,ice:0,city:0};
  flying?: Branch;
  newest?: Branch;

  get complete() {
    return this.earned('inlet') && this.earned('ice') && this.earned('cinder') && this.earned('city');
  }

  earned(id: Branch) { return this.progress[id]>=commissions[id].target; }
  add(id: Branch,count=1) {
    if (count<=0 || !Number.isSafeInteger(count) || this.earned(id)) return false;
    this.progress[id]=Math.min(commissions[id].target,this.progress[id]+count);
    if (this.earned(id)) this.newest=id;
    return true;
  }
  wear(id?: Branch) {
    if(id && !this.earned(id)) return false;
    this.flying=id;
    if(this.newest===id)this.newest=undefined;
    return true;
  }

  // A recast changes the travelling companion. Work already sewn and the
  // chosen colours belong to the foundry and travel with the new crew.
  copy(raw:Partial<Commissions>|undefined,seen:Branch[]){
    if(!raw || typeof raw!=='object')return;
    for(const id of seen){
      const n=raw.progress?.[id];
      if(typeof n==='number' && Number.isSafeInteger(n) && n>0 && n<=commissions[id].target) this.progress[id]=n;
    }
    if(raw.flying && seen.includes(raw.flying) && this.earned(raw.flying))this.flying=raw.flying;
    if(raw.newest && seen.includes(raw.newest) && this.earned(raw.newest))this.newest=raw.newest;
  }
}
