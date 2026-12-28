// IdleLife (08.11.2026): what Lumi does when nobody talks to her and no vignette is playing.
// Small, varied, unhurried behaviours every few seconds: looking around, reading the floor,
// day-dreaming upward, a slow cat-blink, a hum. Boredom grows with silence: lids get heavier,
// sighs and dozing become likelier; any interaction wakes her up fresh.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
// in/out envelope for a behaviour lasting d seconds with soft edges of e seconds.
const env=(t,d,e=.35)=>smooth(t/e)*(1-smooth((t-(d-e))/e));

export const LIFE=[
  // id, label, weight when fresh, weight when bored, [min,max] duration
  ['rest','Просто смотрит',3,2,[1.6,4.2]],
  ['glance','Оглядывается',3,1.6,[2.2,4]],
  ['scan','Осматривает комнату',1.4,.6,[2.6,3.4]],
  ['down','Смотрит вниз',1.4,1.4,[2.4,4.5]],
  ['up','Задумалась',1.2,1.5,[2.4,4]],
  ['slowblink','Медленно моргнула',1,1,[1.8,2.2]],
  ['squintat','Присматривается',.9,.5,[2.2,3]],
  ['tilt','Склонила голову',1,.6,[1.8,2.6]],
  ['hum','Мурлычет',.8,.7,[2.2,3]],
  ['remember','Вспомнила что-то хорошее',.8,.6,[3.2,4.2]],
  ['listen','Прислушивается к тишине',.9,.8,[3,4]],
  ['drowsy','Задремала',0,2,[3.4,4.2]],
  ['act','',.5,1,[0,0]],
].map(([id,label,fresh,bored,dur])=>({id,label,fresh,bored,dur}));
// With 'little scenes' switched off she stays alive but calm: looks only, no performances.
const QUIET=new Set(['rest','glance','scan','down','up','slowblink']);
const ACTS_FRESH=['glance','shrug','squint','peek','wink','dance'],ACTS_BORED=['sigh','stretch','tired','sigh','glance'];

export function sampleLife(id,t,d,v={}){
  // v: per-instance randomness (target points, directions) fixed at start.
  const e=env(t,d),o={id,weight:1,gx:0,gy:0};
  if(id==='rest'){o.gx=v.x*.25*e;o.gy=v.y*.2*e;}
  else if(id==='glance'){
    const second=v.chain?smooth((t-d*.48)/.45):0;o.gx=(v.x+(v.x2-v.x)*second)*e;o.gy=(v.y+(v.y2-v.y)*second)*e;
    o.tilt=.02*Math.sign(v.x)*e;
  }else if(id==='scan'){
    const u=smooth((t-d*.2)/(d*.6));
    o.gx=(-20+40*u)*v.dir*e;o.gy=(-4+4*u)*e;
  }else if(id==='down'){
    o.gx=v.x*.35*e;o.gy=15*e;o.lidTopL=o.lidTopR=.24*e;o.y=.02*e;
  }else if(id==='up'){
    o.gx=18*v.dir*e;o.gy=-15*e;o.lidTiltL=o.lidTiltR=-.14*e;o.tilt=.03*v.dir*e;o.lidTopL=o.lidTopR=.08*e;
  }else if(id==='slowblink'){
    // The cat "I trust you" blink: slow close, a held beat, slow open, a hint of smile.
    const c=smooth(t/.7)*(1-smooth((t-1.1)/.8));o.lidTopL=o.lidTopR=.94*c;o.lidBotL=o.lidBotR=.16*c;o.lidCurveL=o.lidCurveR=c>.05?1:0;
  }else if(id==='squintat'){
    o.gx=v.x*e;o.gy=v.y*.6*e;o.lidTopL=o.lidTopR=.22*e;o.lidTiltL=o.lidTiltR=.24*e;o.lidBotL=o.lidBotR=.12*e;o.scale=1+.03*e;
  }else if(id==='tilt'){
    o.tilt=.085*v.dir*e;o['height'+(v.dir>0?'R':'L')]=1+.1*e;o.gx=6*v.dir*e;
  }else if(id==='hum'){
    const b=Math.sin(t*Math.PI*2*1.6)*e;o.yL=.03*b;o.yR=-.03*b;o.lidBotL=o.lidBotR=.22*e;o.lidCurveL=o.lidCurveR=e>.05?1:0;o.tilt=.02*b;
  }else if(id==='remember'){
    const search=env(t,Math.min(d,2.1),.6),smile=env(t-1.6,d-1.6,.6);
    o.gx=-13*v.dir*search;o.gy=-11*search-3*smile;
    o.lidBotL=o.lidBotR=.31*smile;o.lidCurveL=o.lidCurveR=smile;
    o.heightL=o.heightR=1+.07*smile;o.tilt=.03*v.dir*(search+smile);
  }else if(id==='listen'){
    const attention=env(t,d,.7);o.gx=10*v.dir*attention;o.gy=-3*attention;
    o.tilt=.065*v.dir*attention;o.heightL=1+.04*attention;o.heightR=1+.04*attention;
    o['lidTop'+(v.dir>0?'L':'R')]=.16*attention;
  }else if(id==='drowsy'){
    // Lids sink, the head nods... and a little jolt awake.
    const sink=smooth(t/(d-.9)),wake=smooth((t-(d-.9))/.18);
    const lid=.62*sink*(1-wake);o.lidTopL=lid;o.lidTopR=lid*1.06;o.y=.06*sink*(1-wake);o.tilt=.05*sink*(1-wake);
    o.scale=1+.045*wake*(1-smooth((t-(d-.6))/.6));o.gy=6*sink*(1-wake);
  }
  return o;
}

export class IdleLife{
  constructor({random=Math.random,reducedMotion=false}={}){this.random=random;this.reducedMotion=reducedMotion;this.current=null;this.since=null;this.offAt=null;this.last=null;}
  reset(now){this.current=null;this.since=now;}
  boredom(now){return clamp(((now-(this.since??now))/1000-45)/240);}
  pick(now,energy,quiet=false){
    const b=Math.max(this.boredom(now),clamp((40-energy)/40));
    const pool=LIFE.filter(x=>x.id!==this.last&&(!quiet||QUIET.has(x.id)));
    const weights=pool.map(x=>x.fresh*(1-b)+x.bored*b);
    let r=this.random()*weights.reduce((a,c)=>a+c,0),i=0;for(;i<pool.length-1&&r>weights[i];i++)r-=weights[i];
    const kind=pool[i],R=()=>this.random()*2-1,dir=this.random()<.5?-1:1;
    const d=kind.dur[0]+this.random()*(kind.dur[1]-kind.dur[0]);
    const v={x:R()*22,y:R()*11,x2:R()*22,y2:R()*11,chain:this.random()<.4,dir};
    this.last=kind.id;
    if(kind.id==='act'){const list=b>.4?ACTS_BORED:ACTS_FRESH;return {id:'act',act:list[Math.floor(this.random()*list.length)],start:now,d:.1,v};}
    return {id:kind.id,start:now,d,v};
  }
  update(now,{allowed=true,energy=80,quiet=false}={}){
    if(this.reducedMotion)return null;
    if(!allowed){if(this.offAt===null)this.offAt=now;if(now-this.offAt>3000)this.since=null;this.current=null;return null;}
    this.offAt=null;if(this.since===null)this.since=now;
    if(this.current&&now-this.current.start>=this.current.d*1000)this.current=null;
    let request=null;
    if(!this.current){this.current=this.pick(now,energy,quiet);if(this.current.id==='act'){request=this.current.act;this.current={id:'rest',start:now,d:4,v:this.current.v};}}
    const c=this.current,o=sampleLife(c.id,(now-c.start)/1000,c.d,c.v);
    // Boredom weighs the lids down a little all the time.
    const heavy=.14*this.boredom(now);o.lidTopL=(o.lidTopL||0)+heavy;o.lidTopR=(o.lidTopR||0)+heavy;
    if(request)o.act=request;
    o.boredom=this.boredom(now);
    return o;
  }
}
