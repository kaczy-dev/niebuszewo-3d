import {pitchPaint} from './pitchPaint'
const canvas=new OffscreenCanvas(1152,1728)
const image=pitchPaint(canvas.getContext('2d',{willReadFrequently:true})!,true)
self.postMessage(image,{transfer:[image.data.buffer]})
