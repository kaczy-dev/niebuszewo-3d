import {expect,it,vi} from 'vitest'
import {Group,Scene,Vector3} from 'three'
import {pedestrians} from './walkers'
vi.mock('./people',async()=>{
 const {Group}=await import('three')
 return {person:()=>new Group()}
})
function setup(){
 const scene=new Scene(),step=pedestrians(scene)
 const feet=new Vector3(6,0,3),peer=new Group()
 peer.position.copy(feet)
 const advance=(frames:number,gesture=0,rain=false)=>{
  for(let i=0;i<frames;i++)step(1/60,feet,rain,gesture,[peer])
 }
 return {advance,feet,peer,npc:scene.children[0].userData}
}
it('responds to a wave beyond spontaneous greeting distance',()=>{
 const {advance,npc}=setup()
 advance(24,1)
 expect(npc.wave).toBe(true)
 advance(90,1)
 expect(npc.wave).toBe(false)
})
it('joins a dance after watching and resumes the route when it stops',()=>{
 const {advance,npc}=setup()
 advance(20,2)
 expect(npc.dance).toBe(false)
 advance(60,2)
 expect(npc.dance).toBe(true)
 advance(100)
 expect(npc.dance).toBe(false)
 expect(npc.speed).toBeGreaterThan(.5)
})
it('reacts only to visible peers and stops dancing in rain',()=>{
 const {advance,feet,peer,npc}=setup()
 feet.set(20,0,10)
 peer.userData.dance=true
 peer.visible=false
 advance(60)
 expect(npc.dance).toBe(false)
 peer.position.x=4
 peer.visible=true
 advance(70)
 expect(npc.dance).toBe(true)
 advance(1,0,true)
 expect(npc.dance).toBe(false)
})
