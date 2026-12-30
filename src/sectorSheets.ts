import {paintSector} from './sectorPaint'

function sheet(size:number){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 return canvas
}
function prepare():Promise<ImageData[]|undefined>{
 if(typeof OffscreenCanvas==='undefined'||typeof Worker==='undefined')return Promise.resolve(undefined)
 return new Promise(resolve=>{
  try{
   const worker=new Worker(new URL('./sector.worker.ts',import.meta.url),{type:'module'})
   const timer=setTimeout(()=>finish(),2200)
   function finish(images?:ImageData[]){
    clearTimeout(timer)
    worker.terminate()
    resolve(images)
   }
   worker.onmessage=e=>finish(e.data)
   worker.onerror=e=>{e.preventDefault();finish()}
   worker.onmessageerror=()=>finish()
  }catch{resolve(undefined)}
 })
}
// Start alongside engine initialisation. Release transferred pixels after upload.
let pending=typeof document==='undefined'?undefined:prepare()
export async function sectorSheets(){
 const images=await pending
 pending=undefined
 performance.mark(images?'sector-worker':'sector-fallback')
 return (images??paintSector(sheet)).map(image=>{
  const canvas=sheet(image.width)
  canvas.getContext('2d')!.putImageData(image,0,0)
  return canvas
 })
}
