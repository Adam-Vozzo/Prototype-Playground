import type { PixelArt } from './pixel-art.ts';

// All coordinates here are in the original 32-pixel drawings. The marks
// on each face, eyelids, cheeks and mouth come from the hatchling itself.
export function meadow(value:number,level:number,pose:number,art:PixelArt) {
  if (value === 32) return honeybun(art,level,pose);
  if (value === 16) return noctuft(art,level,pose);
  if (value === 64) return peonip(art,level,pose);
  glacielle(art,level,pose);
}

const pollen = `
  ..###..
  .#5Yy#.
  #5wwYy#
  #YwYyy#
  .#Yya#.
  ..###..
`;

// The soft ears open into an arch and eventually stand upright. The
// striped abdomen keeps the same silhouette as the wings spread.
const upright = `
  ...####..
  ..#5554#.
  .#5W5444#
  .#545ee4#
  #554edd4#
  #54edcd4#
  #44ddcc4#
  #44dccc4#
  #44dccb4#
  .#43dcb4#
  .#43dba4#
  ..#43ba4#
  ..#43334#
  ...#3343#
  ....####.
`;

const folded = `
  .....#####....
  ...##55444##..
  ..#5W5444444#.
  .#5W544444443#
  .#5544ddd4433#
  #5444dcccc343#
  #544dcbba33#3#
  #443dca##23#3#
  #443cb#..#33#.
  #443ba#...#3#.
  .#33a#....###.
  ..###.........
`;

const lop = `
  ........######
  .....###555443#
  ....#5W55544443#
  ...#5W544444433#
  ..#5W54444433a##
  .#55544edd3aa#..
  .#5444eddcb##...
  #5444edccb#.....
  #5444ddca#......
  #4444dcb#.......
  #4443dcb#.......
  #4443cca#.......
  #4433cc#........
  .#433cb#........
  .#333ba#........
  ..#32a#.........
  ...###..........
`;

const velvetEar = `
  .....######..
  ...##555544##
  ..#5W55444443#
  .#5W544433333#
  .#54443cba###
  #55443ca##
  #5443dcc#
  #5443dcc#
  #4443dcc#
  #4443dcc#
  #4433cca#
  #4433cba#
  #4333cb#
  .#332aa#
  .#222a#
  ..####.
`;

const sail = `
  ...####....
  ..#wwwL##..
  .#wwLLLLL#.
  #wLLLLllLL#
  #wLLLlLLLl#
  #LLLlLLLll#
  #LLlLLLlli#
  #LlLLLllii#
  .#lLLlli#i#
  ..##lli#ii#
  ....###ii#
  ......###
`;
const fan = `
  ...###..
  ..#wwL#.
  .#wLLLl#
  #wLLLll#
  #LLLlli#
  #LlilLi#
  .###lLi#
  ....###
`;

const honeyDrop = `
  ...##...
  ..#d5#..
  ..#54#..
  .#5543#.
  #5w5433#
  #5w4433#
  #444332#
  .#3332#.
  ..####..
`;
const crown = `
  ....##....
  ...#ww#...
  #..#55#..#
  #5#5dd5#5#
  #554cc455#
  .#44dd44#.
  .#333333#.
  ..######..
`;

const royalEar = `
  ....####.....
  ..##5554##...
  .#5wW55444#..
  #5wW5444444#.
  #55W54edd44#.
  #5544edccd43#
  #544edcccd43#
  #544edcccb43#
  .#44edcccb43#
  .#44edccca43#
  ..#44dcca343#
  ..#44dcc4333#
  ...#43ca3332#
  ....#433322#.
  .....######..
`;
const diadem = `
  .....##.....
  ....#ww#....
  .#.#5555#.#.
  #5#5YLLY5#5#
  #555Llil555#
  .#44YllY44#.
  .#44444444#.
  .#33333333#.
  ..#5YYYY5#..
  ...######...
`;
const queen = `
  .......##.......
  ......#ww#......
  .##..#5WW5#..##.
  #55##5YYd55##55#
  #w555YdLLdY555w#
  .#455dLwwLd554#.
  .#445LwLLLl544#.
  ..#445Llll544#..
  ..#3434ii4343#..
  ..#2433443342#..
  ...#5YYYYYY5#...
  ...#55444455#...
  ....########....
`;
const plume = `
  .####......
  #wwLL##....
  #wLLLLl#...
  #LLllLLl#..
  #LllilLLl#.
  .#lllilLLl#
  .#LlllllLl#
  ..#lLLlllLi
  ...#llLLlli
  ....##lllii
  ......#lii#
  .......###
`;

function honeybun({base,pair,stamp}:PixelArt,n:number,pose:number) {
  const tilt = [0,-1,1,0][pose], buzz = [0,-2,1,-1][pose];
  const seated = n >= 6;
  const gift = n >= 7;
  const wing = n <= 3 ? -1 : n <= 5 ? -3 : -5;
  if (n >= 7) pair(-5,n >= 10 ? 4+buzz : n === 7 ? 12+buzz : 9+buzz,sail);
  if (n >= 10) pair(-5,13+buzz,sail);
  if (n >= 11) pair(-5,(n === 11 ? 3 : -2)+buzz,plume);
  if (n === 12) pair(-5,24+tilt,sail);
  pair(wing+4,17,'..###### .#LLLlli# #LLLllli# #LLlliii# #Llllii## #lli###. #ii#. ###');
  pair(wing,16+buzz,fan);
  pair(wing+1,21-buzz,`
    ...###..
    .##wwL##
    #wLLLll#
    #LLLlli#
    #Lllli#.
    .#####..
  `);

  if (n <= 2) pair(5,tilt,upright);
  else if (n <= 4) pair(n === 3 ? -1 : -3,tilt,folded);
  else if (n <= 6) pair(n === 5 ? -3 : -4,tilt,lop);
  else if (n <= 8) pair(-4,(n === 7 ? -1 : -3)+tilt,velvetEar);
  else if (n === 9) pair(-2,-3+tilt,lop);
  else pair(n === 10 ? 1 : 0,-4+tilt, royalEar);
  pair(11,3,`
    .##.
    #5Y#
    #yY#
    .#a#
    ..#a#
    ..#a#
    ...##
  `);

  // A sitting bunny has a broad lap and two upturned paws. In flight
  // its abdomen tapers down to a little striped point.
  if (seated) {
    pair(4,21,`
      ...##3333333
      ..#544444444
      .#544aaaaaaa
      .#44aaaaaaaa
      #44333444444
      #43344444444
      #33233333333
      #233aaaaaaaa
      .#32aaaaaaaa
      ..#223333333
      ...##2222222
      .....#######
    `);
    pair(4,27,`
      ..####..
      .#5WW5#.
      #5Weee5#
      #5edccd#
      #4edccd#
      #43ddd4#
      .#3433#.
      ..####..
    `);
  } else {
    pair(7,21,`
      ..#333333
      .#5444444
      #54444444
      #44aaaaaa
      #43aaaaaa
      #33344444
      .#3444444
      .#3333333
      ..#2aaaaa
      ...#2aaaa
      ....#3333
      .....#222
      ......###
    `);
    pair(6,27+tilt,`..###. .#554# #5W543# #55433# .#432#. ..###..`);
  }

  base(0,0,9,21,4,27);
  pair(4,20,`#.. .#.. ..#223344444 ...##2223333 .....###2222 ........####`);
  if (n >= 5) {
    pair(6,22,`
      ##TTTTTTTT
      #5WWWWWWWW
      #WWWWTWWWW
      .#WWTtTWWT
      ..##t.#TTt
      .......##.
    `);
  }
  if (gift) stamp(12,23+tilt,honeyDrop);
  if (gift) {
    pair(5,24+tilt,`..####... .#4444##. #4444455# #3344555# .#223444# ..######.`);
  } else {
    pair(6,23+tilt,`.###. #554# #5443# #4443# #4332# .#22#. ..##..`);
  }

  if (n >= 9 && n <= 10) stamp(11,1,crown);
  if (n >= 9) pair(-3,15+buzz,'..w. .wLw ..w.');
  if (n === 11) stamp(10,-2,diadem);
  if (n === 4) stamp(5,6,pollen);
  if (n >= 5) pair(n > 9 ? 3 : 2,6,pollen);
  if (n >= 11) pair(-2,25+tilt,fan);
  if (n === 12) stamp(8,-5,queen);
}

// Noctuft's membrane has a lavender leading edge and scalloped
// pink folds. The narrow inner edge always tucks behind the cheek.
const nightWing = `
  ..##
  .#54#
  .#44##
  .#3434##
  #3432344##
  #33dc22334##
  #3ddcca22234#
  #3dcccba2223#
  #2dcbccba2a2#
  #2ccabccbbaa#
  #2cbabbbbcba#
  #2ba##abbcca#
  #1a#..#abbba#
  #1#....#aaab#
  ##......#aaa#
  .........###
`;
const risingWing = `
  ..##
  .#44#...##
  #3544###34#
  #3344433344#
  #23cc3432234#
  #2cddc233322#
  .#cddcc23332#
  .#2dcbcc2233#
  .#2ccabcba23#
  ..#cca#abba2#
  ..#ba#.#aba2#
  ...##..#baa1#
  .......#2aa1#
  ........#11#
  .........##
`;
const cape = `
  ......####
  ....##4432#
  ...#433332#
  ..#433cbb2#
  .#43dccbb2#
  .#3dcccba2#
  #33cccbab2#
  #32ccbaab2#
  #22cbaa#b2#
  #2bba##.a1#
  #2ba#...#1#
  #1a#....###
  #1#
  ##
`;
const mantle = `
  ....###...
  ..##554###
  .#54443443#
  #44d4433334#
  #43ddcc42333#
  #33dcccca222#
  #3ddccbaaa11#
  #2dccbb#baa1#
  #2ccbba#.ba1#
  #2cba##..#a1#
  #1ba#....##1#
  .###.......##
`;
const moon = `
  ...###..
  ..#YW#..
  .#YW#...
  #5YY#...
  #5YY#..#
  #5YYy##Y#
  .#YYYyy#.
  ..#####..
`;
const tuft = `
  ....##....
  ...#Y5#...
  ..#YwwY#..
  ..#5WYY#..
  ##55YYy###
  #5544y444#
  .#434334#.
  ..#3333#..
  ...#22#...
  ....##....
`;
const nightEar = `
  ..##
  .#54##
  .#5444##
  #5434444#
  #54ab3444#
  #54dca344#
  #44ddca343#
  #43ddccb43#
  #43dcbba33#
  .#3ccbba3#
  .#3cbba#3#
  .#2ba##23#
  ..#a#..##
  ...#
`;
const ruff = `
  .###..
  #554###
  #544355####
  .#543455554#
  ..#33444443#
  ..#23#34333#
  ...##.#2322#
  .......#####
`;
const charm = `
  ..##..
  .#5Y#.
  #5wYy#
  #5YYy#
  .#yy#.
  ..##..
`;

function noctuft({base,pair,stamp}:PixelArt,n:number,pose:number) {
  const beat = [0,-2,2,1][pose];
  const twitch = [0,1,-1,0][pose];
  // First the shoulders open, then the broad pinions. Each new pair
  // unfolds beneath the previous one, leaving its pink tips showing.
  const tall = n >= 5;
  if (n <= 3) pair(n === 2 ? 0 : -2,12+beat,risingWing);
  else if (n <= 6) pair(n === 4 ? -2 : -3,(n === 6 ? 8 : 12)+beat,nightWing);
  else {
    pair(n === 7 ? -3 : -5,(n <= 8 ? 7 : n <= 10 ? 4 : 1)+beat,risingWing);
    pair(n <= 8 ? -2 : -4,(n <= 8 ? 15 : n >= 10 ? 20 : 17)+twitch,cape);
    if (n >= 10) pair(-5,12+beat,mantle);
  }

  pair(8,19,`
    .#223333
    #3334444
    #3223333
    #3212222
    #22a4333
    #21a4554
    .##a4443
    ..#23332
    ..#12222
    ...#1111
    ...#####
  `);
  pair(10,26+twitch,`
    .###..
    #3dd3#
    #3cc2#
    #2cb1#
    .#ba#.
    .#a#..
    ..#...
  `);

  // A large-eared bat still has the same tufts tucked under the crown.
  if (tall) pair(3,-2+twitch,nightEar);
  base(0,0,tall ? 8 : 0,19,6,25);
  if (!tall) pair(5,4,'.# # # # # # # # #');
  else pair(4,8,'#3db #3d# #3# .#');
  pair(6,19,`
    .#233444..
    .#2233333*
    ..#2222333
    ...##22222
    .....#####
  `);

  if (n >= 4) pair(5,21,ruff);
  else pair(8,22+twitch,'.### #43# #32# #32# .##');
  if (n >= 3) stamp(13,25,charm);
  if (n >= 6) stamp(11,2+twitch,moon);
  if (n >= 8) pair(4,7,'..Y.. .YWY. YYwYY .YWY. ..Y..');
  if (n >= 9) pair(7,27+twitch,`..### #3dd3# #3dc3# #2cc2# #2cb2# #1ba1# #1a#. ##`);
  if (n >= 11) pair(1,23+twitch,`.....### ...##444# ..#43544# .#33d433# #33ddc32# #3dccb2#. #2cba##.. #1ba#.... ##.......`);
  if (n >= 11) pair(1,-4+twitch,`.## #54## #5444# #54c43# #43dc43# #43dc43# .#3cb23# ..#bb23# ...####`);
  if (n === 12) {
    stamp(11,-5,tuft);
    pair(-3,8+beat,'..Y.. .YWY. YYwYY .YWY. ..Y..');
    pair(5,25,`..## .#Yy# #YwY# .#Y# ..#`);
  }
}

// A second generation of tightly curled blooms is much smaller than
// Peonip's first flower, with the same bright butter-yellow stamens.
const bloom = `
  ....###...
  .###edd##.
  #eededced#
  #eddddcdd#
  .#dcYYcbb#
  #edYWYcdc#
  #dcbyybdc#
  .#bcddbcc#
  ..#cddbb#.
  ...####...
`;
const fleece = `
  .....####.....
  ...##5555##...
  ..#5w555445#..
  .#5555444444##
  .#554444444455
  .#544444444555
  #5544444443554
  #5444444443444
  #4444434433444
  .#443333333344
  .#333344444334
  ..###554444433
  ...#4444433433
  ....#33333333#
  .....##2222##.
  .......####...
`;
const lopEar = `
  ........####
  ....####5554#
  ..##555554444#
  .#55554444433#
  .#5544433343#
  #5443**pp33#
  #443**ppp3#
  #443*ppp3#
  #443ppp3#
  #433pp3#
  .#3333#
  ..####
`;
const curl = `
  ...#####.
  .##eWWWe##
  #eWWeetTee#
  #WWetTTeet#
  #Wet###ett#
  #Tet#Te##t#
  #Ttt#eTt###
  .#tt#Ttt#.
  ..##tt##..
  ....##....
`;

const roseBud = `
  ..###..
  .#edd#.
  #eedcd#
  #dcYbc#
  #ccbcc#
  .#bbb#.
  ..###..
`;

const wool = `
  ....5544......
  ...5544444....
  .#555544444#..
  #54555444554#.
  #544444555544#
  #444445443344#
  .#33444333333#
  .#5544333343#.
  .#44433333##..
  ..#33323##....
  ...####.......
`;
const sash = `
  .....##
  ....#dd#
  ...#edc##
  ...#dcbb#
  ..#ecccd#
  .#eeccdd#
  #eecbbd#
  #dcb#ad#
  #bb#.#c#
  .##..#b#
  .....##
`;

function peonip({base,pair,stamp}:PixelArt,n:number,pose:number) {
  const up=[0,-1,1,-2][pose];
  // Peonip's wool grows first. Its two little buds open on either side
  // of the original peony, then a curl of horn winds around each bloom.
  if (n >= 5) pair(n <= 6 ? 0 : n === 7 ? -2 : n <= 10 ? -3 : -5, (n <= 8 ? 16 : 18)+up,fleece);
  if (n <= 3) {
    pair(7,19,`
      ...#33333
      ..#444444
      .#5544444
      #55444444
      #54444444
      #44444444
      .#3433333
      #55433333
      #44334333
      .#3333333
      ..#222222
      ...######
    `);
    pair(7,28,`
      .#333#.
      .#443#.
      .#433#.
      #TTTt#.
      #TTtt#.
      .####..
    `);
    if (n===2) pair(4,21+up,`.#### #5444# #54444 #44433 .####`);
    else pair(2,21+up,`
      .######
      #555444#
      #5455443
      #4434343
      .#34323#
      ..#####
    `);
  } else {
    pair(4,18,`
      ....#4444444
      ...#55444444
      ..#555444444
      .#5544444444
      #55444444444
      #54444444444
      #44444555444
      #44445544444
      .#3335444334
      .#5434433344
      .#4434333444
      ..#333344443
      ...#23333333
      ....##222222
      ......######
    `);
    pair(7,30,'####. #TTt# #Ttt# .###.');
    pair(6,21+up,'..###.. .#555#. #55444# #54443# #44333# .#####.');
  }

  if (n <= 2) {
    pair(0,2+up,`
      ..##.....
      .#54#....
      #5554#...
      #54p44#..
      #54pp44#.
      #44pp443#
      #44pp333#
      .#43pp33#
      .#433333#
      ..#3333#
      ...#333#
      ....#3354#
      .....#334#
      ......###
    `);
  } else {
    pair(n === 3 ? -2 : n <= 5 ? -3 : -5,9+up,lopEar);
  }
  base(0,0,0,21,4,27);
  pair(5,21,`#44TTWWWWWW .##444tTTTT ...#3334444 ....#333444 .....###333`);
  if (n >= 5 && n <= 6) pair(n===5 ? 0 : -1,(n===5 ? 6 : 4)+up,roseBud);
  if (n >= 7) pair(n === 7 ? 0 : n <= 9 ? -2 : 1,(n >= 11 ? -3 : n === 10 ? -1 : n >= 8 ? 0 : 2)+up,bloom);
  if (n >= 8) stamp(11,24+up,n === 8 ? charm : bloom);
  if (n >= 9) pair(-5,(n === 9 ? 10 : 5)+up,curl);
  if (n === 12) {
    pair(-4,25+up,wool);
    pair(-5,14+up,sash);
    pair(7,31,'####. #TTt# #Ttt# .###.');
    stamp(11,-4,roseBud);
  }
}

// Antlers fork into fresh ice. Small facets on the same branches catch
// the light at different moments, without moving Glacielle's head.
const iceBranch = `
  .......##
  ..##..#w#
  .#5#..#L#
  .#LL##lL#
  ..#lLLLl#
  ...##liL#
  .....#il#
  ##...#ilL#
  #L###ilil#
  .#lLLlili#
  ..###iiibl#
  .....###bl#
  ........#i#
  .........##
`;
const iceSpire = `
  .....##
  ....#w5#
  ...#w5L#
  ...#w5Ll#
  ..#w55Lli#
  ..#w5LLli#
  .#55LLlli#
  .#5LLllii#
  .#5Llllib#
  ..#Lllibb#
  ...#libba#
  ....#ibb#
  .....#b#
  ......#
`;
const deerEar = `
  #####
  #5544####
  #5cc44444#
  #4bccd434#
  .#3bcde3#
  ..#3bdd3#
  ...#333#
  ....###
`;
const iceCape = `
  .......###
  .....##edc##
  ....#eedccb#
  ...#eeddccba#
  ..#eeddccbac#
  .#edddccbbac#
  .#ddcccbabac#
  #edcccbaacbb#
  #dccba#accba#
  #dcba#.#cba#
  #cba#..#ba#
  #ba#....##
  .##
`;
const hooves = `
  .####
  #5444#
  #5443#
  #4432#
  .#332#
  .#332#
  .#432#
  .#ccc#
  .#bba#
  ..###
`;

const iceTassel = `
  ...##
  ..#wL#
  .#wLLi#
  #wLLlli#
  #LLllli#
  .#Llli#
  ..#li#
  ...##
`;
function glacielle({base,stamp,pair}:PixelArt,n:number,pose:number) {
  const lift=[0,-1,1,0][pose], fan=[0,-1,2,-2][pose];
  if (n === 2) {
    base();
    stamp(12,0,iceTassel);
    pair(-1,8+lift,deerEar);
    return;
  }
  if (n >= 5) pair(n === 5 ? 1 : n <= 7 ? -2 : -5,(n >= 10 ? 22 : 18)+fan,iceCape);
  if (n >= 9) pair(n === 9 ? -1 : -4,13+fan,sail);

  pair(7,19,`
    ..#334444
    .#4444444
    .#4444444
    #54444445
    #54445555
    #54445555
    #34443555
    #34443355
    .#3433355
    ..#332233
    ...######
  `);
  pair(6,26,hooves);

  if (n >= 7) pair(-5,-1,iceBranch);
  pair(2,n >= 6 ? -5 : -3,iceBranch);
  if (n >= 4) pair(6,n >= 8 ? -5 : -1,iceSpire);
  else pair(8,1,iceTassel);
  if (n >= 11) pair(-5,-4,iceSpire);
  pair(n >= 7 ? -4 : -1,8+lift,deerEar);
  base(0,0,10,22,6,25);
  pair(6,9,`
    ..###ibc#5
    ....##555
    ..#55544
    .#5ww44
    .#55444
    ##44444
  `);
  if (n >= 4) {
    pair(5,21,`
      .###..
      #5WW55#
      #WW55555###
      .#554555555
      ..#54344444
      ...##323333
      ......#####
    `);
  } else {
    pair(8,22,`.##...... #deedccc #ddcccb# .#ccba# ..###`);
  }
  stamp(12,23,`
    ...##...
    ..#5Y#..
    .#5WWY#.
    #5WwwWY#
    #YWwwWy#
    .#YWWy#.
    ..#yy#..
    ...##...
  `);
  if (n >= 10) {
    stamp(10,-4,iceSpire);
    pair(1,23,iceTassel);
  }
  if (n === 12) {
    pair(-5,23,iceTassel);
    pair(-1,26,`
      ...##....
      ..#wL#...
      .#wLLi##.
      #wLLll5L#
      #LLlliLL#
      .#Lliwll#
      ..#ilLli#
      ..#i#lii#
      ...#.#i#.
      ......#..
    `);
    stamp(12,1,`...##... ..#5W#.. .#5WW5#. #wwYYww# #5WYYW5# .#YyyY#. ..#yy#.. ...##...`);
  }
  if (pose===1 || pose===3) pair(n>=10 ? 4 : 8,0,'.w. wLw .w.');
  if (pose===3) stamp(13,24,'.WwW. WwwwW .WwW.');
}
