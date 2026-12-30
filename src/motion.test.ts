import {it,expect} from 'vitest'
import {Vector3} from 'three'
import {motion} from './motion'

const dt=1/60
function drive(m:ReturnType<typeof motion>,x:number,ground=true,grip=1){
 const v=new Vector3(x,0,0)
 const jump=m.update(dt,v,0,ground,true,grip,false,false)
 m.resolve(v,dt,0)
 return jump
}
it('accelerates, turns and brakes without crossing zero',()=>{
 const m=motion()
 drive(m,7)
 expect(m.speed).toBeGreaterThan(0)
 expect(m.speed).toBeLessThan(1)
 for(let i=0;i<30;i++)drive(m,7)
 expect(m.speed).toBeCloseTo(7)
 expect(m.facing).toBeCloseTo(-Math.PI/2)
 for(let i=0;i<16;i++)drive(m,0)
 expect(m.speed).toBeCloseTo(0)
})
it('limits midair steering and preserves momentum on snow',()=>{
 const m=motion()
 for(let i=0;i<30;i++)drive(m,7)
 drive(m,-7,false)
 expect(m.speed).toBeGreaterThan(6.8)
 drive(m,0,true,.62)
 expect(m.speed).toBeGreaterThan(6.5)
 m.reset(1)
 expect(m.speed).toBe(0)
})
it('buffers one jump on landing and allows a short late jump',()=>{
 const m=motion()
 m.jump()
 expect(drive(m,0,false)).toBe(false)
 expect(drive(m,0)).toBe(true)
 expect(drive(m,0,false)).toBe(false)
 drive(m,0)
 m.jump()
 expect(drive(m,0,false)).toBe(true)
 m.jump()
 for(let i=0;i<15;i++)expect(drive(m,0,false)).toBe(false)
 expect(drive(m,0)).toBe(false)
})

it('slides from sprint with existing momentum until released',()=>{
 const m=motion(),pose:Record<string,number>={}
 for(let i=0;i<32;i++)drive(m,7)
 const v=new Vector3(-1.8,0,0)
 m.update(dt,v,0,true,true,1,true,false)
 m.animate(pose,true)
 expect(pose.skid).toBe(1)
 expect(v.x).toBeGreaterThan(6*dt)
 drive(m,0);m.animate(pose,true)
 expect(pose.skid).toBe(0)
})

it('slides along diagonal walls without rebuilding blocked momentum',()=>{
 const m=motion(),v=new Vector3()
 for(let i=0;i<30;i++)drive(m,6)
 m.resolve({x:3*dt,z:3*dt},dt,0)
 m.update(dt,v.set(3,0,3),0,true,true,1,false,false)
 expect(v.x/dt).toBeCloseTo(3)
 expect(v.z/dt).toBeCloseTo(3)
 m.reset(0)
 m.resolve({x:1,z:0},dt,0)
 m.update(dt,v.setScalar(0),0,true,true,1,false,false)
 expect(v.length()).toBe(0)
})
