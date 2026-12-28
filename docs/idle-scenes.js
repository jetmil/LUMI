// Silent vignettes adapted from the original VignetteOverlay.kt.
// All props share the eyes' coordinate system: one unit is one eye width.
export const SCENES = [
  ['butterfly','Бабочка',9,'Замечает гостью, даёт ей присесть и провожает взглядом.'],
  ['deal_with_it','Тёмные очки',8,'Примеряет очки. Секунда невозмутимости — и снова рядом.'],
  ['hypno','Самогипноз',8,'Следит за маятником и сам первым выходит из транса.'],
  ['pirate','Капитан',9.5,'Примеряет повязку и подмигивает свободным глазом.'],
  ['crosshair','Навести резкость',7,'Ловит ускользающую световую точку в рамку фокуса.'],
  ['surge','Северное сияние',6,'Провожает тихую волну света.'],
  ['whistle','Насвистывает',8,'Глаза улыбаются в такт трём лёгким нотам.'],
  ['emoji_spill','Россыпь настроений',9,'Жонглирует маленькими светящимися лицами.'],
  ['om','Тихая минута',9,'Закрывает глаза и делает один спокойный вдох.'],
  ['diver','Водолаз',9,'Примеряет маску и выпускает три пузырька воздуха.'],
  ['camels','Караван',11,'Смотрит, как маленький караван пересекает барханы.'],
  ['glitch','Пиксельная икота',6,'Рассыпается на аккуратные полосы и собирается обратно.'],
  ['yawn','Сладкий зевок',8,'Клюёт носом, тянется и возвращается бодрым.'],
  ['bubblegum','Мыльный пузырь',9,'Выдувает прозрачный пузырь, который лопается от удивления.'],
  ['aquarium','Аквариум',11,'Пускает рыбку поплавать за стеклом глаз.'],
  ['wipers','Дворники',10,'Капли застилают взгляд. Два взмаха — и снова чисто.'],
  ['mustache','Важные усы',9,'Примеряет усы и на мгновение становится очень серьёзным.'],
  ['fly_tongue','Светлячок',9,'Пытается догнать светлячка взглядом, но отпускает его.'],
  ['blocks','Ещё один блок',10,'Подбирает последнюю деталь и радуется ровной линии.'],
  ['spider','Паучок',8,'Замечает маленького соседа на нитке и кивает ему.'],
  ['ufo','Гость сверху',9,'Следит за тарелкой, попадает в луч и мягко возвращается.'],
  ['tea','Тихий чай',9,'Греется у чашки чая, наблюдает за паром и довольно выдыхает.'],
  ['paper_boat','Бумажный кораблик',9,'Провожает бумажный кораблик и улыбается на прощание.'],
  ['hourglass','Песочные часы',9,'Любопытно ждёт последнюю песчинку и радуется, когда она падает.'],
].map(([id,label,duration,description])=>({id,label,duration,description}));
const byId = new Map(SCENES.map(s=>[s.id,s]));
const TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const gate=(t,a,b)=>smooth((t-a)/.45)*(1-smooth((t-b)/.55));
// Hermite interpolation with shared tangents at passing keys; holds are explicit.
function track(t,keys){
  if(t<=keys[0][0])return keys[0][1];
  for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
    const a=keys[i-1],b=keys[i],p=clamp((t-a[0])/(b[0]-a[0])),d=b[0]-a[0];
    const v=(k)=>k===0||k===keys.length-1?0:(keys[k+1][1]-keys[k-1][1])/(keys[k+1][0]-keys[k-1][0]);
    const va=a[2]??v(i-1),vb=b[2]??v(i);
    return (2*p**3-3*p*p+1)*a[1]+(p**3-2*p*p+p)*d*va+(-2*p**3+3*p*p)*b[1]+(p**3-p*p)*d*vb;
  }
  return keys.at(-1)[1];
}
const seed=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const ground=x=>1.22+.1*Math.sin(x*1.5);

export function sampleScene(id,t){
  const meta=byId.get(id);if(!meta)return null;
  t=clamp(t,0,meta.duration);
  const a=gate(t,0,meta.duration-.6);
  // v2: x/y are a gaze target followed by smooth pursuit; lids (lidTop, lidTilt, lidBot,
  // lidCurve, round, with optional L/R) carry the emotion instead of squashing the whole pod.
  const s={id,t,alpha:a,pursuit:true,height:1,width:1,asym:0,bend:0,tilt:0,x:0,y:0,scale:1,closeL:1,closeR:1,
    lidTop:0,lidTilt:0,lidBot:0,lidCurve:0,round:0};
  const happy=(k)=>{s.lidBot=Math.max(s.lidBot,.42*k);if(k>.05)s.lidCurve=1;};
  if(id==='butterfly'){
    s.x=track(t,[[0,0],[1.2,-12],[2.7,8],[5.2,8,0],[6.3,14],[8.1,0],[9,0]]);
    s.y=track(t,[[0,0],[1.5,-9],[2.7,-4],[5.2,-4,0],[6.6,-13],[8.5,0],[9,0]]);
    s.round=.25*gate(t,.8,2.6);s.height=1+.08*gate(t,.8,2.4);
    happy(gate(t,3,5.2));s.tilt=-.045*gate(t,2,5.2);s.closeR=1-.35*gate(t,3.4,4.1);
    s.lidTilt=-.22*gate(t,6.2,8.2);
  }else if(id==='deal_with_it'){
    s.lidTop=.3*gate(t,1.9,6.2);s.lidBot=.14*gate(t,2.2,6.2);s.lidCurve=.6;s.tilt=-.055*gate(t,2.5,5.6);s.y=-3*gate(t,2,6);
  }else if(id==='hypno'){
    s.x=Math.sin(t*2.5)*18*gate(t,.4,6.6);s.tilt=Math.sin(t*2.5-.3)*.055*a;
    s.lidTop=.62*smooth((t-1.2)/4.3)*(1-smooth((t-5.9)/.2));s.lidTilt=-.15*gate(t,2,5.8);
    s.height=1+.16*gate(t,5.95,6.9);s.round=.3*gate(t,5.95,6.9);
  }else if(id==='pirate'){
    s.heightL=1-.88*gate(t,1.3,7.6);s.widthL=1-.3*gate(t,1.3,7.6);s.tilt=.06*gate(t,2,7);
    s.lidTiltR=.22*gate(t,2,7.4);s.lidTopR=.12*gate(t,2,7.4);
    s.closeR=1-.9*gate(t,4.9,5.15);s.lidBotR=.3*gate(t,4.8,5.4);s.lidCurveR=1;
  }else if(id==='crosshair'){
    s.x=16*Math.sin(t*1.25)*gate(t,.6,5.5);s.y=-7*Math.cos(t*1.7)*a;
    const lock=gate(t,4.4,6.2);s.lidTop=.2*a*(1-lock);s.lidTilt=.22*a*(1-lock);s.round=-.15*a*(1-lock);happy(lock);
  }else if(id==='surge'){
    s.y=-8*Math.sin(t*.8)*a;s.height=1+.1*a+.04*Math.sin(t*1.8)*a;s.round=.3*a;
  }else if(id==='whistle'){
    const k=gate(t,.8,6.8);happy(k);s.lidTop=.1*k;s.tilt=Math.sin(t*2.6)*.035*a;s.yL=.025*Math.sin(t*5.2)*k;s.yR=-s.yL;
  }else if(id==='emoji_spill'){
    s.x=Math.sin(t*1.7)*11*a;s.y=-5*a;const sw=Math.sin(t*1.7);
    s.lidBotL=.35*Math.max(0,sw)*a;s.lidBotR=.35*Math.max(0,-sw)*a;s.lidCurve=1;s.round=.15*a;
  }else if(id==='om'){
    const breath=Math.sin(clamp((t-1)/6)*Math.PI),k=gate(t,.9,7.4);
    s.lidTop=.5*k;s.lidBot=.5*k;s.bend=-.07*k;s.scale=1+breath*.035;s.y=-breath*4;
  }else if(id==='diver'){
    const k=gate(t,1.4,4.9),doubt=gate(t,5,7.4);
    s.lidTop=.26*k;s.lidTilt=.45*k;s.round=-.2*k;
    s.lidTopR=.4*doubt;s.lidTiltR=.25*doubt;s.asym=.1*doubt;s.tilt=-.045*doubt;
  }else if(id==='camels'){
    s.x=track(t,[[0,-15],[2,-13],[8,15],[10.5,0],[11,0]]);s.y=6*a;s.lidTop=.18*a;s.lidBot=.16*a;s.lidCurve=.8;
  }else if(id==='glitch'){
    const g=gate(t,1,3.8),q=Math.floor(t*14);
    s.x=(Math.sin(t*18)+Math.sin(t*27))*2.2*g;s.width=1+.07*Math.sin(t*17)*g;
    s.yL=(seed(q)-.5)*.12*g;s.yR=(seed(q+7)-.5)*.12*g;s.roundL=(seed(q+3)-.5)*.6*g;s.roundR=(seed(q+9)-.5)*.6*g;
  }else if(id==='yawn'){
    // A real yawn: heavy lids, a squeezed scrunch at the peak, then a wide, refreshed look.
    const droop=gate(t,.6,3),squeeze=gate(t,2.9,4.7),fresh=gate(t,5.2,6.8);
    s.lidTop=.35*droop*(1-squeeze)+.86*squeeze;s.lidBot=.42*squeeze;s.lidCurve=squeeze>.05?1:0;
    s.width=1+.14*squeeze;s.height=1-.1*squeeze+.14*fresh;s.round=.3*fresh;
    s.y=track(t,[[0,0],[2,5],[3.8,10],[5.3,-8],[6.8,0],[8,0]]);s.tilt=.05*gate(t,1,4.6);
  }else if(id==='bubblegum'){
    const grow=gate(t,1.6,5.9),pop=gate(t,6,6.9);
    s.y=6*grow;s.gap=1-.1*grow;s.rotateL=.07*grow;s.rotateR=-.07*grow;s.lidTop=.12*grow;
    s.height=1+.2*pop;s.round=.4*pop;s.asym=.08*gate(t,6.6,7.6);
  }else if(id==='aquarium'){
    s.x=8*Math.sin(t*.9)*a;s.y=3*Math.sin(t*.7)*a;s.height=1+.04*Math.sin(t*1.2)*a;happy(.6*a);
  }else if(id==='wipers'){
    const rain=gate(t,1,3.4),clean=gate(t,6,8.6);
    s.lidTop=.26*rain;s.lidBot=.14*rain;s.lidTilt=.12*rain;s.round=-.1*rain;happy(clean);s.height=1+.06*clean;
  }else if(id==='mustache'){
    const k=gate(t,1.7,6.4);s.lidTop=.3*k;s.lidBot=.12*k;s.lidCurve=.6;s.y=-6*k;s.tilt=-.045*gate(t,3,5);s.asym=.06*gate(t,4.8,7);
  }else if(id==='fly_tongue'){
    s.x=Math.sin(t*2)*19*a;s.y=Math.cos(t*1.5)*10*a;s.lidTop=.15*a;s.lidTilt=.2*a;s.closeL=1-.6*gate(t,5.5,5.7);
  }else if(id==='blocks'){
    s.x=track(t,[[0,0],[1,-10],[2.4,10],[4,3],[6,3,0],[7.5,0],[10,0]]);s.y=-6*a;
    const work=gate(t,.6,6.6),win=gate(t,7,8.6);s.lidTop=.2*work;s.lidTilt=.16*work;s.round=-.18*work;happy(win);s.bend=.05*win;
  }else if(id==='spider'){
    s.y=-13*gate(t,.9,4.8);s.x=-7*gate(t,1.8,5);
    const wow=gate(t,.9,2.2);s.height=1+.14*wow;s.round=.3*wow;happy(.7*gate(t,2.8,5.6));s.tilt=.065*gate(t,3,5.2);
  }else if(id==='tea'){
    s.x=track(t,[[0,0],[1.5,9],[4.3,9,0],[6.3,0],[9,0]]);
    s.y=track(t,[[0,0],[1.5,13],[3.5,7],[6.5,0],[9,0]]);
    happy(.75*gate(t,3.8,7.2));s.lidTop=.15*gate(t,4.2,6.6);
    s.scale=1+.028*gate(t,3.5,6.5);
  }else if(id==='paper_boat'){
    s.x=track(t,[[0,0],[1.2,-19],[3.2,-7],[6.5,18],[8.8,0],[9,0]]);
    s.y=8*gate(t,.8,7.4);s.tilt=.05*gate(t,5.6,7.5);happy(.8*gate(t,5.6,7.5));
  }else if(id==='hourglass'){
    s.y=9*gate(t,1.3,7.6);s.x=0;
    s.lidTop=.18*gate(t,2.1,5.4);s.lidTilt=.14*gate(t,2.1,5.4);
    s.round=.28*gate(t,5.7,6.7);s.height=1+.1*gate(t,5.7,6.7);happy(gate(t,6.5,7.8));
  }else if(id==='ufo'){
    s.y=track(t,[[0,0],[1.3,-8],[3,-8,0],[4.8,-19,0],[5.6,-19,0],[6.6,3],[7.4,0],[9,0]]);
    const wow=gate(t,1,3.4),beam=gate(t,3.2,5.8),dizzy=gate(t,6.4,8.3);
    s.round=.35*Math.max(wow,beam);s.height=1+.12*beam+.08*wow;s.scale=1-.035*beam;
    s.lidTopR=.3*dizzy;s.lidTiltR=-.3*dizzy;s.heightL=1+.08*dizzy;s.tilt=.05*dizzy*Math.sin(t*4);
  }
  return s;
}

export class IdleDirector{
  constructor({random=Math.random,reducedMotion=false}={}){this.random=random;this.reducedMotion=reducedMotion;this.active=null;this.last=null;this.next=null;this.blocked=false;}
  interrupt(now){this.active=null;this.next=now+45000+this.random()*20000;}
  update(now,{allowed=true}={}){
    if(this.next===null)this.next=now+50000+this.random()*25000;
    if(!allowed||this.reducedMotion){if(!this.blocked)this.interrupt(now);this.blocked=true;return null;}
    if(this.blocked){this.blocked=false;this.interrupt(now);}
    if(this.active&&now-this.active.start>=byId.get(this.active.id).duration*1000){this.last=this.active.id;this.active=null;this.next=now+90000+this.random()*90000;}
    if(!this.active&&now>=this.next){const choices=SCENES.filter(s=>s.id!==this.last);this.active={id:choices[Math.min(choices.length-1,Math.floor(this.random()*choices.length))].id,start:now};}
    return this.active?sampleScene(this.active.id,(now-this.active.start)/1000):null;
  }
}

function ellipse(c,x,y,rx,ry,fill=true){c.beginPath();c.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),0,0,TAU);fill?c.fill():c.stroke();}
function line(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function star(c,x,y,r=.04){c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y,x,y-r*1.5);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r*1.5);c.quadraticCurveTo(x,y,x-r,y);c.fill();}
function butterfly(c,x,y,t,scale=1){
  c.save();c.translate(x,y);c.rotate(Math.sin(t*3)*.12);c.scale(scale,scale);
  const wing=.26*(.25+.75*Math.abs(Math.cos(t*11)));
  for(const side of [-1,1]){c.save();c.scale(side,1);const g=c.createLinearGradient(0,0,.3,-.2);g.addColorStop(0,'#88dc7e');g.addColorStop(1,'#eeffd7');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(wing*.3,-.44,wing*1.8,-.38,wing,-.06);c.bezierCurveTo(wing*1.5,.24,wing*.2,.28,0,0);c.fill();c.strokeStyle='#17452c';c.lineWidth=.012;line(c,[[.035,-.02],[wing*.8,-.2]]);c.restore();}
  c.strokeStyle='#e5ffcf';c.lineWidth=.028;line(c,[[0,.12],[0,-.15]]);c.lineWidth=.012;c.beginPath();c.moveTo(0,-.12);c.quadraticCurveTo(-.1,-.25,-.1,-.18);c.moveTo(0,-.12);c.quadraticCurveTo(.1,-.25,.1,-.18);c.stroke();c.restore();
}

// Prop drawing is stateless: seeking to a time always yields the same geometry.
export function drawScene(ctx,geometry,scene,{color='#c1ff9c',layer='front'}={}){
  if(!scene||scene.alpha<=0)return;
  const {id,t,alpha}=scene,{w,cx,cy,tilt=0,scale=1}=geometry;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(tilt);ctx.scale(w*scale,w*scale);
  ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=.018;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.shadowColor=color;ctx.shadowBlur=3;
  const c=ctx;
  if(id==='butterfly'&&layer==='front'){
    // One shared landing anchor follows the deformed right eye, not a fixed screen point.
    const land={x:geometry.eyeRTop?.x??.588,y:(geometry.eyeRTop?.y??-.704)-.04};
    let x,y;
    if(t<2.6){const p=smooth(t/2.6);x=-2.25+(land.x+2.25)*p;y=-.7+(land.y+.7)*p+Math.sin(t*6)*.14*(1-p);}
    else if(t<5.3){x=land.x;y=land.y;}
    else{const p=clamp((t-5.3)/2.6);x=land.x+1.5*p*p;y=land.y-1.2*p+Math.sin(t*9)*.08*p;}
    butterfly(c,x,y,t<2.6||t>5.3?t:t*.23,.65);
  }
  if(layer==='back'){
    if(id==='surge'){for(let i=0;i<4;i++){c.globalAlpha=alpha*(.07+i*.025);c.lineWidth=.1+i*.06;c.beginPath();c.moveTo(-2,-.6+i*.25);c.bezierCurveTo(-1,-1.8+Math.sin(t)*.3,1,1.5-i*.2,2,-.3+Math.sin(t*.8+i)*.3);c.stroke();}}
    if(id==='om'){for(let i=0;i<3;i++){const p=((t*.16+i/3)%1);c.globalAlpha=alpha*(1-p)*.18;c.lineWidth=.018;ellipse(c,0,0,.65+p*1.3,.65+p*.65,false);}}
    if(id==='camels'){c.globalAlpha=alpha*.1;c.beginPath();c.moveTo(-2,1.3);c.bezierCurveTo(-1.4,.35,-.5,1.4,.15,1.05);c.bezierCurveTo(.9,.45,1.6,.9,2,1.1);c.lineTo(2,1.6);c.lineTo(-2,1.6);c.fill();c.globalAlpha=alpha*.21;c.beginPath();for(let x=-2;x<=2.01;x+=.04){x===-2?c.moveTo(x,ground(x)):c.lineTo(x,ground(x));}c.lineTo(2,1.6);c.lineTo(-2,1.6);c.closePath();c.fill();}
    if(id==='ufo'){const beam=gate(t,2.5,6.1);c.globalAlpha=alpha*beam*.13;const g=c.createLinearGradient(0,-1.1,0,1);g.addColorStop(0,color);g.addColorStop(1,'#c1ff9c00');c.fillStyle=g;c.beginPath();c.moveTo(-.26,-1.1);c.lineTo(-1,1);c.quadraticCurveTo(0,1.25,1,1);c.lineTo(.26,-1.1);c.fill();}
    c.restore();return;
  }
  if(id==='deal_with_it'){
    const y=track(t,[[0,-1.8],[1.9,-.12],[2.2,-.04],[2.7,-.09,0],[5.5,-.09,0],[6.8,1.8],[8,1.9]]);
    c.globalAlpha=alpha*gate(t,.3,6.8);c.translate(0,y);
    for(const side of [-1,1]){c.fillStyle='#0d2115';c.strokeStyle=color;c.beginPath();c.roundRect(side*.588-.56,-.3,1.12,.64,.18);c.fill();c.stroke();c.strokeStyle='#dffff7';c.globalAlpha=alpha*.32;line(c,[[side*.588-.25,-.2],[side*.588-.42,.08]]);c.globalAlpha=alpha;}
    c.strokeStyle=color;c.lineWidth=.035;c.beginPath();c.moveTo(-.05,-.05);c.quadraticCurveTo(0,-.12,.05,-.05);c.stroke();line(c,[[-1.15,-.18],[-1.32,-.28]]);line(c,[[1.15,-.18],[1.32,-.28]]);
  }else if(id==='hypno'){
    const angle=Math.sin(t*2.5)*.57,x=Math.sin(angle)*.9,y=-1.42+Math.cos(angle)*.9;
    c.globalAlpha=alpha*gate(t,.2,6.8);c.lineWidth=.012;line(c,[[0,-1.42],[x,y]]);c.fillStyle='#132d1c';ellipse(c,x,y,.15,.15);c.strokeStyle=color;ellipse(c,x,y,.15,.15,false);c.beginPath();for(let i=0;i<60;i++){const a=i*.23,r=i/60*.1;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py);}c.stroke();
  }else if(id==='pirate'){
    c.globalAlpha=alpha*gate(t,.7,7.8);c.lineWidth=.035;line(c,[[-1.25,-.49],[1.2,.12]]);c.fillStyle='#0b1d12';c.beginPath();c.moveTo(-1.1,-.35);c.quadraticCurveTo(-.6,-.55,-.1,-.32);c.lineTo(-.17,.13);c.quadraticCurveTo(-.59,.55,-1.02,.14);c.closePath();c.fill();c.stroke();c.lineWidth=.018;line(c,[[-.72,-.02],[-.48,.16]]);line(c,[[-.48,-.02],[-.72,.16]]);
  }else if(id==='crosshair'){
    const px=Math.sin(t*1.25)*.65,py=Math.cos(t*1.7)*.28,lock=gate(t,4.3,5.8),r=.27-.12*lock;
    c.globalAlpha=alpha*.9;c.strokeStyle='#173b23';c.fillStyle='#173b23';ellipse(c,px,py,.025,.025);for(const [sx,sy]of [[-1,-1],[1,-1],[-1,1],[1,1]])line(c,[[px+sx*r,py+sy*(r-.08)],[px+sx*r,py+sy*r],[px+sx*(r-.08),py+sy*r]]);
    if(lock>.1){c.globalAlpha=alpha*lock;star(c,px,py,.07);}
  }else if(id==='surge'){
    for(let i=0;i<12;i++){c.globalAlpha=alpha*(.2+.3*Math.sin(t+i)**2);star(c,-1.8+seed(i)*3.6,-1.25+seed(i+20)*2.5,.014+seed(i+50)*.025);}
  }else if(id==='whistle'){
    for(let i=0;i<3;i++){const p=clamp((t-1.1-i*.9)/3.7);c.globalAlpha=alpha*Math.sin(p*Math.PI);const x=.1+p*1.5-i*.14,y=.72-p*1.8;ellipse(c,x,y,.07,.045);line(c,[[x+.065,y],[x+.065,y-.3],[x+.22,y-.23]]);}
  }else if(id==='emoji_spill'){
    for(let i=0;i<5;i++){const angle=t*1.1+i*TAU/5,x=Math.cos(angle)*1.47,y=Math.sin(angle)*.99;c.globalAlpha=alpha*.85;ellipse(c,x,y,.15,.15,false);ellipse(c,x-.045,y-.03,.012,.025);ellipse(c,x+.045,y-.03,.012,.025);c.beginPath();c.moveTo(x-.055,y+.04);c.quadraticCurveTo(x,y+.1,x+.055,y+.04);c.stroke();}
  }else if(id==='om'){
    c.globalAlpha=alpha*.65;const r=.045+.014*Math.sin(t*.8);for(let i=0;i<3;i++)ellipse(c,(i-1)*.16,.5,r,r);star(c,0,-1.05,.065);
  }else if(id==='diver'&&layer==='front'){
    const show=gate(t,.6,7.2);c.globalAlpha=alpha*show;c.translate(0,-1.7*(1-show));
    c.fillStyle='#64ddec44';c.strokeStyle='#94eaf5';c.lineWidth=.06;
    c.beginPath();c.roundRect(-1.27,-.78,2.54,1.56,.36);c.fill();c.stroke();
    line(c,[[-1,-.38],[-.83,-.55],[-.58,-.55]]);
    c.lineWidth=.024;
    for(let i=0;i<3;i++){const u=(t-1.6-i*.52)/3;
      if(u>0&&u<1)ellipse(c,1.4+.12*Math.sin(9*u),.62-2*u,.055+.09*u,false);}
  }else if(id==='camels'){
    for(let i=0;i<3;i++){
      const x=2.4-(t/11)*5+i*.58,y=ground(x)-.12;c.save();c.translate(x,y);c.scale(-.25,.25);c.lineWidth=.07;c.beginPath();c.moveTo(-1,.05);c.lineTo(-.8,-.65);c.quadraticCurveTo(-.55,-1.2,-.3,-.65);c.quadraticCurveTo(-.1,-1.3,.2,-.63);c.lineTo(.62,-.58);c.lineTo(.78,-1.3);c.lineTo(1.22,-1.25);c.lineTo(1.3,-1.02);c.lineTo(.95,-.95);c.lineTo(.8,-.1);c.quadraticCurveTo(0,.25,-1,.05);c.fill();for(const side of [-1,1]){const step=(t/.56+(side<0?.5:0)+i*.13)%1,len=(5/11)*.56*.62/.25,swing=clamp((step-.62)/.38),stride=step<.62?len*(.5-step/.62):len*(-.5+smooth(swing)),fx=side*.55+stride+.15,fy=(ground(x-fx*.25)-y)/.25-Math.sin(swing*Math.PI)*.21;line(c,[[side*.55,0],[side*.55+stride*.55,fy*.57],[fx,fy]]);}c.restore();
    }
  }else if(id==='glitch'){
    const power=gate(t,.7,4.1);c.globalAlpha=alpha*power*.65;for(let i=0;i<5;i++){const y=-.65+i*.3;c.fillStyle='#050706';c.fillRect(-1.2,y,2.4,.035);c.fillStyle=color;c.fillRect(-1.15+Math.sin(Math.floor(t*9)+i)*.14,y,2.3,.012);}for(let i=0;i<5;i++){c.globalAlpha=alpha*power*.25;c.fillRect(Math.sin(i*7+t*4)*1.65,Math.cos(i*9+t)*.9,.045,.045);}
  }else if(id==='yawn'){
    const p=gate(t,2,4.7);c.globalAlpha=alpha*p*.6;for(let i=0;i<2;i++){const x=1.15+i*.25,y=-.5-i*.25-Math.sin(t)*.03;line(c,[[x-.06,y-.05],[x+.06,y-.05],[x-.06,y+.05],[x+.06,y+.05]]);}
    if(t>5.4&&t<6.8){c.globalAlpha=alpha*Math.sin((t-5.4)/1.4*Math.PI);star(c,-1.35,-.85,.09);star(c,1.4,-.6,.06);}
  }else if(id==='bubblegum'){
    const p=clamp((t-1.3)/4.7),r=.06+p*.64,x=0,y=.71-p*.12;
    if(t<6){c.globalAlpha=alpha*gate(t,.7,5.7);const g=c.createRadialGradient(-r*.3,y-r*.35,0,x,y,r);g.addColorStop(0,'#eaffdc55');g.addColorStop(.65,'#baff8f08');g.addColorStop(1,'#c1ff9c55');c.fillStyle=g;ellipse(c,x,y,r,r);c.strokeStyle='#ddffcb';ellipse(c,x,y,r,r,false);c.beginPath();c.ellipse(x-r*.12,y-r*.12,r*.65,r*.65,0,Math.PI*1.05,Math.PI*1.4);c.stroke();}
    else{const q=clamp((t-6)/.65);c.globalAlpha=alpha*(1-q);for(let i=0;i<9;i++){const a=i*TAU/9;line(c,[[Math.cos(a)*(.65+q*.3),y+Math.sin(a)*(.65+q*.3)],[Math.cos(a)*(.73+q*.45),y+Math.sin(a)*(.73+q*.45)]]);}}
  }else if(id==='aquarium'){
    c.save();c.beginPath();for(const eye of geometry.eyes||[]){c.roundRect(eye.x-eye.width/2,eye.y-eye.height/2,eye.width,eye.height,Math.min(eye.width*.29,eye.height*.29));}c.clip();
    c.globalAlpha=alpha*gate(t,.6,9.5);const x=Math.sin((t-1)*.8)*.72,y=.16+Math.sin(t*1.1)*.2,dir=Math.cos((t-1)*.8)>=0?1:-1;
    c.save();c.translate(x,y);c.scale(dir,1);c.fillStyle='#0c2c1b';c.strokeStyle='#edffda';c.beginPath();c.moveTo(-.17,0);c.bezierCurveTo(-.05,-.17,.2,-.14,.25,0);c.bezierCurveTo(.18,.14,-.05,.16,-.17,0);c.lineTo(-.32,-.11);c.quadraticCurveTo(-.26,0,-.32,.11);c.closePath();c.fill();c.stroke();c.fillStyle='#edffda';ellipse(c,.13,-.025,.018,.018);c.restore();
    c.strokeStyle=color;for(let i=0;i<5;i++){const p=(t*.21+i*.29)%1;c.globalAlpha=alpha*(1-p)*.45;ellipse(c,seed(i+14)*1.6-.8,.6-p*1.6,.018+seed(i)*.025,.026+seed(i)*.03,false);}
    c.restore();
  }else if(id==='wipers'){
    const sweep=clamp((t-3)/3),end=gate(t,.3,7.9);c.globalAlpha=alpha*end;
    for(let i=0;i<19;i++){const x=seed(i+4)*2.4-1.2,y=seed(i+20)*1.5-.7;const cleared=sweep>0&&Math.abs(x)<sweep*1.5;if(cleared)continue;c.globalAlpha=alpha*.45*gate(t,seed(i),6.8);c.fillStyle='#173721';ellipse(c,x,y,.027,.055);c.strokeStyle='#e5ffd599';ellipse(c,x,y,.027,.055,false);}
    for(const side of [-1,1]){const angle=-1.05+2.1*(.5-.5*Math.cos(clamp((t-2.7)/3)*TAU));c.save();c.translate(side*.64,.87);c.rotate(angle);c.globalAlpha=alpha*gate(t,2.2,6.1);c.strokeStyle='#d7ffc0';c.lineWidth=.018;line(c,[[0,0],[0,-1.05]]);c.lineWidth=.055;line(c,[[-.33,-1.05],[.33,-1.05]]);c.restore();}
  }else if(id==='mustache'){
    c.globalAlpha=alpha*gate(t,.7,7.2);c.translate(0,.77);c.fillStyle='#132e1d';for(const side of [-1,1]){c.save();c.scale(side,1);c.beginPath();c.moveTo(0,-.03);c.bezierCurveTo(.23,-.27,.41,.15,.76,-.15);c.bezierCurveTo(.67,.3,.2,.34,0,.04);c.closePath();c.fill();c.stroke();c.restore();}
  }else if(id==='fly_tongue'){
    const x=Math.sin(t*2)*1.43,y=Math.cos(t*1.5)*.85;c.globalAlpha=alpha*.17;ellipse(c,x,y,.12,.12);c.globalAlpha=alpha;ellipse(c,x,y,.027,.027);c.lineWidth=.01;for(const side of [-1,1])ellipse(c,x+side*.045,y-.03,.045,.025,false);
  }else if(id==='blocks'){
    const rows=[[1,1,0,1,1,1,1],[1,1,0,0,1,1,1]],sz=.14,clear=gate(t,7,7.7);c.globalAlpha=alpha*(1-clear)*gate(t,.5,8.3);
    for(let y=0;y<2;y++)for(let x=0;x<7;x++)if(rows[y][x]){c.beginPath();c.roundRect((x-3.5)*sz,.83+y*sz,sz-.018,sz-.018,.025);c.fill();}
    const drop=track(t,[[0,-1.2],[1.5,-1.1,0],[2.4,-.8],[3.3,-.8,0],[5.9,.83],[6.4,.83,0],[10,.83]]);for(const [x,y]of [[0,0],[0,1],[1,1]]){c.beginPath();c.roundRect((x-1.5)*sz,drop+y*sz,sz-.018,sz-.018,.025);c.fill();}
    c.globalAlpha=alpha*clear*.8;line(c,[[-.7,1],[.7,1]]);if(clear>.1)for(let i=0;i<5;i++)star(c,(i-2)*.28,1-clear*.35,.035);
  }else if(id==='spider'){
    const y=track(t,[[0,-1.9],[2,-.9],[3.5,-.7],[5,-.9],[7,-1.9],[8,-1.9]]),x=-.27+Math.sin(t*2)*.045;
    c.globalAlpha=alpha*gate(t,.2,7);c.lineWidth=.009;line(c,[[x,-1.8],[x,y-.06]]);ellipse(c,x,y,.085,.067);for(const side of [-1,1])for(let i=0;i<3;i++){const dy=(i-1)*.04;line(c,[[x+side*.05,y+dy],[x+side*.13,y+dy-.04],[x+side*.18,y+dy+.025]]);}c.fillStyle='#0a2012';ellipse(c,x-.025,y-.008,.012,.018);ellipse(c,x+.025,y-.008,.012,.018);
  }else if(id==='tea'){
    // A small cup slides into view. Three steam trails rise with staggered timing.
    const appear=gate(t,.3,7.7),cx=.62,cy=1.02;
    c.save();c.translate(cx,cy+.18*(1-appear));c.globalAlpha=alpha*appear;
    c.strokeStyle='#e2f4d0';c.fillStyle='#132e2a';c.lineWidth=.024;
    ellipse(c,0,.19,.39,.065);ellipse(c,0,.19,.39,.065,false);
    c.beginPath();c.roundRect(-.275,-.24,.55,.42,[.045,.045,.145,.145]);c.fill();c.stroke();
    ellipse(c,0,-.24,.275,.065);c.fillStyle='#d5ad76';ellipse(c,0,-.238,.22,.038);
    c.strokeStyle='#e2f4d0';c.beginPath();c.arc(.275,-.035,.13,-Math.PI/2,Math.PI/2);c.stroke();
    for(let i=0;i<3;i++){
      const p=clamp((t-.8-i*.36)/1.8);c.globalAlpha=alpha*appear*p*.7;
      const x=-.13+i*.13;const drift=Math.sin(t*1.3+i)*.047;
      c.beginPath();c.moveTo(x,-.34);c.bezierCurveTo(x-.08,-.43,x+drift,-.5-.17*p,x+.03,-.35-.34*p);c.stroke();
    }
    c.restore();
  }else if(id==='paper_boat'){
    const p=smooth((t-.65)/7.1),x=-1.52+3.04*p,y=1.0+.035*Math.sin(t*2.7);
    c.globalAlpha=alpha*gate(t,.1,7.9)*.40;c.lineWidth=.014;c.strokeStyle='#9acddd';
    for(let i=0;i<2;i++){c.beginPath();for(let j=0;j<=32;j++){
      const u=-1.65+j*3.3/32,v=1.14+i*.09+.025*Math.sin(u*6-t*2.7+i);j?c.lineTo(u,v):c.moveTo(u,v);
    }c.stroke();}
    c.save();c.translate(x,y);c.rotate(Math.sin(t*2.7)*.055);c.globalAlpha=alpha*gate(t,.1,7.9);
    c.fillStyle='#d9efdf';c.strokeStyle='#f6fbf2';c.lineWidth=.019;
    c.beginPath();c.moveTo(-.37,-.07);c.lineTo(.37,-.07);c.lineTo(.20,.15);c.lineTo(-.20,.15);c.closePath();c.fill();
    c.fillStyle='#a5cdc2';c.beginPath();c.moveTo(-.25,-.07);c.lineTo(0,-.41);c.lineTo(.26,-.07);c.closePath();c.fill();c.stroke();
    c.fillStyle='#edf8e9';c.beginPath();c.moveTo(0,-.41);c.lineTo(0,-.07);c.lineTo(.26,-.07);c.closePath();c.fill();
    c.strokeStyle='#6bafa4';line(c,[[-.37,-.07],[0,.055],[.37,-.07]]);c.restore();
  }else if(id==='hourglass'){
    // The top reservoir empties into the bottom in a single readable transformation.
    const q=smooth((t-1.4)/4.3),appear=gate(t,.2,7.8),lastGrain=gate(t,5.5,6.05);
    c.save();c.translate(0,1.03+.12*(1-appear));c.scale(.83,.83);c.globalAlpha=alpha*appear;
    c.strokeStyle='#e3f2d5';c.lineWidth=.022;c.fillStyle='#87b9b140';
    c.beginPath();c.moveTo(-.21,-.32);c.quadraticCurveTo(-.22,-.13,0,0);c.quadraticCurveTo(-.22,.13,-.21,.32);c.lineTo(.21,.32);c.quadraticCurveTo(.22,.13,0,0);c.quadraticCurveTo(.22,-.13,.21,-.32);c.closePath();c.fill();c.stroke();
    c.fillStyle='#d7bc83';const top=.20*Math.sqrt(Math.max(0,1-q));
    if(q<1){c.beginPath();c.moveTo(-top,-top*1.3);c.lineTo(top,-top*1.3);c.lineTo(0,0);c.fill();}
    const bottom=.23*Math.sqrt(q);c.beginPath();c.moveTo(-.19,.31);c.lineTo(0,.31-bottom);c.lineTo(.19,.31);c.closePath();c.fill();
    if(q>0&&q<1){c.lineWidth=.014;c.strokeStyle='#d7bc83';line(c,[[0,.01],[0,.27-bottom]]);}
    if(lastGrain>.01){c.fillStyle='#fff0bb';ellipse(c,0,.29-bottom,.021,.021);}
    c.strokeStyle='#d9ecd9';c.lineWidth=.048;line(c,[[-.24,-.34],[.24,-.34]]);line(c,[[-.24,.34],[.24,.34]]);c.restore();
  }else if(id==='ufo'){
    const x=track(t,[[0,-2.3],[2,0,0],[5.8,0,0],[8,2.3],[9,2.4]]),y=-1.15+Math.sin(t*2)*.025;c.save();c.translate(x,y);c.globalAlpha=alpha*gate(t,.1,7.8);c.fillStyle='#153621';ellipse(c,0,-.07,.19,.15);c.strokeStyle='#deffcc';ellipse(c,0,-.07,.19,.15,false);c.fillStyle=color;ellipse(c,0,.025,.43,.075);c.fillStyle='#163722';for(let i=-1;i<=1;i++)ellipse(c,i*.17,.025,.025,.018);c.restore();
  }
  c.restore();
}
