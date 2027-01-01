// The same ink masks are used for the ghost electrodes and active
// segments. Values in tenths keep even a small top-up visible at the pump.
const ink='#17332d';
const masks=[63,6,91,79,102,109,125,7,127,111];
function digit(p:CanvasRenderingContext2D,x:number,y:number,n:string){
  const mask=masks[Number(n)]??0;
  p.save();
  p.translate(x+7,y);
  p.transform(1,0,-.065,1,0,0);
  for(const [i,[left,top,angle]] of [
    [0,0,0],[59,0,1],[59,60,1],[0,120,0],
    [0,60,1],[0,0,1],[0,60,0],
  ].entries()){
    p.save();
    p.translate(left,top);p.rotate(Math.PI/2*angle);
    p.fillStyle=mask&(1<<i)?ink:'#52675220';
    p.beginPath();
    p.moveTo(3,0);p.lineTo(11,-7.8);p.lineTo(49,-7.8);
    p.lineTo(57,0);p.lineTo(49,7.8);p.lineTo(11,7.8);
    p.closePath();p.fill();p.restore();
  }
  p.restore();
}

export function startMeter(canvas:HTMLCanvasElement){
  const p=canvas.getContext('2d')!;
  const glass=p.createLinearGradient(0,0,868,450);
  glass.addColorStop(0,'#b4bd92');glass.addColorStop(.23,'#dce9b2');
  glass.addColorStop(.66,'#d7dfb0');glass.addColorStop(1,'#b6cf9b');
  function label(x:number,y:number,size:number,t:string,width=275){
    p.fillStyle=ink;
    p.font='700 '+size+'px Consolas,"Courier New",monospace';
    p.fillText(t,x,y,width);
  }
  let last='';
  return (fuel:number,condition:number,status:string)=>{
    const tank=(Math.floor(100*fuel+.000001)/100).toFixed(2).padStart(5,' ');
    const body=(condition>=1?'100':String(Math.min(99,Math.round(condition*100)))).padStart(3,' ');
    const code=tank+body+status;
    if(last===code)return;
    last=code;
    p.fillStyle=glass;p.fillRect(0,0,880,500);
    p.fillStyle='#20342766';p.fillRect(28,199,824,4);p.fillRect(28,387,824,4);
    label(31,127,68,'TANK');label(768,149,95,'L');
    label(31,318,62,'BODY');label(766,332,88,'%');
    label(31,465,56,status,632);label(706,465,57,'¥ 0');
    for(const [i,n] of [...tank].entries()){
      if(n==='.')continue;
      digit(p,351+93*i-(i>2?67:0),49,n);
    }
    p.fillStyle=ink;p.fillRect(532,158,19,18);
    for(const [i,n] of [...body].entries())digit(p,464+93*i,234,n);
  };
}
