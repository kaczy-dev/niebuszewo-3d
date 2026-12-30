import {BufferGeometry,Color,InstancedMesh,MeshStandardMaterial,Object3D} from 'three'

// One local transform per solid-colour part. Moving the parent moves the
// whole assembly without rewriting instance buffers or physics colliders.
export function rigidParts(geometry:BufferGeometry,material:MeshStandardMaterial){
 const parts:{pose:Object3D,color:Color}[]=[]
 function add(color:number,x:number,y:number,z:number,w:number,h:number,d:number){
  const pose=new Object3D()
  pose.position.set(x,y,z);pose.scale.set(w,h,d)
  parts.push({pose,color:new Color(color)})
  return pose
 }
 function finish(parent:Object3D){
  const mesh=new InstancedMesh(geometry,material,parts.length)
  parts.forEach(({pose,color},i)=>{
   pose.updateMatrix()
   mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,color)
  })
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  parts.length=0
  return mesh
 }
 return {add,finish}
}
