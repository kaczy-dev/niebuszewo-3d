import {expect,it} from 'vitest'
import {BoxGeometry,Color,Group,Matrix4,MeshStandardMaterial,Vector3} from 'three'
import {vehicles} from './vehicles'
import {Box3,Scene} from 'three'
import {rigidParts} from './rigidParts'

it('keeps local transforms and colours independent across moving assemblies',()=>{
 const parts=rigidParts(new BoxGeometry(),new MeshStandardMaterial())
 const a=new Group(),b=new Group()
 parts.add(0xffaa11,1,2,3,2,4,1).rotation.z=Math.PI/2
 parts.add(0xababab,4,5,6,1,1,1)
 const car=parts.finish(a)
 parts.add(0x223344,0,0,0,1,1,1)
 const scooter=parts.finish(b)
 expect(car.count).toBe(2)
 expect(scooter.count).toBe(1)
 const color=new Color(),matrix=new Matrix4()
 car.getColorAt(0,color)
 expect(color.getHex()).toBe(0xffaa11)
 a.position.set(-42,0,0);a.updateMatrixWorld()
 car.getMatrixAt(0,matrix)
 const corner=new Vector3(1,0,0).applyMatrix4(matrix).applyMatrix4(car.matrixWorld)
 expect(corner.toArray()).toEqual([-41,4,3])
})

it('keeps the bodywork inside each vehicle footprint',()=>{
 const scene=new Scene()
 vehicles(scene)
 const [car,scooter]=scene.children.map(model=>new Box3().setFromObject(model).getSize(new Vector3()))
 expect(car.x).toBeCloseTo(1.81,1)
 expect(car.z).toBeCloseTo(3.53,1)
 expect(scooter.z).toBeCloseTo(1.368,1)
 expect(scooter.y).toBeLessThan(1.3)
})

it('brakes through held throttle and takes longer to stop on snow',()=>{
 function stop(grip:number){
  const fleet=vehicles(new Scene()),v=new Vector3()
  fleet.mount(0)
  for(let i=0;i<60;i++)fleet.drive(1,0,1/60,v)
  let distance=0
  for(let i=0;i<90;i++){
   fleet.drive(1,0,1/60,v,true,grip)
   distance+=v.length()
  }
  expect(fleet.kmh).toBe(0)
  return distance
 }
 expect(stop(.62)).toBeGreaterThan(stop(1)*1.5)
})
it('keeps steering stable at speed and changes direction when reversing',()=>{
 const fleet=vehicles(new Scene()),v=new Vector3()
 fleet.mount(0)
 expect(fleet.drive(0,1,1,v)).toBe(0)
 for(let i=0;i<180;i++)fleet.drive(1,0,1/60,v)
 let angle=0
 for(let i=0;i<60;i++)angle=fleet.drive(1,1,1/60,v)
 expect(angle).toBeLessThan(-.3)
 expect(angle).toBeGreaterThan(-.6)
 fleet.mount(0)
 expect(fleet.drive(-1,1,1/60,v)).toBeGreaterThan(0)
})
