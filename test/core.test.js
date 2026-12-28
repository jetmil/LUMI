import test from 'node:test';
import assert from 'node:assert/strict';
import {evolve,moodOf,pocketReply,gestureActs} from '../docs/pocket.js';
import {CONTROL,Rover,LEASE,follow} from '../docs/rover.js';
import {GESTURES,faceSignal,GestureHold} from '../docs/vision-geometry.js';
import {TerminalEyes,MOODS} from '../docs/terminal-eyes.js';
import {SCENES,sampleScene} from '../docs/idle-scenes.js';
import {ACTS,sampleAct} from '../docs/eye-acting.js';
import {LIFE,sampleLife} from '../docs/idle-life.js';

test('time, contact, cooldown and invalid saved state',()=>{
  let s=evolve({hurt:'bad'},'load',0);
  assert.equal(moodOf(s),'attentive');
  assert.equal(moodOf(evolve(s,'idle',3600000)),'sleepy');
  for(let i=0;i<2;i++)s=evolve(s,'poke',0);
  assert.equal(moodOf(s),'annoyed');
  assert.equal(evolve(s,'idle',1800000).hurt,18);
  for(let i=0;i<30;i++)s=evolve(s,'stroke',0);
  assert.equal(s.trust,100);assert.equal(s.hurt,0);
  assert.equal(pocketReply('Луми, танцуй!',s)[1],'dance');
});

test('gesture debounce and full mapping',()=>{
  const keys=Object.keys(GESTURES).sort();
  assert.equal(keys.length,11);
  assert.deepEqual(Object.keys(gestureActs).sort(),keys);
  for(const key of keys)assert.ok(ACTS.some(a=>a.id===gestureActs[key]));
  const hold=new GestureHold();
  assert.deepEqual([0,500,1300,1800].map(t=>hold.update('peace',t)),['','','peace','']);
});

test('a mirrored wink affects just one eyelid',()=>{
  const eye=new TerminalEyes();
  const p=eye.target('attentive',null,null,null,{screenBlinkLeft:1});
  assert.ok(p.L.lidTop>.8 && p.R.lidTop===0);
  assert.equal(faceSignal({}),null);
  const f=faceSignal({faceLandmarks:[[{}, {x:.15,y:.5}]]});
  assert.ok(f.x>0 && f.y===0);
});

test('catalog sizes, unique IDs and finite key poses',()=>{
  const life=LIFE.filter(l=>l.label);
  assert.deepEqual([MOODS.length,ACTS.length,SCENES.length,life.length],[17,20,24,12]);
  for(const [items,sample] of [[SCENES,sampleScene],[ACTS,sampleAct],[life,sampleLife]]){
    assert.equal(new Set(items.map(i=>i.id)).size,items.length);
    for(const entry of items){
      const d=entry.duration??entry.dur[1];
      for(const ratio of [0,.25,.5,.75,1]){
        const v=sample(entry.id,d*ratio,d,{x:10,y:2,x2:0,y2:0,dir:1,chain:true});
        for(const n of Object.values(v)) if(typeof n==='number') assert.ok(Number.isFinite(n),entry.id);
      }
    }
  }
});

const packet=(seq,left=.5,right=.5,ttl=LEASE)=>({seq,left,right,ttl});
test('positive means forward, right is clockwise, timeout stops',()=>{
  const r=new Rover();
  assert.ok(r.accept(packet(0,...CONTROL.forward),0));
  r.step(50,.05);assert.ok(r.y<0 && r.x===0);
  const old=r.y;
  r.step(251,.05);assert.equal(r.y,old);assert.equal(r.left,0);
  assert.ok(r.accept(packet(1,...CONTROL.right),300));
  r.step(340,.04);assert.ok(r.angle>0 && r.y===old);
});
test('bad packets, replay and long pauses stop both tracks',()=>{
  for(const bad of [null,packet(0),packet(1,2),packet(2,.5,NaN),packet(3,1,1,251)]){
    const r=new Rover();r.accept(packet(0),0);
    assert.equal(r.accept(bad,5),false);assert.equal(r.left,0);assert.equal(r.right,0);
    r.accept(packet(4),10);r.step(30,.15);assert.equal(r.left,0);
  }
});
test('face steering is rotational only and stops on stale data',()=>{
  assert.deepEqual(follow(null,2),[0,0]);
  assert.deepEqual(follow({x:-1},251),[0,0]);
  assert.deepEqual(follow({x:.03},10),[0,0]);
  const [a,b]=follow({x:.7},12);assert.ok(a>0 && a===-b);
});
