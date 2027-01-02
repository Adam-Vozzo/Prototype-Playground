import { press, card, tag, red, cream, navy } from './wrappers.ts';

// Paper stock for the hand-height signs, shop curtains and counter slips.
// No large food photography. The menu bowl is drawn in the same colours
// as the porcelain, half egg and seaweed on the actual tray.
export function printPosters(g:CanvasRenderingContext2D){
  const {plate,fill,dot,text,path}=press(g);
  const plum='#311d27',gold='#ffbf46',indigo='#202339';
  const seal=(x:number,y:number,s:string)=>{
    fill(x,y,33,33,red);fill(x+2,y+2,29,29,cream);fill(x+4,y+4,25,25,red);
    text(s,x+16,y+17,21,cream,24);
  };
  function ramen(x:number,y:number,r:number){
    dot(x,y,r,cream);dot(x,y,.925*r,red);dot(x,y,.871*r,cream);dot(x,y,.806*r,'#9e4c25');
    g.save();g.translate(x,y);g.scale(r/53,r/53);
    for(let i=0;i<10;i++){
      g.strokeStyle='#eab554';g.lineWidth=2;
      g.beginPath();g.arc(-5+Math.cos(i)*7,4+Math.sin(i*7)*8,18+i*.83,i,i+4.8);g.stroke();
    }
    for(let i=-1;i<=1;i++){
      g.save();g.rotate(-.49+i*.27);fill(-7,-46,16,28,'#192d26');g.restore();
    }
    for(let i=0;i<3;i++){
      dot(-21+i*12,12+i*4,12,'#edc49b');dot(-21+i*12,12+i*4,9,'#bd734d');
    }
    dot(25,-2,14,cream);dot(25,-2,8,'#ee8e1a');
    for(let j=0;j<12;j++)dot(-19+16*Math.cos(j*7),-7+Math.sin(j*4)*7,2.7,'#92bf49');
    g.restore();
  }
  plate(card(0),indigo,()=>{
    fill(0,167,214,5,cream);fill(0,177,214,2,cream);
    dot(107,86,66,cream);dot(107,86,59,indigo);
    path('M59 85H155L131 122H83ZM91 126H123V132H91Z',cream);
    for(let i=0;i<3;i++){
      g.save();g.translate(77+22*i,37);
      path('M16 0Q-2 13 13 24Q19 34 9 42Q31 37 21 21Q11 11 16 0',cream);g.restore();
    }
  });
  plate(card(1),red,()=>{
    fill(0,0,214,43,plum);text('黒にんにくラーメン',105,22,22,cream,197);
    ramen(74,112,62);text('名物',173,78,24,gold,66);text('¥780',170,127,31,cream,81);
    text('EMBER',169,160,15,gold,73);
  });
  plate(card(2),'#e5caa1',()=>{
    fill(0,7,214,6,'#166040');fill(0,173,214,6,'#166040');
    dot(49,66,32,'#c14b12');path('M49 40Q52 16 86 23Q79 47 49 40Z','#206346');
    text('潮浜',144,69,45,'#175437',101);text('青果市場',106,127,33,'#92351a',171);
    text('SHIOHAMA     •     06',107,158,13,navy,183);
  });
  for(const [i,[name,sub,price]] of [['温州みかん','MIKAN','220'],['柚 子','YUZU','340'],['メロン','MELON','480']].entries()){
    plate(card(3+i),cream,()=>{
      fill(0,0,214,56,'#15523f');
      text(name,108,31,37,cream,192);
      text(sub,107,77,17,navy,135);
      text(price,96,129,78,red,152,'italic 900');text('円',191,145,27,navy,36);
      fill(8,173,198,4,red);
    });
  }
  plate(card(6),'#eee5c9',()=>{
    fill(0,0,214,34,'#234668');text('乗 船 券   /   FERRY',106,18,18,cream,196);
    text('潮浜 → 東島',106,64,29,navy,198);text('SHIOHAMA     EAST ISLAND',106,94,12,navy,199);
    fill(10,109,194,2,navy);
    text('04 : 30',84,142,39,navy,138);seal(164,125,'貨');
    text('01    02         000734',105,175,12,navy,182);
  });
  const sea='#143b56',aqua='#86d7d4';
  plate(card(7),sea,()=>{
    fill(0,0,214,41,cream);text('始発  /  FIRST FERRY',106,21,20,navy,199);
    text('貨 物 便',107,67,23,aqua,155);text('04:30',105,114,61,cream,190);
    fill(11,149,192,2,aqua);text('FREIGHT   /   BERTH  2',107,171,15,cream,191);
  });
  plate(card(8),navy,()=>{
    text('発着案内',109,22,25,cream,170);
    path('M0 74Q41 55 97 124L51 126L0 156ZM119 85L167 53L214 68V129L187 132Z','#366559');
    g.strokeStyle=aqua;g.lineWidth=4;g.setLineDash([6,5]);g.stroke(new Path2D('M32 99L87 76L144 114L186 91'));
    for(const [x,y] of [[32,99],[186,91]]){dot(x,y,9,gold);dot(x,y,5,navy);}
    text('潮浜',36,69,17,cream,49);text('東島',184,66,17,cream,48);
    fill(0,146,214,42,sea);text('EAST   ISLAND   LINE',107,168,16,cream,181);
  });
  for(const [i,colour] of ['#084b5c','#ad331a','#ce7920'].entries())plate(card(9+i),cream,()=>{
    fill(0,0,214,47,colour);text(['エギ','夜光','浮き'][i]+'    Z I N C',108,26,22,'#fff',190);
    dot(107,8,5,navy);fill(0,50,214,4,colour);fill(0,161,214,27,colour);
    text(['SQUID  /  3.5','GLOW  /  6 g','FLOAT  /  2'][i],106,176,16,cream,190);
    for(let j=0;j<22;j++)fill(168+j*1.58,114,j%2?.7:1.4,39,navy);
    text('0'+(i+1),39,92,25,colour,44);
    for(let j=0;j<5;j++)fill(16,122+j*6,42-j*3,2,colour);
  });
  plate(tag(0),'#ffc46a',()=>{
    g.strokeStyle='#230e0c';g.lineWidth=3.5;g.lineJoin='round';
    for(let j=0;j<4;j++){
      const ch='ラーメン'[j],y=25+46*j;
      if(j===1){fill(70,y-17,8,34,'#230e0c');continue;}
      text(ch,74,y,44,'#230e0c',56,'900');
      g.strokeText(ch,74,y,56);
    }
    for(const x of [22,124])fill(x,5,3,178,red);
  });
  for(const [i,ch] of ['拉','麺'].entries())plate(tag(i+1),indigo,()=>{
    fill(0,167,148,5,cream);fill(0,177,148,2,cream);
    text(ch,74,91,102,cream,127,'900');seal(108,126,'炉');
  });
  plate(tag(3),cream,()=>{
    text('本日',74,24,26,red,124);fill(8,42,132,3,red);
    text('朝採れ',74,84,44,navy,132);text('直送',74,145,39,red,130);
  });
}
