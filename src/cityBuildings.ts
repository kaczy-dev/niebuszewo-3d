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
    const c=canvas.getContext('2d',{willReadFrequently:true})!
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
      c.beginPath();c.rect(0,0,256,256);c.clip()
      c.fillStyle=['#e3dfd4','#d9d4c8','#e5e0d3','#e6e2d9'][Math.floor(random()*4)]
      c.fillRect(0,0,256,256)
      c.fillStyle='#594d4037';c.fillRect(0,0,2,256);c.fillRect(0,0,256,3)
      c.fillStyle='#fff9eb89';c.fillRect(2,3,254,1.5)
      for(let i=0;i<60;i++){
        c.fillStyle='#5448390b';c.fillRect(random()*250,0,1+random()*5,random()*200)
      }
      const balcony=col===1
      // Discolouration from patched render, leaky joints and sill brackets.
      for(let j=0;j<68;j++){
        const x=random()*256,y=random()*256,r=4+random()**3*38
        const patch=c.createRadialGradient(x,y,0,x,y,r)
        patch.addColorStop(0,j%3?'#3c2a1516':'#fff4d334')
        patch.addColorStop(1,'#65594000')
        c.fillStyle=patch;c.fillRect(x-r,y-r,2*r,2*r)
      }
      for(const edge of [45,208])for(let i=0;i<11;i++){
        const trail=c.createLinearGradient(0,193,0,200+random()*54)
        trail.addColorStop(0,'#46281244');trail.addColorStop(1,'#40392700')
        c.fillStyle=trail;c.fillRect(edge+random()*18-9,193,random()*2+1,60)
      }
      const lintel=c.createLinearGradient(0,0,0,96)
      lintel.addColorStop(0,balcony?'#302413a9':'#49362321');lintel.addColorStop(1,'#44291700')
      c.fillStyle=lintel;c.fillRect(0,0,256,96)
      const fall=c.createLinearGradient(0,185,0,256)
      fall.addColorStop(0,'#34221383');fall.addColorStop(.19,'#523c272b');fall.addColorStop(1,'#49352800')
      c.fillStyle=fall;c.fillRect(44,185,170,71)
      // Recessed reveals, with a brighter return on the exposed side.
      c.fillStyle='#574f48';c.fillRect(44,42,168,146)
      c.fillStyle='#a8a398';c.beginPath()
      c.moveTo(212,42);c.lineTo(205,51);c.lineTo(205,184);c.lineTo(212,187);c.fill()
      c.fillStyle='#302c2996';c.fillRect(47,45,158,9)
      // Mirror the opening sash on selected panels, keeping the balcony axis.
      c.save()
      if((row*3+col)%5<2){c.translate(256,0);c.scale(-1,1)}
      const frame=random()<.15?'#927358':'#eee9df'
      c.fillStyle=frame;c.fillRect(51,50,154,137)
      for(const [x,w] of [[58,44],[108,92]]){
        const sky=c.createLinearGradient(0,56,0,181)
        sky.addColorStop(0,'#8fa6b6');sky.addColorStop(.61,'#526169');sky.addColorStop(.62,'#38423f');sky.addColorStop(1,'#2c3030')
        c.fillStyle=sky;c.fillRect(x,56,w,125)
        c.fillStyle='#18252c69'
        for(let i=0;i<w-8;i+=8)c.fillRect(x+i,124+7*Math.sin(i*.11+row),8,48)
        c.fillStyle='#f6ead239'
        for(let i=0;i<w-6;i+=9)for(let y=137;y<176;y+=10)c.fillRect(x+i,y,4,5)
        const curtain=random()
        if(curtain<.65){
          const end=curtain<.32?178:100
          for(let j=0;j<w;j+=3){
            c.fillStyle='rgba(242,233,212,'+(.34+.16*Math.cos(j*.55)+random()*.15)+')'
            c.fillRect(x+j,56,Math.min(3,w-j),end-56)
          }
        }
        // Houseplants behind the glass on selected deep windowsills.
        // Derive positions from the panel, preserving the seeded window mix.
        if(w===92&&!balcony&&(row*7+col)%3===0){
          const pot=x+22+row*14
          c.fillStyle='#192725c9'
          for(let n=-2;n<=2;n++){
            c.beginPath();c.ellipse(pot+n*4,158+1.6*n*n,3,10-n*n,-n*.51,0,Math.PI*2);c.fill()
          }
          c.fillStyle='#875c48';c.fillRect(pot-7,169,14,12)
          c.fillStyle='#bf8363';c.fillRect(pot-9,167,18,3)
          c.fillStyle='#f9e3ca52';c.fillRect(pot-6,171,2,8)
        }
        const reveal=c.createLinearGradient(0,56,0,85)
        reveal.addColorStop(0,'#10171eba');reveal.addColorStop(1,'#141e2400')
        c.fillStyle=reveal;c.fillRect(x,56,w,29)
        c.fillStyle='#141e2455';c.fillRect(x,56,4,125)
        c.fillStyle='#faf9ee77';c.fillRect(x-3,55,1,125)
        if(col===3&&row!==1){
          c.fillStyle='#d2c9b9';c.fillRect(x,56,w,45+row*12)
          c.fillStyle='#34271977'
          for(let y=60;y<101+row*12;y+=5)c.fillRect(x,y,w,1.3)
        }
        c.strokeStyle='#282c2e9c';c.lineWidth=1.5;c.strokeRect(x,56,w,125)
        if(w===44&&balcony){
          // A glazed door behind the railing instead of a second sill.
          c.fillStyle=frame;c.fillRect(x-5,144,w+10,31)
          c.fillStyle='#353f3f';c.fillRect(x,151,w,24)
          c.fillStyle='#392d27';c.fillRect(x+w+1,129,3,13)
          c.fillStyle='#d7c6a9';c.fillRect(x+w-6,130,10,3)
        }else if(w===44){
          const crossbar=row%2?97:90
          c.fillStyle='#24201d88';c.fillRect(x,crossbar+3,w,3)
          c.fillStyle=frame;c.fillRect(x,crossbar,w,4)
          c.fillStyle='#fff9e898';c.fillRect(x,crossbar,w,1)
        }
      }
      c.restore()
      c.fillStyle='#605c52';c.fillRect(43,187,172,6)
      c.fillStyle='#f8f2e1';c.fillRect(43,184,172,5)
      if(balcony){
        const recess=c.createLinearGradient(0,112,0,176)
        recess.addColorStop(0,'#211d1900');recess.addColorStop(1,'#211d196e')
        c.fillStyle=recess;c.fillRect(14,112,228,64)
        c.fillStyle='#373e3b';c.fillRect(14,150,228,5)
        c.fillStyle='#b8b4a2';c.fillRect(14,150,228,1)
        for(let i=15;i<246;i+=32)c.fillRect(i,153,3,88)
        c.fillStyle=['#a4a773','#a9afa4','#9b9e72','#979e91'][row];c.fillRect(14,174,228,69)
        for(let i=15;i<240;i+=6){
          c.fillStyle='#2928273a';c.fillRect(i,174,1.7,69)
          c.fillStyle='#fff7dd3c';c.fillRect(i+2,174,1,69)
        }
        const patina=c.createLinearGradient(0,174,0,240)
        patina.addColorStop(0,'#322b2455');patina.addColorStop(.21,'#fff6dc12')
        patina.addColorStop(.8,'#312a2108');patina.addColorStop(1,'#412c1e49')
        c.fillStyle=patina;c.fillRect(14,174,228,66)
        c.fillStyle='#575b51';c.fillRect(14,172,228,3)
        for(const post of [18,127,235])c.fillRect(post,151,3,89)
        for(const post of [18,127,235]){
          c.fillStyle='#35292084';c.fillRect(post+1,182,2,2);c.fillRect(post+1,230,2,2)
          c.fillStyle='#88432168';c.fillRect(post+2,232,1.6,8)
        }
        c.fillStyle='#cecabd';c.fillRect(9,240,238,11)
        c.fillStyle='#514c46';c.fillRect(9,251,238,5)
        if(row!==1){
          c.fillStyle='#844632';c.fillRect(24,151,84,17)
          for(let j=0;j<80;j++){
            c.fillStyle=j%4?'#485a34':row===3?'#f0d7b6':'#b33143'
            c.beginPath();c.arc(28+random()*75,140+random()*13,random()*4+2,0,Math.PI*2);c.fill()
          }
        }
      }
      c.restore()
    }
  })
  const roof=sheet(256,c=>{
    c.fillStyle='#e2e0d9';c.fillRect(0,0,256,256)
    for(let i=0;i<256;i+=32){
      // Stagger the end laps and fade the strips independently.
      c.fillStyle=random()<.5?'#52463812':'#fffdf422';c.fillRect(i,0,32,256)
      const joint=14+Math.floor(random()*211)
      c.fillStyle='#43372d31';c.fillRect(i,joint,32,2)
      c.fillStyle='#fff9eb59';c.fillRect(i,joint+2,32,1)
      c.fillStyle='#423b3445';c.fillRect(i,0,2,256)
      c.fillStyle='#fffffc84';c.fillRect(i+2,0,1,256)
      for(let j=0;j<16;j++){
        c.fillStyle='#51473b12'
        c.fillRect(i+random()*3,random()*218,1+random()*4,5+random()*33)
      }
    }
    for(let i=0;i<54;i++){
      const x=24+random()*208,y=24+random()*208
      const weather=c.createRadialGradient(x,y,0,x,y,8+random()*16)
      weather.addColorStop(0,'#53452d21');weather.addColorStop(1,'#53452d00')
      c.fillStyle=weather;c.fillRect(x-24,y-24,48,48)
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

export async function cityBuildings(rows:[number,number[][],number,string][],yieldFrame?:()=>Promise<void>):Promise<THREE.Group>{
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
    const [walls,caps]=buildingMaterials()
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
