import {pitchPaint} from './pitchPaint'
self.onmessage=({data:mobile})=>{
 const density=mobile?32:48
 const canvas=new OffscreenCanvas(24*density,36*density)
 const image=pitchPaint(canvas.getContext('2d',{willReadFrequently:true})!,true)
 self.postMessage(image,{transfer:[image.data.buffer]})
}
