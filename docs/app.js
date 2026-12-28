import {TerminalEyes,MOODS} from './terminal-eyes.js';
import {IdleDirector,SCENES,sampleScene} from './idle-scenes.js';
import {IdleLife,LIFE,sampleLife} from './idle-life.js';
import {EyeActingDirector,ACTS,sampleAct} from './eye-acting.js';
import {evolve,moodOf,pocketReply,gestureActs} from './pocket.js';
import {Rover,CONTROL,LEASE,follow} from './rover.js';
import {prepareVision} from './models.js';

const $=id=>document.getElementById(id);
const panel=$('panel'), main=document.querySelector('main');
const localHost=['127.0.0.1','localhost'].includes(location.hostname);
const file=location.protocol==='file:';
const canvas=$('eyes'),ctx=canvas.getContext('2d');
const prefix='lumi.pocket.v1';
let saved;
try {saved=JSON.parse(localStorage.getItem(prefix));} catch {}
let state=evolve(saved,'load'), home=false, asleep=false, activePanel=null;
let now=0, lastTime=0, busy=false, face=null, seenAt=0, manual=null, stage='idle';
let mood='attentive', moodUntil=0, look={x:0,y:0,until:0};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const eyes=new TerminalEyes({reducedMotion:calm});
const idle=new IdleDirector({reducedMotion:calm});
const life=new IdleLife({reducedMotion:calm});
const acts=new EyeActingDirector({reducedMotion:calm});
$('motion').checked=calm;
$('remember').checked=Boolean(saved);
const setPressed=(id,b)=>$(id).setAttribute('aria-pressed',String(b));
function say(text,hint='Погладь меня между глаз'){
  $('says').textContent=text;
  $('hint').textContent=hint;
}
function change(event) {
  state=evolve(state,event);
  if($('remember').checked) {
    try {localStorage.setItem(prefix,JSON.stringify(state));}
    catch { $('remember').checked=false; }
  }
}
function interact(event='tap'){
  change(event); manual=null; acts.cancel(); life.reset(now); idle.interrupt(now);
  if(asleep) wake();
}
function react(id,expression='attentive'){
  mood=expression;moodUntil=now+3100;
  acts.trigger(id,now,5);
}
function wake(){
  asleep=false;stage='idle';setPressed('nap',false);
  say('Я здесь.','Покажи мне что-нибудь интересное');
  react('stretch');
}
function nap(){
  if(asleep){wake();return;}
  stopCamera();cancelChat();stopVoice();stopDrive();
  asleep=true;manual=null;stage='sleep';setPressed('nap',true);
  say('Тихий час.','Коснись меня, чтобы разбудить');
}
$('nap').onclick=nap;
function focusView(value){
  main.classList.toggle('focus',value);
  $('exitFocus').hidden=!value;
  setPressed('quiet',value);
}
$('quiet').onclick=()=>focusView(true);
$('exitFocus').onclick=()=>focusView(false);
$('motion').onchange=()=>{
  manual=null;
  for(const item of [eyes,idle,life,acts])item.reducedMotion=$('motion').checked;
};
let pointer, taps=[];
$('stage').onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
  $('stage').setPointerCapture(e.pointerId);
};
$('stage').onpointermove=e=>{
  if(!e.isPrimary)return;
  const r=canvas.getBoundingClientRect();
  look={x:((e.clientX-r.left)/r.width-.5)*53,y:((e.clientY-r.top)/r.height-.5)*36,until:now+1500};
  if(pointer?.id===e.pointerId){
    pointer.distance+=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);
    pointer.x=e.clientX;pointer.y=e.clientY;
  }
};
function touch(stroke){
  if (asleep) {wake();return;}
  taps=stroke?[]:[...taps.filter(t=>now-t<1150),now];
  if(taps.length>3){
    interact('poke'); react('really','annoyed');say('Эй. Я же не дверной звонок.','Попробуй погладить');return;
  }
  interact(stroke?'stroke':'tap');
  if(stroke){react('warm','gentle');say('Вот так хорошо.','Ещё чуть-чуть');}
  else {react('wink','playful');say('Я тебя заметила.','Проведи пальцем по экрану');}
}
$('stage').onpointerup=e=>{
  if(pointer?.id===e.pointerId){touch(pointer.distance>32);pointer=null;}
};
$('stage').onpointercancel=()=>{pointer=null;};
$('stage').onclick=e=>{if(e.detail===0)touch(true);};

// A single clock for the face. Hidden tabs never accumulate a backlog of motion.
function paint(t){
  requestAnimationFrame(paint);
  if(document.hidden)return;
  if(lastTime && t-lastTime<1000/(eyes.reducedMotion?12:45))return;
  now+=Math.min(65,t-lastTime);lastTime=t;
  if(activePanel==='rover')moveRover(t);
  const {width:w,height:h}=canvas.getBoundingClientRect();
  if(w<1||h<1)return;
  const ratio=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  const visibleFace=face && t-seenAt<650 ? face : null;
  let expression=asleep?'sleep':busy?'thoughtful':now<moodUntil?mood:moodOf(evolve(state,'idle'));
  let scene,acting,pose;
  if(manual){
    const sec=(now-manual.start)/1000;
    if(sec>=manual.duration){
      manual=null;say('Я рядом.');
    }else{
      expression='attentive';
      if(manual.type==='scene')scene=sampleScene(manual.id,sec);
      if(manual.type==='mood')expression=manual.id;
      if(manual.type==='act')acting=sampleAct(manual.id,sec);
      if(manual.type==='life')pose=sampleLife(manual.id,sec,manual.duration,{x:16,y:-9,x2:-14,y2:5,dir:1,chain:true});
    }
  }
  if(!manual){
    acting=acts.update(now,{stage:asleep?'sleep':busy?'thinking':stage,face:!!visibleFace,mood:expression});
    const free=!asleep && !busy && !acting && !visibleFace && stage==='idle';
    scene=idle.update(now,{allowed:free});
    pose=life.update(now,{allowed:free && !scene});
    if(pose?.act)acts.trigger(pose.act,now,1);
  }
  const gaze=asleep||manual?null:visibleFace?{x:visibleFace.x*27,y:visibleFace.y*18}:now<look.until?look:null;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  eyes.draw(ctx,w,h,{now,mood:expression,scene,acting,life:pose,mirror:manual||asleep?null:visibleFace,
    gazeX:gaze?.x||0,gazeY:gaze?.y||0,amplitude:stage==='speaking'?.5+.4*Math.sin(now/70):0});
}
requestAnimationFrame(paint);
function open(id,title){
  activePanel=id;
  for(const item of $('content').children)item.hidden=item.id!==id;
  $('heading').textContent=title;
  $('content').scrollTop=0;
  if(!panel.open)panel.showModal();
}
$('close').onclick=()=>panel.close();
panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const b=panel.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
});
panel.onclose=()=>{
  stopDrive();$('follow').checked=false;stopListening();
  if(activePanel==='sight'&&!cameraOn)stopCamera();
  activePanel=null;
};

const labels=['Внимание','Слушает','Любопытство','Раздумье','Нежность','Радость','Сон','Сомнение','Удивление','Грусть','Недовольство','Смущение','Собранность','Дремота','Хитринка','Растерянность','Гордость'];
const groups={
  scene:['Сценки',SCENES],act:['Реакции',ACTS],
  mood:['Чувства',MOODS.map((id,i)=>({id,label:labels[i],duration:6}))],
  life:['Паузы',LIFE.filter(x=>x.label).map(x=>({...x,duration:x.dur[1]}))]
};
function choice(label,fn){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;
}
function list(type){
  $('tabs').replaceChildren(...Object.entries(groups).map(([id,[label]])=>{
    const b=choice(label,()=>list(id));b.setAttribute('aria-pressed',id===type);return b;
  }));
  $('choices').replaceChildren(...groups[type][1].map(item=>choice(item.label,()=>{
    interact();
    manual={...item,type,start:now};
    panel.close();
    say(item.label,item.description||'Коснись, чтобы прервать');
  })));
}
$('show').onclick=()=>{
  list(eyes.reducedMotion?'mood':'scene');
  if(eyes.reducedMotion){
    for(const button of $('tabs').children)button.disabled=button.getAttribute('aria-pressed')!=='true';
  }
  open('gallery',eyes.reducedMotion?'Чувства · без движения':'Что показать?');
};

function settingsText(){
  setPressed('home',home);setPressed('pocket',!home);
  $('mode').textContent=home?'Home':'Pocket';
  $('modeNote').textContent=home?'Переписка этой вкладки в режиме Home передаётся локальной модели на компьютере.':
    'Pocket живёт на этом устройстве. Включи Home, если запустил домашнюю модель.';
  const s=evolve(state,'idle');
  $('state').textContent='Любопытство '+Math.round(s.curiosity)+' · Доверие '+Math.round(s.trust)+' · Скука '+Math.round(s.boredom)+' · Обида '+Math.round(s.hurt);
}
$('settings').onclick=()=>{settingsText();open('prefs','Луми рядом');};
$('pocket').onclick=()=>{cancelChat();home=false;settingsText();};
$('home').onclick=async()=>{
  if(!localHost){$('modeNote').textContent='Запусти python serve.py --model ИМЯ на компьютере с Ollama и открой локальный адрес из терминала.';return;}
  try{
    const r=await fetch('./api/status',{cache:'no-store'});
    if(!r.ok||!(await r.json()).enabled) throw Error();
    cancelChat();home=true;settingsText();
  }catch{$('modeNote').textContent='Home выключен. Запусти serve.py с параметром --model и именем установленной модели Ollama.';}
};
$('remember').onchange=()=>{
  if($('remember').checked)change('idle');
  else {try {localStorage.removeItem(prefix);}catch{}}
};
$('forget').onclick=()=>{
  cancelChat();stopVoice();state=evolve(null,'load');
  $('remember').checked=false;$('remember').onchange();
  history.length=0;$('log').replaceChildren();$('line').value='';
  settingsText();say('Начнём сначала?');
};

const history=[];
let request=null, speech=null, listening=null;
function bubble(text,mine){
  const node=document.createElement('div');
  node.textContent=text;if(mine)node.className='me';
  $('log').append(node);
  if($('log').children.length>24)$('log').firstChild.remove();
  $('log').scrollTop=$('log').scrollHeight;
}
function cancelChat(){
  request?.abort();request=null;busy=false;$('send').disabled=false;
}
function startDialog(){
  if(asleep)wake();
  open('chat',home?'Луми · Home':'Луми · Pocket');
  $('chatNote').textContent=home?'Модель на этом компьютере. Диалог живёт до закрытия вкладки.':'Короткие фразы без ИИ. Попробуй «как ты?» или «танцуй».';
  if(!$('log').childElementCount)bubble('Я слушаю.',false);
  $('log').scrollTop=$('log').scrollHeight;
  $('line').focus();
}
$('talk').onclick=startDialog;
$('form').onsubmit=async e=>{
  e.preventDefault();
  const text=$('line').value.trim();
  if(!text||busy)return;
  stopVoice();interact('chat');bubble(text,true);$('line').value='';
  let reply,act;
  if(home){
    const controller=request=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),90000);
    busy=true;$('send').disabled=true;$('chatNote').textContent='Думаю…';
    try{
      const data={messages:history.slice(-6).concat({role:'user',content:text})};
      const response=await fetch('./api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
        signal:controller.signal,body:JSON.stringify(data)});
      if(!response.ok)throw Error();
      const body=await response.json();
      if(request!==controller)return;
      if(typeof body.reply!=='string'||!body.reply.trim())throw Error();
      reply=body.reply;act='nod';
      history.push({role:'user',content:text},{role:'assistant',content:reply});
      if(history.length>6)history.splice(0,2);
    }catch{
      if(request===controller)bubble('Нет ответа от домашней модели. Проверь Ollama и имя модели.',false);
      return;
    }finally{
      clearTimeout(timeout);
      if(request===controller){cancelChat();$('chatNote').textContent='Home · на этом компьютере';}
    }
  }else [reply,act]=pocketReply(text,state,Math.floor($('log').children.length/2));
  bubble(reply,false);react(act);
  if(!home && reply.length<=54)panel.close();
  say(reply.length>54?'Я ответила в диалоге.':reply,'Луми · '+$('mode').textContent);
  speak(reply);
};
function voiceRu(){
  return window.speechSynthesis?.getVoices().find(v=>v.localService&&/^ru/i.test(v.lang));
}
function stopListening(){
  if(listening){const input=listening;listening=null;input.abort();}
  $('dictate').disabled=false;
}
function stopVoice(){
  stopListening();speech=null;window.speechSynthesis?.cancel();stage='idle';
}
function speak(text){
  if(!$('readAloud').checked||!voiceRu()||document.hidden||asleep)return;
  const u=speech=new SpeechSynthesisUtterance(text);
  u.voice=voiceRu();u.lang='ru-RU';
  u.onstart=()=>{if(speech===u)stage='speaking';};
  u.onend=u.onerror=()=>{if(speech===u){speech=null;stage='idle';}};
  speechSynthesis.speak(u);
}
const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
function voiceOptions(){
  $('readAloud').disabled=!voiceRu();
  $('voiceNote').textContent=voiceRu()?'Голос устройства · '+voiceRu().name:'Браузер не нашёл локальный русский голос.';
  $('dictate').disabled=!Recognizer||!!listening;
  $('micNote').textContent=Recognizer?'После записи проверь текст и нажми отправку.':'Голосовой ввод недоступен. Можно использовать клавиатуру.';
}
$('hear').onclick=()=>{voiceOptions();open('voice','Голос');};
window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(activePanel==='voice')voiceOptions();});
$('readAloud').onchange=()=>{if($('readAloud').checked){if(asleep)wake();speak('Привет. Я Луми.');}else stopVoice();};
$('dictate').onclick=()=>{
  if(!Recognizer)return;
  stopVoice();
  const r=listening=new Recognizer();
  r.lang='ru-RU';r.continuous=false;
  $('dictate').disabled=true;$('micNote').textContent='Слушаю одну фразу…';
  r.onresult=e=>{
    if(listening!==r)return;
    $('line').value=e.results[0][0].transcript.slice(0,1200);stopListening();startDialog();
  };
  r.onerror=()=>{if(listening===r)$('micNote').textContent='Не расслышала. Проверь разрешение микрофона.';};
  r.onend=()=>{if(listening===r){listening=null;$('dictate').disabled=false;}};
  try{r.start();}catch{stopListening();$('micNote').textContent='Микрофон недоступен.';}
};

let cameraOn=false,vision,stream,cameraJob;
function stopCamera(){
  cameraJob?.abort();cameraJob=null;
  vision?.stop();vision=null;
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  $('input').srcObject=null;face=null;cameraOn=false;
  $('cam').disabled=file;$('cam').textContent='Загрузить и включить';
  $('see').querySelector('span').textContent='Зрение';
  setPressed('see',false);
}
$('see').onclick=()=>{
  if(cameraOn){stopCamera();say('Камера выключена.');return;}
  $('camNote').textContent=file?'В файле доступен Pocket. Для камеры открой веб-версию через HTTPS или localhost.':'';
  $('cam').disabled=file;
  open('sight','Вижу тебя');
};
$('cam').onclick=async()=>{
  if(asleep)wake();
  const job=cameraJob=new AbortController();
  const note=text=>{if(cameraJob===job)$('camNote').textContent=text;};
  $('cam').disabled=true;
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Браузер не поддерживает камеру в этом режиме.');
    await prepareVision(note,job.signal);
    if(job.signal.aborted)return;
    const {LocalVision}=await import('./local-vision.js');
    if(job.signal.aborted)return;
    note('Разреши доступ к фронтальной камере.');
    const input=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false});
    if(job.signal.aborted){input.getTracks().forEach(t=>t.stop());return;}
    stream=input;
    $('input').srcObject=input;await $('input').play();
    if(job.signal.aborted)return;
    input.getVideoTracks()[0].onended=()=>{if(cameraJob===job)stopCamera();};
    vision=new LocalVision({
      onFace:f=>{if(cameraJob===job){face=f;seenAt=performance.now();}},
      onGesture:(id,label)=>{if(cameraJob===job){interact('wave');react(gestureActs[id]);say('Вижу! '+label,'Чтобы выключить камеру, нажми «Выкл.»');}},
      onStatus:s=>{
        note(s);
        if(cameraOn && vision?.debug.error){stopCamera();say('Зрение остановлено.');}
      }
    });
    await vision.start($('input'),{mirrored:true,hands:true});
    if(job.signal.aborted)return;
    if(!vision.debug.ready)throw Error('Не удалось запустить зрение. Попробуй другой браузер.');
    cameraOn=true;setPressed('see',true);
    $('see').querySelector('span').textContent='Выкл.';
    panel.close();say('Покажи ладонь.','Камера включена · «Выкл.» остановит её');
  }catch(err){
    if(job.signal.aborted)return;
    note(err.name==='NotAllowedError'?'Нет разрешения на камеру.':err.message||'Ошибка камеры.');
    stopCamera();
  }
};

let rover=new Rover(),drive=null,seq=0,lastTick=0;
function stopDrive(){drive=null;rover.stop();}
$('drive').onclick=()=>{
  open('rover','Rover · симулятор');
  $('follow').disabled=!cameraOn;
  $('roverNote').textContent=cameraOn?'Поворот по лицу работает только в симуляторе.':'Удерживай стрелки. Для поворота за лицом включи зрение. Всё движение на экране.';
};
$('reset').onclick=()=>{stopDrive();rover=new Rover();$('follow').checked=false;};
$('follow').onchange=stopDrive;
for(const b of document.querySelectorAll('[data-drive]')){
  b.onpointerdown=e=>{
    if(!e.isPrimary)return;
    b.setPointerCapture(e.pointerId);$('follow').checked=false;drive=b.dataset.drive;
  };
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=stopDrive;
  b.oncontextmenu=e=>e.preventDefault();
}
const directions={ArrowLeft:'left',ArrowUp:'forward',ArrowDown:'reverse',ArrowRight:'right'};
window.addEventListener('keydown',e=>{
  if(e.key==='Escape')focusView(false);
  if(activePanel==='rover'&&directions[e.key]){
    e.preventDefault();$('follow').checked=false;drive=directions[e.key];
  }
});
window.addEventListener('keyup',e=>{if(directions[e.key])stopDrive();});
window.addEventListener('blur',stopDrive);
function moveRover(t){
  const dt=(t-lastTick)/1000;lastTick=t;
  if(dt>.25)stopDrive();
  const [left,right]=$('follow').checked?follow(face,t-seenAt):CONTROL[drive||'stop'];
  rover.accept({seq:++seq,left,right,ttl:LEASE},t);
  rover.step(t,dt);
  $('chassis').setAttribute('transform','translate('+rover.x+' '+rover.y+') rotate('+rover.angle*180/Math.PI+')');
  $('odometer').textContent='Левая '+Math.round(rover.left*100)+'%  ·  Правая '+Math.round(rover.right*100)+'%';
}
function suspend(){
  pointer=null;stopDrive();stopVoice();
  if(cameraJob){stopCamera();say('Камера выключена.');}
  $('follow').checked=false;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
window.addEventListener('pagehide',suspend);
$('install').textContent=file?'Автономный файл. Зрение и Home доступны в веб-версии.':'Для установки открой меню браузера и выбери «На главный экран».';
if(!file && 'serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    $('install').textContent='Pocket сохранён для работы без сети. Добавь Луми на главный экран через меню браузера.';
  }).catch(()=>{$('install').textContent='Кэш недоступен. Для повторного запуска понадобится сеть.';});
}
