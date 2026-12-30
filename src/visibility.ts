import {Matrix4,type Box3,type Sphere,type Vector3} from 'three'

// Spheres reach far past the sides of long rows of plants. A batch can
// safely leave its detail range if either enclosing volume rules it out.
export function withinDetail(eye:Vector3,sphere:Sphere,box:Box3,range:number){
 const limit=sphere.radius+range
 if(eye.distanceToSquared(sphere.center)>limit*limit)return false
 const dx=Math.max(box.min.x-eye.x,0,eye.x-box.max.x)
 const dy=Math.max(box.min.y-eye.y,0,eye.y-box.max.y)
 const dz=Math.max(box.min.z-eye.z,0,eye.z-box.max.z)
 return dx*dx+dy*dy+dz*dz<=range*range
}

// Partition costly static batches along their widest horizontal axis.
// Keep complete transforms, including rotated nonuniform scales. Three computes
// independent conservative bounds for the main and shadow camera passes.
export function spatialBatches(matrices:Matrix4[],triangles:number){
 const result:number[][]=[]
 function split(ids:number[]){
  const cost=ids.length*triangles
  if(ids.length<2||cost<3500){result.push(ids);return}
  let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity
  for(const id of ids){
   const e=matrices[id].elements
   left=Math.min(left,e[12]);right=Math.max(right,e[12])
   near=Math.min(near,e[14]);far=Math.max(far,e[14])
  }
  if(Math.max(right-left,far-near)<14){result.push(ids);return}
  const axis=right-left>far-near?12:14
  ids.sort((a,b)=>matrices[a].elements[axis]-matrices[b].elements[axis])
  // Prefer a gap between streets to a median that cuts through a building.
  let middle=ids.length>>1,gap=4
  for(let i=Math.ceil(ids.length/4);i<=ids.length*.75;i++){
   const distance=matrices[ids[i]].elements[axis]-matrices[ids[i-1]].elements[axis]
   if(distance>gap){gap=distance;middle=i}
  }
  split(ids.slice(0,middle));split(ids.slice(middle))
 }
 if(matrices.length)split(matrices.map((_,i)=>i))
 return result
}
