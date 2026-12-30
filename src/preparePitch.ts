// Complete the seeded surface off the main thread while Rapier and WebGL start.
// A blocked worker or an unsupported canvas falls back to the same painter.
export function preparePitch(mobile:boolean):Promise<ImageData|undefined>{
 if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined')return Promise.resolve(undefined)
 return new Promise(resolve=>{
  try{
   const worker=new Worker(new URL('./pitch.worker.ts',import.meta.url),{type:'module'})
   const timer=setTimeout(()=>finish(),2200)
   function finish(image?:ImageData){
    clearTimeout(timer)
    worker.terminate()
    resolve(image)
   }
   worker.onmessage=e=>finish(e.data)
   worker.onerror=e=>{e.preventDefault();finish()}
   worker.onmessageerror=()=>finish()
   worker.postMessage(mobile)
  }catch{resolve(undefined)}
 })
}
