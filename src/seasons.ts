import {hillHeight as height,hillSurface} from './support'
import {groundLayer} from './ground'
import * as T from 'three'
import type {Solid} from './places'
export const seasons=['Lato','Jesień','Zima','Wiosna']
export const events=['Sztafeta podwórkowa','Zbiórka kasztanów','Slalom na sankach','Polowanie na pisanki']
const points=[
 [[-8,6],[-18,23],[-18,49],[0,56],[18,46],[18,10]],
 [[10,6],[23,19],[24,39],[31,49],[17,54]],
 [[56,-9],[54,0],[58,8],[54,16],[58,24],[56,32]],
 [[-8,5],[-19,15],[-25,27],[-20,39],[-14,51]]
]
export function weather(scene:T.Scene,solid:Solid,lawn:T.MeshStandardMaterial){
 let season=0,rain=false
 const snow=new T.Mesh(new T.PlaneGeometry(302,302),new T.MeshStandardMaterial({color:0xe6f2fa,roughness:.93}))
 snow.rotation.x=-Math.PI/2;snow.position.y=.003;groundLayer(snow,.003);scene.add(snow)
 const terrain=lawn.clone()
 terrain.vertexColors=false
 // A sloped mesh must respect foreground depth, unlike flat painted layers.
 terrain.depthFunc=T.LessEqualDepth
 const slope=new T.Group();scene.add(slope)
 const unit=new T.BoxGeometry()
 const shape=(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material)=>{
  const m=new T.Mesh(unit,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=m.castShadow=true;g.add(m);return m
 }
 // Forty-six metres of gradual descent plus a shorter approach behind the start.

 const profile=new T.PlaneGeometry(20,54,20,108)
 profile.rotateX(-Math.PI/2);profile.translate(56,0,9)
 const positions=profile.attributes.position

 for(let i=0;i<positions.count;i++)positions.setY(i,hillSurface(positions.getX(i),positions.getZ(i)))
 const uv=profile.attributes.uv
 for(let i=0;i<positions.count;i++)uv.setXY(i,positions.getX(i)/3.8,-positions.getZ(i)/3.8)
 profile.computeVertexNormals()
 const mesh=new T.Mesh(profile,terrain);mesh.receiveShadow=mesh.castShadow=true;slope.add(mesh)
 // One matching terrain collider is installed by the caller.
 const sled=new T.Group();scene.add(sled)
 const wood=new T.MeshStandardMaterial({color:0xcd8841})
 const red=new T.MeshStandardMaterial({color:0x922c20})
 for(const s of [-1,1]){
  shape(sled,s*.26,.08,0,.065,.09,1.65,red)
  for(const z of [-.42,.42])shape(sled,s*.26,.25,z,.05,.32,.06,red)
  shape(sled,s*.26,.21,.85,.065,.08,.42,red).rotation.x=-.8
 }
 for(let i=-2;i<=2;i++)shape(sled,i*.135,.42,-.07,.116,.06,1.28,wood)
 const particles=new Float32Array(660*3)
 for(let i=0;i<particles.length;i+=3){particles[i]=Math.random()*32-16;particles[i+1]=Math.random()*17;particles[i+2]=Math.random()*32-16}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(particles,3))
 const fall=new T.Points(geom,new T.PointsMaterial({color:0xffffff,size:.065}));scene.add(fall);fall.frustumCulled=false
 const verge:T.InstancedMesh[]=[]
 const trees:T.InstancedMesh[]=[]
 scene.traverse(o=>{if(o instanceof T.InstancedMesh){if(o.userData.crown)trees.push(o);if(o.userData.grass)verge.push(o)}})
 const marks=new T.Group();scene.add(marks)
 const cones=new T.MeshStandardMaterial({color:0xffae33,emissive:0x3f1803})
 const violet=new T.MeshStandardMaterial({color:0xb32983})
 const items=Array.from({length:6},(_,i)=>{
  const g=new T.Group();marks.add(g)
  const item=new T.Mesh(new T.IcosahedronGeometry(.37,2),i%2?cones:violet)
  const halo=new T.Mesh(new T.TorusGeometry(.61,.04,6,24),cones);g.add(item,halo)
  return g
 })
 const flags=points[2]!.slice(1).map(([x,z])=>{
  const g=new T.Group();marks.add(g);g.position.set(x!,height(z!),z!)
  for(const side of [-1,1]){
   shape(g,side*1.65,.85,0,.06,1.7,.06,red)
   shape(g,side*1.96,1.45,0,.63,.4,.04,cones)
  }return g
 })
 const sun=scene.children.find(o=>o instanceof T.DirectionalLight) as T.DirectionalLight
 const fog=scene.fog as T.FogExp2
 const lines=new Float32Array(500*6)
 const streaks=new T.BufferGeometry()
 streaks.setAttribute('position',new T.BufferAttribute(lines,3))
 const shower=new T.LineSegments(streaks,new T.LineBasicMaterial({color:0xb8d8e6,transparent:true,opacity:.46}))
 shower.frustumCulled=false;scene.add(shower)
 const surfaces=new Set<T.MeshStandardMaterial>()
 scene.traverse(o=>{
  if(o instanceof T.Mesh&&o.material?.userData?.dryRoughness)surfaces.add(o.material)
 })
 const hillTint=new T.Color()
 let period=0
 function lighting(){
  const wet=rain&&season!==2
  for(const material of surfaces){
   material.roughness=wet?material.userData.dryRoughness*.48:material.userData.dryRoughness
   material.color.set(wet?0xbdc7cf:0xffffff)
   if(material===terrain)material.color.multiply(hillTint)
  }
  fog.color.set(rain?0x9caeb9:0xb9cbd8)
  sun.intensity=rain?.82:[2.62,1.75,1.28,2.1][season]!
  fog.density=rain?(season===2?.035:.021):[.0048,.0068,.012,.0056][season]!
  sun.color.set([0xffe6bf,0xffc28a,0xd4eaff,0xffefd7][season]!)
  if(period){
   const night=period===2
   sun.color.set(night?0x9dbfff:0xffb378)
   sun.intensity=night?(rain?.17:.41):(rain?.64:2.08)
   fog.color.set(night?0x192844:rain?0x786577:0xc78772)
  }
  fall.material.size=rain&&season===2?.128:[.02,.105,.068,.07][season]!
 }
 let run=false,index=0,passed=0,seconds=0,slide=0,velocity=0
 const route=()=>points[season]!
 const set=(n:number)=>{
  season=n;run=false;index=0;seconds=0
  snow.visible=n===2
  for(const grass of verge)grass.visible=n!==2
  hillTint.set([0xccebb2,0xe0b383,0xe3eef5,0xc0e8a7][n]!)
  terrain.map=n===2?null:lawn.map
  terrain.normalMap=n===2?null:lawn.normalMap
  terrain.needsUpdate=true
  for(const t of trees){
   const mat=t.material as T.MeshLambertMaterial
   mat.color.set([0xffffff,0xff9637,0xbecdd4,0xc3ff98][n]!)
   if(!mat.userData.original)mat.userData.original=mat.map
   mat.map=n===2&&mat.userData.snowCover?null:mat.userData.original
   if(t.instanceColor&&!t.userData.saved)t.userData.saved=t.instanceColor.array.slice()
   if(t.instanceColor){
    if(n===2)t.instanceColor.array.fill(1)
    else t.instanceColor.array.set(t.userData.saved)
    t.instanceColor.needsUpdate=true
   }
   mat.needsUpdate=true
  }
  lighting()
  fall.material.color.set([0xffffbb,0xe49139,0xffffff,0xffc9dd][n]!)
  geom.setDrawRange(0,[0,160,660,220][n]!)
  flags.forEach(g=>g.visible=n===2)
  items.forEach((g,i)=>{g.visible=false;g.children[0]!.scale.y=n===3?1.45:1})
  sled.visible=n===2;sled.position.set(56,4.64,-10)
 }
 set(0)
 function start(){
  index=season===2?1:0;run=true;passed=seconds=slide=velocity=0
 }
 function finish(){
  run=false
  const won=season!==2||passed>=3
  const result=season===2?passed+'/5 bramek':seconds.toFixed(1)+' s'
  return {won,message:events[season]+' · '+result+(won?' · Brawo!':' · Spróbuj jeszcze raz')}
 }
 function collect(x:number,z:number){
  if(!run||season===2)return
  const [u,v]=route()[index]!
  if(Math.hypot(x-u!,z-v!)<1.45&&++index===route().length)return finish()
 }
 function follow(checkpoint:number,time:number){
  if(run&&season!==2&&checkpoint<route().length){index=checkpoint;seconds=time}
 }
 function step(pos:T.Vector3,dx:number){
  if(!run)return
  seconds+=1/60
  const [x,z]=route()[index]!
  if(season===2){
   velocity=Math.min(11,velocity+.055)
   slide=T.MathUtils.damp(slide,-dx*7.6,10,1/60)
   pos.x=T.MathUtils.clamp(pos.x+slide/60,51.6,60.4);pos.z+=velocity/60
   pos.y=height(pos.z)+.058
   if(z!==undefined&&pos.z>=z){if(Math.abs(pos.x-x!)<1.65)passed++;if(++index===6)return finish()}
  }else return collect(pos.x,pos.z)
 }
 function update(pos:T.Vector3,t:number,dt:number,inside:boolean){
  if(season===2){
   sled.position.set(run?pos.x:56,run?pos.y:4.64,run?pos.z:-10)
   sled.rotation.x=.1;sled.rotation.y=run?slide*.045:0
  }
  shower.visible=rain&&season!==2&&!inside
  if(shower.visible){
   shower.position.copy(pos)
   for(let j=0;j<500;j++){
    const i=j*6
    const x=particles[j*3]!,z=particles[j*3+2]!,y=16-(t*12+j*4.211)%18
    lines.set([x,y,z,x+.08,y-.55,z],i)
   }
   streaks.attributes.position!.needsUpdate=true
  }
  fall.visible=season!==0&&!inside&&(!rain||season===2)
  if(fall.visible){
   fall.position.copy(pos);fall.position.y-=3
   for(let i=0;i<particles.length;i+=3){
    particles[i+1]=(particles[i+1]!+17-dt*(1.1+i%7*.16))%17
    particles[i]=((particles[i]!+48+dt*((rain?5:.4)+Math.sin(i+t)))%32)-16
   }
   geom.attributes.position!.needsUpdate=true
  }
  items.forEach((g,i)=>{
   g.visible=run&&season!==2&&i===index
   if(!g.visible)return
   const [x,z]=route()[i]!
   g.position.set(x!,.9+Math.sin(t*3)*.14,z!);g.rotation.y=t*2
  })
 }
 function capture(){return run?{index,passed,seconds,slide,velocity}:null}
 function restore(v:NonNullable<ReturnType<typeof capture>>){
  if(!v||!Number.isInteger(v.index)||!route()[v.index]||![v.passed,v.seconds,v.slide,v.velocity].every(Number.isFinite))return
  start();({index,passed,seconds,slide,velocity}=v)
 }
 return {capture,restore,collect,follow,get checkpoint(){return index},get elapsed(){return seconds},get period(){return period},timeOfDay(n:number){period=n;lighting()},get rain(){return rain},toggleRain(){rain=!rain;lighting()},profile,update,step,set,start,get season(){return season},get active(){return run},get sledding(){return run&&season===2},
  get progress(){return season===2?'Bramki '+passed+'/5':events[season]+' · '+index+'/'+route().length+' · '+seconds.toFixed(1)+' s'},
  get goal():[string,number,number]{const [x,z]=route()[index]??route()[0]!;return [season===2?'Brama':events[season]!,x!,z!]}}
}
