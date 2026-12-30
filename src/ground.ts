import {AlwaysDepth,BufferGeometry,Mesh,MeshStandardMaterial,Vector3} from 'three'

// Flat ground is painted from bottom to top after the sky (-5) but before
// any solids (0). Keep depth writes for subsequent objects and decals.
// Only use this for horizontal outdoor layers, never hills or raised floors.
export function groundLayer(mesh:Mesh<BufferGeometry,MeshStandardMaterial>,height:number){
 mesh.renderOrder=-4+height*100
 mesh.material.depthFunc=AlwaysDepth
 mesh.receiveShadow=true
}

// Snap in the light's own image plane, not world axes. The shadow map can
// then follow the camera without crawling across stationary paving stones.
export function shadowAnchor(){
 const vertical=new Vector3(0,1,0),right=new Vector3(),up=new Vector3(),axis=new Vector3()
 return (target:Vector3,center:Vector3,offset:Vector3,texel:number)=>{
  axis.copy(offset).normalize()
  right.crossVectors(vertical,axis).normalize()
  up.crossVectors(axis,right)
  target.copy(center)
  for(const v of [right,up,axis]){
   const value=center.dot(v)
   target.addScaledVector(v,Math.round(value/texel)*texel-value)
  }
 }
}
