/** A little game played outside the inn. One tap per arrival.
 * Count on contact, so a buffered press never sends a plum back
 * from the middle of its inbound flight. A miss repeats one throw. */
export type RallyStep = 'rest'|'serve'|'back'|'miss'|'cheer';
export class PlumRally {
  step:RallyStep='rest';
  t=0;
  count=0;
  side=0;
  buffered=false;
  tries=0;
  get approach(){return [1.17,.97,.831][Math.min(2,this.count)]}
  get ready(){return this.step==='serve' && !this.buffered && this.t>=this.approach-.244}
  get active(){return this.step!=='rest'}

  start(side:number){
    if(this.active)return;
    this.t=-.59;
    this.side=side;
    this.buffered=false;
    this.step='serve';
    this.count=this.tries=0;
  }

  returnPlum():void{
    if(this.ready)this.buffered=true;
  }
  leave(){
    this.step='rest';
    this.count=this.tries=this.t=0;
    this.buffered=false;
  }
  advance(dt:number):RallyStep|null{
    if(!this.active||dt<=0)return null;
    this.t+=dt;
    if(this.step==='serve'){
      if(this.t<this.approach)return null;
      if(!this.buffered&&this.t<this.approach+.397)return null;
      this.tries++;
      if(this.buffered){
        this.count++;
        this.step='back';
      }else this.step='miss';
      this.buffered=false;
    }else if(this.step==='back'||this.step==='miss') {
      if(this.t<1.22)return null;
      this.side=1-this.side;
      this.step=this.count===3?'cheer':'serve';
    }else {
      if(this.t<2.12)return null;
      this.leave();
    }
    this.t=0;
    return this.step;
  }
}
