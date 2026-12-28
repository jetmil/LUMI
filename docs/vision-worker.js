/* Verified models and WASM are served from the local cache after opt-in. */
importScripts('./vendor/mediapipe/vision_bundle.js');
let face,hand,canvas,context,lastHand=-Infinity;
self.onmessage=async event=>{
  const message=event.data;
  if(message.type==='init'){
    try{
      const files=await Vision.FilesetResolver.forVisionTasks(new URL('./vendor/mediapipe/wasm',self.location.href).href);
      face=await Vision.FaceLandmarker.createFromOptions(files,{canvas:new OffscreenCanvas(1,1),baseOptions:{modelAssetPath:new URL('./models/face_landmarker.task',self.location.href).href,delegate:'CPU'},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.55,minFacePresenceConfidence:.55,minTrackingConfidence:.55,outputFaceBlendshapes:true});
      if(message.hands)hand=await Vision.HandLandmarker.createFromOptions(files,{canvas:new OffscreenCanvas(1,1),baseOptions:{modelAssetPath:new URL('./models/hand_landmarker.task',self.location.href).href,delegate:'CPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.7,minHandPresenceConfidence:.7,minTrackingConfidence:.65});
      self.postMessage({type:'ready'});
    }catch(error){self.postMessage({type:'error',message:String(error.message||error).slice(0,250)});}
    return;
  }
  if(message.type!=='frame')return;
  const bitmap=message.bitmap;
  const started=performance.now();
  try{
    if(!face)throw Error('Local vision is not ready');
    if(!canvas){canvas=new OffscreenCanvas(bitmap.width,bitmap.height);context=canvas.getContext('2d');}
    if(canvas.width!==bitmap.width||canvas.height!==bitmap.height){canvas.width=bitmap.width;canvas.height=bitmap.height;}
    context.drawImage(bitmap,0,0);
    const f=face.detectForVideo(canvas,message.timestamp);
    let hands=null;
    if(hand&&message.timestamp-lastHand>=450){lastHand=message.timestamp;hands=hand.detectForVideo(canvas,message.timestamp).landmarks;}
    self.postMessage({type:'result',face:{faceLandmarks:f.faceLandmarks,faceBlendshapes:f.faceBlendshapes},hands,elapsed:performance.now()-started});
  }catch(error){self.postMessage({type:'error',message:String(error.message||error).slice(0,250)});}
  finally{bitmap.close();}
};
