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
// Shared, seeded textures. Leaf sprites have lobed margins and open gaps
// between branchlets; the opaque canopy remains when the cards drop out.
function canopyTexture(cutout:boolean){
 const c=document.createElement('canvas');c.width=c.height=256
 const pen=c.getContext('2d')!
 let seed=43
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 if(!cutout){
  // Open pockets in the backing before drawing the fine foliage, leaving
  // individual leaves across the gaps. The far material ignores this alpha.
  pen.fillStyle='#686d63';pen.fillRect(0,0,256,256)
  pen.globalCompositeOperation='destination-out'
  pen.globalAlpha=.76
  for(let i=0;i<470;i++){
   const x=(i*97.81)%256,y=(i*43.91+i*i*.137)%256
   pen.beginPath();pen.ellipse(x,y,5+i%8,2+i%4,i*2.4,0,Math.PI*2);pen.fill()
  }
  pen.globalCompositeOperation='source-over';pen.globalAlpha=1
 }
 for(let i=0;i<96;i++){
  // Keep the entire leaflet (19 px spread + 6 px radius) clear of the
  // borders, including the first few mip levels used by distant trees.
  const angle=i*2.39996,r=Math.sqrt(random())*(78+14*Math.cos(angle*5))
  const u=cutout?128+Math.cos(angle)*r:random()*256
  const v=cutout?128+Math.sin(angle)*r:random()*256
  if(cutout){
   pen.strokeStyle='#594d2b';pen.lineWidth=1.1;pen.beginPath()
   pen.moveTo(128+Math.cos(angle)*r*.55,128+Math.sin(angle)*r*.55);pen.lineTo(u,v);pen.stroke()
  }
  for(let j=0;j<52;j++){
   const t=random()*6.283,d=Math.sqrt(random())*19,x=u+Math.cos(t)*d,y=v+Math.sin(t)*d
   const l=Math.round(101+random()*76+i*.5-d*.75+(cutout?(256-v)*.12+r*.22:0))
   pen.fillStyle='rgb('+l+','+(l+5)+','+(l-13)+')'
   pen.beginPath();pen.ellipse(x,y,3+random()*3,1+random()*1.7,t+random(),0,Math.PI*2);pen.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 if(!cutout){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,2)}
 return map
}
const fronds=new T.MeshLambertMaterial({map:canopyTexture(true),alphaTest:.31,alphaToCoverage:true,side:T.DoubleSide})
const wood=new T.MeshLambertMaterial({color:0x5c4c3d})
const leaves=new T.MeshLambertMaterial({map:canopyTexture(false),vertexColors:true})
const nearLeaves=new T.MeshLambertMaterial({map:leaves.map,vertexColors:true,alphaTest:.47,alphaToCoverage:true})
function crownShape(detail:number){
 const g=new T.IcosahedronGeometry(1,detail)
 const {position,normal}=g.attributes
 const shades=new T.Float32BufferAttribute(new Float32Array(position.count*3),3)
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  // Evaluate in object space so shared triangle corners stay watertight.
  const lobe=Math.sin(x*6+z*2)*Math.cos(y*7-z*5)
  const r=1+.14*lobe
  // With only 12 unique corners the far crown otherwise has a flat,
  // symmetric top. Break up its shoulders without splitting shared edges.
  if(detail===0){
   const shoulder=r*(1-.09*y)
   position.setXYZ(i,x*shoulder+.096*y*y,y*r+.11*x-.07*z,z*shoulder)
  }else position.setXYZ(i,x*r,y*r,z*r)
  normal.setXYZ(i,x,y,z)
  const value=.83+.36*y+.11*lobe
  shades.setXYZ(i,value*.96,value,value+.09-y*.08)
 }
 g.setAttribute('color',shades)
 return g
}
// One time budget across layers, including sparse ones. Only allocate a
// promise when a frame is actually needed, never once per road or tree.
function streamBudget(yieldFrame:()=>Promise<void>){
 let deadline=performance.now()+3
 return {
  due:()=>performance.now()>=deadline,
  async pause(){await yieldFrame();deadline=performance.now()+3}
 }
}
async function plantTrees(group:T.Group,rows:Row[],cx:number,cz:number,budget?:ReturnType<typeof streamBudget>){
 const mobile=matchMedia('(pointer:coarse)').matches
 const close:Row[]=[],far:Row[]=[]
 for(let i=0;i<rows.length;i++){
  if(budget&&i%256===0&&budget.due())await budget.pause()
  const row=rows[i]
  const [x,z]=row[1][0]
  const distance=Math.hypot(x-cx,z-cz)
  if(distance<(mobile?250:320))(distance<(mobile?105:145)?close:far).push(row)
 }
 const transform=new T.Object3D(),tint=new T.Color()
 const set=(mesh:T.InstancedMesh,i:number)=>{
  transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix)
 }
 for(const trees of [close,far]){
  if(!trees.length)continue
  // At most 300 trees × 3 extra sprays × 8 triangles = 7200 triangles.
  const near=trees===close,cardCount=(mobile?9:14)+(near&&trees.length<=300?3:0)
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.085,.218,1,near?7:5,1,true),wood,trees.length*(near?4:1))
  const crowns=new T.InstancedMesh(crownShape(near?1:0),near?nearLeaves:leaves,trees.length*(near?3:1))
  const spray=near?new T.PlaneGeometry(1,1,2,2):null
  if(spray){
   // Curve the perimeter into the crown so an edge-on cluster stays attached.
   const p=spray.attributes.position
   for(let i=0;i<p.count;i++)p.setZ(i,-.72*(p.getX(i)**2+p.getY(i)**2))
   spray.computeVertexNormals()
  }
  const sprays=spray?new T.InstancedMesh(spray,fronds,trees.length*cardCount):null
  if(!near)trunks.userData.distant=crowns.userData.distant=true
  group.add(trunks,crowns)
  if(sprays)group.add(sprays)
  const stride=near?8:64
  for(let i=0;i<trees.length;i++){
   if(budget&&i%stride===0&&budget.due())await budget.pause()
   const [x,z]=trees[i][1][0]
   const seed=Math.abs(Math.sin(x*93+z*13)),h=4+seed*5
   const shape=Math.sin(x*8.01-z*3.23),w=h*(1+.17*shape),hue=.224+.039*Math.cos(x*7+z)
   transform.position.set(x,h*.27,z);transform.rotation.set(0,0,0)
   transform.scale.set(h*.132,h*.54,h*.132);set(trunks,i)
   if(!near){
    transform.position.set(x,h*.665,z)
    // Keep the trunk anchored to OSM. Reuse the near tree's shape and
    // colour seeds so eccentricity and lean survive sector reloads.
    const lean=(hue-.224)*4
    transform.scale.set(w*(.32+.018*shape),h*(.346-.018*shape),w*(.317-.022*shape))
    transform.rotation.set(lean,seed*6,.19*shape,'YXZ')
    set(crowns,i);crowns.setColorAt(i,tint.setHSL(hue,.35,.326+.024*seed))
    continue
   }
   for(let j=0;j<3;j++){
    const a=j*2.094+seed*8,r=w*(.147-.026*j+.018*shape),y=h*(.575+j*.086+.029*shape*(j-1))
    if(near){
     const root=h*(.27+.042*j),rise=y-root
     transform.position.set(x+Math.sin(a)*r*.5,(y+root)*.5,z+Math.cos(a)*r*.5)
     transform.rotation.set(Math.atan2(r,rise),a,0,'YXZ')
     transform.scale.set(.4,Math.hypot(r,rise),.4);set(trunks,trees.length+i*3+j)
    }
    transform.position.set(x+Math.sin(a)*r,y,z+Math.cos(a)*r)
    transform.scale.set(w*.195,h*(.226+.025*Math.cos(a)),w*.183)
    transform.rotation.set(shape*.26,a,.26*Math.cos(a),'YXZ')
    set(crowns,i*3+j)
    crowns.setColorAt(i*3+j,tint.setHSL(hue,.35,.29+j*.038+.024*seed))
   }
   if(!sprays)continue
   for(let j=0;j<cardCount;j++){
    // Follow each main branch instead of burying the leaf cards inside a
    // sphere around the trunk. Keep a low skirt visible from the pavement.
    const branch=j%3,axis=branch*2.094+seed*8
    const spread=w*(.147-.026*branch+.018*shape)
    const level=Math.floor(j/3),layers=Math.ceil((cardCount-branch)/3)
    const dy=(level+.5)/layers-.5
    const a=axis+(level%2===0?-.92:.92)+.38*Math.sin(level*2.4+axis),lobe=Math.sin(a*3)
    const radius=w*(.201+.009*lobe)*Math.sqrt(1-3*dy*dy)
    transform.position.set(x+Math.sin(axis)*spread+Math.sin(a)*radius,
     h*(.575+branch*.086+.029*shape*(branch-1)+.46*dy),
     z+Math.cos(axis)*spread+Math.cos(a)*radius)
    transform.rotation.set(-dy*1.96,a+.35*Math.sin(a*5),Math.cos(a)*.78,'YXZ')
    transform.scale.set(w*(.35+.042*Math.sin(a*4)),h*(.317+.024*lobe),w*.32);set(sprays,i*cardCount+j)
    sprays.setColorAt(i*cardCount+j,tint.setHSL(hue,.37,.398+dy*.102))
   }
  }
  // Avoid deferring a whole sector's instance bounds to its first draw.
  if(budget)for(const mesh of [trunks,crowns,sprays]){
   if(!mesh)continue
   if(budget.due())await budget.pause()
   mesh.computeBoundingSphere()
  }
 }
}
export async function terrain(rows:Row[],centerX:number,centerZ:number,yieldFrame?:()=>Promise<void>){
 const layers:Row[][]=Array.from({length:7},()=>[])
 const budget=yieldFrame?streamBudget(yieldFrame):undefined
 for(let i=0;i<rows.length;i++){
  if(budget&&i%512===0&&budget.due())await budget.pause()
  const row=rows[i]
  layers[row[0]]?.push(row)
 }
 const group=await cityBuildings(layers[1],yieldFrame)
 for(const k of [2,3,4,5]){
  if(!layers[k].length)continue
  const points:number[]=[],uv:number[]=[],indices:number[]=[]
  const y=[0,0,.048,.025,0,.012][k]
  // Accumulate bounds while the work is still split across frames. Use
  // the same precision as the GPU buffers so the bounds enclose every edge.
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
  function add(x:number,z:number){
   const px=Math.fround(x),pz=Math.fround(z)
   minX=Math.min(minX,px);maxX=Math.max(maxX,px)
   minZ=Math.min(minZ,pz);maxZ=Math.max(maxZ,pz)
   points.push(px,y,pz)
   // Offset the asphalt grain from the paving grid. Keep UVs in world
   // coordinates so neighbouring roads and reloaded sectors still line up.
   if(k===2)uv.push((4*x+3*z)/23,(4*z-3*x)/23)
   else uv.push(x/5,z/5)
  }
  let processed=0
  for(const [,path,w] of layers[k]){
   if(budget&&(k>=4||processed++%32===0)&&budget.due())await budget.pause()
   if(k>=4){
    const base=points.length/3
    for(const [x,z] of path)add(x,z)
    for(const tri of T.ShapeUtils.triangulateShape(path.map(([x,z])=>new T.Vector2(x,z)),[]))
     indices.push(base+tri[0],base+tri[2],base+tri[1])
   }else for(let i=1;i<path.length;i++){
    if(budget&&i%64===0&&budget.due())await budget.pause()
    const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-z)
    if(len<.01)continue
    const a=(u-x)/len,b=(v-z)/len,r=w/2,base=points.length/3
    const ax=x-a*.35,az=z-b*.35,bx=u+a*.35,bz=v+b*.35
    const dx=b*r,dz=a*r
    add(ax+dx,az-dz);add(ax-dx,az+dz)
    add(bx+dx,bz-dz);add(bx-dx,bz+dz)
    indices.push(base,base+1,base+2,base+2,base+1,base+3)
   }
  }
  if(!points.length)continue
  if(budget&&budget.due())await budget.pause()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
  const normals=new Float32Array(points.length)
  for(let i=1;i<normals.length;i+=3)normals[i]=1
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  const py=Math.fround(y)
  g.boundingBox=new T.Box3(new T.Vector3(minX,py,minZ),new T.Vector3(maxX,py,maxZ))
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
  group.add(new T.Mesh(g,mats[k]))
 }
 await plantTrees(group,layers[6],centerX,centerZ,budget)
 group.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=!o.userData.distant&&o.material!==fronds&&o.material!==lawn&&o.material!==mats[2]&&o.material!==mats[3]&&o.material!==mats[5];o.receiveShadow=true}})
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
