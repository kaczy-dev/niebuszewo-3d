import {MeshLambertNodeMaterial} from 'three/webgpu'
import {cameraPosition,normalViewGeometry,positionLocal,uniform,uv,vec3} from 'three/tsl'
import type {MeshLambertMaterial} from 'three'

// Instanced transforms have already been applied to positionLocal. Sample
// the gust field in estate coordinates so adjacent plants move together.
export function breeze(){
 const phase=uniform(0),strength=uniform(1)
 const p=positionLocal
 const wave=p.x.mul(.47).add(p.z.mul(.28)).sub(phase).sin()
 const flutter=p.z.mul(2.42).sub(p.x.mul(1.76)).add(phase.mul(2.6)).sin()
 const gust=wave.mul(.73).add(flutter.mul(.27)).mul(strength)
 function waving(base:MeshLambertMaterial,leaves:boolean){
  const mat=new MeshLambertNodeMaterial()
  mat.map=base.map;mat.alphaTest=base.alphaTest;mat.side=base.side;mat.alphaToCoverage=base.alphaToCoverage
  const flex=leaves?p.y.clamp(0,11).mul(.0065):uv().y.pow(2).mul(.026)
  const bent=p.add(vec3(1,.07,.33).mul(gust.mul(flex)))
  if(leaves)mat.positionNode=bent
  else{
   // Both sides of a grass card share the upward-facing meadow normal.
   mat.normalNode=normalViewGeometry
   const fade=cameraPosition.distance(p).smoothstep(8,21)
   mat.positionNode=bent.sub(vec3(0,fade.mul(.2),0))
  }
  return mat
 }
 return {waving,update(dt:number,rain:boolean){
  phase.value+=dt*(rain?2.45:1.52)
  strength.value=rain?1.8:1
 }}
}
