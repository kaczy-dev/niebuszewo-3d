import * as T from 'three'
import {MeshBasicNodeMaterial} from 'three/webgpu'
import {positionLocal, mix, color, float, mx_noise_float, uniform, vec3} from 'three/tsl'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {person} from './people'

export async function environment(scene:T.Scene){
 scene.fog=new T.FogExp2(0xdce6e6,.008)
 const skyMaterial=new MeshBasicNodeMaterial()
 const dir=positionLocal.normalize(), height=dir.y.max(0)
 const overcast=uniform(0)
 const drift=uniform(0)
 const uv=dir.div(height.add(.09)).mul(3).add(vec3(drift,0,drift.mul(.28)))
 const noise=mx_noise_float(uv).add(mx_noise_float(uv.mul(3)).mul(.31))
   .add(mx_noise_float(uv.mul(8)).mul(.14)).add(mx_noise_float(uv.mul(22)).mul(.06))
 const cloud=noise.smoothstep(.04,.52)
 const clear=mix(mix(color(0xe4ebe7),color(0x508ac9),height.pow(.58)),mix(color(0xd0d8dd),color(0xfffcf4),noise.smoothstep(.15,.83)),cloud.mul(float(1).sub(height.mul(.4))))
 const light=dir.dot(vec3(34,43,22).normalize()).max(0)
 const halo=color(0xffe7af).mul(light.pow(32).mul(.42).add(light.pow(640).mul(1.7)))
 const clouds=mix(color(0x687988),color(0xc0c9cd),cloud)
 skyMaterial.colorNode=mix(clear.add(halo),clouds,overcast)
 skyMaterial.side=T.BackSide;skyMaterial.fog=false;skyMaterial.depthWrite=false
 const sky=new T.Mesh(new T.SphereGeometry(290,40,18),skyMaterial)
 sky.renderOrder=-5
 const sun=new T.DirectionalLight(0xffe6bf,2.4)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.1,far:135})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.radius=2.2;sun.shadow.normalBias=.022;sun.shadow.bias=-.0002
 const bulb=new T.PointLight(0xffde9d,6,6)
 const torch=new T.SpotLight(0xfff0cc,0,20,.48,.64)
 const ambient=new T.HemisphereLight(0xd3e7ff,0xc3ac98,1.56)
 scene.add(sky,sun,sun.target,ambient,bulb,torch,torch.target)
 await new GLTFLoader().loadAsync('/bike.glb').then(g=>{
   g.scene.name="rower";g.scene.position.set(2.4,.03,.64);g.scene.traverse(m=>m.castShadow=true);scene.add(g.scene)
 }).catch(()=>console.warn('Nie wczytano roweru'))
 const residents=[0x9a4933,0x366257,0xe6b663,0xd3c2a3,0x575671,0x608aa1].map((c,i)=>{
  const model=person(c);scene.add(model)
  return {model,t:[9,52,2,27,19,43][i]!,axis:i<2?'x':'z',v:i%2?1.13:-.92}
 })
 const sunOffset=new T.Vector3(34,43,22)
 return (dt:number,camera:T.PerspectiveCamera,feet:T.Vector3,light:boolean,level:number,rain:boolean)=>{
  drift.value+=dt*(rain?.042:.012)
  overcast.value=rain?.94:0
  ambient.intensity=rain?1.26:1.56
  sky.position.copy(camera.position)
  const target=sun.target.position
  if(target.distanceTo(feet)>4||sun.position.lengthSq()===0){
   target.copy(feet);sun.position.copy(target).add(sunOffset)
  }
  bulb.position.set(0,level*2.88+2.42,-2.4)
  torch.position.copy(camera.position);torch.intensity=light?45:0
  camera.getWorldDirection(torch.target.position).add(camera.position)
  residents.forEach((r,i)=>{
   const m=r.model
   const near=m.position.distanceTo(feet)<1.9
   m.userData.speed=near?0:Math.abs(r.v)
   if(!near)r.t+=dt*r.v
   if(r.axis==='x'){
    if(Math.abs(r.t)>59)r.v=-Math.sign(r.t)*Math.abs(r.v)
    m.position.set(r.t,.02,i?56:3)
   }else{
    if(r.t<3||r.t>55)r.v=(r.t<3?1:-1)*Math.abs(r.v)
    m.position.set(i<4?-18:18,.02,r.t)
   }
   m.rotation.y=near?Math.atan2(feet.x-m.position.x,feet.z-m.position.z):r.axis==='x'?Math.sign(r.v)*Math.PI/2:r.v<0?Math.PI:0
  })
 }
}
