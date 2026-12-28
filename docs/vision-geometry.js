// Geometry only. No identity recognition or saved face templates.
export const GESTURES = Object.freeze({open_palm:'открытая ладонь',fist:'кулак',peace:'два пальца',three_fingers:'три пальца',four_fingers:'четыре пальца',point:'указательный палец',thumbs_up:'большой палец вверх',thumbs_down:'большой палец вниз',ok:'знак «ОК»',rock:'«коза»',call_me:'жест «позвони»'});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function classifyGesture(points) {
  if(!Array.isArray(points)||points.length<21||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return '';
  const wrist=points[0];
  const extended=[4,8,12,16,20].map((tip,i)=>distance(points[tip],wrist)>distance(points[[2,6,10,14,18][i]],wrist)*1.08);
  // A folded thumb may still be farther from the wrist than its base.
  // Require the IP joint to be open; this separates a fist from thumbs-up.
  const a={x:points[2].x-points[3].x,y:points[2].y-points[3].y};
  const b={x:points[4].x-points[3].x,y:points[4].y-points[3].y};
  const thumbCosine=(a.x*b.x+a.y*b.y)/Math.max(1e-8,Math.hypot(a.x,a.y)*Math.hypot(b.x,b.y));
  extended[0]=extended[0]&&thumbCosine<-.65;
  const [thumb,index,middle,ring,pinky]=extended,count=extended.filter(Boolean).length;
  if(distance(points[4],points[8])<distance(points[5],wrist)*.45&&middle&&ring&&pinky)return 'ok';
  if(!thumb&&index&&!middle&&!ring&&pinky)return 'rock';
  if(thumb&&!index&&!middle&&!ring&&pinky)return 'call_me';
  if(count===0)return 'fist';
  if(count===5)return 'open_palm';
  if(index&&middle&&!ring&&!pinky)return 'peace';
  if(index&&middle&&ring&&!pinky)return 'three_fingers';
  if(index&&!middle&&!ring&&!pinky)return 'point';
  if(thumb&&!index&&!middle&&!ring&&!pinky)return points[4].y<points[0].y?'thumbs_up':'thumbs_down';
  if(count===4)return 'four_fingers';
  return '';
}
export function faceSignal(result) {
  const points=result.faceLandmarks?.[0];
  if(!points?.[1])return null;
  const weights=Object.fromEntries((result.faceBlendshapes?.[0]?.categories||[]).map(x=>[x.categoryName,x.score]));
  const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  return {x:limit(1-2*points[1].x,-1,1),y:limit(2*points[1].y-1,-1,1),smile:limit(((weights.mouthSmileLeft||0)+(weights.mouthSmileRight||0))/2,0,1),blinkLeft:limit(weights.eyeBlinkLeft||0,0,1),blinkRight:limit(weights.eyeBlinkRight||0,0,1),eyeWide:limit(((weights.eyeWideLeft||0)+(weights.eyeWideRight||0))/2,0,1),eyeSquint:limit(((weights.eyeSquintLeft||0)+(weights.eyeSquintRight||0))/2,0,1),browUp:limit(weights.browInnerUp||0,0,1)};
}
export class GestureHold {
  constructor(){this.reset();this.lastLabel='';this.lastEmitted=-Infinity;}
  reset(){this.candidate='';this.since=0;this.count=0;}
  update(label,now){
    if(!label){this.reset();return '';}
    if(label!==this.candidate){this.candidate=label;this.since=now;this.count=1;return '';}
    this.count++;
    if(this.count<3||now-this.since<1200||now-this.lastEmitted<4000)return '';
    this.lastEmitted=now;this.lastLabel=label;return label;
  }
}
