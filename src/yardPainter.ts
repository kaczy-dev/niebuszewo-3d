import {paintYard,afterPaint,type YardSize} from './yardPaint'

export function yardPainter(){
 let worker:Worker|undefined
 const jobs=new Map<YardSize,{c:CanvasRenderingContext2D,seed:number}>()
 let resolve:()=>void
 const done=new Promise<void>(ok=>resolve=ok)
 function finish(){
  worker?.terminate()
  worker=undefined
  resolve()
 }
 function fallback(){
  for(const [size,{c,seed}] of jobs)paintYard(c,size,seed)
  jobs.clear()
  finish()
 }
 if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
  try{
   worker=new Worker(new URL('./yard.worker.ts',import.meta.url),{type:'module'})
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.onmessageerror=fallback
   worker.onmessage=({data:{size,end,pixels}})=>{
    const job=jobs.get(size)
    if(!job)return
    if(end!==afterPaint(job.seed,size))return fallback()
    job.c.putImageData(pixels,0,0)
    jobs.delete(size)
    if(!jobs.size)finish()
   }
  }catch{fallback()}
 }
 return {
  draw(c:CanvasRenderingContext2D,size:YardSize,seed:number){
   if(!worker)return paintYard(c,size,seed)
   jobs.set(size,{c,seed})
   try{worker.postMessage({size,seed})}catch{fallback()}
   return afterPaint(seed,size)
  },
  async ready(){
   if(!worker)return
   const timeout=setTimeout(fallback,2200)
   await done
   clearTimeout(timeout)
  }
 }
}
