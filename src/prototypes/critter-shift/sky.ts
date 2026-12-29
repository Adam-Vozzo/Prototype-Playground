import type { PixelArt } from './pixel-art.ts';

// Coordinates stay relative to the original 32-pixel drawings. Head and
// body overlap under the jaw so the cheek outline survives each new pose.
const seaCub = `
.......######
......#244555
.....#1234455
....#3421#345
..##44431#255
.#5422231#255
.#4311132#133
#43234432#212
#32234543##11
#2225WWW5#3##
.###5W5W4#3#.
...#########.
`;

const seaKing = `
....#########
...#44444555W
..#543334#5WW
..#433343#5W5
..#321113#455
.#2322233#355
.#3344432#233
#44234432##22
#43211112#1##
#32233332#2#.
#22#45554#1#.
.##5WW5WW##..
..#5545543#..
...#######...
`;

const tideCrest = `
.#####
#5ww55#
#w54445#
#544#53#
#44##33#
#34#.#2#
#343#.#
#5433#
.#5443#...##
.#54443###5W##
..#5444555ww55##
..#5444555544445
...#344443333344
....#23333333333
.....##222222222
.......##1122222
.........#######
`;

const tideTail = `
.......#####
.....##55w55##
....#5w5444454#
...#55443444334#
...#543221223334#
..#5432####12343#
..#432#...##2233#
..#432#....#1133#
...#33#....#4432#
....##....#44432#
.........#554332#
........#5443321#
......##4433221#
....##33221132#
#####322133321#
4333333443321#
322234433321#
11122333211#
...##1111##
.....####
`;

const coralFork = `
..##.....##
.#ed#...#ed#
.#ed#...#dc#
.#dd#...#dc#
.#cc#..#edc#
..#cc##ddcb#
..#dcddccb#
...#dccbb#
....#bbb#
.....#b#
`;
const coralCrown = `
...##.....##
..#ed#...#ed#
..#wd#...#ed#
..#dc#...#dc#
..#dc#..#edc#
..#cc###edcb#
...#cdedccb#
##.#ccccbb#
#d###bbcc#
#edccddcb#
.#dccbbb#
..####cb#
......##
`;
const reefFin = `
##.......##
#54##...#55#
#5544###554#
.#55444444#
.#44333433#
..#3321332#
...#233121#
....##2332#
...#544332#
..#5433321#
..#432212#
..#32111#
...#####
`;
const reefWing = `
..##
.#55#
.#w5#....##
#5443#..#55#
#54443##554#
#543434443#
#432344443#
.#43233333#
.#43223321#
..#4321132#
..#4332344#
.#433244443#
.#321234433#
..###133332#
....#11223#
.....##111#
.......###
`;

function kelpurr(level:number, pose:number, a:PixelArt) {
  const {base,pair,stamp} = a;
  const beat = [0,-1,1,-1][pose];
  // The cub's curled tail tucks behind the first little shoulder fins.
  if (level>=3 && level<=9) stamp(20,10+beat,tideTail);
  if (level>=5 && level<=8) pair(-4,level<=6 ? 12+beat : level===7 ? 8+beat : 5+beat,reefFin);
  if (level>=9) pair(-5,level===9 ? 7+beat : 3+beat,reefWing);
  if (level>=10) pair(-4,level===10 ? 16+beat : 18+beat,reefFin);
  if (level>=6) pair(3,22,seaKing);
  else pair(3,22,seaCub);
  if (level===2) base(2,0,0,27);
  else {
    base(3,0,0,22,0,23);
    stamp(27,16,'# #');
  }
  // A tine grows from each branch. The jewel between them appears once
  // the last pale tips open, then the pendant on the mane lights to match.
  if (level>=4 && level<=7) pair(4,-2,coralFork);
  if (level>=8) pair(3,-5,coralCrown);
  if (level>=6) stamp(13,1,level<8 ? '..## .#de#. .#ed#. .#dc#. .#cb#. ..##' : '..## .#ee# #ewdd# #ddcc# .#cb# ..##');
  if (level>=7) {
    pair(2,20,`....##.. ..##5W#. ##5WWW5# #4555544 .#344333 ..#32### ..###`);
    stamp(13,23,pose===3 ? '##YY## #YwwY# #dwwd# .#dd#. ..##' : '###### #eddb# #dccb# .#bb#. ..##');
  }
  if (level>=11) {
    pair(-3,18+beat,'..### .#edc# #edcc# #dccb# #bcb# #bb# .##');
    pair(0,0+beat,'# #d# #ed# .#ed### .#edccd# ..#dcddc# ...#cccb# ....####');
  }
  if (level===12) {
    pair(-5,20,tideCrest);
    stamp(10,28,`...##..###..
                 ..#55##ww5#.
                 ##ww55www55#
                 55ww55454445
                 544443433344
                 433333233233
                 322223322222
                 222222222211
                 ####1111####`);
    pair(-1,22+beat,pose===3 ? '.w. wWw .w.' : '.W. www .W.');
  }
}

// The primary feathers overlap like shingles. Each wing has a warm leading
// edge, a yellow shaft, an orange trailing edge and a red underside.
const emberSail = `
.##
.#e#
.#ed#
.#edd#
.#edd4#...##
.#ded54#.#e#
#5dedd54##d4#
#54deed54554#
#454deed5444#
.#454ddd5444#
#54544554443#
#45445444433#
.##434444433#
..#433344332#
.#5443333332#
.#433332332#
..##3322222#
....##2211#
......####
`;

const emberMantle = `
........####
......##5554#
.....#554443#
....#5544443#
...#5ed54443#
..#5edd54433#
..#eedd44332#
.#eeed544332#
.#edd5543323#
.#dd55443234#
#ed54544334#
#d545443334#
#5454432343#
#4544323432#
#544323432#
#543224332#
#43234332#
#4323432#
#322432#
#22#32#
#1##2#
##.##
`;

const emberFlick = `
##.....##
#5##..#d#
#ed5##ed4#...
#eed55edd4##
.#5eed555555#
..#5deed5544#
#5#54ddd5443#
#45545444433#
.#4443444433#
..##43344332#
.#5443333322#
..#433322122#
...###22332#
.....#3322#
......#11#
.......##
`;

const emberCrest = `
...........##
..........#d#
.......#.#ed#...##
......#d#edd#..#d#
...#..#ddedc###dd#
..#d##dedddcc#edc#
..#ddedddedcceedc#
.#deddeeeeddcedc#
.#ecdewwedddedc#
#ddcdeweedccdc#
#dcbddeedccdc#
#dcbbddccccb#
.#bccbbbccb#
..###bbb##
.....###
`;

const fireTrain = `
.##
.#d#
.#ed#
#eed#
#eedd#
#ded54#
#ded54#..##
.#ded54##d#
.#dee54454#
.#5dee5544#
..#55ee5443#
..#45ed5443#
..#45dd4433#
...#5544433#
...#4544432#
....#444332#
....#433332#
.....#43321#
......#3211#
.......####
`;

const foldedFeathers = `
.......#####
.....##55554#
...##5544444#
..#5ed544443#
..#edd544333#
.#edd5443332#
.#dd54433322#
#ed545433322#
#d545433222#
#545443322#
#54443322#
.#433222#
.#32211#
..####
`;

const phoenixQuill = `
......#####
.....#5edd#
....#5ee54#
...#5de554#
..#5de5443#
..#de55433#
.#de54433#
.#d544433#
#5544433#
#544332#
#44332#
#4322#
#322#
#22#
###
`;

const fireBreast = `
.....#######
...##3334455
..#34444445d
..#3433344dd
.#4333433445
.#3322334334
.#3234332333
..#222222223
..##cc##2222
..#eddbc####
..#dc#cc#...
...##.##....
`;

const longPlumes = `
........####
.......#4333
......#43445
.....#434454
.....#344554
....#3445434
...#34554345
..#445543455
..#454433554
.#4544323543
.#5443#23543
.#443#.#232#
#543#...###
#43#
#3#
##
`;

function pyroplume(level:number, pose:number, a:PixelArt) {
  const {base,pair,stamp} = a;
  const flap = [0,-2,2,-1][pose];
  // Each flight feather fans further out from the shoulder. The second
  // bank starts as a soft downy cuff and grows into a full pair of wings.
  if (level===2) pair(-2,3+flap,emberSail);
  else if (level<6) pair(level===3?-3:-5,level<5?4+flap:1+flap,emberSail);
  else pair(-5,level>=9?-3+flap:level>=7?0+flap:2+flap,fireTrain);
  if (level>=6) {
    if (level<=7) pair(-5,level===6 ? 10+flap : 13+flap,foldedFeathers);
    else if (level<=10) pair(-5,level===8 ? 12+flap : 14+flap,emberFlick);
    else pair(-5,12+flap,emberMantle);
  }
  if (level===12) {
    pair(-5,6+flap,emberSail);
    pair(0,-2+flap,fireTrain);
  }
  if (level>=4) pair(4,21+Math.min(0,flap),longPlumes);
  pair(4,20,fireBreast);
  base(0,0,0,21,6,25);
  if (level>=3) pair(3,3+Math.min(flap,1),'## #e# #ed# .#ed## .#5edd## ..#5edd4# ...#5443# ....##33# ......##');
  if (level>=5) stamp(7,level>=7 ? -5 : -3,emberCrest);
  if (level>=8) {
    pair(3,19,`.....### ...##455# .##554dd5# #5ddd55554# .#544434443 ..##4333344 ....##33222 ......###11`);
    stamp(13,22,pose===3 ? '##ww## #wYYw# #YwwY# .#YY# ..##' : '##dd## #5eed# #5dd5# .#55# ..##');
  }
  if (level>=10) pair(-5,17+flap,emberFlick);
  if (level>=11) pair(-5,10+flap,'..# .#d# #eed# .#ed4# .#de554## ..#ed5544# ...#544433# ....###333# .......###');
  if (level===12) {
    pair(4,22,phoenixQuill);
    stamp(11,23,pose===3 ? '...###... .##www##. #wwYYYWw# #wYeeedY# .#wYYYd#. ..#wYd#.. ...#y#... ....#....'
      : '...###... .##ee5##. #5eYYYed# #edYeecd# .#ddYdc#. ..#ddc#.. ...#c#... ....#....');
  }
}

// Moondrift's slate-blue back keeps its soft highlight even as the tail,
// dorsal fin and flippers change from rounded paddles to long streamers.
const moonPaddle = `
..#####
.#34454##
#44555443#
#343444433##
#33434444333#
.#33433334332#
.#23333323332#
..#2233322232#
...#11232221#
.....#######
`;
const moonStreamer = `
.#####
#45554#
#544443#
#543344#
#4433343#
.#433343#
.#3433343#
.#3343332#
..#334332#
..#333432#
...#23332#
....#2221#
.....#11#
......##
`;
const moonSail = `
...........##
.........##e#
.......##ddc#
.....##dddcb#
...##deeddcb#
..#deeddccb#
.#deddcccba#
#deddcccca#
#ddcccbbba#
#ccbbbbaa#
#bbaaaa##
.######
`;
const moonHook = `
...##
...#5#
...#54#
..#554#
..#5544#.......##
..#44443#....##5#
..#44443##.##554#
...#443443#55443#
...#433334554433#
....#4333344332#
....#323333322#
.....#2233321#
.....#43222##
.....#4432#
....#44322#
....#43322#
...#443323#
...#433223#
...#333223#
..#4332233#
.333332232#
.333322232#
.33221232#
.22212322#
..212322#
..aa112#
..bbaa#
..baa#
..##
`;
const moonSurge = `
...............##
............###5#
..........##5554#
.........#554443#
.........#544432#
.........#444332#
..........#33322#
..........#32221#
.....###..#3221#
....#554##43221#
....#4455433221#
.....#44433321#
......#333322#
......#322221#
.....#432221#
....#443221#
...#4433321#
..#4333321#
.#43333321#
.333333221#
.33333221#
.33222211#
.2222111#
..211aaa#
..aaaba#
..bbaa#
..ba##
..##
`;
const moonHorn = `
##
#e#
#ed#
.#dc#
.#edc#
..#ecc#
..#ddd#
...#ddc#
...#ddcb#
....#ccc#
....#ebb#
....#ddcb#
.....#ccba#
......#baa#
.......###
`;

const lunarCrest = `
........##
.......#w#
......#wY#
.....#WWY#
....#WWWY#
....#WWYy#
...#WWYYy#....#
...#WWYYy#...#W#
...#WWYYYy###WY#
...#WWWYYYWYYy#
....#WWWYYYYy#
.....#WWYYYy#
......#Yyy##
.......###
`;
const moonWake = `
...##.........
..#d#......###
..#ed#...##dd#
.#edd####edc#....
.#ddeeeeeeec##..#
..#ccdddddeedd##e#
...#bcbbccddeeeed#
....##aaaabbbcdc#
......##########
`;


// A breaker curling back on itself. The open center stays transparent.
const moonBreaker = `
........#####
......##ddddd##
....##dddwwddcc#
...#dddwwddcccb#
..#ddwwddccbbcca#
.#dddddccbb4444a#
.#ddddcc4445544a#
#dddcc4555544433#
#dccb45544444333#
#dcba44####44332#
#cba43#....#4332#
#cb33#.....#4332#
.#332#....#43322#
..###.....#43322#
.........#443332#
........#4433322#
.......#5433332#
.....##54433322#
...##5544433321#
..#544444333221#
.3444443333221#
.3333333322221#
.333333222211#
.2222222111a#
..21111aaaa#
..aabbbbaa#
..bbbaa##
..aaa##
..###
`;

const moonFan = `
.................##
...............##ec#
.............##eec#
...........##deedc#
.......####deeddc#
......#deddeddccc#..##
....##deeedddccc####e#
...#eeeddccccbbcedddc#
..#eedddccbbbcedddcc#
.#eddcccbbccddccccbb#
#edcccbbccddccccbbb#
#dccbbccddccbbbbba#
#cbbcedccbbbbaaaa#
#bbddccbbbaa#####
#ccccbaaaa##
.#########
`;
const comet = `
.............###
............#wW#
...........#wwY#
..........#wwY#
........##WWY#
......##wWWY#
....##wwWWY#
..##wwWWYy#
##wwwWYY##
WWWWYY##
YYYY##
####
`;

// A tilted orbit passes behind the whale over its back and reappears
// along the belly. Keep both eyes, cheeks and mouth fully visible.
function orbit(a:PixelArt,pose:number) {
  a.stamp(-5,21,`
....#
...#Y#
..#WY#
.#WWY#
.#WY#
#WYy#
#WYy#
#WYy#
#WWY##................##
.#WWYY####.......#####WY
..#WWWWYYY#######WWWWWYY
...##YWWWWWWWWWWWWYYyy##
.....##yyyyYyYYyy###
.......##########
`);
  a.stamp(19,20,comet);
  a.stamp(29,7,`
#####
.yYYY##
...#WWY#
....#WW#
....#WY#
....#WY#
...#WWY#
...#WYy#
..#WWY#
..#WYy#
.#WWY#
.#WY#
#WWY#
#WY#
#Y#
`);
  a.stamp(0,28,pose===1?'..Y. .YWY YWwWY .YWY ..Y':'.Y. YwY .Y.');
  a.stamp(28,17,pose===2?'.Y. YwY .Y.':'..Y. .YWY YWwWY .YWY ..Y');
}

function moondrift(level:number, pose:number, a:PixelArt) {
  const {base,stamp} = a;
  const beat = [0,-1,1,0][pose];
  // The tail first extends, then forks and curls back like a breaking wave.
  // As the moon grows, two stars trace out a final orbit around the whale.
  if (level>=3) stamp(-5,18-beat,level<6 ? moonPaddle : moonStreamer,true);
  if (level>=4) {
    if (level<7) stamp(8,beat,moonSail);
    else stamp(5,-4+beat,moonFan);
  }
  if (level>=9) stamp(3,27-beat,moonWake);
  if (level>=10) {
    stamp(-4,6+beat,moonSail,true);
  }
  if (level===12) stamp(22,7,'####### #WWWWWY #yyyyyy .#####');
  base(0,0,0,29,0,level===2 ? 31 : 22);
  if (level>=3) {
    a.cut(21,5,2,8);
    stamp(20,beat,level<=4 ? moonSurge : level<=7 ? moonHook : moonBreaker);
  }
  if (level>=11) {
    a.cut(0,5,3,4);
    stamp(-4,-4,moonHorn);
    stamp(-5,1+beat,moonSail,true);
    stamp(29,4+beat,pose===1 ? '..Y.. .yYy. YYwYY .yYy. ..Y..' : '..y.. ..Y.. yYwYy ..Y.. ..y..');
  }
  if (level<=3) stamp(14,22+beat,moonPaddle);
  else if (level<=5) stamp(14,22+beat,moonStreamer);
  else if (level<=9) stamp(13,23+beat,moonSail,true);
  else stamp(15,19+beat,moonFan);
  if (level>=6) {
    stamp(4,-5,lunarCrest);
    stamp(11,11,'.d. dwd .d.');
  }
  if (level>=9) {
    stamp(21,28+beat,pose===1 ? '.Y. YwY .Y.' : '.y. .Y.');
    stamp(30,19-beat,pose===2 ? '..Y .yYy YYwYY .yYy ..Y' : '.Y. YwY .Y.');
  }
  if (level===12) orbit(a,pose);
}

// Solstice grows soft ears, a ruff, and broad double-layered vanes.
// The dark rose lining follows the same edge as the cub's ear tufts.
const sunEar = `
.####
.#5W5##
.#WW554##
.#W554444#
.#5544cab4#
.#544aecab4#
..#54aedcb3#
..#43addcc3#
...#43cbba3#
...#433333#
....#3322#
.....####
`;
const solarWing = `
.##
.#5#
.#W5#
.#W55#
.#5544#..##
.#54444##5#
.#54bc4455#
.#54cdbc544#
#543cddcb43#
#544bcddc33#
.#443bcddc3#
.#4343bcdc3#
..#3443bcc2#
.#44343bcb2#
.#433343bb3#
..#32333ab3#
...#223333#
....##222#
......###
`;
const solarDrift = `
.........###
.......##5W4#
.....##5WW54#
....#5WW5543#
...#55554443#
..#554433443#
.#5443cbb443#
.#543cddcb43#
#554cdeedc33#
#544cddcca3#
#443cdcba23#
#433ccb332#
#433bb3332#
#33ab3332#
#32b4332#
#234332#
#34332#
#4321#
#32##
###
`;

const solarFlare = `
.........##
........#w5#
......##5W4#
...###WW544#
###55WW54#4#
#WWW5554#45#
.#554444454#
..##4434454#
...#3334543#
....#445543#
....#55443#
...#55443#
...#5443#
...#543#
...####
`;

const sunMane = `
.......##
......#55#
.....#5W5#
.##.#5W54#
.#5#5WW44#
#5WWWW543#
.#55554334#
..#54433443#
..#44334443#
.#54433443#
.#44333432#
..##23332#
....#222#
.....###
`;
const sunFeet = `
.....##443###
....#554443#W
...#5544334#W
..#54444443#W
..#54433443#T
.#443344433#4
.#433#44332#3
.#332#43332#3
#5442#43322##
#5W42#WWWWT#.
#WWT#5W5W54#.
.###4WWWTT4#.
....#######..
`;

const sunPaws = `
....###..####
...#55W##4443
..#5WWW5#WTTW
.#5W5W5W5#WWT
.#WTTTTTW#4TT
.#5444444#344
..#444433#344
...#3322#3333
....####33222
.....#443####
.....#WTW#...
......###....
`;
const sunCrown = `
.......##
......#wY#
..##.#wYY#
..#w##wYy#
..#WY#YYy#
...#WWYYy#
...#WYYy#
#..#WYYy#
W##WWYYy#
#WWWYYYy#
.#YYyyYy#
..###5YYy#
.....#5Yy#
......####
`;
const sunTail = `
........###
.......#de#
.....##ced#
....#cdedc#
...#cdedcc#
...#dcccb#
...#ccbba#
....#bba##
....#5W54#
.....#5543#
.....#5443#
.....#4443#
....#54432#
...#544332#
..#544332#
.#433332#
#333332#
#32221#
.####
`;
const sunlight = `
.............#####
..........###WWWWW
........##WWWWYYYY
.......#WWWYYYyyyy
......#WWYYyy#####
.....#WWYyy##
....#WWYy##
...#WWYy#
..#WWYy#
..#WYy#
.#WWYy#
.#WYy#
.#WYy#
#WWYy#
#WYy#
#WYy#
#WYy#
#WYy#
#WYy#
#WYy#
.#WYy#
.#WYy#
.#WWYy#
..#WWYy#
...#WWYy#
....#WWYy#
.....#WWYy#
......#WWYy#
.......####
`;

function solstice(level:number, pose:number, a:PixelArt) {
  const {base,pair,stamp} = a;
  const beat = [0,-1,1,0][pose];
  // First a tail and paws, then the ruff, then pinions. The halo only
  // opens once the young lion has grown its full set of sun rays.
  if (level===12) pair(-2,-5,sunlight);
  stamp(23,12+beat,sunTail);
  if (level>=4) stamp(-2,12-beat,sunTail,true);
  if (level>=7) pair(-5,level===7 ? 6+beat : level===8 ? 1+beat : -3+beat,solarWing);
  if (level>=10) pair(level===10 ? -4 : -5,level===10 ? 10+beat : 14+beat,solarDrift);
  if (level<7) pair(level<3?0:-2,level<4 ? 4+beat : 0+beat,sunEar);
  if (level>=3) {
    pair(3,23,level<5 ? sunPaws : sunFeet);
    base(0,0,0,23,4,27);
  } else base();
  if (level>=4) pair(level<6 ? -2 : -3,16+beat,sunMane);
  if (level>=5) stamp(13,24,pose===3 ? '##ee## #dwwd# #cwwc# .#dd# ..##' : '##dd## #decc# #dccb# .#bb# ..##');
  if (level>=6) pair(2,-4,sunCrown);
  if (level>=8) stamp(13,2,`..## .#dd# #decc# #dccb# .#bb# ..##`);
  if (level>=11) {
    pair(-5,14+beat,`.....### .####55W #55WW55# .#55433# ..#####`);
    pair(1,-3+beat,pose===3 ? '..#.. .#e#. #ewe# .#d#. ..#..' : '..#.. .#d#. #edc# .#c#. ..#..');
    pair(-4,21+beat,'.....# ...##5# ..#5W4# .#5W43# #54433# #43332# #3232# ##.##');
  }
  if (level===12) {
    pair(-4,21+beat,solarFlare);
    stamp(10,22,`....####....
                 ...#5555#...
                 ..#5W44W5#..
                 .#54#ee#45#.
                 #5W#ewdd#W5#
                 #54#dccb#45#
                 .#4#ccba#4#.
                 ..#4#ba#4#..
                 ...#4##4#...
                 ....#44#....
                 .....##.....`);
  }
}

export function sky(value:number, level:number, pose:number, art:PixelArt) {
  if (value===256) return kelpurr(level,pose,art);
  if (value===512) return pyroplume(level,pose,art);
  if (value===1024) return moondrift(level,pose,art);
  if (value===2048) return solstice(level,pose,art);
}
