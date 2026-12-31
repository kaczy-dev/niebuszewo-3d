import {expect,it} from 'vitest'
import {afterPaint,paintYard} from './yardPaint'

it('preserves the estate random sequence after concrete and playground sand',()=>{
 const ctx={
  fillRect(){},createRadialGradient:()=>({addColorStop(){}}),
  getImageData:(_:number,__:number,w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData(){}
 } as unknown as CanvasRenderingContext2D
 let seed=1885356232
 for(const size of [512,256] as const){
  const next=paintYard(ctx,size,seed)
  expect(afterPaint(seed,size)).toBe(next)
  seed=next
 }
})
