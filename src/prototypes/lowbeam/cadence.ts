// A 120 Hz steering model does not require a full HDR frame every 4 ms.
// Observe presentation timestamps, then choose an integer divisor. Alternating
// between two and three refreshes would give a small but visible lurch.
export class Cadence {
  private valid=0;
  private total=0;
  private slow=0;
  private measured=0;
  private draws=1;

  reset(){
    this.valid=this.total=this.slow=this.measured=0;
    this.draws=1;
  }
  sample(ms:number){
    if(ms<=1||ms>32)return;
    if(ms>=10){
      // Missed frames should render promptly. A sustained move onto a
      // 60/90/100 Hz screen also clears any previous high-refresh estimate.
      if(++this.slow>5)this.reset();
      return;
    }
    this.slow=0;
    this.valid++;
    this.total+=ms;
    if(this.valid>=24){
      const period=this.total/this.valid;
      this.total=this.valid=0;
      if(Math.abs(period-this.measured)<.35)return;
      this.measured=period;
      this.draws=Math.max(1,Math.floor(1000/period/58));
    }
  }
  get divisor(){return this.draws;}
  due(sinceDraw:number,native:boolean){
    return native||this.draws===1||sinceDraw>=(this.draws-.45)*this.measured;
  }
}
