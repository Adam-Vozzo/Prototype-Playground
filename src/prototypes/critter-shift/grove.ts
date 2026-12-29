import type { PixelArt } from './pixel-art.ts';

const roundEar = `
  ...#####..
  ..#55544#.
  .#5ww4443#
  #5w444433#
  #54433332#
  #44322232#
  #43234432#
  #33245332#
  .#3243321#
  .#233321#.
  ..#1221#..
  ...####...`;
const longEar = `
  ..###.....
  .#555#....
  #5ww44#...
  #5w4443#..
  #5444333#.
  #44322233#
  #432bc123#
  #43acda33#
  #43acdc23#
  #33abc223#
  #231ba223#
  .#2311232#
  .#2333332#
  ..#233232#
  ...#2222#.
  ....####..`;
const wing = `
  .###.........
  #eed###......
  #eddcdd##....
  #dddcbbdc#...
  #cdddcabdc#..
  .#cdddcabdc#.
  .#bccddcabb#.
  ..#bbccdcab#.
  ...#bbbccaa#.
  ....##aabaa#.
  ......##aaa#.
  ........###..`;
const leaf = `
  .......####
  .....##eed#
  ...##deedc#
  ..#deddabc#
  .#deddabcc#
  #dddcabcb#.
  #cccabbb#..
  #bbaab##...
  #aa###.....
  ###........`;
const bud = `
  ....##....
  ..##WW##..
  .#W++T+*#.
  .#T++T+*#.
  #T+++++**#
  #+*+**+*p#
  #+**pp*pp#
  .#pppppp#.
  ..#abba#..
  ...#aa#...`;
const blossom = `
  .....####.....
  ....#WTT+#....
  .###WT++++###.
  #WWT++**++TT+#
  #T+++*++**+++#
  #++**YeWY**++#
  .#++*WYYy*+*#.
  ..#+**yy*++#..
  .#WT++**+T+*#.
  .#T++++*+++*#.
  .#+*+**#***p#.
  ..#**p#.#pp#..
  ...###...##...`;
const floret = `
  ...##...
  ..#WT#..
  ##T++##.
  #T+Yy++#
  #++yy+*#
  .#*+T*#.
  .#***#..
  ..###...`;
const paws = `
  ..23332.
  .2455442
  #4544443
  #4433332
  #233332a
  .a2222a.
  ..aaaa..`;
const petal = `
  .#####......
  #WTT++##....
  #WT+++++#...
  #T++++*++#..
  .#T++***+*#.
  .#++++*p**#.
  ..#*+***pp#.
  ...#***p#p#.
  ....#ppp##..
  .....###....`;
const ruff = `
  .#####.........
  #eeddd##.......
  #edcddcc##.....
  .#dcabdcbb##...
  ..#bcabccaaa###
  ..#ccbacccbcbaa
  .#edcbabcccddca
  #eddecbabccddda
  #ddccbb.abccda.
  #ccbb##..#bba..
  ####.....###...`;
const foot = `
  ...33332...
  .#3444432#.
  #345554433#
  #454444433#
  #333333322#
  #223332211#
  .#1111111#.
  ..#######..`;

// The sprout keeps its two leaves as the centre bud opens. Paws, a tail
// and finally petal wings grow out around the same eyes and apple cheeks.
export function spriggle(level:number,pose:number,art:PixelArt) {
  const { stamp, pair, base } = art;
  const lift = [0,-1,1,-1][pose];
  const open = [0,0,1,-1][pose];
  const sway = [0,-1,0,1][pose];

  // The first leaf unfurls at the shoulder. Its partner opens out into a
  // pair of wings. The last bloom adds a second, pink layer over the leaves.
  if (level >= 7) {
    stamp(22,18-lift,leafTail);
    if (level >= 9) stamp(-4,18+lift,leafTail,true);
  }
  if (level >= 10) pair(-5,11+lift,wing);
  if (level >= 11) pair(-5,18+open,petal);
  if (level === 12) pair(-5,8+lift,lotus);

  if (level <= 3) pair(-open,(level === 2 ? 7 : 4)+lift,roundEar);
  else if (level < 6) pair(0,1+lift,longEar);
  else if (level < 8) pair(-1+open,-2+lift,midEar);
  else pair((level >= 11 ? -3 : -1)+open,-4+lift,tuft);

  if (level <= 4) {
    base();
    pair(4,24+open,paws);
  } else {
    // Stand up, then grow a pale bib between the forepaws.
    base(0,0,10,26);
    stamp(9,9,'....######.... .###555544###. ..555544444. ...55444');
    stamp(6,25,torso);
    if (level >= 11) pair(1,24,ruff);
    pair(4,29,foot);
    pair(4-open,24+lift,paws);
  }
  if (level >= 8) stamp(12,25,honey);

  // The bud sits where the leaves meet. As it opens, the leaves separate
  // around it and the last two blossoms follow the same sequence.
  if (level === 3) stamp(11+sway,3,berry);
  if (level === 4) stamp(9+sway,0,bud);
  if (level >= 5) {
    stamp(12,1,leaf);
    if (level === 5) {
      stamp(6,3,winglet);
      stamp(7,1+lift,bud);
    } else {
      stamp(2,2+lift,blossom);
      if (level === 10) stamp(22,4+lift,berry);
      if (level === 11) stamp(20,3+lift,floret);
      if (level === 12) {
        stamp(16,2+lift,blossom);
        stamp(10+sway,-4,royalBloom);
      }
    }
  }
}

const lotus = `
  ...####........
  ..#WTT+##......
  .#WWT++++##....
  #WWT+++++++##..
  #WT++****+++*#.
  #T++**++**+++*#
  #++**++++**++*#
  #+**++++++*++*#
  .#*++++++*+**p#
  .#*+++++*+*pp#.
  .#*++++***pp#..
  ..#***pppp##...
  ...#pp####.....
  ....##.........`;
const tuft = `
  ..####..........
  .#5554##........
  .#5ww544##......
  #5ww544443#.....
  #5444444443#....
  #44432234433#...
  #443bcd233433#..
  #43bcedc234333#.
  #43bededc134333#
  #43bdcddcc13332#
  #33bccbccca3332#
  .#32cbabbb12332#
  .#332abbaa22332#
  ..#332aaa223332#
  ..#33322233332#.
  ...#233333332#..
  ....#2233332#...
  .....#22211#....
  ......#####.....`;
const torso = `
  23333333333333333332
  22333334555543333322
  223334555ww555433322
  #223455555555554322#
  #123455555555554321#
  #122345555555543221#
  .#1223445555443221#.
  ..#11223333332211#..
  ....#1111221111#....
  .....##########.....`;
const honey = `
  ...##...
  .##WW##.
  #WwwYYy#
  #wWYYYy#
  #WYYYyy#
  #YYyyyt#
  .#yytt#.
  ..####..`;
const leafTail = `
  ...........###
  .........##ee#
  .......##ewed#
  .....##dewwdd#
  ....#cdeeeddd#
  ...#cddddbdcc#
  ..#cdddcbbcbb#
  .#cdddcbaaccb#
  .#cddcbabccb#.
  #cdccbbaccbb#.
  #cccbbabbbb#..
  #bbbbaabb##...
  #abaaab##.....
  .######.......`;
const berry = `
  ..###..
  .#WT+#.
  #WT+++#
  #+++**#
  #+***p#
  .#ppp#.
  ..###..`;
const winglet = `
  ###........
  #ed##......
  #cedd##....
  #bcdcccb##.
  .#bccbbbba#
  ..##bbbaaa#
  ....######.`;
const midEar = `
  ..###........
  .#555#.......
  #5ww44#......
  #5w4443##....
  #54444333#...
  #444332233#..
  #4432ccb233#.
  #432bedcb23#.
  #43bceddcb23#
  #33bccdccb23#
  #32abcbcba23#
  .#32abab1223#
  .#3322123332#
  ..#33333332#.
  ...#222222#..
  ....######...`;
const royalBloom = `
  .....##.....
  ....#WW#....
  ....#WW#....
  .###WeeW###.
  #WWWeYYeWWW#
  #WeeYyyYeeW#
  .#WdYyyYdW#.
  ..#deYYed#..
  .#WWeddeWW#.
  .#ed#dd#de#.
  ..##.##.##..`;
