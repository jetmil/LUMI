// SHA-256 pins apply to the decoded bytes. Third-party binaries are never in Git.
const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.1/';
const tasks = 'https://storage.googleapis.com/mediapipe-models/';
const wasm = 'wasm/vision_wasm_';
const files = [
  ['vision_bundle.js','f0872a70b45c5bb7bdb8b497eb5011057064c797a988caccb4eac46ab79d3dc4'],
  [wasm+'internal.js','6522286aa32dd93eff17c3da002b0649516f87abfec7a80b5bfe5c9625caa5f8'],
  [wasm+'internal.wasm','0e101a010e262ef8e78f22e3c95b60a9705fd06962753c9acd6356d9fb56b7bd'],
  [wasm+'nosimd_internal.js','942654dbdcebce08ea039af23d18e58bebf23c8607d74023d2df7071c8a7b638'],
  [wasm+'nosimd_internal.wasm','c9b1b69bb87baf9e529254d8559dcbcf4c5a9c0eda84f56a12f17d675335ec9c'],
  [wasm+'module_internal.js','539a4386fd12d0723d6e900ec80467d168ba7290dda2f79e77a2181b8e906115'],
  [wasm+'module_internal.wasm','3b57e4b55ac6346bf940212e3e11250b308a6a474077385e2f527b119cf74525']
].map(([name,sha])=>['vendor/mediapipe/'+name,cdn+name,sha]);
for (const [name,sha] of [
  ['face_landmarker','64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'],
  ['hand_landmarker','fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1']
]) files.push(['models/'+name+'.task',tasks+name+'/'+name+'/float16/1/'+name+'.task',sha]);

export async function prepareVision(progress,signal) {
  if (!navigator.serviceWorker?.controller || !window.caches)
    throw Error('Для камеры открой Луми на HTTPS или localhost и обнови страницу.');
  const cache=await caches.open('lumi-vision-1.1.1-1');
  for(const [index,[key,url,hash]] of files.entries()){
    if(signal.aborted) throw Error('Отменено');
    progress('Подготовка зрения · '+(index+1)+' из '+files.length);
    const local=await cache.match(key);
    const response=local ?? await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal});
    if(!response.ok) throw Error('Не удалось получить модель. Проверь подключение.');
    const bytes=await response.arrayBuffer();
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==hash)
      throw Error('Содержимое модели изменилось. Запуск отменён.');
    const mime=key.endsWith('.js')?'text/javascript':key.endsWith('.wasm')?'application/wasm':'application/octet-stream';
    if(!local) await cache.put(key,new Response(bytes,{headers:{'Content-Type':mime}}));
  }
}
