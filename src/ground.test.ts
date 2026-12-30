import {it,expect} from 'vitest'
import {AlwaysDepth,Mesh,MeshStandardMaterial,PlaneGeometry,Vector3} from 'three'
import {groundLayer,shadowAnchor} from './ground'
import {frameBudget} from './frameBudget'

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
