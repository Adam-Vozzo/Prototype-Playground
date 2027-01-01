// Tiny 36 × 28 colour-LCD drawings. Hard steps in the chrome and glass
// keep the shapes distinct after the cover lens has been scaled down.
const ice='#d6fcff', chrome='#91c4d9', navy='#102440', ink='#080f27', steel='#41678c';
const gold='#ffd75e', hot='#ef533d', coral='#ff9960', mint='#77ffcc', snow='#fffbe3';
const path=(fill:string,d:string)=>`<path fill="${fill}" d="${d}"/>`;
const bar=(fill:string,x:number,y:number,w:number,h:number)=>`<path fill="${fill}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`;
const circle=(fill:string,x:number,y:number,r:number)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const mirror=(s:string)=>s+`<g transform="translate(36 0) scale(-1 1)">${s}</g>`;
const check=(x:number,y:number)=>Array.from({length:5},(_,i)=>bar(i%2?snow:navy,x+i*4,y+(i<2?-1:0),4,4)+bar(i%2?navy:snow,x+i*4,y+4+(i<2?-1:0),4,4)).join('');
const scenes={
 // Aster, seen approaching the first overpass.
 cruise: mirror(path(ink,'M18 4H9L6 10H2V13H4L2 16V23H3V26H9V24H18Z')+
  path(chrome,'M18 5H10L7 11L5 14L3 16V21H4V23H18Z')+path(snow,'M18 5H10L7 12L4 15H18Z')+
  path(steel,'M18 6H11L8 12H18Z')+path(navy,'M10 11L12 7H18V11Z')+
  path('#74cadc','M11 10L12 7H16L13 10Z')+bar('#a6ebff',2,10,4,2)+bar(steel,4,17,14,5)+
  path(ink,'M4 15H12L14 19H4ZM8 21H18V24H7Z')+bar(gold,4,16,2,2)+bar(snow,6,16,6,2)+
  bar(ice,4,20,3,1)+bar(hot,5,21,2,1))+bar(ink,14,15,8,4)+bar(hot,17,16,2,2)+bar(snow,15,21,6,2)+bar(ice,15,13,6,1),
 list:path(ink,'M4 3L26 1L33 5L30 24H9Z')+path('#ad3729','M6 3L26 2L32 5L29 23H9Z')+
  bar(ink,3,6,26,20)+bar(coral,4,7,24,18)+bar(hot,4,10,24,14)+bar(gold,4,7,24,2)+
  path('#9b2038','M4 24L15 13L28 24Z')+path(snow,'M4 8H28L16 18Z')+path(gold,'M4 24L13 15L6 24ZM28 24L20 15L26 24Z')+
  circle(ink,26,9,8)+circle(snow,26,9,7)+circle('#ef3829',26,9,6)+bar(snow,25,5,2,5)+bar(snow,25,11,2,2),
 tune:path(ink,'M1 12L17 2H20L35 12V15H32V26H4V15H1Z')+path(gold,'M2 12L17 3H19L34 12V14L18 6L2 14Z')+
  path('#c64631','M5 14L18 7L31 14V25H5Z')+bar(coral,6,15,24,10)+bar(ink,9,14,18,11)+
  [14,16,18,20].map(y=>bar(y===14?ice:steel,10,y,16,1)).join('')+
  path(ink,'M11 24L23 12V8L28 5L31 6L28 10L30 12L35 9L34 15L30 17L27 16L17 27Z')+
  path(chrome,'M12 24L24 12V8L28 6H30L27 10L30 13L34 11L33 14L30 16L27 15L16 26Z')+
  path(snow,'M12 24L24 12V8L28 6H30L25 10V13L14 25Z')+bar(navy,15,23,2,2),
 overlook:mirror(path(ink,'M10 2H15L19 6V12L16 15V17L21 20V26H3V21L9 16V15L6 12V7Z')+
  path('#b46640','M11 4H15L18 7V12L14 17H10L7 11V7Z')+path('#ffd095','M10 7H17V12L14 15H11L8 11Z')+
  path(steel,'M7 9V6L10 3H15L17 5L20 6L17 8H12L9 12Z')+bar(ice,9,5,7,1)+bar(ink,14,9,2,2)+
  path(hot,'M4 25V21L9 17L13 19L17 17L20 21V25Z')+path(gold,'M4 25V21L9 17L13 19L8 20Z'))+
  circle(ink,19,14,7)+path(ink,'M10 27V22L16 17H22L28 22V27Z')+path(snow,'M14 13L19 10L24 12V17L20 21H17L14 17Z')+
  path('#572452','M13 19L14 11L17 8H22L25 12V20L22 18V14L19 12L16 15V19Z')+bar('#ef93ba',16,10,7,2)+
  bar(navy,17,15,1,2)+bar(navy,20,15,1,2)+path('#30a590','M12 26V23L16 20L19 22L22 20L26 23V26Z')+bar(mint,13,23,11,1),
 port:path(ink,'M4 26L10 1L13 3L7 27Z')+path(snow,'M5 26L10 2L12 3L6 26Z')+
  `<g transform="skewX(-12)">${bar(ink,11,3,22,14)}${bar(hot,12,4,20,12)}${check(12,6)}</g>`+
  path(ink,'M11 26L20 17H29L35 26Z')+path(steel,'M13 25L21 18H28L33 25Z')+bar(gold,24,18,1,2)+bar(gold,23,22,2,3)+bar(hot,2,25,8,1),
 time:bar(ink,14,1,8,6)+bar(chrome,15,2,6,2)+path(chrome,'M25 8L29 4L32 7L28 11Z')+
  circle(ink,18,16,12)+circle(gold,18,16,11)+circle(coral,18,16,10)+circle(navy,18,16,9)+
  path(hot,'M18 16V8L22 9L25 12L26 16Z')+
  Array.from({length:12},(_,i)=>`<g transform="rotate(${i*30} 18 16)">${bar(i%3===0?snow:chrome,17,8,i%3===0?2:1,2)}</g>`).join('')+
  path(snow,'M17 15L25 10L19 17Z')+circle(gold,18,16,2)+bar(ice,2,12,7,1)+bar(ice,1,16,5,1)+bar(ice,3,20,5,1),
 pass:circle(coral,24,11,10)+circle(gold,24,10,9)+bar(coral,14,12,19,1)+bar(coral,15,15,16,1)+
  path(ink,'M1 23L13 6H16L22 15L26 12L35 24V26H1Z')+path('#607fce','M2 23L14 7H16L23 17L26 13L34 24H2Z')+
  path(steel,'M15 8L13 14L19 23L25 24Z')+path(snow,'M8 15L14 7H16L20 14L16 12L13 15L12 12Z')+
  path('#116868','M1 20L9 17L16 20L24 19L34 17V25H1Z')+path(mint,'M1 20L9 17L16 20L10 19L2 22ZM26 19L34 17V19Z')+
  path(gold,'M9 26L16 22L14 20L18 18H22L17 20L22 22L17 26Z'),
 frequency:mirror(path(mint,'M8 2L4 5L2 9V14L5 18L8 20L9 18L6 16L4 13V9L6 6L10 3ZM11 5L7 9V13L11 17L12 15L9 12V10L13 7Z'))+
  path(ink,'M9 27L16 11H20L27 27H22L18 19L14 27Z')+path(chrome,'M10 27L17 10H19L26 27H23L18 15L13 27Z')+
  bar(snow,14,18,8,2)+bar(snow,12,23,12,2)+circle(ink,18,10,6)+circle(hot,18,10,5)+circle(gold,18,9,4)+bar(snow,16,6,3,2),
 settings:bar(ink,3,4,30,21)+bar(steel,4,5,28,19)+bar(ice,4,5,28,1)+bar(navy,5,7,26,16)+
  [10,18,26].map((x,i)=>bar(chrome,x-1,8,2,14)+bar(ink,x-4,[11,15,8][i],8,6)+bar([mint,gold,coral][i],x-3,[12,16,9][i],6,4)+bar(snow,x-3,[12,16,9][i],6,1)).join('')
};
export function pictogram(key:keyof typeof scenes) {
 return `<svg viewBox="0 0 36 28" aria-hidden="true" shape-rendering="crispEdges">${scenes[key]}</svg>`;
}
