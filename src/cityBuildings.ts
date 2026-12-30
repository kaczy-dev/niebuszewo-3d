import * as THREE from 'three'

// All streamed sectors share the same two maps and materials. Only the
// indexed geometry belongs to a sector and can be released with it.

export function buildingMaterials(sheets:HTMLCanvasElement[]){

  return sheets.slice(0,2).map(canvas=>{
    const map=new THREE.CanvasTexture(canvas)
    map.wrapS=map.wrapT=THREE.RepeatWrapping
    map.anisotropy=4;map.colorSpace=THREE.SRGBColorSpace
    return new THREE.MeshLambertMaterial({map,vertexColors:true})
  })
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
  function add(group:THREE.Group,material:THREE.Material,local=false){
    if(!index.length)return
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    geometry.setIndex(index);geometry.computeVertexNormals()
    const pivot=new THREE.Vector3()
    if(local){
      new THREE.Box3().setFromArray(p).getCenter(pivot)
      geometry.translate(-pivot.x,-pivot.y,-pivot.z)
    }
    geometry.computeBoundingSphere()
    const mesh=new THREE.Mesh(geometry,material)
    mesh.receiveShadow=mesh.castShadow=true;mesh.matrixAutoUpdate=false
    if(local){
      const lod=new THREE.LOD()
      lod.position.copy(pivot)
      lod.addLevel(mesh,0)
      lod.addLevel(new THREE.Group(),matchMedia("(pointer:coarse)").matches?95:135,.13)
      group.add(lod)
    }else group.add(mesh)
  }
  return {point,strip,index,count:()=>p.length/3,add}
}

export async function cityBuildings(rows:[number,number[][],number,string][],materials:THREE.MeshLambertMaterial[],yieldFrame?:()=>Promise<void>):Promise<THREE.Group>{
  const group=new THREE.Group(),wall=batch(),roof=batch()
  const cells=new Map<string,ReturnType<typeof batch>>()
  const enamel=new THREE.Color(0x355450),glass=new THREE.Color(0x486573)
  const concrete=new THREE.Color(0xb7b4a9),steel=new THREE.Color(0x505751)
  const palette=[0xfff8e6,0xe6e1d8,0xf4ddbf,0xe3e6dc,0xf2e5d6,0xdbdfdb,0xf2d5bf]
  const plinth=new THREE.Color(0x736c62),trim=new THREE.Color(0x77736a)
  // batch.point writes scalar coordinates immediately; reuse scratch corners
  // across thousands of sills instead of allocating vectors for each slab.
  const l=new THREE.Vector2(),r=new THREE.Vector2(),u0=new THREE.Vector2(),v0=new THREE.Vector2()
  let deadline=performance.now()+3
  for(const [kind,polygon,height,shape] of rows){
    if(yieldFrame&&performance.now()>deadline){await yieldFrame();deadline=performance.now()+3}
    if(kind!==1||polygon.length<3||!Number.isFinite(height)||height<=0)continue
    const corners=polygon.map(([x,z])=>new THREE.Vector2(x,z))
    if(THREE.ShapeUtils.isClockWise(corners))corners.reverse()
    const first=corners[0]
    const key=Math.abs(Math.floor(first.x*731+first.y*313))
    const lucznicza=height===36&&polygon.some(([u,v])=>Math.abs(u+6.4)<.2&&Math.abs(v+66.1)<.25)
    const tint=new THREE.Color(lucznicza?0xffefbf:palette[key%palette.length])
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
    const tile=new THREE.Color(pitched?[0x934f37,0x985e47,0x894637][key%3]:[0x64615c,0x626461,0x6a6862,0x585956][key%4])
    let longest=0,axisX=1,axisZ=0
    for(let i=0;i<corners.length;i++){
      const a=corners[i],b=corners[(i+1)%corners.length],span=a.distanceTo(b)
      if(span<.001)continue
      if(span>longest){
        longest=span;axisX=(b.x-a.x)/span;axisZ=(b.y-a.y)/span
      }
      const blank=span<1.95||eave<2.8
      wall.strip(a,b,-.32,base,.012,.2,.022,.033,plinth,.27,.87)
      // Match the 3.2 m panel rhythm of no. 43 on nearby slab blocks.
      // Texture and projecting sills must share a bay count even after rounding.
      const bayWidth=lucznicza||(!pitched&&height>=12&&first.lengthSq()<180**2)?3.2:3.3
      const bays=Math.max(1,Math.round(span/bayWidth))
      const u=blank?.01:((key+i)%4)*.25,w=blank?.021:bays*.25
      if(lucznicza){
        const floor=(top-base)/levels
        for(const [low,high,color] of [[0,4,0xffef88],[4,10,span<6?0xffde90:0xfff2cd],[10,levels,0xffac89]]){
          wall.strip(a,b,base+low*floor,base+high*floor,u,(key%4+low)*.25,w,(high-low)*.25,new THREE.Color(color),low?.94:.72,1)
        }
      }else wall.strip(a,b,base,top,u,(key%4)*.25,w,levels*.25,tint,.67,1)
      wall.strip(a,b,top,eave,.012,.2,.022,.033,trim)
      if(span>=6&&!blank){
        // One detail draw per visible 64 m cell. The façade remains intact
        // when the shallow relief and projecting canopies leave view.
        const dx=(b.x-a.x)/span,dz=(b.y-a.y)/span
        const at=(out:THREE.Vector2,s:number,d:number)=>out.set(a.x+dx*s+dz*d,a.y+dz*s-dx*d)
        const cell=Math.floor((a.x+b.x)/128)+','+Math.floor((a.y+b.y)/128)
        let detail=cells.get(cell)
        if(!detail){detail=batch();cells.set(cell,detail)}
        const slab=(s:number,w:number,y:number,h:number,d:number,t:THREE.Color)=>{
          at(l,s-w/2,d);at(r,s+w/2,d)
          const u=at(u0,s-w/2,0),v=at(v0,s+w/2,0)
          detail.strip(u,l,y,y+h,.012,.2,.02,.025,t,.58,1)
          detail.strip(l,r,y,y+h,.012,.2,.02,.025,t,.58,1)
          detail.strip(r,v,y,y+h,.012,.2,.02,.025,t,.58,1)
          const n=detail.count()
          for(const p of [u,l,r,v])detail.point(p,y+h,.021,.205,t)
          detail.index.push(n,n+2,n+1,n,n+3,n+2)
          if(d>.5){
            for(const p of [u,l,r,v])detail.point(p,y,.021,.205,t,.54)
            detail.index.push(n+4,n+5,n+6,n+4,n+6,n+7)
          }
        }
        const step=span/bays
        slab(.24,.105,0,top,.14,steel)
        slab(span*.5,span,top,.125,.19,trim)
        for(let j=0;j<bays;j++){
          const s=(j+.5)*step
          if(j%5===1){
            slab(s,2.1,0,2.4,.11,enamel)
            for(const sign of [-1,1])detail.strip(at(l,s+sign*.49-.4,.135),at(r,s+sign*.49+.4,.135),.57,2.24,.012,.2,.022,.035,glass,.3,1)
            slab(s,2.7,2.43,.17,1.07,concrete)
          }
          for(let k=j%5===1?1:0;k<Math.min(levels,3);k++){
            const sill=base+(k+.25)*(top-base)/levels
            slab(s,step*.68,sill-.067,.079,.13,concrete)
          }
        }
      }
      if(ridge===i%2){
        const n=wall.count()
        wall.point(a,eave,.01,.09,tint);wall.point(a.clone().lerp(b,.5),height,.02,.22,tint)
        wall.point(b,eave,.03,.09,tint);wall.index.push(n,n+1,n+2)
      }
    }
    // Anchor the roof to its longest wall, preserving continuity across
    // triangles and both slopes even when a sector is rebuilt.
    const repeat=pitched?4:6.4+.22*(key%6)
    const roofVertex=(p:THREE.Vector2,h:number)=>{
      const x=p.x-first.x,z=p.y-first.y
      const u=(x*axisX+z*axisZ)/repeat,v=(z*axisX-x*axisZ)/repeat
      roof.point(p,h,u+(key%11)/11,v+(key%17)/17,tile,h<height?.84:1)
    }
    if(ridge<0){
      const triangles=THREE.ShapeUtils.triangulateShape(corners,[])
      const n=roof.count()
      for(const a of corners)roofVertex(a,height)
      for(const [a,b,c] of triangles)roof.index.push(n+a,n+c,n+b)
    }else{
      for(const i of [ridge,ridge+2]){
        const a=corners[i],b=corners[(i+1)%4],c=corners[(i+2)%4],d=corners[(i+3)%4]
        const n=roof.count()
        for(const [p,h] of [[a.clone().lerp(b,.5),height],[b,eave],[c,eave],[c.clone().lerp(d,.5),height]] as const)
          roofVertex(p,h)
        roof.index.push(n,n+2,n+1,n,n+3,n+2)
      }
    }
  }
  if(wall.index.length){
    const [walls,caps]=materials
    if(yieldFrame)await yieldFrame()
    wall.add(group,walls)
    if(yieldFrame)await yieldFrame()
    roof.add(group,caps)
    for(const detail of cells.values()){
      if(yieldFrame&&performance.now()>deadline){await yieldFrame();deadline=performance.now()+3}
      detail.add(group,walls,true)
    }
  }
  return group
}
