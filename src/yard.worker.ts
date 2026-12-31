import {paintYard,type YardSize} from './yardPaint'
self.onmessage=({data:{size,seed}}:MessageEvent<{size:YardSize,seed:number}>)=>{
 const canvas=new OffscreenCanvas(size,size)
 const c=canvas.getContext('2d',{willReadFrequently:true})!
 const end=paintYard(c,size,seed)
 const pixels=c.getImageData(0,0,size,size)
 self.postMessage({size,end,pixels},{transfer:[pixels.data.buffer]})
}
