import {expect,it} from 'vitest'
import {detour,type Point} from './detour'

const start={x:0,z:0},end={x:5,z:0}
it('walks directly across clear ground',()=>{
 expect(detour(start,end,()=>true).next()).toEqual({done:true,value:[end]})
})
it('sweeps every leg around a solid obstacle',()=>{
 const clear=(a:Point,b:Point)=>{
  const dx=b.x-a.x,dz=b.z-a.z
  const t=Math.max(0,Math.min(1,((2-a.x)*dx-a.z*dz)/(dx*dx+dz*dz)))
  return Math.hypot(a.x+dx*t-2,a.z+dz*t)>1
 }
 const route=detour(start,end,clear)
 let step=route.next()
 expect(step.done).toBe(false)
 while(!step.done)step=route.next()
 expect(step.value.at(-1)).toEqual(end)
 let current=start
 for(const next of step.value){expect(clear(current,next)).toBe(true);current=next}
})
it('stops trying when the destination is enclosed',()=>{
 const route=detour(start,end,(_a,b)=>Math.hypot(b.x-end.x,b.z-end.z)>1)
 let n=0,step=route.next()
 while(!step.done){n++;step=route.next()}
 expect(n).toBeLessThanOrEqual(180)
 expect(step.value).toEqual([])
})
