import {Vector3} from 'three'
import {it,expect} from 'vitest'
import {AtlasFrame} from './atlasFrame'

it('anchors the reused hallway at the facade and restores street coordinates',()=>{
 const frame=new AtlasFrame(),p=new Vector3(1,3,-4)
 const pos=frame.locate(['Łucznicza 41',-21.75,1.79],undefined,p)
 expect(pos.x).toBe(-20.75)
 expect(pos.z).toBeCloseTo(-3.71)
 expect(frame.locate(undefined,undefined,p)).toEqual(p)
})
it('rotates players and pinned meetings together at a side entrance',()=>{
 const frame=new AtlasFrame(),p=new Vector3(1,3,-4)
 const pos=frame.locate(['test',10,20],-Math.PI/2,p)
 expect(pos.x).toBeCloseTo(4.5)
 expect(pos.z).toBeCloseTo(19)
 const pin={id:0,hall:42,x:1,z:-2,until:100}
 const fixed=frame.meeting(pin)!
 expect(fixed.x).toBeCloseTo(6.5)
 const [dot]=frame.peers([{id:0,dx:0,dz:2,visible:true}])
 expect(dot.dx).toBeCloseTo(2)
 expect(dot.dz).toBeCloseTo(0)
 frame.locate(['test',10,20],-Math.PI/2,p.set(0,0,0))
 expect(frame.meeting(pin)).toBe(fixed)
})
