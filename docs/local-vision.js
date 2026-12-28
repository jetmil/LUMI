import {createVisionEngine} from './vision-engine.js';
import {classifyGesture,faceSignal,GestureHold,GESTURES} from './vision-geometry.js';
export class LocalVision {
  constructor({onFace=()=>{},onGesture=()=>{},onStatus=()=>{}}={}){
    this.onFace=onFace;this.onGesture=onGesture;this.onStatus=onStatus;this.epoch=0;this.debug={active:false,ready:false,frames:0,face:false,lastFaceAt:0,gesture:'',inferenceMs:0,intervalMs:120,error:''};
  }
  async start(video,{mirrored=true,hands=true}={}){
    this.mirrored=mirrored;
    this.stop();const epoch=++this.epoch;this.video=video;this.hold=new GestureHold();this.debug={active:true,ready:false,frames:0,face:false,lastFaceAt:0,gesture:'',inferenceMs:0,intervalMs:120,error:''};
    this.onStatus('Готовлю зрение на телефоне…');
    try{
      const engine=await createVisionEngine({hands});
      if(epoch!==this.epoch){engine.close();return;}
      this.engine=engine;this.debug.ready=true;this.debug.backend=engine.kind;this.onStatus('Слежу за лицом · всё на телефоне');
      if(epoch===this.epoch)this.tick(epoch);
    }catch(error){if(epoch===this.epoch)this.fail(String(error.message||error));}
  }
  result(result){
    this.inFlight=false;this.debug.frames++;this.debug.inferenceMs=Math.round(result.elapsed);
    this.debug.intervalMs=Math.max(this.engine?.kind==='main'?150:65,Math.min(500,result.elapsed*1.2));
    const now=performance.now(),face=faceSignal(result.face);
    if(face&&!this.mirrored)face.x=-face.x;
    if(face){face.screenBlinkLeft=this.mirrored?face.blinkLeft:face.blinkRight;face.screenBlinkRight=this.mirrored?face.blinkRight:face.blinkLeft;}
    this.debug.face=!!face;if(face)this.debug.lastFaceAt=now;
    this.onFace(face);
    if(result.hands!==null){
      const gesture=this.hold.update(classifyGesture(result.hands?.[0]),now);
      if(gesture){this.debug.gesture=gesture;this.onGesture(gesture,GESTURES[gesture]);}
    }
  }
  async tick(epoch){
    if(epoch!==this.epoch)return;
    const video=this.video;
    if(!document.hidden&&!this.inFlight&&video?.readyState>=2&&video.videoWidth){
      this.inFlight=true;
      try{
        const width=Math.min(320,video.videoWidth),height=Math.round(width*video.videoHeight/video.videoWidth);
        const bitmap=await createImageBitmap(video,{resizeWidth:width,resizeHeight:height,resizeQuality:'low'});
        if(epoch!==this.epoch){bitmap.close();return;}
        const result=await this.engine.process(bitmap,performance.now());if(epoch===this.epoch)this.result(result);
      }catch(error){this.inFlight=false;this.fail(String(error.message||error));return;}
    }
    this.timer=setTimeout(()=>this.tick(epoch),this.debug.intervalMs);
  }
  fail(message){this.stop();this.debug.error=message;this.onStatus('Слежение недоступно. Камера продолжает работать.');}
  stop(){++this.epoch;clearTimeout(this.timer);this.engine?.close();this.engine=null;this.inFlight=false;this.video=null;this.debug.active=false;this.debug.ready=false;this.debug.face=false;this.onFace(null);}
}
