import * as T from 'three'
import {cityBuildings} from './cityBuildings'

export type Row=[number,number[][],number,string]
const loader=new T.TextureLoader()
const mats=['','', 'asphalt_02','concrete_pavement_02','leafy_grass',''].map((name,k)=>{
 const map=name?loader.load('/materials/'+name+'-Diffuse.webp'):null
 if(map){map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4}
 return new T.MeshLambertMaterial({map,side:T.DoubleSide,color:k===5?0x447880:k===4?0xb7c596:0xffffff})
})
export const lawn=mats[4]
// Alpha cutouts break up the silhouettes without per-tree textures.
function foliage(){
 const c=document.createElement('canvas');c.width=c.height=256
 const pen=c.getContext('2d')!
 let seed=43
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<3200;i++){
  const t=random()*6.283,r=Math.sqrt(random())*117
  const x=128+Math.cos(t)*r,y=128+Math.sin(t)*r
  const l=95+random()*100+(256-y)*.23
  pen.fillStyle='rgb('+l+','+l+','+l+')'
  pen.beginPath();pen.ellipse(x,y,3+random()*6,2+random()*3,t+random()*3,0,Math.PI*2);pen.fill()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshLambertMaterial({map,alphaTest:.43,side:T.DoubleSide})
}
const fronds=foliage()
const wood=new T.MeshLambertMaterial({color:0x624f38}),leaves=new T.MeshLambertMaterial()
export function terrain(rows:Row[],centerX:number,centerZ:number){
 const group=cityBuildings(rows.filter(r=>r[0]===1))
 for(const k of [2,3,4,5]){
  const points:number[]=[],uv:number[]=[],indices:number[]=[]
  const y=[0,0,.048,.025,0,.012][k]
  function add(x:number,z:number){points.push(x,y,z);uv.push(x/5,z/5)}
  for(const [kind,path,w] of rows){
   if(kind!==k)continue
   if(k>=4){
    const base=points.length/3
    for(const [x,z] of path)add(x,z)
    for(const tri of T.ShapeUtils.triangulateShape(path.map(([x,z])=>new T.Vector2(x,z)),[]))
     indices.push(base+tri[0],base+tri[2],base+tri[1])
   }else for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-z)
    if(len<.01)continue
    const a=(u-x)/len,b=(v-z)/len,r=w/2,base=points.length/3
    for(const [px,pz,d] of [[x,z,-.35],[u,v,.35]])
     for(const s of [-r,r])add(px+a*d-b*s,pz+b*d+a*s)
    indices.push(base,base+1,base+2,base+2,base+1,base+3)
   }
  }
  if(!points.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
  g.setAttribute('normal',new T.Float32BufferAttribute(points.map((_,i)=>+(i%3===1)),3))
  group.add(new T.Mesh(g,mats[k]))
 }
 const trees=rows.filter(r=>r[0]===6)
 if(trees.length){
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.11,.21,1,6),wood,trees.length)
  const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),leaves,trees.length*3)
  const near=trees.filter(([,[[x,z]]])=>Math.hypot(x-centerX,z-centerZ)<160)
  const clusters=new T.InstancedMesh(new T.PlaneGeometry(1,1),fronds,near.length*14)
  const m=new T.Object3D()
  near.forEach(([,[[x,z]]],i)=>{
   const seed=Math.abs(Math.sin(x*93+z*13)),h=4+seed*5
   for(let j=0;j<14;j++){
    const a=2.4*j+seed*6,s=h*(.4+.12*Math.sin(a*4))
    m.position.set(x+Math.sin(a)*h*.235,h*(.48+j*.028),z+Math.cos(a)*h*.235)
    m.rotation.set(Math.sin(a)*.58,a,Math.cos(a)*.65,'YXZ')
    m.scale.set(s,s,1);m.updateMatrix();clusters.setMatrixAt(i*14+j,m.matrix)
    clusters.setColorAt(i*14+j,new T.Color().setHSL(.21+seed*.05,.44,.32+j*.01))
   }
  })
  if(near.length)group.add(clusters)
  m.rotation.set(0,0,0)
  trees.forEach(([,[[x,z]]],i)=>{
   const seed=Math.abs(Math.sin(x*93+z*13)),h=4+seed*5
   m.position.set(x,h*.27,z);m.scale.set(1,h*.54,1);m.updateMatrix();trunks.setMatrixAt(i,m.matrix)
   for(let j=0;j<3;j++){
    const a=j*2.094+seed*8
    m.position.set(x+Math.sin(a)*h*.13,h*(.58+j*.085),z+Math.cos(a)*h*.13)
    m.scale.set(h*.21,h*.28,h*.2);m.rotation.y=a;m.updateMatrix()
    crowns.setMatrixAt(i*3+j,m.matrix)
    crowns.setColorAt(i*3+j,new T.Color().setHSL(.21+seed*.05,.38,.22+j*.045+seed*.045))
   }
  })
  group.add(trunks,crowns)
 }
 group.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=o.material!==lawn&&o.material!==mats[2]&&o.material!==mats[3]&&o.material!==mats[5];o.receiveShadow=true}})
 return group
}

export function inside(path:number[][],x:number,z:number){
 let hit=false
 for(let i=0,j=path.length-1;i<path.length;j=i++){
  const [a,b]=path[i],[c,d]=path[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
 }
 return hit
}
export function nearest(rows:Row[],x:number,z:number,named=false){
 let dist=Infinity,px=x,pz=z,label=''
 for(const [k,path,,name] of rows){
  if((k!==2&&k!==3)||(named&&!name))continue
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b
   const t=T.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
   const dx=a+t*u,dz=b+t*v,l=(dx-x)**2+(dz-z)**2
   if(l<dist){dist=l;px=dx;pz=dz;label=name}
  }
 }
 return {px,pz,label,dist:Math.sqrt(dist)}
}
