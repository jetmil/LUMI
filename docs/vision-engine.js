/* Prefer a worker. Some WebKit builds lack OffscreenCanvas inside workers. */
const BASE=new URL('./',import.meta.url);
let library;
async function loadLibrary(){
  if(window.Vision)return window.Vision;
  library??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('vendor/mediapipe/vision_bundle.js',BASE);script.onload=()=>resolve(window.Vision);script.onerror=()=>{library=null;reject(Error('Vision library unavailable'));};document.head.append(script);});
  return library;
}

async function mainEngine(hands){
  const Vision=await loadLibrary();
  const files=await Vision.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm',BASE).href);
  const options=name=>({canvas:document.createElement('canvas'),baseOptions:{modelAssetPath:new URL('models/'+name+'_landmarker.task',BASE).href,delegate:'CPU'},runningMode:'VIDEO'});
  const face=await Vision.FaceLandmarker.createFromOptions(files,{...options('face'),numFaces:1,minFaceDetectionConfidence:.55,minFacePresenceConfidence:.55,minTrackingConfidence:.55,outputFaceBlendshapes:true});
  let hand;
  try{if(hands)hand=await Vision.HandLandmarker.createFromOptions(files,{...options('hand'),numHands:1,minHandDetectionConfidence:.7,minHandPresenceConfidence:.7,minTrackingConfidence:.65});}
  catch(error){face.close();throw error;}
  const canvas=document.createElement('canvas'),context=canvas.getContext('2d');let lastHand=-Infinity,closed=false;
  return {kind:'main',async process(bitmap,timestamp){
    const started=performance.now();
    try{if(closed)throw Error('Vision stopped');canvas.width=bitmap.width;canvas.height=bitmap.height;context.drawImage(bitmap,0,0);const result=face.detectForVideo(canvas,timestamp);let foundHands=null;if(hand&&timestamp-lastHand>=450){lastHand=timestamp;foundHands=hand.detectForVideo(canvas,timestamp).landmarks;}return {face:{faceLandmarks:result.faceLandmarks,faceBlendshapes:result.faceBlendshapes},hands:foundHands,elapsed:performance.now()-started};}
    finally{bitmap.close();}
  },close(){if(closed)return;closed=true;face.close();hand?.close();}};
}

export async function createVisionEngine({hands=false}={}){
  let worker;
  try{
    worker=new Worker(new URL('vision-worker.js',BASE));
    let pending=null,closed=false;
    const request=(message,transfer=[])=>new Promise((resolve,reject)=>{
      if(closed){reject(Error('Vision stopped'));return;}
      const timer=setTimeout(()=>{pending=null;reject(Error('Vision initialization timed out'));},45000);
      pending={resolve:value=>{clearTimeout(timer);pending=null;resolve(value);},reject:error=>{clearTimeout(timer);pending=null;reject(error);}};
      worker.postMessage(message,transfer);
    });
    worker.onmessage=event=>{const value=event.data;if(value.type==='error')pending?.reject(Error(value.message));else pending?.resolve(value);};
    worker.onerror=event=>{event.preventDefault();pending?.reject(Error(event.message||'Vision worker unavailable'));};
    await request({type:'init',hands});
    return {kind:'worker',process:(bitmap,timestamp)=>request({type:'frame',bitmap,timestamp},[bitmap]),close(){closed=true;worker.terminate();pending?.reject(Error('Vision stopped'));}};
  }catch{worker?.terminate();return mainEngine(hands);}
}
