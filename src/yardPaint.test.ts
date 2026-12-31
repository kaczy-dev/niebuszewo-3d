import {yardPainter} from './yardPainter'
import {expect,it,vi} from 'vitest'
import {afterPaint,paintYard} from './yardPaint'

it('preserves the estate random sequence after concrete, foliage and playground sand',()=>{
 const ctx={
  ellipse(){},beginPath(){},moveTo(){},quadraticCurveTo(){},stroke(){},fill(){},
  fillRect(){},createRadialGradient:()=>({addColorStop(){}}),
  getImageData:(_:number,__:number,w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(){}
 } as unknown as CanvasRenderingContext2D
 let seed=1885356232
 for(const size of [512,'leaves','crown',256] as const){
  const next=paintYard(ctx,size,seed)
  expect(afterPaint(seed,size)).toBe(next)
  seed=next
 }
})

it('delivers both 512px textures independently even when foliage finishes first',async()=>{
 const worker={postMessage:vi.fn(),terminate:vi.fn(),onmessage:undefined as Worker['onmessage']|undefined}
 vi.stubGlobal('Worker',class {constructor(){return worker}})
 vi.stubGlobal('OffscreenCanvas',class {})
 try{
  const painter=yardPainter()
  const concrete={putImageData:vi.fn()},leaves={putImageData:vi.fn()}
  const first=painter.draw(concrete as unknown as CanvasRenderingContext2D,512,123)
  const second=painter.draw(leaves as unknown as CanvasRenderingContext2D,'leaves',first)
  const done=painter.ready()
  const receive=worker.onmessage!.bind(worker as unknown as Worker)
  receive(new MessageEvent('message',{data:{size:'leaves',end:second,pixels:'green'}}))
  expect(leaves.putImageData).toHaveBeenCalledWith('green',0,0)
  expect(concrete.putImageData).not.toHaveBeenCalled()
  expect(worker.terminate).not.toHaveBeenCalled()
  receive(new MessageEvent('message',{data:{size:512,end:first,pixels:'grey'}}))
  await done
  expect(concrete.putImageData).toHaveBeenCalledWith('grey',0,0)
  expect(worker.terminate).toHaveBeenCalledOnce()
 }finally{vi.unstubAllGlobals()}
})
