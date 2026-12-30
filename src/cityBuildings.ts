import * as THREE from 'three'

// All streamed sectors share the same two maps and materials. Only the
// indexed geometry belongs to a sector and can be released with it.
let materials:THREE.MeshLambertMaterial[]|undefined
function buildingMaterials(){
  if(materials)return materials
  let seed=11996
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function sheet(size:number,draw:(c:CanvasRenderingContext2D)=>void){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const c=canvas.getContext('2d')!
    draw(c)
    const image=c.getImageData(0,0,size,size),p=image.data
    for(let i=0;i<p.length;i+=4){
      const noise=(random()+random()-1)*21
      p[i]+=noise;p[i+1]+=noise;p[i+2]+=noise
    }
    c.putImageData(image,0,0)
    const map=new THREE.CanvasTexture(canvas)
    map.wrapS=map.wrapT=THREE.RepeatWrapping
    map.anisotropy=4;map.colorSpace=THREE.SRGBColorSpace
    return new THREE.MeshLambertMaterial({map,vertexColors:true})
  }
  const facade=sheet(1024,c=>{
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      c.save();c.translate(col*256,row*256)
      c.fillStyle=['#e3dfd4','#d9d4c8','#e5e0d3','#e6e2d9'][Math.floor(random()*4)]
      c.fillRect(0,0,256,256)
      c.fillStyle='#594d4037';c.fillRect(0,0,2,256);c.fillRect(0,0,256,3)
      c.fillStyle='#fff9eb89';c.fillRect(2,3,254,1.5)
      for(let i=0;i<60;i++){
        c.fillStyle='#5448390b';c.fillRect(random()*250,0,1+random()*5,random()*200)
      }
      const balcony=col===1
      const lintel=c.createLinearGradient(0,0,0,96)
      lintel.addColorStop(0,balcony?'#302413a9':'#49362321');lintel.addColorStop(1,'#44291700')
      c.fillStyle=lintel;c.fillRect(0,0,256,96)
      const fall=c.createLinearGradient(0,185,0,256)
      fall.addColorStop(0,'#34221383');fall.addColorStop(.19,'#523c272b');fall.addColorStop(1,'#49352800')
      c.fillStyle=fall;c.fillRect(44,185,170,71)
      c.fillStyle='#574f48';c.fillRect(47,45,162,143)
      c.fillStyle=random()<.15?'#927358':'#eee9df';c.fillRect(52,50,154,137)
      for(const [x,w] of [[58,44],[108,92]]){
        const sky=c.createLinearGradient(0,56,0,181)
        sky.addColorStop(0,'#8fa6b6');sky.addColorStop(.61,'#526169');sky.addColorStop(.62,'#38423f');sky.addColorStop(1,'#2c3030')
        c.fillStyle=sky;c.fillRect(x,56,w,125)
        const curtain=random()
        if(curtain<.65){
          const end=curtain<.32?178:100
          for(let j=0;j<w;j+=3){
            c.fillStyle='rgba(242,233,212,'+(.34+.16*Math.cos(j*.55)+random()*.15)+')'
            c.fillRect(x+j,56,3,end-56)
          }
        }
        c.fillStyle='#141e2455';c.fillRect(x,56,w,10);c.fillRect(x,56,4,125)
      }
      c.fillStyle='#605c52';c.fillRect(43,187,172,6)
      c.fillStyle='#f8f2e1';c.fillRect(43,184,172,5)
      if(balcony){
        c.fillStyle='#373e3b';c.fillRect(14,150,228,5)
        for(let i=15;i<246;i+=32)c.fillRect(i,153,3,88)
        c.fillStyle='#878d82';c.fillRect(14,174,228,69)
        for(let i=15;i<240;i+=6){c.fillStyle='#2928273a';c.fillRect(i,174,1.7,69)}
        c.fillStyle='#cecabd';c.fillRect(9,240,238,11)
        c.fillStyle='#514c46';c.fillRect(9,251,238,5)
      }
      c.restore()
    }
  })
  const roof=sheet(256,c=>{
    c.fillStyle='#e2e0d9';c.fillRect(0,0,256,256)
    for(let i=0;i<256;i+=32){
      c.fillStyle='#423b344a';c.fillRect(i,0,2,256)
      c.fillStyle='#fffffcb3';c.fillRect(i+2,0,1,256)
      c.fillStyle='#3d302a23';c.fillRect(0,i,256,2)
    }
  })
  return materials=[facade,roof]
}

function batch(){
  const p:number[]=[],uv:number[]=[],rgb:number[]=[],index:number[]=[]
  function point(a:THREE.Vector2,h:number,u:number,v:number,tint:THREE.Color,shade=1){
    p.push(a.x,h,a.y);uv.push(u,v);rgb.push(tint.r*shade,tint.g*shade,tint.b*shade)
  }
  function strip(a:THREE.Vector2,b:THREE.Vector2,base:number,top:number,u:number,v:number,w:number,h:number,tint:THREE.Color,lo=1,hi=1){
    const n=p.length/3
    point(a,base,u,v,tint,lo);point(a,top,u,v+h,tint,hi)
    point(b,top,u+w,v+h,tint,hi);point(b,base,u+w,v,tint,lo)
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  function add(group:THREE.Group,material:THREE.Material){
    if(!index.length)return
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    geometry.setIndex(index);geometry.computeVertexNormals();geometry.computeBoundingSphere()
    const mesh=new THREE.Mesh(geometry,material)
    mesh.receiveShadow=mesh.castShadow=true;mesh.matrixAutoUpdate=false
    group.add(mesh)
  }
  return {point,strip,index,count:()=>p.length/3,add}
}

export function cityBuildings(rows:[number,number[][],number,string][]):THREE.Group{
  const group=new THREE.Group(),wall=batch(),roof=batch()
  const palette=[0xfff8e6,0xe6e1d8,0xf4ddbf,0xe3e6dc,0xf2e5d6,0xdbdfdb,0xf2d5bf]
  const plinth=new THREE.Color(0x736c62),trim=new THREE.Color(0x77736a)
  for(const [kind,polygon,height,shape] of rows){
    if(kind!==1||polygon.length<3||!Number.isFinite(height)||height<=0)continue
    const corners=polygon.map(([x,z])=>new THREE.Vector2(x,z))
    if(THREE.ShapeUtils.isClockWise(corners))corners.reverse()
    const first=corners[0]
    const key=Math.abs(Math.floor(first.x*731+first.y*313))
    const tint=new THREE.Color(palette[key%palette.length])
    let ridge=-1
    const pitched=['gabled','hipped','half-hipped','pyramidal','mansard','gambrel'].includes(shape)
    // Split only rectangular gables. Arbitrary concave footprints retain
    // their true outline and use a triangulated cap instead of a centre fan.
    if(shape==='gabled'&&corners.length===4){
      const a=corners[1].clone().sub(first),b=corners[3].clone().sub(first)
      if(Math.abs(a.dot(b))<.12*a.length()*b.length()&&corners[2].distanceTo(first.clone().add(a).add(b))<.4)
        ridge=a.length()<b.length()?0:1
    }
    const width=ridge<0?0:corners[ridge].distanceTo(corners[ridge+1])
    const rise=Math.min(width*.29,height*.29,4.2),eave=height-rise
    const base=Math.min(.59,eave*.14),top=eave-Math.min(.17,eave*.05)
    const levels=Math.max(1,Math.round((top-base)/3))
    const tile=new THREE.Color(pitched?[0x934f37,0x985e47,0x894637][key%3]:0x64615c)
    for(let i=0;i<corners.length;i++){
      const a=corners[i],b=corners[(i+1)%corners.length],span=a.distanceTo(b)
      if(span<.001)continue
      const blank=span<1.95||eave<2.8
      wall.strip(a,b,-.32,base,.012,.2,.022,.033,plinth,.27,.87)
      wall.strip(a,b,base,top,blank?.01:((key+i)%4)*.25,(key%4)*.25,
        blank?.021:Math.max(1,Math.round(span/3.3))*.25,levels*.25,tint,.67,1)
      wall.strip(a,b,top,eave,.012,.2,.022,.033,trim)
      if(ridge===i%2){
        const n=wall.count()
        wall.point(a,eave,.01,.09,tint);wall.point(a.clone().lerp(b,.5),height,.02,.22,tint)
        wall.point(b,eave,.03,.09,tint);wall.index.push(n,n+1,n+2)
      }
    }
    if(ridge<0){
      const triangles=THREE.ShapeUtils.triangulateShape(corners,[])
      const n=roof.count()
      for(const a of corners)roof.point(a,height,a.x/5,a.y/5,tile)
      for(const [a,b,c] of triangles)roof.index.push(n+a,n+c,n+b)
    }else{
      for(const i of [ridge,ridge+2]){
        const a=corners[i],b=corners[(i+1)%4],c=corners[(i+2)%4],d=corners[(i+3)%4]
        const n=roof.count()
        for(const [p,h] of [[a.clone().lerp(b,.5),height],[b,eave],[c,eave],[c.clone().lerp(d,.5),height]] as const)
          roof.point(p,h,p.x/4,p.y/4,tile)
        roof.index.push(n,n+2,n+1,n,n+3,n+2)
      }
    }
  }
  if(wall.index.length){
    const [walls,caps]=buildingMaterials()
    wall.add(group,walls);roof.add(group,caps)
  }
  return group
}
