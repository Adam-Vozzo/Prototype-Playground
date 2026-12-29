import type { PixelArt } from './pixel-art.ts';

// Cindercub’s plumage grows out of the tail. Dark red fur gives way
// to a white-hot tip, with a little reflected yellow light on each tuft.
const plume = `
...........##...
..........#W#...
.........#We#...
........#Wed#...
.....#..#Wdd#...
....#d##Weedd#..
....#ed#Wddcd#..
....#Weddddcd#..
...#dWeedddccd#.
..#edddddccWcd#.
.#WeddcdccWWcd#.
.#WdddccdWWdcc#.
#ddddccWdddccc#.
#ddcccddcccbcb#.
#dccccccccbbb#..
#ccccccbbbbb#...
#ccbbbbbbba#....
#bbaaaaaa##.....
#ba2333##.......
#23443#.........
#2332#..........
.####...........`;

// The outside of the tail gets a deep, soft curve as it grows.
const brush = `
...........###..
.........##We#..
........#Wed#...
.......#Wedd#...
......#Wddcd#...
.....#Weedcdd#..
.....#Wedccdcd#.
....#dddcWWdcd#.
...#dcdcdWWdcd#.
..#dddccdddccd#.
..#Wddcccccccb#.
.#Wdccccbcccb#..
.#ddcccccbbb#...
#dcbbbbbbba#....
#bbbbaaaa##.....
#ba3333##.......
#2344##.........
#232#...........
.###............`;

// A rising plume and a lower one curving around the haunches.
const flare = `
.###.........
.#Wd##.......
..#Wed##.....
..#Wdedd#....
..#edddcd#...
.#dddcdcc##..
.#ddWWdcccd#.
.#cdWdccccd#.
.#ccddccccdd#
..#cccccbbcd#
..#ccbbbcccc#
...#bbbaabcc#
....##bbaabb#
......##bbba#
........#322#
.........###.`;
const sweep = `
.##............
.#d##..........
.#Wee###.......
..#WeddW###....
..#Wddddddd##..
...#Wdccccccd#.
...#dcdWdccccd#
....#ccdddcccb#
.....#cccbbbbb#
......##bbaaa##
........##322#.
..........###..`;
const flareUp = `
..##.......
..#e#......
.#WWd#.....
.#Wdd#.....
.#Wddd#....
.#eddcd#...
.#ddccd#...
#ddddccd#..
#cdWWdcd#..
#cdWddccd#.
#ccddcccd#.
.#ccccbcd#.
.#bccbbbcd#
..#bbcccbb#
..#bbaabbc#
...#bbbabb#
....##bbaa#
......###b#
.........##`;

// Front paws alternate between a crouch, a sit with hind paws visible,
// and a standing stance. Draw the head last to tuck the neck under its jaw.
const sit = `
....#########
...#3333444TW
..#4444334#TT
.#45544433#TW
#453344433#TW
#4432234WW#TT
#333213WTT#22
.#221#WWWT###
.#TTWW#TT#...
..#######....`;
const crouch = `
....###########
..##4333333344W
.#54444432233TT
#55444443222233
#43332#####1111
.#22#45554#####
..##W444443#...
..#WWWWWWTT#...
...#WtWtTt#....
....######.....`;
const stand = `
.....#########
....#3344433TT
...#444443334W
..#454443334TW
..#54434333TWW
.#54433#33TWWW
.#34432#34TWWW
.#33321#443TWW
.#33221#4333TT
.#32111#333211
.#22111#WTT2##
.#WTT##WWWWT#.
#WWWW#WWTWTW#.
.###########..`;

// Ears have a warm pink inner shadow and a cream brush of fur at the base.
const tuft = `
.##........
.#4##......
.#544##....
#554443#...
#54aa443#..
#54baaa43#.
#34bccaa43#
#34bccca43#
#34bcbWa33#
#34bWWW#43.
.#3TWT4443.
.#4344544..`;
const longEar = `
...##.....
..#54#....
..#544#...
..#5443#..
.#54a43#..
.#54aa43#.
.#54aba3#.
.#54bcc43#
#443bccc4#
#343Wbcc3#
#334WWbb3#
#33WWTT33.
.#3TT434..
.#44454...`;
const snowPaw = `
..#55544##
.#55444443#
#5444433332#
#4323222221#
#WWWWWWWTT#
.WWTWTWTW#
..#######
`;
const ruff = `
..##......
.#54##....
.#5444#...
..#4433...
.#3344W...
#5544WWW..
.#44WWWWW.
..#WWWWWWW
.#TWWWWTTT
..##TTTT22
....#22#..
.....##...`;
const blaze = `
....##......
....#e#.....
...#Wed#..#.
...#Wdd#.#d#
.#.#Wddc#ed#
#d#dWdcddd#.
#ddWddeedd#.
#eddddWWdc#.
.#ddWWWWcb#.
.#ccdddcb#..
..#bbccb#...
...#abb#....
....###.....`;

function cindercub(level:number,pose:number,art:PixelArt) {
  const {stamp,pair,base} = art;
  const swish = [0,-1,1,0][pose];
  const bob = [0,0,1,-1][pose];
  // In the original art the cub sits to one side to leave room for a tail.
  // Shift the same face and its flickering tuft as a unit for the front poses.
  function face(x:number,y:number) {
    base(x,y,0,20,0,23);
    stamp(x+24,y+16,'# # #');
    stamp(x+23,y+20,'#');
    stamp(x+4,y+21,'##23TTTTTTTTTT32##');
  }
  function tail(x:number,y:number) {
    stamp(x,y,plume);
    if (pose===3) stamp(x+10,y-3,'.Y. YWY .Y.');
  }
  // A single flame splits into a pair, wraps around the paws and then
  // fans out. The white bib widens with each new branch of the tail.
  function bib(x:number,y:number) {
    stamp(x,y,'#TTTTTTTTTTTT# .#WWWWWWWWWW# ..##TWWWWT## ....#TWWT#');
  }
  function mane(y:number) {
    pair(-1,y+17,ruff);
    pair(9,y+22,'WWWWWWW TWWWWWW #TTWWWW .#WWWWW ..#TWWW ...#TTW ....##T ......#');
  }
  if (level <= 3) {
    stamp(19,6+swish,brush);
    base(0,0,0,31,0,23);
    stamp(21,22,'bbbbb# 3bbba# 3322# 4332# 333# 22#');
    stamp(24,16,'# # #');
    bib(6,22);
    if (level===3) {
      stamp(0,0,tuft);
      stamp(15,0,tuft,true);
      stamp(3,21,'...33 .#443 #5443 #4433 #43WW #32WT .#TT# ..##.');
    }
    return;
  }
  if (level===4) {
    tail(21,6+swish);
    stamp(15,18,'...###### ..#455444# .#54443332# #544333322# #44333221# #3332211# #332111# #22211# #WWT## #WWWW# .####');
    base(-1,2,0,31,0,23);
    stamp(20,25,'3bbba# 3322# 4332# 333# 22#');
    bib(5,24);
    stamp(2,23,'...33 .#443 #5443 #4433 #43WW #32WT .#TT# ..##.');
    stamp(23,18,'# # #');
    stamp(-2,0,longEar);
    stamp(17,0,longEar,true);
    return;
  }
  if (level===5 || level===6) {
    stamp(18,swish,brush);
    tail(21,10+bob);
    stamp(1,22,sit);
    stamp(14,22,sit,true);
    face(1,2);
    stamp(-2,-2,longEar);
    stamp(17,-2,longEar,true);
    bib(7,24);
    if (level===6) {
      stamp(7,22,`
        ......................##.....
        .....................#43#....
        ....................#543#....
        ......##..........##5433#....
        .....#Wd##########544433#....
        ...##Weedddddccc43333332#....
        ..#WWdddddccbbccc333332#.....
        .#WWddccdWddcccc322222#......
        .#dddcdWdddccccb22221#.......
        #Wddcdcccbbbbba2221##........
        #ddccbbbaa2222111##..........
        .#######111111###............
        ........######...............`);
    }
    return;
  }
  if (level===7) {
    stamp(17,-3+swish,brush);
    tail(20,7+bob);
    stamp(21,16+swish,brush);
    stamp(0,22,sit);
    stamp(13,22,sit,true);
    stamp(1,28,snowPaw);
    stamp(14,28,snowPaw,true);
    face(0,2);
    stamp(0,-1,longEar);
    stamp(16,-1,longEar,true);
    stamp(7,-3+swish,blaze);
    stamp(-4,19,ruff);
    stamp(20,19,ruff,true);
    bib(6,24);
    return;
  }
  // The four-tail fan first spreads low. As the next pair opens the
  // cub stands on its broad hind legs, with gold emerging in the ears.
  if (level === 8) {
    pair(-5,2+swish,flare);
    pair(-5,14+bob,flare);
    pair(1,24,crouch);
    face(3,3);
    pair(3,-4,longEar);
    stamp(10,swish,blaze);
    pair(-1,20,ruff);
    pair(9,27,'2233111 .222111 .322111 ..2##..');
    bib(9,25);
    return;
  }
  if (level===9) {
    pair(-5,18+bob,sweep);
    pair(-5,6+swish,flare);
    pair(2,21,stand);
    pair(2,27,'..#3344 .#44443 #554432 #4WTT21 #WWWT# #TWTW# .####');
    face(3,0);
    pair(3,-5,longEar);
    stamp(10,-3+swish,blaze);
    mane(0);
    return;
  }
  if (level===10) {
    pair(-5,1+swish,flare);
    pair(-5,11+bob,flare);
    pair(-5,20+swish,sweep);
    pair(3,23,sit);
    pair(2,28,snowPaw);
    face(3,2);
    pair(3,-5,longEar);
    stamp(10,-1+swish,blaze);
    mane(2);
    return;
  }
  pair(-5,-3+swish,flareUp);
  pair(-5,6+bob,flare);
  pair(-5,17+swish,sweep);
  if (level===12) pair(-5,24+bob,sweep);
  const y=level===12?0:2;
  pair(2,21+y,stand);
  face(3,y);
  pair(3,y-5,longEar);
  stamp(10,y-3+swish,blaze);
  mane(y);
  pair(5,y-2,'...4W ..4W4 .4Wc.. .4dc.. .4dW.. .4cWd.');
  if (level===12) {
    pair(-3,8+swish,'...Y. ..YWY. ...Y.');
    pair(1,28,snowPaw);
    stamp(13,24,'..aa.. .aWWa. aWYYWa .aYYa. ..aa..');
    stamp(12,1,'...Y.... ..YWY... .YWwWY.. ..YWY... ...Y....');
  }
}

// Gillip keeps the rosy gill fans and the pale crescent on its tummy.
// A frond consists of three soft pink lobes with dark raspberry joints.
const frond = `
..###.......
.#edd#......
.#ddcc#.....
.#edccc#....
..#ddcc#....
..#dcbbc#...
...#cbcc#...
....#bbcc#..
.###.#bcc#..
#edd###bcb#.
#edddccbbb#.
.#ddcccccb#.
..#cbccbba#.
...##bbabb#.
....#ccbbb#.
...#cccbcb#.
..#cddcca#..
..#ddccba#..
..#edcb##...
...####.....`;
const sail = `
....###......
..##eed##....
.#eeddddc#...
.#ddddcccc#..
..#dccbcbbc#.
...#cbcbcbcc#
....#bbbabbc#
.####abcbabb#
#eedddcbbbab#
#eddddccbabb#
.#dcccccbbab#
..#cbccbbbbb#
...##bbbcbba#
....#bbccaba#
...#cccdccb#.
..#cddddccb#.
.#dcdddccb#..
.#edcccbb#...
..#ccbb##....
...####......`;
const plumeGill = `
....##....
...#ed#...
..#edd#...
..#edcc#..
..#ddcb#..
..#dccb#..
...#ccc#..
...#dccb#.
....#cbcb#
....#ccbb#
.....#cba#
......#aa#
.......##.`;
const fringe = `
.###........
#eed##......
#edddd##....
.#ddddcc##..
..#ccccbcc#.
...##bcccbb#
.####abbbbb#
#ddcccbbbba#
#eddccbccba#
.#ddccbbbba#
..#cccbacba#
..#cbbcccb#.
...##cccb#..
..#cddcb#...
..#ddcb#....
.#edcb#.....
..####......`;
const plumeFin = `
..###....
..#L5##..
..#L554#.
.#Lw544#.
.#55433#.
.#543233#
.#543233#
.#543233#
.#544333#
..#54333#
..#44332#
...#4322#
....#322#
.....###.`;
const fin = `
.##............
.#5##..........
.#L55##........
.#L5554###.....
.#L5544444##...
.#5543334444##.
.#554433333443#
..#54332222333#
..#54333433222#
..#54444443322#
...#5545433332#
...#5544444332#
....#554333221#
.....#54322211#
......#32211##.
.......#####...`;
const fluke = `
.####.......
#L555##.....
#Lw5544##...
.#L555443#..
..#544443#..
..#5443343#.
...#5543343#
....#444333#
.....##3322#
.......####.`;
const web = `
.....#........
....#5#.......
...#554###....
..#L554444###.
.#L5443344444#
.#54433334433#
#554433233323#
#5#5433223322#
##.##4322222#.
.....#######..`;
const frog = `
.....########
....#33444444
...#44554433L
..#45544433LL
..#5444332LLL
..#4433324555
...#333222345
..#55543#2222
.#554443#####
#55#43#43#...
###.##.##....`;
const drift = `
...########
..#34444335
.#344334455
.#542334555
.#542335555
#5442335555
#5532235555
.##32#23555
...##.#2345
.......#233
........#22
.........##`;

function gillip(level:number,pose:number,art:PixelArt) {
  const {base,pair,stamp} = art;
  const trill = [0,-1,1,0][pose];
  const finBeat = [0,1,0,-1][pose];
  // Keep Gillip’s smiling and singing poses, replacing the gill cluster
  // at the sides with a larger fan. The darker edge separates cheek and gill.
  function face(dy:number) {
    base(0,dy,11,20,5,26);
    stamp(5,dy+6,`
      .......########.......
      ....###45555554###....
      ..##45555554445544##..
      .#4554ww554444444444#.
      .#454ww5454444444433#.
      #4444w444444444433333#`);
    pair(5,dy+12,'# # # # # # # .# .# ..### ...####');
    stamp(10,dy+21,'223455554322 ##22233222## ..########');
    if (level >= 7) pair(8,dy+10,pose === 3 ? '.L LwL .L' : '5. .5');
  }
  function crown(dy:number) {
    if (level>=7) {
      pair(8,dy+1+finBeat,`
        ..##....
        .#L5#...
        .#w54##.
        .#55444#
        ..#4333#
        ..#3444#
        ...#333#
        ....###.`);
    }
    stamp(13,dy-2,`
      ..##..
      .#55#.
      #Lww5#
      #Lw54#
      #5543#
      .#432#
      .#32#.
      ..##..`);
  }
  function tail() {
    stamp(1,20+finBeat,`
      ..###...................
      .#555#..................
      #L554#..................
      #L544#..................
      #55432#.................
      #54332#.................
      #544432##...............
      .#5444433###............
      .#5544444433#########...
      ..#L55544444444444333#..
      ...#L55555554444444433#.
      ....##45555555544443332#
      ......##344444443333222#
      ........##222222222111#.
      ..........############..`);
  }
  function paddle() {
    stamp(24,20+finBeat,'...####. ..#4555# .#45544# #554443# 444433# 443332# 33322# 3321# 221# 11# ##');
  }
  if (level===2) {
    // The first set of webbed toes and fronds unfolding at the cheeks.
    base(0,0,21);
    pair(4,27+finBeat,'..### .#544# #55443# #5#443# .#.###');
    pair(-1,3+trill,frond);
    face(0);
    return;
  }
  if (level===3 || level===4) {
    paddle();
    pair(-3,3+trill,frond);
    pair(3,21,frog);
    if (level===4) pair(2,-3+finBeat,plumeGill);
    face(0);
    return;
  }
  if (level<=7) {
    paddle();
    pair(1,-3+finBeat,plumeGill);
    pair(-5,4+trill,sail);
    pair(3,22,frog);
    face(0);
    if (level>=6) {
      if (level===6) pair(10,3+finBeat,'##. #5# #43# .#4# ..##');
      else pair(-1,20+finBeat,'...### ..#dc# .#ddccb# .#dcbb# .#cbba# .#cb##. .##....');
      crown(level===6 ? 0 : -1);
    }
    return;
  }
  // A crown forms where the gill buds meet. First the swimming fins
  // spread, then the new long tail curls into a permanent wave.
  if (level===8) {
    pair(-4,20+finBeat,web);
    pair(3,23,frog);
    pair(1,-3+finBeat,plumeGill);
    pair(-5,5+trill,fringe);
    face(1);
    crown(0);
    return;
  }
  if (level<=10) {
    const beat = level===9 ? trill : finBeat;
    if (level===10) pair(-3,1+trill,fluke);
    pair(-4,18+finBeat,fin);
    pair(2,-3+beat,plumeGill);
    pair(-5,level-4+beat,fringe);
    pair(5,20,drift);
    face(0);
    crown(-1);
    tail();
    return;
  }
  pair(-1,-4+trill,plumeFin);
  pair(4,-2+finBeat,plumeGill);
  pair(-5,4+finBeat,sail);
  pair(-4,17+trill,fin);
  pair(-5,24+trill,web);
  if (level===12) {
    pair(-5,-1+finBeat,`##.. #L5## #LL554# #L55433# .#55433# .#544332# ..#44332# ...#3222# ....####`);
  }
  pair(5,21,drift);
  face(1);
  crown(0);
  tail();
  if (level===12) {
    stamp(12,-4,`...##.. ..#ww#. .#wL55# #L55L54# #L54L54# #554443# .#4332# ..#32# ...##`);
    pair(1,8,pose===3?'.w. www .w.':'.e. dwd .e.');
  }
}

export function river(value:number,level:number,pose:number,art:PixelArt) {
  if (value === 4) gillip(level,pose,art);
  else cindercub(level,pose,art);
}
