import {it,expect} from 'vitest'
import {BoxGeometry,PlaneGeometry,InstancedMesh,MeshBasicMaterial,Object3D} from 'three'
import {plantBounds} from './plantBounds'

it('matches Three bounds for rotated, off-centre plant clusters with wind',()=>{
 for(const geo of [new BoxGeometry(),new PlaneGeometry()]){
  geo.translate(.13,.25,-.2)
  const mesh=new InstancedMesh(geo,new MeshBasicMaterial(),50)
  const part=new Object3D()
  for(let i=0;i<mesh.count;i++){
   part.position.set(i*1.3,Math.sin(i),i%7)
   part.rotation.set(i*.3,i*.5,i*.7)
   part.scale.set(.12+i*.01,1+i*.12,.91)
   part.updateMatrix()
   mesh.setMatrixAt(i,part.matrix)
  }
  mesh.computeBoundingBox();mesh.computeBoundingSphere()
  const box=mesh.boundingBox!.clone().expandByScalar(.26),sphere=mesh.boundingSphere!.clone()
  plantBounds(mesh,.26)
  expect(mesh.boundingSphere!.center.equals(sphere.center)).toBe(true)
  expect(mesh.boundingSphere!.radius).toEqual(sphere.radius+.26)
  expect(mesh.boundingBox!.min.distanceTo(box.min)).toBeLessThan(1e-10)
  expect(mesh.boundingBox!.max.distanceTo(box.max)).toBeLessThan(1e-10)
 }
})
