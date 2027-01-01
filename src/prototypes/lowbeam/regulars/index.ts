import type {Group,Vector3} from 'three';
import {assemble} from './assemble.ts';

export interface Regular {
 root:Group;
 update(dt:number,clock:number,eye:Vector3,focus:number,gesture:number):void;
 dispose():void;
}

// The patterns and pigments are local. There are no external files to fetch.
export async function prepareRegulars():Promise<void>{}

export function createRegular(id:number):Regular {
 const {root,update,dispose}=assemble(id);
 return {root,update,dispose};
}
