import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nightTime} from '../src/prototypes/lowbeam/night-time.ts';
import {defaults,interfaceScale} from '../src/prototypes/lowbeam/preferences.ts';
import {load,storageKey} from '../src/prototypes/lowbeam/save.ts';

test('Q6 and Free Roam read whole minutes from the same night, including after midnight',()=>{
  assert.equal(nightTime(0),'02:17');
  assert.equal(nightTime(59.999),'02:17');
  assert.equal(nightTime(60),'02:18');
  assert.equal(nightTime(311),'02:22');
  assert.equal(nightTime(43*60),'03:00');
  assert.equal(nightTime(21*3600+43*60),'00:00');
  assert.equal(nightTime(24*3600+311),'02:22');
  assert.equal(nightTime(-1),'02:17');
});

test('new and existing drivers get larger instruments by default and can keep their preferred size',t=>{
  const settings=new Map([[storageKey,JSON.stringify({prefs:{units:1}})]]);
  for(const key of ['sessionStorage','localStorage']){
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value:{
      getItem:k=>settings.get(k)??null,setItem:(k,value)=>settings.set(k,value)
    }});
    t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
  }
  const {opt,save}=load();
  assert.equal(opt.units,1);
  assert.equal(opt.uiScale,defaults().uiScale);
  assert.equal(interfaceScale(0),1);
  assert.ok(interfaceScale(opt.uiScale)>1);
  assert.ok(interfaceScale(2)>interfaceScale(opt.uiScale));
  for(const setting of [0,2,1]){
    opt.uiScale=setting;save();
    assert.equal(load().opt.uiScale,setting);
  }
});
