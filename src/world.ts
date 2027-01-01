import {shadowSchedule} from './frameBudget'
import {cloudMap} from './clouds'
import {shadowAnchor} from './ground'
import * as T from 'three'
import {MeshBasicNodeMaterial} from 'three/webgpu'
import {positionLocal, mix, color, float, mx_noise_float, texture, uniform, vec3} from 'three/tsl'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {pedestrians} from './walkers'

export async function environment(scene:T.Scene,mobile:boolean){
 scene.fog=new T.FogExp2(0xdce6e6,.008)
 const skyMaterial=new MeshBasicNodeMaterial()
 const dir=positionLocal.normalize(), height=dir.y.max(0)
 const overcast=uniform(0)
 const dusk=uniform(0),night=uniform(0)
 const sunVector=uniform(new T.Vector3(34,43,22).normalize())
 const drift=uniform(0)
 const uv=dir.div(height.add(.09)).mul(3).add(vec3(drift,0,drift.mul(.28)))
 const mobileClouds=()=>{
  const map=cloudMap()
  const base=texture(map,uv.xz.mul(.103)).r.sub(.5)
  const detail=texture(map,uv.zx.mul(.247).add(drift.mul(.042))).r.sub(.5)
  return base.mul(1.7).add(detail.mul(.62))
 }
 const noise=mobile?mobileClouds():mx_noise_float(uv).add(mx_noise_float(uv.mul(3)).mul(.31))
   .add(mx_noise_float(uv.mul(8)).mul(.14)).add(mx_noise_float(uv.mul(22)).mul(.06))
 const cloud=noise.smoothstep(.04,.52)
 const clear=mix(mix(color(0xe4ebe7),color(0x508ac9),height.pow(.58)),mix(color(0xd0d8dd),color(0xfffcf4),noise.smoothstep(.15,.83)),cloud.mul(float(1).sub(height.mul(.4))))
 const light=dir.dot(sunVector).max(0)
 const halo=color(0xffe7af).mul(light.pow(32).mul(.42).add(light.pow(640).mul(1.7)))
 const clouds=mix(color(0x687988),color(0xc0c9cd),cloud)
 // A cooler eastern horizon opposite the evening sun.
 const west=light.smoothstep(0,.92)
 const sunset=mix(mix(color(0xc3989b),color(0xffac68),west),color(0x394575),height.pow(.49))
 const rim=mix(mix(color(0xa37e90),color(0xff9f68),west),color(0x584864),noise.smoothstep(.15,.64))
 const twilight=mix(sunset,rim,cloud.mul(.85)).add(halo).add(color(0xffdaa4).mul(light.smoothstep(.9997,.99992).mul(5)))
 const midnight=mix(color(0x263957),color(0x080f28),height.pow(.57))
   .add(color(0x2d3e61).mul(cloud.mul(.37))).add(color(0xc9e1ff).mul(light.pow(340).mul(.4).add(light.smoothstep(.9996,.99988).mul(3))))
 const skyColor=mix(mix(clear.add(halo),twilight,dusk),midnight,night)
 skyMaterial.colorNode=mix(skyColor,clouds.mul(mix(mix(float(1),float(.46),dusk),float(.053),night)),overcast)
 skyMaterial.side=T.BackSide;skyMaterial.fog=false;skyMaterial.depthWrite=false
 const sky=new T.Mesh(new T.SphereGeometry(290,40,18),skyMaterial)
 // Draw clouds after opaque surfaces, before transparent glows and decals.
 // Early depth rejection skips cloud shading behind blocks and roads.
 sky.renderOrder=10
 const sun=new T.DirectionalLight(0xffe6bf,2.4)
 sun.castShadow=true
 // Layer 1 holds the mobile crowd silhouettes only.
 sun.shadow.camera.layers.enable(1)
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:.1,far:135})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.radius=2.2;sun.shadow.normalBias=.022;sun.shadow.bias=-.0002
 const bulb=new T.PointLight(0xffde9d,6,6)
 const torch=new T.SpotLight(0xfff0cc,0,20,.48,.64)
 const ambient=new T.HemisphereLight(0xd3e7ff,0xc3ac98,1.56)
 scene.add(sky,sun,sun.target,ambient,bulb,torch,torch.target)
 await new GLTFLoader().loadAsync('/bike.glb').then(g=>{
   g.scene.name="rower";g.scene.position.set(2.4,.03,.64);g.scene.traverse(m=>m.castShadow=true);scene.add(g.scene)
 }).catch(()=>console.warn('Nie wczytano roweru'))
 const walk=pedestrians(scene)
 const anchor=shadowAnchor()
 const sunOffset=new T.Vector3(34,43,22)
 const evening=streetLights(scene)
 let previous=-1
 const refreshShadow=shadowSchedule()
 return (dt:number,camera:T.PerspectiveCamera,feet:T.Vector3,light:boolean,level:number,rain:boolean,period:number,low:boolean,gesture=0,peers?:readonly T.Object3D[],shadowInterval=3)=>{
  const resolution=low?1024:2048
  const bounds=sun.shadow.camera
  const resized=sun.shadow.mapSize.x!==resolution
  if(resized){
   const radius=low?32:44
   Object.assign(bounds,{left:-radius,right:radius,top:radius,bottom:-radius})
   bounds.updateProjectionMatrix()
   sun.shadow.mapSize.set(resolution,resolution)
   sun.shadow.radius=low?1.55:2.2
  }
  drift.value+=dt*(rain?.042:.012)
  overcast.value=rain?.94:0
  const changed=period!==previous
  if(changed){
   previous=period;dusk.value=Number(period===1);night.value=Number(period===2)
   // West faces local +Z. Low evening sunlight reaches the courtyard facade.
   if(period===1)sunOffset.set(32,14,44)
   else if(period===2)sunOffset.set(-29,27,-38)
   else sunOffset.set(34,43,22)
   sunVector.value.copy(sunOffset).normalize()
   ambient.color.set([0xd3e7ff,0xaab8ef,0x96aee0][period]!)
   ambient.groundColor.set([0xbda891,0xc28e76,0x8b7880][period]!)
   evening(period)
  }
  ambient.intensity=(rain?.81:1)*(period===0?1.43:period===1?1.08:.88)
  sky.position.copy(camera.position)
  const target=sun.target.position
  // Keep the light transform and cached depth map in sync between refreshes.
  sun.shadow.autoUpdate=!low
  const refresh=refreshShadow(low,dt,target.distanceToSquared(camera.position),shadowInterval,changed||resized)
  if(refresh){
   anchor(target,camera.position,sunOffset,(bounds.right-bounds.left)/resolution)
   sun.position.copy(target).add(sunOffset)
   sun.shadow.needsUpdate=true

  }
  bulb.position.set(0,level*2.88+2.42,-2.4)
  torch.position.copy(camera.position);torch.intensity=light?45:0
  camera.getWorldDirection(torch.target.position).add(camera.position)
  walk(dt,feet,rain,gesture,peers)
  return refresh
 }
}

// Shared light pools and billboard halos avoid a shadow pass per streetlamp.
function streetLights(scene:T.Scene){
 const lamps:number[][]=[]
 for(const s of [-1,1])for(const z of [8,30,51])lamps.push([s*17.4,5.4,z])
 for(const [x,z] of [[-114,8],[-114,39],[-114,76],[-124.5,53],[-97,57.5],[-71,56],[-51,55],[-126,84]]){
  const dx=x===-114?-1:x< -120?1:0
  lamps.push([x+dx*1.94,6.83,z+(dx?0:1.94)])
 }
 lamps.push([0,2.44,1.02],[-103.8,3.38,50.77],[-96.2,3.38,50.77])
 const group=new T.Group()
 scene.add(group)
 function gradient(core:boolean){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=128
  const c=sheet.getContext('2d')!,g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [t,a] of (core?[[0,1],[.09,1],[.18,.5],[.4,.15],[1,0]]:[[0,.74],[.45,.42],[.78,.09],[1,0]])){
   g.addColorStop(t,'rgba(255,255,255,'+a+')')
  }
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(sheet)
 }
 const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
 const halo=new T.SpriteMaterial({...additive,map:gradient(true),color:0xffcb82})
 const pool=new T.MeshBasicMaterial({...additive,map:gradient(false),color:0xffa655})
 const pools=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),pool,lamps.length)
 group.add(pools)
 lamps.forEach(([x,y,z],i)=>{
  const sprite=new T.Sprite(halo)
  sprite.position.set(x,y,z);sprite.scale.set(y*.58,y*.44,1);group.add(sprite)
  pools.setMatrixAt(i,new T.Matrix4().makeScale(y*2,1,y*2.35).setPosition(x,.059,z+(y<4?1:0)))
 })
 const porch=new T.PointLight(0xffbe71,0,6)
 porch.position.set(0,2.28,1.5);scene.add(porch)
 return (period:number)=>{
  group.visible=period!==0
  porch.intensity=period?13:0
  pool.opacity=period===1?.26:.57
  halo.opacity=period===1?.74:1
  const seen=new Set<T.MeshStandardMaterial>()
  scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const m=o.material
   if(!m?.userData?.evening||seen.has(m))return
   seen.add(m)
   m.emissive.set(period?m.userData.evening:m.userData.day??0)
   m.emissiveIntensity=period===1?.95:period===2?1.72:1
  })
 }
}
