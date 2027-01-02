// Landmarks are shared by the flat patterns and the bind pose. X is the
// wearer's left, not the camera's, and +Z is the toe of a forward shoe.
export const hipY=906, kneeY=495, footY=91, chestY=1180, shoulderY=1404;
export const neckY=1440, jawY=1480, eyeY=1572, upper=287, lower=245;
// The pilot's dropped shoulder and shorter reach define the armhole in
// both the pattern and the skeleton. Keep its wrist crease under the watch band.
export const makoBlock={shoulder:119,shoulderY:1367,upper:252,lower:217};
export type Cut = {
 id:number; name:string; scale:number; shoulder:number; hip:number; stock:number;
 jaw:number; face:number; nose:number; eyeTilt:number; brow:number; support:number;
 skin:number; lip:number; hair:number; light:number; iris:number;
 shell:number; yoke:number; tape:number; lining:number; pants:number; stitch:number;
 shoe:number; accent:number;
};
export const cast:Cut[]=[
 {
  id:0,name:'Mako',scale:1,shoulder:makoBlock.shoulder,hip:97,stock:1,
  jaw:.95,face:1,nose:.98,eyeTilt:2.8,brow:1,support:-1,
  skin:0xf6b87d,lip:0xbf6355,hair:0x622129,light:0xa54134,iris:0x856b47,
  shell:0xcb4722,yoke:0x292739,tape:0xffe4b8,lining:0x90261b,pants:0x393749,stitch:0xd9ba97,
  shoe:0xe6dfc6,accent:0xffae42
 },{
  id:1,name:'Tetsu',scale:1.07,shoulder:192,hip:106,stock:1.13,
  jaw:1.19,face:1.06,nose:1.13,eyeTilt:-.35,brow:1.28,support:1,
  skin:0xd09268,lip:0xa75f49,hair:0x27252b,light:0x46404a,iris:0x624531,
  shell:0x35548f,yoke:0x212d49,tape:0xb6dfeb,lining:0x242d40,pants:0x29354a,stitch:0x556581,
  shoe:0x4a505d,accent:0xb9dfec
 },{
  id:2,name:'Kei',scale:.984,shoulder:167,hip:95,stock:.955,
  jaw:1.03,face:.963,nose:.9,eyeTilt:1.2,brow:1.04,support:-1,
  skin:0xf4bc92,lip:0xc07461,hair:0x603529,light:0x8c5539,iris:0x675631,
  shell:0xf1b128,yoke:0x303139,tape:0xffe6a1,lining:0xb9741b,pants:0x4d515b,stitch:0x76787b,
  shoe:0xdbd6bc,accent:0xf5bf48
 },{
  id:3,name:'Yuri',scale:.969,shoulder:164,hip:105,stock:1.02,
  jaw:.935,face:1.045,nose:.89,eyeTilt:3.65,brow:.95,support:1,
  skin:0xb76b50,lip:0x924354,hair:0x342239,light:0x663c62,iris:0x7c4636,
  shell:0x87588f,yoke:0x414052,tape:0xe4b1d7,lining:0x4c365a,pants:0x3d3c53,stitch:0x685979,
  shoe:0xc3b3b0,accent:0xffca89
 },{
  id:4,name:'Rei',scale:1.043,shoulder:178,hip:96,stock:.988,
  jaw:1.085,face:1.015,nose:1.055,eyeTilt:1.6,brow:1.06,support:-1,
  skin:0xd89f7d,lip:0x975944,hair:0x24232a,light:0x393847,iris:0x604835,
  shell:0xe1e0d9,yoke:0x20242f,tape:0xf47c3d,lining:0x393d46,pants:0x252833,stitch:0x4f515b,
  shoe:0xede9da,accent:0xe6eaee
 }
];
