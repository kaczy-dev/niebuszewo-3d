import {Box3,Matrix4,Sphere,Vector3,type InstancedMesh} from 'three'

// Static vegetation only. Read each uploaded Float32 transform once for both
// bounds. For an affine matrix the transformed AABB half-size is |M| * halfSize,
// which avoids transforming all eight box corners for each tuft and leaf card.
export function plantBounds(mesh:InstancedMesh,margin:number){
 const geo=mesh.geometry
 if(!geo.boundingBox)geo.computeBoundingBox()
 if(!geo.boundingSphere)geo.computeBoundingSphere()
 const center=geo.boundingBox!.getCenter(new Vector3())
 const half=geo.boundingBox!.getSize(new Vector3()).multiplyScalar(.5)
 const box=mesh.boundingBox=new Box3(),sphere=mesh.boundingSphere=new Sphere()
 const matrix=new Matrix4(),point=new Vector3(),part=new Sphere()
 const e=matrix.elements
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,matrix)
  sphere.union(part.copy(geo.boundingSphere!).applyMatrix4(matrix))
  point.copy(center).applyMatrix4(matrix)
  const dx=Math.abs(e[0])*half.x+Math.abs(e[4])*half.y+Math.abs(e[8])*half.z
  const dy=Math.abs(e[1])*half.x+Math.abs(e[5])*half.y+Math.abs(e[9])*half.z
  const dz=Math.abs(e[2])*half.x+Math.abs(e[6])*half.y+Math.abs(e[10])*half.z
  box.min.x=Math.min(box.min.x,point.x-dx);box.max.x=Math.max(box.max.x,point.x+dx)
  box.min.y=Math.min(box.min.y,point.y-dy);box.max.y=Math.max(box.max.y,point.y+dy)
  box.min.z=Math.min(box.min.z,point.z-dz);box.max.z=Math.max(box.max.z,point.z+dz)
 }
 if(mesh.count){box.expandByScalar(margin);sphere.radius+=margin}
}
