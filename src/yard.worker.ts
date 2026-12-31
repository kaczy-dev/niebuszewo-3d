import {paintYard,type YardJob} from './yardPaint'
self.onmessage=({data:{size,seed}}:MessageEvent<{size:YardJob,seed:number}>)=>{
 const width=size==='leaves'?512:size==='crown'?256:size
 const canvas=new OffscreenCanvas(width,width)
 const c=canvas.getContext('2d',{willReadFrequently:true})!
 const end=paintYard(c,size,seed)
 const pixels=c.getImageData(0,0,width,width)
 self.postMessage({size,end,pixels},{transfer:[pixels.data.buffer]})
}
