import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {terrain,inside,nearest,lawn,type Row} from './cityGround'
import type {Goal} from './street'

// The playable entrance faces local +Z, west on the georeferenced map.
export const fromOSM=(x:number,z:number)=>[z-.2,-6.1-x] as const
export const toOSM=(x:number,z:number)=>[-6.1-z,x+.2] as const
const reserves=[[-35,35,-14,59],[-109,-90,39,55],[-134,-110,24,44],[44,69,-12,55],[56,105,63,97]]
function overlaps(path:number[][]){
 const xx=path.map(p=>p[0]),zz=path.map(p=>p[1])
 const l=Math.min(...xx),r=Math.max(...xx),t=Math.min(...zz),b=Math.max(...zz)
 return reserves.some(([a,c,d,e])=>l<c&&r>a&&t<e&&b>d)
}
export function metropolis(scene:T.Scene,world:R.World,doors:Goal[]){
 let group:T.Group|undefined,collider:R.Collider|undefined
 let rows:Row[]=[],blocks:Row[]=[],cx=0,cz=0,version=0,busy=false
 const cache=new Map<string,Row[]>()
 const ground=new T.Mesh(new T.PlaneGeometry(1100,1100),lawn)
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true
 const uv=ground.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*220,-uv.getY(i)*220)
 scene.add(ground)
 const entryAngles=new Map<Goal,number>()
 const known=new Map<string,Goal>()
 const mat=new T.MeshStandardMaterial({color:0x29544e})
 const concrete=new T.MeshStandardMaterial({color:0xabaaa0})
 async function load(x:number,z:number){
  const token=++version
  busy=true
  try{
   const ids:string[]=[]
   for(let a=Math.floor((x-360)/640);a<=Math.floor((x+360)/640);a++)
    for(let b=Math.floor((z-360)/640);b<=Math.floor((z+360)/640);b++)ids.push(a+'_'+b)
   const tiles=await Promise.all(ids.map(async id=>{
    if(cache.has(id))return cache.get(id)!
    const response=await fetch('/szczecin/'+id+'.json')
    if(response.status===404)return []
    if(!response.ok)throw Error(id)
    return await response.json() as Row[]
   }))
   if(token!==version)return false
   const unique=new Map<string,Row>()
   for(const tile of tiles)for(const r of tile){
    const p=r[1]
    if(p.every(([u])=>u<x-360)||p.every(([u])=>u>x+360)||p.every(([,v])=>v<z-360)||p.every(([,v])=>v>z+360))continue
    unique.set(JSON.stringify(r),r)
   }
   if(!unique.size)return false
   const next=Array.from(unique.values()),draw:Row[]=[]
   const walls:number[]=[],indices:number[]=[]
   const buildings:Row[]=[]
   for(const r of next){
    const [kind,p,height]=r
    if(kind===7)continue
    const path=p.map(([u,v])=>Array.from(fromOSM(u,v)))
    if(kind===1){
     if(overlaps(path))continue
     buildings.push(r)
     for(let i=0;i<p.length;i++){
      const [a,b]=path[i],[c,d]=path[(i+1)%p.length]
      if(a===c&&b===d)continue
      const n=walls.length/3
      walls.push(a,-.2,b,c,-.2,d,c,height,d,a,height,b)
      indices.push(n,n+1,n+2,n,n+2,n+3)
     }
    }else if(kind===6&&path.some(([a,b])=>Math.abs(a)<145&&Math.abs(b)<145))continue
    else if(kind===4&&path.every(([a,b])=>Math.abs(a)<175&&Math.abs(b)<175))continue
    else if(kind===2||kind===3){
     // Cut only segments that cross bespoke game geometry.
     for(let i=1;i<p.length;i++)if(!overlaps([path[i-1],path[i]]))draw.push([kind,[p[i-1],p[i]],height,r[3]])
     continue
    }
    draw.push(r)
   }
   const nextGroup=terrain(draw,x,z)
   nextGroup.rotation.y=Math.PI/2;nextGroup.position.set(-.2,.001,-6.1)
   const paths=next.filter(r=>r[0]===3)
   const entrances=new T.Group()
   for(const [k,[[u,v]],,name] of next){
    if(k!==7||!name.startsWith('Łucznicza ')||name==='Łucznicza 43')continue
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
     const score=Math.hypot(ex-u,ez-v)+Math.hypot(ex-road.px,ez-road.pz)
     if(score>=best)continue
     let dx=(b-d)/len,dz=(c-a)/len
     if(inside(ring,ex+dx*.2,ez+dz*.2)){dx=-dx;dz=-dz}
     best=score;px=ex;pz=ez;nx=dx;nz=dz
    }
    if(!isFinite(best))continue
    const [gx,gz]=fromOSM(px+nx*1.5,pz+nz*1.5)
    let goal=known.get(name)
    if(!goal){goal=[name,gx,gz];known.set(name,goal);doors.push(goal)}
    entryAngles.set(goal,Math.atan2(-nz,nx))
    const door=new T.Mesh(new T.BoxGeometry(1.75,2.4,.22),mat)
    door.position.set(px,1.2,pz);door.rotation.y=Math.atan2(nx,nz)
    const hood=new T.Mesh(new T.BoxGeometry(2.5,.16,1.65),concrete)
    hood.position.set(0,1.3,.7);door.add(hood);entrances.add(door)
   }
   nextGroup.add(entrances)
   if(group){
    scene.remove(group)
    group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();if(o instanceof T.InstancedMesh)o.dispose()})
   }
   if(collider)world.removeCollider(collider,false)
   collider=walls.length?world.createCollider(R.ColliderDesc.trimesh(new Float32Array(walls),new Uint32Array(indices))):undefined
   group=nextGroup;scene.add(group);rows=next;blocks=buildings;cx=x;cz=z
   cache.clear();ids.forEach((id,i)=>cache.set(id,tiles[i]))
   const [a,b]=fromOSM(x,z);ground.position.set(Math.round(a/5)*5,-.075,Math.round(b/5)*5)
   return true
  }finally{if(token===version)busy=false}
 }
 return {load,entryAngles,rows:()=>rows,
  update(x:number,z:number){
   if(!busy&&Math.max(Math.abs(x-cx),Math.abs(z-cz))>100){
    cx=x;cz=z;void load(x,z).catch(console.warn)
   }
  },
  arrival(x:number,z:number){
   const [a,b]=fromOSM(x,z)
   if(Math.hypot(a,b)<12)return [0,6] as const
   const path=nearest(rows,x,z)
   if(path.dist<95&&!blocks.some(r=>inside(r[1],path.px,path.pz)))return fromOSM(path.px,path.pz)
   if(blocks.some(r=>inside(r[1],x,z)))return
   return fromOSM(x,z)
  }}
}
