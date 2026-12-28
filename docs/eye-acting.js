// Lumi acting score v2 (08.11.2026). Times are seconds; offsets use one eye width.
// Each act is written as poses on a timeline; the renderer's springs add the follow-through,
// so keys only mark intentions: anticipation -> action -> settle. Lids carry most emotion.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
function track(t,keys){
  if(t<=keys[0][0])return keys[0][1];
  for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const [b,v]=keys[i],[a,u]=keys[i-1];return u+(v-u)*smooth((t-a)/(b-a));}
  return keys.at(-1)[1];
}
export const ACT_DEFAULTS={x:0,y:0,tilt:0,scale:1,gap:1,heightL:1,heightR:1,widthL:1,widthR:1,yL:0,yR:0,rotateL:0,rotateR:0,bendL:0,bendR:0,closeL:1,closeR:1,
  lidTopL:0,lidTopR:0,lidTiltL:0,lidTiltR:0,lidBotL:0,lidBotR:0,lidCurveL:0,lidCurveR:0,roundL:0,roundR:0};
const defaults=ACT_DEFAULTS;
export const ACTS=[
  ['hello','Узнала тебя',2.4],['heard','Услышала',1.25],['think','Ищу мысль',3.4],
  ['really','Ну конечно',3],['warm','Рядом',2.6],['laugh','Смешно',2.1],
  ['wink','Подмигнула',1.3],['startle','Вот это да',1.9],['dance','Маленький танец',4],
  ['peek','А что там?',2.7],['stretch','Потянулась',3.2],['tired','Клюю носом',3.6],
  ['squint','Подозреваю',2.8],['shrug','Пожала плечами',2.1],['sigh','Вздохнула',3],
  ['nod','Да-да',1.5],['shake','Не-а',1.8],['glance','Покосилась',2.4],
  ['giggle','Хихикнула',1.7],['blush','Смутилась',2.6],
].map(([id,label,duration])=>({id,label,duration}));
const byId=new Map(ACTS.map(a=>[a.id,a]));
export function sampleAct(id,t){
  const act=byId.get(id);if(!act)return {...defaults,id:null};
  t=clamp(t,0,act.duration);const p={...defaults,id},D=act.duration;
  const tr=(key,keys)=>{p[key]=track(t,keys);};
  // A held value with soft in/out: hold(key, value, rise start, full at, release at, back at).
  const hold=(key,value,a,b,c=D-.5,d=D)=>tr(key,[[0,defaults[key]],[a,defaults[key]],[b,value],[c,value],[d,defaults[key]]]);
  const both=(key,value,a,b,c,d,lag=0)=>{hold(key+'L',value,a,b,c,d);hold(key+'R',value,a+lag,b+lag,c===undefined?c:c+lag,d===undefined?d:Math.min(D,d+lag));};
  const env=(a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
  if(id==='hello'){
    // Anticipation squash, then a bright lift with a fleeting smile in the lower lids.
    tr('scale',[[0,1],[.16,.95],[.45,1.06],[.85,1],[2.4,1]]);
    tr('y',[[0,0],[.16,.04],[.45,-.07],[.8,.012],[1.1,0],[2.4,0]]);
    both('height',1.12,.25,.45,.9,1.25,.06);both('lidBot',.3,.4,.65,1.6,2.1,.05);both('lidCurve',1,.38,.5,1.7,2.2);
    hold('rotateL',-.07,.35,.55,1.1,1.5);hold('rotateR',.07,.42,.62,1.2,1.6);
  }else if(id==='heard'){
    tr('y',[[0,0],[.15,-.035],[.4,.08],[.62,-.016],[.95,0],[1.25,0]]);
    both('height',1.08,.1,.22,.32,.5,.06);both('lidTop',.12,.4,.5,.62,.85);
  }else if(id==='think'){
    hold('x',-.15,.4,.9,2.6,3.1);hold('y',-.07,.5,1,2.6,3.1);hold('tilt',-.06,.6,1.1,2.5,3);
    both('lidTop',.22,.5,.95,2.5,3);hold('lidTiltR',-.25,.8,1.3,2.4,2.9);hold('heightL',.9,.6,1,2.5,3);hold('rotateR',.07,.7,1.2,2.4,2.9);
    // A small "aha" pop at the end.
    tr('scale',[[0,1],[2.75,1],[2.95,1.04],[3.4,1]]);
  }else if(id==='really'){
    hold('x',.08,.5,.9,2.3,2.8);hold('tilt',-.08,.4,.9,2.3,2.8);hold('heightL',1.08,.3,.7,2.3,2.8);
    hold('lidTopR',.42,.4,.8,2.4,2.9);hold('lidTiltR',.25,.4,.8,2.4,2.9);hold('rotateR',-.08,.5,.9,2.3,2.8);
    // The slow, unimpressed half-blink of the doubting eye.
    tr('closeR',[[0,1],[1.55,1],[1.8,.6],[2.05,.6],[2.35,1],[3,1]]);
  }else if(id==='warm'){
    both('lidBot',.36,.35,.8,1.9,2.4,.1);both('lidCurve',.95,.3,.6,2,2.5,.1);both('height',.94,.35,.8,1.9,2.4);
    hold('tilt',.05,.6,1.1,1.8,2.4);hold('y',.03,.5,1,1.8,2.4);
  }else if(id==='laugh'){
    both('lidBot',.5,.15,.35,1.5,1.9,.04);both('lidCurve',1,.1,.3,1.6,2);both('bend',.06,.2,.4,1.4,1.9);
    // Hops: squash at the bottom of every bounce, stretch at the top.
    const e=env(.2,.45,1.4,1.95),ph=Math.abs(Math.sin(t*Math.PI*2.8));
    p.y=-.07*ph*e;p.scale=1+(.035*ph-.02*(1-ph))*e;p.tilt=.035*Math.sin(t*9)*e;
  }else if(id==='wink'){
    // A happy wink: upper lid falls, lower lid rises into a smiling arc.
    tr('lidTopR',[[0,0],[.18,0],[.32,.96],[.62,.96],[.95,0],[1.3,0]]);hold('lidBotR',.32,.18,.32,.62,.95);hold('lidCurveR',1,.15,.3,.7,1);
    hold('lidBotL',.18,.2,.38,.7,1.05);hold('lidCurveL',.9,.2,.35,.7,1.05);hold('tilt',-.05,.25,.45,.7,1.1);hold('rotateL',-.06,.25,.45,.7,1.05);
  }else if(id==='startle'){
    tr('scale',[[0,1],[.1,.94],[.3,1.08],[.6,1.01],[1.1,1],[1.9,1]]);
    both('height',1.2,.2,.32,.8,1.4,.03);both('round',.45,.2,.32,.9,1.5);hold('gap',1.08,.2,.35,.8,1.4);hold('y',-.08,.22,.35,.6,1);
  }else if(id==='dance'){
    const e=env(0,.4,3.1,4),a=t*5.4;
    p.x=Math.sin(a)*.12*e;p.y=-Math.abs(Math.sin(a))*.07*e;p.tilt=Math.sin(a)*.17*e;
    p.yL=Math.sin(a+.6)*.075*e;p.yR=-p.yL;p.rotateL=-Math.sin(a)*.12*e;p.rotateR=-p.rotateL;
    p.lidBotL=p.lidBotR=.32*e;p.lidCurveL=p.lidCurveR=e>.05?1:0;p.gap=1+.06*e;
  }else if(id==='peek'){
    hold('x',.18,.6,1,1.8,2.3);hold('tilt',.055,.8,1.1,1.8,2.3);hold('gap',1.06,.7,1.1,1.8,2.3);
    hold('lidTopL',.25,.7,1.1,1.8,2.3);hold('heightR',1.1,.8,1.1,1.8,2.3);hold('roundR',.25,.8,1.1,1.8,2.3);
  }else if(id==='stretch'){
    tr('heightL',[[0,1],[.4,.72],[1.15,1.2],[1.7,1.2],[2.3,.95],[2.7,1],[3.2,1]]);
    tr('heightR',[[0,1],[.5,.72],[1.3,1.2],[1.85,1.2],[2.45,.95],[2.85,1],[3.2,1]]);
    // Eyes close with pleasure at the top of the stretch.
    both('lidTop',.5,1.05,1.3,1.75,2.15,.1);both('lidBot',.22,1.05,1.3,1.75,2.15,.1);both('lidCurve',1,1,1.2,1.8,2.2);
    hold('y',-.09,1.1,1.4,1.75,2.3);hold('gap',1.1,1.1,1.4,1.7,2.2);
  }else if(id==='tired'){
    tr('lidTopL',[[0,0],[.4,.15],[1.4,.62],[1.9,.66],[2.05,0],[3.6,0]]);tr('lidTopR',[[0,0],[.5,.2],[1.5,.68],[1.9,.7],[2.05,0],[3.6,0]]);
    hold('tilt',.08,.9,1.6,1.9,2.2);tr('y',[[0,0],[1.5,.07],[1.9,.075],[2.05,-.05],[2.35,.012],[2.7,0],[3.6,0]]);
    tr('scale',[[0,1],[1.9,1],[2.05,1.05],[2.5,1],[3.6,1]]);
  }else if(id==='squint'){
    both('lidTop',.3,.2,.6,2.1,2.6);both('lidTilt',.32,.2,.6,2.1,2.6);both('lidBot',.2,.25,.65,2.1,2.6);both('round',-.15,.3,.6,2.1,2.6);
    tr('x',[[0,0],[.5,-.1],[1.5,.1],[2.2,.03],[2.8,0]]);
  }else if(id==='shrug'){
    tr('y',[[0,0],[.3,-.065],[1.2,-.065],[1.6,.01],[2.1,0]]);
    both('lidTop',.14,.25,.45,1.2,1.6);both('lidTilt',-.32,.25,.45,1.2,1.6);
    hold('rotateL',.09,.3,.5,1.2,1.6);hold('rotateR',-.09,.3,.5,1.2,1.6);hold('gap',1.05,.3,.5,1.2,1.6);
  }else if(id==='sigh'){
    // Inhale rises and widens, exhale sinks and lowers the lids.
    tr('y',[[0,0],[.7,-.045],[1.05,-.045],[1.8,.06],[2.4,.06],[3,0]]);
    tr('scale',[[0,1],[.7,1.035],[1.05,1.035],[1.8,.965],[2.4,.97],[3,1]]);
    both('lidTop',.38,1.05,1.7,2.3,2.9,.05);both('lidTilt',-.18,1.05,1.7,2.3,2.9);
  }else if(id==='nod'){
    tr('y',[[0,0],[.18,.07],[.38,-.02],[.6,.065],[.82,-.01],[1.05,0],[1.5,0]]);
    both('lidBot',.22,.1,.3,.95,1.3);both('lidCurve',1,.1,.25,1,1.35);
  }else if(id==='shake'){
    const e=env(0,.15,1.1,1.6);p.x=Math.sin(t*16)*.085*e*(1-t/1.8);p.tilt=-p.x*.4;
    both('lidTop',.2,.1,.3,1.2,1.6);both('lidTilt',.12,.1,.3,1.2,1.6);
  }else if(id==='glance'){
    // Side-eye: lids drop, the look slides away, holds, and returns before the face turns.
    hold('x',.17,.25,.45,1.6,1.9);both('lidTop',.3,.15,.4,1.6,2);both('lidTilt',.1,.15,.4,1.6,2);hold('tilt',.03,.4,.7,1.5,1.9);
  }else if(id==='giggle'){
    both('lidBot',.48,.08,.22,1.15,1.5,.03);both('lidCurve',1,.05,.18,1.2,1.55);
    const e=env(.12,.3,1,1.4);p.x=Math.sin(t*28)*.018*e;p.y=Math.abs(Math.sin(t*24))*-.02*e;p.scale=1-.03*e;
  }else if(id==='blush'){
    hold('x',-.13,.3,.7,1.8,2.4);hold('y',.06,.3,.7,1.8,2.4);hold('scale',.93,.3,.7,1.8,2.4);hold('tilt',.06,.4,.8,1.8,2.4);
    both('lidBot',.36,.4,.8,1.8,2.3,.05);both('lidCurve',1,.35,.6,1.9,2.4);both('lidTop',.1,.4,.8,1.8,2.3);
  }
  return p;
}

// Which act answers which mood when Lumi starts speaking.
const SPEAK={gentle:'warm',joy:'laugh',curious:'peek',skeptical:'really',surprised:'startle',sad:'sigh',
  annoyed:'squint',shy:'blush',focused:'heard',sleepy:'tired',playful:'wink',confused:'shrug',proud:'nod'};

export class EyeActingDirector{
  constructor({reducedMotion=false,random=Math.random}={}){this.reducedMotion=reducedMotion;this.random=random;this.active=null;this.stage=null;this.next=0;this.lastNow=null;this.wasFace=false;this.greetAt=-Infinity;}
  cancel(){this.active=null;this.stage=null;this.lastNow=null;this.wasFace=false;}
  trigger(id,now,priority=2){
    if(this.reducedMotion||!byId.has(id))return false;
    if(this.active&&this.active.priority>priority)return false;
    this.active={id,start:now,priority};this.next=now+7000+this.random()*9000;return true;
  }
  update(now,{stage='idle',face=false,mood='attentive',sarcasm=false,enabled=true,energy=80,blocked=false}={}){
    if(this.lastNow!==null&&now-this.lastNow>1000)this.cancel();this.lastNow=now;
    if(blocked||stage==='sleep'||this.reducedMotion){this.active=null;this.stage=stage;this.wasFace=!!face;return null;}
    if(this.active&&now-this.active.start>=byId.get(this.active.id).duration*1000)this.active=null;
    if(stage!==this.stage){
      // Human speech preempts a gag. No queue of stale reactions.
      if(stage!=='idle'||this.active?.id==='think')this.active=null;
      if(stage==='hearing')this.trigger('heard',now,4);
      else if(stage==='thinking')this.trigger('think',now,3);
      else if(stage==='speaking')this.trigger(sarcasm&&['joy','curious','playful'].includes(mood)?'really':SPEAK[mood]||'hello',now,3);
      this.stage=stage;this.next=Math.max(this.next,now+6500);
    }
    if(face&&!this.wasFace&&now-this.greetAt>12000&&['idle','listening'].includes(stage)){this.trigger('hello',now,2);this.greetAt=now;}
    this.wasFace=!!face;
    if(!this.next)this.next=now+9000;
    // Idle time belongs to IdleLife; here only conversation stages get spontaneous beats.
    if(enabled&&!this.active&&now>=this.next){
      const choices=stage==='thinking'?['think']:stage==='speaking'?['nod','heard']:stage==='listening'?(face?['nod','heard']:['glance','heard']):[];
      if(choices.length)this.trigger(choices[Math.floor(this.random()*choices.length)],now,1);
    }
    return this.active?sampleAct(this.active.id,(now-this.active.start)/1000):null;
  }
}
