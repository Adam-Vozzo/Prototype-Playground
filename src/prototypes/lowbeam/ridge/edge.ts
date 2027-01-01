import {spanIn,spanOut} from './route.ts';

// Cross sections share the uphill coordinate in both directions. Keep
// entrances and frontages open on the left, and the bridge independent.
export const open=0,steelEdge=1,wall=2,cable=3,bridgeEdge=4;
export function edgeAt(s:number,side:number){
 if(s>=spanIn&&s<spanOut)return bridgeEdge;
 if(side<0){
   if(s>=-160&&s<132||s>=592&&s<1176||s>=4944&&s<5104||s>=5760&&s<6144)return open;
   if(s>=1216&&s<1376||s>=1536&&s<1744||s>=2144&&s<2272||s>=3744&&s<3888||s>=4608&&s<4736)return wall;
   if(s>=2576&&s<2832||s>=5312&&s<5504)return cable;
 }else{
   if(s<424||s>=744&&s<1088||s>=1728&&s<1920||s>=2736&&s<2880||s>=3360&&s<3504||s>=4288&&s<4432)return wall;
   if(s>=1952&&s<2144||s>=5616&&s<6128)return cable;
 }
 return steelEdge;
}
