import {it,expect} from 'vitest'
import {AlwaysDepth,Mesh,MeshStandardMaterial,PlaneGeometry,Vector3} from 'three'
import {groundLayer,shadowAnchor,shadeUV} from './ground'
import {frameBudget,shadowSchedule} from './frameBudget'

it('paints lawns, snow, streets and paths between sky and solids',()=>{
 let order=-5
 for(const y of [0,.003,.005,.008,.012,.014,.017,.021]){
  const mesh=new Mesh(new PlaneGeometry(),new MeshStandardMaterial())
  groundLayer(mesh,y)
  expect(mesh.renderOrder).toBeGreaterThan(order)
  expect(mesh.renderOrder).toBeLessThan(0)
  expect(mesh.material.depthFunc).toBe(AlwaysDepth)
  expect(mesh.material.depthWrite).toBe(true)
  order=mesh.renderOrder
 }
})
it('moves the shadow map by whole texels at the old 4 metre threshold',()=>{
 const anchor=shadowAnchor(),target=new Vector3(),sun=new Vector3(34,43,22)
 const texel=88/2048
 const right=new Vector3().crossVectors(new Vector3(0,1,0),sun).normalize()
 for(const x of [3.99,4,4.01,127.123]){
  const eye=new Vector3(x,1.63,-55)
  anchor(target,eye,sun,texel)
  expect(target.distanceTo(eye)).toBeLessThan(texel)
  const column=target.dot(right)/texel
  expect(column).toBeCloseTo(Math.round(column),7)
 }
})
it('does not resize after isolated slow frames or bounce between levels',()=>{
 const b=frameBudget()
 for(const fps of [22,44,55,25,30])b.sample(fps)
 expect(b.scale).toBe(.88)
 for(const fps of [60,58,43,56,54,60,55,60])b.sample(fps)
 expect(b.scale).toBe(.88)
 b.sample(60)
 expect(b.scale).toBe(1)
})

it('limits sustained mobile pressure and restores one step at a time',()=>{
 const b=frameBudget()
 for(let i=0;i<12;i++)b.sample(23)
 expect(b.scale).toBe(.66)
 for(const scale of [.76,.88,1]){
  for(let i=0;i<5;i++)expect(b.sample(55)).toBe(false)
  expect(b.sample(55)).toBe(true)
  expect(b.scale).toBe(scale)
 }
})

it('aligns the ambient shade across transformed street and pavement sections',()=>{
 const tile=new Mesh(new PlaneGeometry(4,4))
 tile.rotation.x=-Math.PI/2;tile.position.set(12,.012,-17)
 const world=new Mesh(tile.geometry.clone().rotateX(-Math.PI/2).translate(12,.012,-17))
 shadeUV(tile);shadeUV(world)
 expect(tile.geometry.attributes.uv1.array).toEqual(world.geometry.attributes.uv1.array)
 expect(tile.geometry.attributes.uv1.getX(0)).toBeCloseTo(.5+10/360)
 expect(tile.geometry.attributes.uv1.getY(0)).toBeCloseTo(.5+19/360)
})

it('reacts to repeated long frames even when average FPS is high',()=>{
 const b=frameBudget()
 expect(b.sample(54,5)).toBe(false)
 expect(b.sample(56,0)).toBe(false)
 expect(b.sample(48,4)).toBe(false)
 expect(b.sample(46,4)).toBe(true)
 for(let i=0;i<8;i++)expect(b.sample(55,2)).toBe(false)
 expect(b.scale).toBe(.88)
})

it('reduces distant vegetation and shadow updates only after sustained pressure',()=>{
 const b=frameBudget()
 for(let i=0;i<3;i++)b.sample(27)
 expect(b.foliageRange).toBe(1)
 b.sample(27)
 expect(b.foliageRange).toBe(.84)
 expect(b.shadowInterval).toBe(4)
 for(let i=0;i<6;i++)b.sample(58)
 expect(b.foliageRange).toBe(1)
 expect(b.shadowInterval).toBe(3)
})

it('refreshes distant jumps immediately and bounds stale mobile shadows',()=>{
 const next=shadowSchedule()
 expect(next(true,0,0,3,false)).toBe(true)
 for(let i=0;i<5;i++)expect(next(true,1/60,.01,3,false)).toBe(false)
 expect(next(true,1/60,.01,3,false)).toBe(true)
 expect(next(true,1/60,2,3,false)).toBe(false)
 expect(next(true,1/60,18,3,false)).toBe(true)
 expect(next(true,.13,0,3,false)).toBe(true)
 expect(next(true,.01,0,3,true)).toBe(true)
 expect(next(false,.01,0,3,false)).toBe(true)
})
