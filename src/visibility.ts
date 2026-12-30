import {Matrix4} from 'three'

// Partition costly static batches along their widest horizontal axis.
// Keep complete transforms, including rotated nonuniform scales. Three computes
// independent conservative bounds for the main and shadow camera passes.
export function spatialBatches(matrices:Matrix4[],triangles:number){
 const result:number[][]=[]
 function split(ids:number[]){
  const cost=ids.length*triangles
  if(ids.length<2||cost<13500){result.push(ids);return}
  let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity
  for(const id of ids){
   const e=matrices[id].elements
   left=Math.min(left,e[12]);right=Math.max(right,e[12])
   near=Math.min(near,e[14]);far=Math.max(far,e[14])
  }
  if(Math.max(right-left,far-near)<14){result.push(ids);return}
  const axis=right-left>far-near?12:14
  ids.sort((a,b)=>matrices[a].elements[axis]-matrices[b].elements[axis])
  const middle=ids.length>>1
  split(ids.slice(0,middle));split(ids.slice(middle))
 }
 if(matrices.length)split(matrices.map((_,i)=>i))
 return result
}
