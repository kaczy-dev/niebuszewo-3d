import {beforeAll,afterEach,expect,it,vi} from 'vitest'
import R from '@dimforge/rapier3d-compat'
import {Group,PerspectiveCamera,Scene,Vector3} from 'three'
import {tapWalk} from './tapWalk'

beforeAll(async()=>{await R.init()})
let world:R.World
afterEach(()=>{world.free();vi.unstubAllGlobals()})
function fixture(blocked=false){
 vi.stubGlobal('innerWidth',390)
 vi.stubGlobal('innerHeight',844)
 const feet=new Vector3(2.4,25.92,-1.3),scene=new Scene(),camera=new PerspectiveCamera(65,390/844,.05,60)
 const actor=new Group()
 actor.position.set(-1.43,25.92,-.86)
 actor.userData.hallResident='9/1'
 camera.position.copy(feet);camera.position.y+=1.55
 camera.lookAt(actor.position.clone().add(new Vector3(0,1.35,0)))
 world=new R.World({x:0,y:-9.81,z:0})
 const collider=world.createCollider(R.ColliderDesc.capsule(.57,.29).setTranslation(feet.x,feet.y+.95,feet.z))
 world.createCollider(R.ColliderDesc.cuboid(3.4,.09,1.7).setTranslation(0,feet.y-.09,-1.7))
 if(blocked)world.createCollider(R.ColliderDesc.cuboid(.1,1.44,1.7).setTranslation(0,feet.y+1.44,-1.7))
 world.step()
 const walk=tapWalk(scene,camera,world,collider,feet,vi.fn())
 walk.select(195,422,[actor])
 return {walk,actor,feet}
}

it('approaches at landing height and keeps the selected resident until departure',()=>{
 const {walk,actor,feet}=fixture()
 expect(walk.resident).toBe(actor)
 expect(walk.target![1]).toBeCloseTo(25.985)
 const wish=new Vector3()
 for(let n=0;n<150&&walk.active;n++){
  walk.drive(1/60,wish.setScalar(0),3,1)
  feet.addScaledVector(wish,1/60)
 }
 expect(walk.active).toBe(false)
 expect(walk.resident).toBeUndefined()
 expect(walk.focus).toBe(actor)
 expect(feet.distanceTo(actor.position)).toBeLessThan(1.6)
 feet.x+=2
 expect(walk.focus).toBeUndefined()
})

it('rejects a tap behind a solid wall',()=>{
 const {walk}=fixture(true)
 expect(walk.focus).toBeUndefined()
 expect(walk.active).toBe(false)
})

it('cancels the approach when a pooled rig changes floor',()=>{
 const {walk,actor}=fixture()
 actor.userData.hallResident='7/1'
 expect(walk.focus).toBeUndefined()
 expect(walk.active).toBe(false)
})
it('sweeps the basement capsule below street level and goes around the pool table',()=>{
 const {walk,feet,camera}=cellar()
 const end=new Vector3(0,-8,-25.5)
 camera.position.set(0,-4,-22.6)
 camera.lookAt(end)
 walk.select(195,422)
 expect(walk.active).toBe(true)
 const wish=new Vector3()
 let widest=0
 for(let n=0;n<340&&walk.active;n++){
  walk.drive(1/60,wish.setScalar(0),3,1)
  feet.addScaledVector(wish,1/60)
  if(Math.abs(feet.z+22.6)<1.55)widest=Math.max(widest,Math.abs(feet.x))
 }
 expect(widest).toBeGreaterThan(1.1)
 expect(feet.distanceTo(end)).toBeLessThan(.2)
})

function cellar(){
 vi.stubGlobal('innerWidth',390)
 vi.stubGlobal('innerHeight',844)
 const feet=new Vector3(0,-8,-20.1),camera=new PerspectiveCamera(65,390/844,.05,60)
 world=new R.World({x:0,y:-9.81,z:0})
 const collider=world.createCollider(R.ColliderDesc.capsule(.57,.29).setTranslation(0,-7.14,-20.1))
 world.createCollider(R.ColliderDesc.cuboid(7,.1,6).setTranslation(0,-8.1,-22))
 world.createCollider(R.ColliderDesc.cuboid(.825,.43,1.575).setTranslation(0,-7.57,-22.6))
 world.step()
 return {feet,camera,walk:tapWalk(new Scene(),camera,world,collider,feet,vi.fn())}
}

it('routes from the cellar stairhead through the lower landing before turning',()=>{
 const {walk,feet,camera}=cellar()
 feet.set(0,-6.27,-16.55)
 camera.position.set(0,-5,-16.55)
 camera.lookAt(3,-8,-20.1)
 walk.select(195,422)
 const wish=new Vector3()
 walk.drive(1/60,wish,3,1)
 expect(wish.z).toBeLessThan(-2)
 expect(wish.x).toBeCloseTo(0)
})
