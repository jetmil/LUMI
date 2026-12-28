import {drawScene} from './idle-scenes.js';
// Lumi eyes v2 (08.11.2026): two luminous pods with real lids and a living gaze.
// Every shape is one continuous 96-point contour, so any expression morphs into any other
// without breaks. Parameters move on damped springs (slight overshoot = soft, alive matter);
// the gaze stays continuous while tracking the pointer, faces or animated props.

// One eye: h/w scale, round 0 square .. 1 oval, bend (smile arch of the whole pod),
// lidTop 0..1 coverage from above, lidTilt + = inner corner down (cross), - = inner up (sad),
// lidBot 0..1 rise from below, lidCurve 0 flat .. 1 arched (happy ^), rot radians, y offset (eye widths).
const EYE={h:1,w:1,round:.37,bend:0,lidTop:0,lidTilt:0,lidBot:0,lidCurve:0,rot:0,y:0};
// The pair: x/y offset (eye widths), tilt, scale, gap, gaze bias in px.
const PAIR={x:0,y:0,tilt:0,scale:1,gap:1,gx:0,gy:0};
const mk=(pair={},both={},L={},R={})=>({pair:{...PAIR,...pair},L:{...EYE,...both,...L},R:{...EYE,...both,...R}});

export const POSES={
  attentive:mk(),
  listening:mk({scale:1.02},{h:1.07,round:.45}),
  curious:mk({tilt:-.06},{round:.45},{h:1.1,w:1.04},{h:.9,lidTop:.12}),
  thoughtful:mk({gx:-13,gy:-10,tilt:-.035},{h:.92,lidTop:.18,lidTilt:-.1},{},{lidTop:.3,rot:.05}),
  gentle:mk({},{h:.92,round:.5,lidBot:.3,lidCurve:.85,bend:.04}),
  joy:mk({y:-.02,gap:1.02},{h:1,w:1.08,round:.55,lidBot:.46,lidCurve:.9,bend:.05}),
  sleep:mk({y:.05},{w:1.06,lidTop:.5,lidBot:.5,bend:-.07}),
  skeptical:mk({tilt:-.07,gx:6},{},{h:1.06,lidTop:.06,rot:-.04},{lidTop:.42,lidTilt:.18,rot:.06}),
  surprised:mk({scale:1.05,gap:1.07,y:-.03},{h:1.2,w:1.03,round:.82}),
  sad:mk({y:.05,gy:6},{h:.94,round:.6,lidTop:.24,lidTilt:-.42,rot:0},{rot:-.07},{rot:.07}),
  annoyed:mk({},{h:.92,round:.22,lidTop:.24,lidTilt:.5}),
  shy:mk({gx:-15,gy:9,scale:.95,gap:.96},{h:.86,round:.55,lidBot:.34,lidCurve:.9,lidTop:.08}),
  focused:mk({gap:.97},{h:.82,w:.96,round:.2,lidTop:.2,lidBot:.16,lidTilt:.12}),
  sleepy:mk({y:.03},{lidTop:.52,lidTilt:-.12,lidBot:.05,w:1.03}),
  playful:mk({tilt:.06},{},{lidBot:.5,lidCurve:1,h:.96},{h:1.08,lidTop:.1,lidTilt:.22,round:.45}),
  confused:mk({tilt:.05},{},{h:1.1,round:.6,rot:.06},{h:.78,lidTop:.22,lidTilt:-.3,rot:-.1}),
  proud:mk({gy:-6,y:-.02},{h:.9,lidTop:.3,lidBot:.12,lidCurve:.6}),
};
export const MOODS=Object.keys(POSES);
const ALIASES={mischievous:'playful',worried:'sad',angry:'annoyed',tired:'sleepy',love:'gentle',warm:'gentle',happy:'joy'};

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth01=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
const lerp=(a,b,t)=>a+(b-a)*t;

class Spring{
  constructor(x){this.x=x;this.v=0;}
  step(target,dt,omega,zeta){
    // Semi-implicit integration in 1/240 s substeps: stable for stiff lids at any frame rate.
    const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;
    for(let i=0;i<n;i++){this.v+=(omega*omega*(target-this.x)-2*zeta*omega*this.v)*h;this.x+=this.v*h;}
    return this.x;
  }
  set(x){this.x=x;this.v=0;}
}
// Spring character per parameter group: lids are quick and nearly critical, shape is soft and
// overshoots a little (the "jelly" of a living eye), the pair moves like a light head.
const TUNE={lid:[19,.9],shape:[17,.58],pair:[13,.7]};
const LIDS=new Set(['lidTop','lidTilt','lidBot','lidCurve']);

// A superellipse whose exponent morphs square<->oval, then lids clip it into one continuous path.
const N=96;
function contour(width,height,{round,bend,lidTop,lidTilt,lidBot,lidCurve},side,minGap){
  const e=.3+.6*clamp(round,0,1),hw=width/2,hh=height/2,pts=[];
  // Lid edges are skin, not scissors: a smooth max/min blends the lid line into the pod,
  // which rounds the corners with a radius that grows as the lid comes into play.
  const kTop=height*.11*clamp((lidTop+Math.abs(lidTilt)*.6)*7,0,1),kBot=height*.15*clamp(lidBot*7,0,1);
  const smax=(a,b,k)=>k?(a+b+Math.sqrt((a-b)**2+k*k))/2:Math.max(a,b);
  const smin=(a,b,k)=>k?(a+b-Math.sqrt((a-b)**2+k*k))/2:Math.min(a,b);
  for(let i=0;i<N;i++){
    const a=i/N*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    const x=Math.sign(c)*Math.pow(Math.abs(c),e)*hw;
    const arch=bend*height*(4*(x/width)**2-.48);
    let y=Math.sign(s)*Math.pow(Math.abs(s),e)*hh+arch;
    const u=clamp(x/hw,-1,1);
    // Inner corner of each eye faces the middle: for the left eye (side -1) inner is +x.
    // Lids follow the pod's arch, so closed eyes become soft curves, not rulers.
    const top=-hh+arch+clamp(lidTop,0,1)*height+lidTilt*hh*.55*(-side*u);
    const bot=hh+arch-clamp(lidBot,0,1)*height*(1-clamp(lidCurve,0,1)*.74*u*u);
    const gap=bot-top,mid=(top+bot)/2;
    y=smin(smax(y,top,kTop),bot,kBot);
    // Nearly shut stretches fold continuously into the closed line: no stray blobs at the corners.
    const thick=minGap+Math.max(0,gap-minGap)*smooth01((gap-minGap)/(1.3*minGap));
    // Fully shut: upper and lower halves sit either side of the lid line, tapering to the corners.
    if(gap<=minGap)y=mid+(s<0?-1:1)*thick/2*Math.sqrt(Math.max(0,1-u*u*.92));
    else y=clamp(y,mid-thick/2,mid+thick/2);
    pts.push([x,y]);
  }
  return pts;
}
function trace(ctx,pts){
  ctx.beginPath();
  const first=pts[0],last=pts.at(-1);ctx.moveTo((first[0]+last[0])/2,(first[1]+last[1])/2);
  for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];ctx.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);}
  ctx.closePath();
}

// A single critically damped gaze follows all target changes. Moving targets used to restart
// the saccade on every 1.6px increment, leaving alternate animation frames motionless.
class Gaze{
  constructor(){this.horizontal=new Spring(0);this.vertical=new Spring(0);}
  update(dt,tx,ty,instant){
    const px=this.horizontal.x,py=this.vertical.x;
    if(instant){this.horizontal.set(tx);this.vertical.set(ty);}
    else{this.horizontal.step(tx,dt,20,1);this.vertical.step(ty,dt,20,1);}
    const x=this.horizontal.x,y=this.vertical.x,vx=(x-px)/dt,vy=(y-py)/dt;
    return {x,y,vx,vy,speed:Math.hypot(vx,vy)};
  }
}

export function poseFor(mood){return POSES[mood]||POSES[ALIASES[mood]]||POSES.attentive;}

export class TerminalEyes {
  constructor({reducedMotion=false,random=Math.random}={}) {
    this.reducedMotion=reducedMotion;this.random=random;
    this.eye={L:{},R:{}};for(const s of ['L','R'])for(const k in EYE)this.eye[s][k]=new Spring(EYE[k]);
    this.pair={};for(const k of ['x','y','tilt','scale','gap'])this.pair[k]=new Spring(PAIR[k]);
    this.gaze=new Gaze();this.last=null;this.animationTime=null;this.nextBlink=null;this.blinkStart=null;this.doubleBlink=false;this.blinkDur=285;
  }

  // Compose the target: mood pose, then scene, then acting/idle-life overlays (additive).
  target(mood,scene,acting,life,mirror){
    const base=poseFor(mood),t={pair:{...base.pair},L:{...base.L},R:{...base.R}};
    const apply=(o,weight=1)=>{
      if(!o)return;
      for(const [side,s] of [['L',-1],['R',1]]){
        const e=t[side],get=k=>o[k+side]??o[k];
        const mul=(k,src)=>{const v=get(src);if(v!==undefined)e[k]*=1+(v-1)*weight;};
        const add=(k,src,neutral=0)=>{const v=get(src);if(v!==undefined)e[k]+=(v-neutral)*weight;};
        mul('h','height');mul('w','width');add('y','y_eye');add('rot','rotate');add('bend','bend');
        add('lidTop','lidTop');add('lidTilt','lidTilt');add('lidBot','lidBot');add('round','round');
        const curve=get('lidCurve');if(curve!==undefined)e.lidCurve=lerp(e.lidCurve,Math.max(e.lidCurve,curve),weight);
        // Legacy "close" (1 open .. 0 shut) and asym map onto the lids and height.
        const close=get('close');if(close!==undefined)e.lidTop=lerp(e.lidTop,1-(1-e.lidTop)*clamp(close,0,1),weight);
        if(o.asym)e.h*=1+s*o.asym*weight;
      }
      if(o.tilt!==undefined)t.pair.tilt+=o.tilt*weight;
      if(o.gap!==undefined)t.pair.gap+=(o.gap-1)*weight;
      if(o.scale!==undefined)t.pair.scale*=1+(o.scale-1)*weight;
    };
    if(scene){
      // Scene x/y are a gaze target in px; everything else shapes the eyes.
      const {x,y,...shape}=scene;apply({...shape,yL:undefined,yR:undefined},1);
      for(const side of ['L','R'])if(scene['y'+side]!==undefined)t[side].y+=scene['y'+side];
    }
    if(acting){
      apply({...acting,x:undefined,y:undefined,yL:undefined,yR:undefined},1);
      t.pair.x+=acting.x||0;t.pair.y+=acting.y||0;t.L.y+=acting.yL||0;t.R.y+=acting.yR||0;
      t.L.lidCurve=Math.max(t.L.lidCurve,acting.lidCurveL??acting.lidCurve??0);t.R.lidCurve=Math.max(t.R.lidCurve,acting.lidCurveR??acting.lidCurve??0);
    }
    if(life){
      apply({...life,x:undefined,y:undefined,yL:undefined,yR:undefined},life.weight??1);
      t.pair.x+=life.x||0;t.pair.y+=life.y||0;t.L.y+=life.yL||0;t.R.y+=life.yR||0;
    }
    if(mirror&&mood!=='sleep'){
      // The person's face leads: smile lifts the lower lids, squint closes both, wide opens.
      for(const side of ['L','R']){const e=t[side];
        e.lidBot=Math.max(e.lidBot,(mirror.smile||0)*.5);e.lidCurve=Math.max(e.lidCurve,(mirror.smile||0)>.2?.95:0);
        const blink=clamp(((side==='L'?mirror.screenBlinkLeft:mirror.screenBlinkRight)||0)*1.3,0,1);
        e.lidTop=Math.max(e.lidTop+(mirror.eyeSquint||0)*.22,blink*.88);
        e.lidBot=Math.max(e.lidBot+(mirror.eyeSquint||0)*.12,blink*.12);
        e.h*=1+(mirror.eyeWide||0)*.22+(mirror.browUp||0)*.07;}
    }
    return t;
  }

  draw(ctx,width,height,{now,mood='attentive',color='#c1ff9c',gazeX=0,gazeY=0,amplitude=0,scene=null,acting=null,life=null,snap=false,mirror=null}={}) {
    const dt=this.last===null?1/60:clamp((now-this.last)/1000,.001,.05);this.last=now;
    // Native window dragging and hidden tabs can suspend rendering. Resume the animation
    // clock by one bounded step so a blink or breath does not jump to its end.
    this.animationTime=this.animationTime===null?now:this.animationTime+dt*1000;
    now=this.animationTime;
    if(this.reducedMotion){scene=null;acting=null;life=null;}
    const T=this.target(mood,scene,acting,life,mirror),instant=this.reducedMotion||snap;
    for(const side of ['L','R'])for(const k in EYE){
      const [omega,zeta]=LIDS.has(k)?TUNE.lid:TUNE.shape;
      const sp=this.eye[side][k];instant?sp.set(T[side][k]):sp.step(T[side][k],dt,omega,zeta);
    }
    for(const k in this.pair){const sp=this.pair[k];instant?sp.set(T.pair[k]):sp.step(T.pair[k],dt,...TUNE.pair);}
    // All gaze sources share the same continuous pursuit.
    const thoughtful=['thoughtful','proud','shy','sad'].includes(mood)&&!mirror&&!scene;
    const tx=clamp((scene?scene.x:thoughtful?T.pair.gx:gazeX+T.pair.gx)+(life?.gx||0),-27,27);
    const ty=clamp((scene?scene.y:thoughtful?T.pair.gy:gazeY+T.pair.gy)+(life?.gy||0),-18,18);
    const g=this.reducedMotion?{x:0,y:0,speed:0,vx:0,vy:0}:this.gaze.update(dt,tx,ty,instant);
    // Natural blinks are independent of target motion.
    let blink=0;
    if(this.nextBlink===null)this.nextBlink=now+2400+this.random()*1900;
    if(mirror){this.blinkStart=null;this.nextBlink=now+1800;}
    if(!mirror&&!this.reducedMotion&&mood!=='sleep'){
      if(this.blinkStart===null&&now>=this.nextBlink){this.blinkStart=now;this.blinkDur=mood==='sleepy'?520:285;}
      if(this.blinkStart!==null){
        const t=(now-this.blinkStart)/this.blinkDur*285;
        if(t<70)blink=Math.sin(t/70*Math.PI/2);
        else if(t<110)blink=1;
        else if(t<285)blink=1-(1-Math.pow(1-(t-110)/175,3));
        else{this.blinkStart=null;const again=!this.doubleBlink&&this.random()<.2;this.doubleBlink=again;this.nextBlink=now+(again?150:2800+this.random()*4200);}
      }
    }
    const w=Math.min(width*.257,height*.355,145),h=w/.71;
    const breath=this.reducedMotion||scene?0:Math.sin(now/1900)*1.1;
    const pulse=this.reducedMotion?0:clamp(amplitude,0,1)*.045;
    const P=Object.fromEntries(Object.entries(this.pair).map(([k,s])=>[k,s.x]));
    // A small deformation follows the gaze velocity.
    const stretch=this.reducedMotion?0:clamp(g.speed/4400,0,.035),angle=Math.atan2(g.vy,g.vx);
    const headTilt=this.reducedMotion?0:clamp(-g.vx/15000,-.018,.018);
    const geometry={w,cx:width/2+g.x+P.x*w,cy:height*.47+g.y+breath+P.y*w,tilt:P.tilt+headTilt,scale:P.scale,eyes:[]};
    drawScene(ctx,geometry,scene,{color,layer:'back'});
    ctx.save();ctx.translate(geometry.cx,geometry.cy);ctx.rotate(geometry.tilt);ctx.scale(geometry.scale,geometry.scale);
    let report={};
    for(const [side,s] of [['L',-1],['R',1]]){
      const E=Object.fromEntries(Object.entries(this.eye[side]).map(([k,sp])=>[k,sp.x]));
      // Blink closes onto a line ~86% of the way down, the way a real upper lid does.
      const lidTop=clamp(E.lidTop+(1-E.lidTop)*blink*.88,0,1),lidBot=clamp(E.lidBot+blink*.12,0,1);
      const ex=s*.588*P.gap*w,ey=E.y*w;
      ctx.save();ctx.translate(ex,ey);ctx.rotate(E.rot);
      if(stretch){ctx.rotate(angle);ctx.scale(1+stretch,1-stretch*.55);ctx.rotate(-angle);}
      const wide=w*clamp(E.w+blink*.04-pulse*.35,.3,1.6),tall=h*clamp(E.h*(1+pulse),.2,1.6);
      const pts=contour(wide,tall,{round:E.round,bend:E.bend,lidTop,lidTilt:E.lidTilt,lidBot,lidCurve:E.lidCurve},s,w*.07);
      let top=Infinity,bottom=-Infinity;for(const p of pts){top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1]);}
      geometry.eyes.push({x:ex/w,y:(ey+(top+bottom)/2)/w,width:wide/w,height:(bottom-top)/w,rotation:E.rot});
      if(side==='R')geometry.eyeRTop={x:(ex+Math.sin(E.rot)*-top)/w,y:(ey+top)/w};
      trace(ctx,pts);
      ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=w*.23;ctx.globalAlpha=.32;ctx.fill();
      ctx.shadowBlur=w*.025;ctx.globalAlpha=1;ctx.fill();ctx.shadowBlur=0;
      // Inner light drifts against the gaze: a cheap cue of a curved, glassy surface.
      const lx=-clamp(g.x/27,-1,1)*wide*.18,ly=-clamp(g.y/18,-1,1)*tall*.12;
      const light=ctx.createRadialGradient(lx-wide*.12,ly+top*.45,0,lx,ly,Math.max(wide,tall)*.8);
      light.addColorStop(0,'#ffffff30');light.addColorStop(.45,'#ffffff0a');light.addColorStop(1,'#102d1812');
      ctx.fillStyle=light;ctx.fill();
      ctx.save();ctx.clip();
      const depth=ctx.createLinearGradient(0,top,0,bottom);
      depth.addColorStop(0,'#ffffff6b');depth.addColorStop(.4,'#ffffff00');depth.addColorStop(1,'#00a79070');
      ctx.fillStyle=depth;ctx.fillRect(-wide,top,wide*2,bottom-top);
      if(bottom-top>w*.48 && mood!=='sleep'){
        ctx.globalAlpha=clamp((bottom-top)/w-.48,0,.8);
        ctx.fillStyle='#ffffffc7';
        ctx.beginPath();ctx.ellipse(-wide*.23+lx*.36,top+w*.22,w*.068,w*.113,.63,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.arc(-wide*.31+lx*.36,top+w*.405,w*.03,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
      ctx.lineWidth=Math.max(.45,w*.006);ctx.strokeStyle='#eeffde25';ctx.stroke();
      ctx.restore();
      report[side]={lidTop,lidBot,h:E.h};
    }
    ctx.restore();
    drawScene(ctx,geometry,scene,{color,layer:'front'});
    return {mood,blink:1-blink,x:g.x,y:g.y,scene:scene?.id??null,acting:acting?.id??null,life:life?.id??null,geometry,lids:report};
  }
}
