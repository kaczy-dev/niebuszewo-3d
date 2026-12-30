import {streetSurface} from './support'
import {pitchArrival} from './pitchFrame'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {terrain,inside,nearest,lawn,type Row} from './cityGround'
import type {Goal} from './street'

// The playable entrance faces local +Z, west on the georeferenced map.
export const fromOSM=(x:number,z:number):[number,number]=>[z-.2,-6.1-x]
export const toOSM=(x:number,z:number):[number,number]=>[-6.1-z,x+.2]
async function fetchTile(id:string):Promise<Row[]>{
 const response=await fetch('/szczecin/'+id+'.json')
 if(response.status===404)return []
 if(!response.ok)throw Error(id)
 return response.json()
}
// Consume the HTML preloads while the physics engine starts. Failed preloads
// get a normal retry when the first sector requests them.
const initial=new Map<string,Promise<Row[]|undefined>>()
if(typeof document!=='undefined'){
 for(const id of ['-1_-1','-1_0','0_-1','0_0'])initial.set(id,fetchTile(id).catch(()=>undefined))
}
const reserves=[[-35,35,-14,59],[-109,-90,39,55],[-134,-110,24,44],[44,69,-12,55]]
// Preserve the two northern wings beyond the hand-built courtyard.
function northWing(path:number[][],limit:number){
 const result:number[][]=[]
 for(let i=0;i<path.length;i++){
  const [x,z]=path[i],[u,v]=path[(i+1)%path.length]
  if(x<limit)result.push([x,z])
  if((x<limit)!==(u<limit))result.push([limit,z+(limit-x)*(v-z)/(u-x)])
 }
 return result
}
function overlaps(path:number[][]){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const [x,z] of path){
  if(x<l)l=x
  if(x>r)r=x
  if(z<t)t=z
  if(z>b)b=z
 }
 return reserves.some(([a,c,d,e])=>l<c&&r>a&&t<e&&b>d)
}
export function metropolis(scene:T.Scene,world:R.World,doors:Goal[]){
 let group:T.Group|undefined,collider:R.Collider|undefined
 let rows:Row[]=[],blocks:Row[]=[],cx=0,cz=0,version=0,busy=false
 // Only successful commits move cx/cz. Retry failed automatic stream requests
 // locally with backoff, without delaying explicit map jumps or other areas.
 let failedX=0,failedZ=0,retryAt=0,retryDelay=0
 const cache=new Map<string,Row[]>()
 const ground=new T.Mesh(new T.PlaneGeometry(1100,1100),lawn)
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true
 const uv=ground.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*220,-uv.getY(i)*220)
 scene.add(ground)
 const entryAngles=new Map<Goal,number>()
 const known=new Map<string,Goal>()
 const signs=new Map<string,T.MeshBasicMaterial>()
 function numberPlate(name:string){
  const cached=signs.get(name)
  if(cached)return cached
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128
  const c=canvas.getContext('2d')!
  c.fillStyle='#153969';c.fillRect(0,0,256,128)
  c.strokeStyle=c.fillStyle='#fff4dc';c.lineWidth=4;c.strokeRect(5,5,246,118)
  c.textAlign='center';c.font='bold 27px Arial';c.fillText('ŁUCZNICZA',128,36)
  c.font='bold 82px Arial';c.fillText(name.slice(10),128,109,225)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map})
  signs.set(name,material);return material
 }
 const entranceMaterial=new T.MeshStandardMaterial({roughness:.83})
 const hashes=new WeakMap<Row,string>()
 function release(old:T.Group){
  old.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();if(o instanceof T.InstancedMesh)o.dispose()})
 }
 // Retain one completed scene for direction reversals, with physics disabled.
 let surface=streetSurface()
 type Sector={surface:ReturnType<typeof streetSurface>,group:T.Group,collider?:R.Collider,rows:Row[],blocks:Row[],cx:number,cz:number}
 let previous:Sector|undefined
 let builds=0,reuses=0
 function activate(next:Sector){
  const retired=previous
  previous=group?{surface,group,collider,rows,blocks,cx,cz}:undefined
  if(group)scene.remove(group)
  collider?.setEnabled(false)
  if(retired&&retired!==next){
   if(retired.collider)world.removeCollider(retired.collider,false)
   release(retired.group)
  }
  ;({surface,group,collider,rows,blocks,cx,cz}=next)
  collider?.setEnabled(true)
  group.visible=ground.visible
  scene.add(group)
  retryAt=retryDelay=0
  const [a,b]=fromOSM(cx,cz)
  ground.position.set(Math.round(a/5)*5,-.075,Math.round(b/5)*5)
 }
 async function load(x:number,z:number,stream=false){
  if(!stream&&!busy&&group&&Math.hypot(x-cx,z-cz)<65)return true
  const yieldFrame=stream?()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve())):undefined
  const token=++version
  busy=true
  try{
   if(previous&&Math.hypot(x-previous.cx,z-previous.cz)<75){
    activate(previous);reuses++;return true
   }
   const ids:string[]=[]
   for(let a=Math.floor((x-360)/640);a<=Math.floor((x+360)/640);a++)
    for(let b=Math.floor((z-360)/640);b<=Math.floor((z+360)/640);b++)ids.push(a+'_'+b)
   const tiles=await Promise.all(ids.map(async id=>{
    if(cache.has(id))return cache.get(id)!
    const early=initial.get(id)
    initial.delete(id)
    return (await early)??fetchTile(id)
   }))
   if(token!==version)return false
   const unique=new Map<string,Row>()
   let cutoff=performance.now()+2
   for(const tile of tiles)for(const r of tile){
    if(yieldFrame&&performance.now()>cutoff){
     await yieldFrame()
     if(token!==version)return false
     cutoff=performance.now()+2
    }
    const p=r[1]
    if(p.every(([u])=>u<x-360)||p.every(([u])=>u>x+360)||p.every(([,v])=>v<z-360)||p.every(([,v])=>v>z+360))continue
    let key=hashes.get(r)
    if(!key){key=JSON.stringify(r);hashes.set(r,key)}
    unique.set(key,r)
   }
   if(!unique.size)return false
   const nextSurface=streetSurface()
   const next=Array.from(unique.values()),draw:Row[]=[]
   const mobile=matchMedia('(pointer:coarse)').matches
   const walls:number[]=[],indices:number[]=[]
   const buildings:Row[]=[]
   if(yieldFrame)await yieldFrame()
   let deadline=performance.now()+3
   for(let r of next){
    if(yieldFrame&&performance.now()>deadline){
     await yieldFrame()
     if(token!==version)return false
     deadline=performance.now()+3
    }
    let [kind,p,height]=r
    if(kind===7)continue
    if(mobile&&kind!==6&&p.length<60&&p.every(([a,b])=>(a-x)**2+(b-z)**2>285**2)&&
      (p.every(([a])=>a>x+260)||p.every(([a])=>a<x-260)||p.every(([,b])=>b>z+260)||p.every(([,b])=>b<z-260)))continue
    let path:number[][]=p.map(([u,v])=>fromOSM(u,v))
    if(kind===1){
     if(overlaps(path)){
      const west=path.some(([a,b])=>Math.abs(a+58.5)<.2&&Math.abs(b-59.8)<.2)
      const home=inside(p,0,0)
      if(!home&&!west)continue
      path=northWing(path,home?-32:-36)
      if(path.length<3)continue
      p=path.map(([a,b])=>toOSM(a,b))
      r=[kind,p,height,r[3]]
     }
     buildings.push(r)
     for(let i=0;i<p.length;i++){
      const [a,b]=path[i],[c,d]=path[(i+1)%p.length]
      if(a===c&&b===d)continue
      const n=walls.length/3
      walls.push(a,-.2,b,c,-.2,d,c,height,d,a,height,b)
      indices.push(n,n+1,n+2,n,n+2,n+3)
     }
    }else if(kind===6&&overlaps(path))continue
    else if(kind===4&&path.every(([a,b])=>Math.abs(a)<175&&Math.abs(b)<175))continue
    else if(kind===2||kind===3){
     // Cut only segments that cross bespoke game geometry.
     for(let i=1;i<p.length;i++){
      const segment=[path[i-1],path[i]]
      // Preserve the residential access road and perpendicular walks in front of 37–43.
      const frontage=segment.every(([a,b])=>a>=-90&&a<=15.2&&b>=1.2&&b<=13.6)
      if(frontage||!overlaps(segment)){
       draw.push([kind,[p[i-1],p[i]],height,r[3]])
       const [a,b]=segment
       nextSurface.add(a[0],a[1],b[0],b[1],height,kind===2?.049:.026)
      }
     }
     continue
    }
    draw.push(r)
   }
   const nextGroup=await terrain(draw,x,z,yieldFrame)
   if(token!==version){release(nextGroup);return false}
   nextGroup.rotation.y=Math.PI/2;nextGroup.position.set(-.2,.001,-6.1)
   const paths=next.filter(r=>r[0]===3)
   const discovered:[string,number,number,number][]=[]
   deadline=performance.now()+2
   const entrances=new T.Group()
   const trim:T.Matrix4[]=[],colors:number[]=[]
   function part(root:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    trim.push(root.matrix.clone().multiply(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)))
    colors.push(color)
   }
   for(const [k,[[u,v]],,name] of next){
    if(k!==7||!name.startsWith('Łucznicza ')||name==='Łucznicza 43')continue
    if(yieldFrame&&performance.now()>deadline){
     await yieldFrame()
     if(token!==version){release(nextGroup);return false}
     deadline=performance.now()+2
    }
    const road=nearest(paths,u,v)
    const footprint=buildings.find(r=>inside(r[1],u,v))
    if(!footprint||road.dist>60)continue
    const ring=footprint[1]
    let best=Infinity,px=0,pz=0,nx=0,nz=0
    for(let i=0;i<ring.length;i++){
     const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length],len=Math.hypot(c-a,d-b)
     if(len<2)continue
     const t=T.MathUtils.clamp(((u-a)*(c-a)+(v-b)*(d-b))/(len*len),.9/len,1-.9/len)
     const ex=a+t*(c-a),ez=b+t*(d-b)
     const score=Math.hypot(ex-u,ez-v)+1.4*Math.hypot(ex-road.px,ez-road.pz)
     if(score>=best)continue
     let dx=(b-d)/len,dz=(c-a)/len
     if(inside(ring,ex+dx*.2,ez+dz*.2)){dx=-dx;dz=-dz}
     best=score;px=ex;pz=ez;nx=dx;nz=dz
    }
    if(!isFinite(best))continue
    // OSM 56447482 and 56446846 have mapped stair bays and paths.
    const bay:Record<string,number[]>={'37':[-68.95,.25,0,1],'39':[-42.55,2.75,0,1],
     '31':[-56.4,63.5,-.97,.24],'33':[-60,53.9,-.97,.24],'35':[-63,42.5,-.97,.24]}
    const anchor=bay[name.slice('Łucznicza '.length)]
    if(anchor){
     const [a,b,i,j]=anchor
     ;[px,pz]=toOSM(a,b);nx=-j;nz=i
    }
    const [gx,gz]=fromOSM(px+nx*1.5,pz+nz*1.5)
    discovered.push([name,gx,gz,Math.atan2(-nz,nx)])
    const door=new T.Group()
    door.position.set(px,1.2,pz);door.rotation.y=Math.atan2(nx,nz)
    door.updateMatrix()
    part(door,0,0,0,1.75,2.4,.22,0x29544e)
    part(door,0,1.3,.7,2.5,.16,1.65,0xabaaa0)
    part(door,0,1.25,1.51,2.52,.11,.06,0x59645f)
    for(const side of [-1,1]){
     part(door,side*.415,.34,.12,.72,1.32,.04,0x516875)
     part(door,side*.415,.01,.15,.73,.05,.04,0xd4d3c4)
     part(door,side*.415,-.76,.12,.71,.64,.04,0x233d3a)
     part(door,side*.415,-1.01,.15,.72,.13,.025,0x818580)
     part(door,side*.94,0,.03,.13,2.4,.33,0xafa596)
    }
    part(door,.13,-.17,.19,.04,.45,.07,0xddb785)
    part(door,1.14,.11,.08,.2,.34,.14,0x3e4141)
    part(door,1.14,.18,.16,.13,.06,.02,0xd7d1b3)
    part(door,0,-1.15,.42,2.16,.11,1.03,0x918e85)
    const plate=new T.Mesh(new T.PlaneGeometry(1.05,.525),numberPlate(name))
    plate.position.set(-1.61,.64,.225);door.add(plate)
    entrances.add(door)
   }
   if(trim.length){
    const details=new T.InstancedMesh(new T.BoxGeometry(),entranceMaterial,trim.length)
    trim.forEach((m,i)=>{details.setMatrixAt(i,m);details.setColorAt(i,new T.Color(colors[i]))})
    entrances.add(details)
   }
   nextGroup.add(entrances)
   // Static OSM geometry stays in world space even when a sector is reattached.
   nextGroup.updateMatrixWorld(true)
   nextGroup.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false})
   if(yieldFrame)await yieldFrame()
   if(token!==version){release(nextGroup);return false}
   const shape=walls.length?R.ColliderDesc.trimesh(new Float32Array(walls),new Uint32Array(indices)):undefined
   const nextCollider=shape?world.createCollider(shape):undefined
   for(const [name,gx,gz,angle] of discovered){
    let goal=known.get(name)
    if(!goal){goal=[name,gx,gz];known.set(name,goal);doors.push(goal)}
    entryAngles.set(goal,angle)
   }
   activate({surface:nextSurface,group:nextGroup,collider:nextCollider,rows:next,blocks:buildings,cx:x,cz:z})
   builds++
   cache.clear();ids.forEach((id,i)=>cache.set(id,tiles[i]))

   return true
  }finally{if(token===version)busy=false}
 }
 return {streetHeight:(x:number,z:number)=>surface.at(x,z),load,entryAngles,rows:()=>rows,metrics:()=>({cx,cz,busy,builds,reuses}),
  occlude(hidden:boolean){
   if(group)group.visible=!hidden
   ground.visible=!hidden
  },
  update(x:number,z:number){
   if(!busy&&Math.max(Math.abs(x-cx),Math.abs(z-cz))>100){
    const nearby=Math.hypot(x-failedX,z-failedZ)<80
    if(nearby&&performance.now()<retryAt)return
    const request=load(x,z,true),token=version
    const defer=()=>{
     if(token!==version)return
     retryDelay=nearby&&retryDelay?Math.min(30000,retryDelay*2):2000
     failedX=x;failedZ=z;retryAt=performance.now()+retryDelay
    }
    void request.then(ok=>{if(!ok)defer()},error=>{
     if(token!==version)return
     defer();console.warn(error)
    })
   }
  },
  arrivalYaw(x:number,z:number){
   const door=doors.find(d=>Math.hypot(d[1]-x,d[2]-z)<.2)
   return door?(entryAngles.get(door)??Math.PI)+Math.PI:0
  },
  arrival(x:number,z:number){
   const [a,b]=fromOSM(x,z)
   if(Math.hypot(a-22,b-15.5)<.1)return [22,15.5] as const
   if(pitchArrival(a,b)||Math.hypot(a-187.7,b+332.3)<3)return [a,b] as const
   const address=rows.find(([k,[[u,v]],,name])=>k===7&&name.startsWith('Łucznicza ')&&Math.hypot(x-u,z-v)<.4)
   const door=address&&doors.find(d=>d[0]===address[3])
   if(door)return [door[1],door[2]] as const
   if(Math.hypot(a,b)<12)return [0,6] as const
   const path=nearest(rows,x,z)
   if(path.dist<95&&!blocks.some(r=>inside(r[1],path.px,path.pz)))return fromOSM(path.px,path.pz)
   if(blocks.some(r=>inside(r[1],x,z)))return
   return fromOSM(x,z)
  }}
}
