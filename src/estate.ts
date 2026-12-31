import {goalSeat} from './goalSeat'
import {privet,borders} from './privet'
import {plantBounds} from './plantBounds'
import {addGrain} from './yardPaint'
import {yardPainter} from './yardPainter'
import {elevation} from './panels'
import {breeze} from './breeze'
import {spatialBatches,withinDetail} from './visibility'
import {streetSurface} from './support'
import {groundLayer} from './ground'
import {groundTexture} from './groundTextures'

import * as THREE from 'three'

type Pen = CanvasRenderingContext2D
type Tint = number | string | THREE.Color
export function estate(scene: THREE.Scene, solid:(x:number,y:number,z:number,w:number,h:number,d:number)=>void,canopy:(x:number,z:number,width:number,angle:number)=>void){
  // Keep the existing tree and car layout after retiring three generated ground textures.
  let seed=1885356232
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pick=<T>(a:T[])=>a[Math.floor(rand()*a.length)]
  const tau=Math.PI*2
  function texture(size:number, draw:(c:Pen,s:number)=>void){
    const sheet=document.createElement('canvas')
    sheet.width=sheet.height=size
    draw(sheet.getContext('2d',{willReadFrequently:true})!,size)
    const t=new THREE.CanvasTexture(sheet)
    t.wrapS=t.wrapT=THREE.RepeatWrapping
    t.anisotropy=4
    t.colorSpace=THREE.SRGBColorSpace
    return t
  }
  function grit(c:Pen,s:number,amount:number){seed=addGrain(c,s,amount,seed)}
  const painter=yardPainter()
  // Three shared material pairs for every road, path and lawn on the estate.
  function groundMaterial(id:string,roughness:number,strength:number){
    return new THREE.MeshStandardMaterial({
      map:groundTexture(id),normalMap:groundTexture(id,'nor_gl'),normalScale:new THREE.Vector2(strength,strength),roughness
    })
  }
  const grass=groundMaterial('leafy_grass',.96,.79)
  const asphalt=groundMaterial('asphalt_02',.87,.63)
  const paving=groundMaterial('concrete_pavement_02',.92,.68)
  for(const mat of [grass,asphalt,paving])mat.userData.dryRoughness=mat.roughness
  const concrete=texture(512,c=>{seed=painter.draw(c,512,seed)})
  const shade=texture(128,(c,s)=>{
    const g=c.createRadialGradient(64,64,1,64,64,64)
    g.addColorStop(0,'#1c150ccd');g.addColorStop(.6,'#28190667');g.addColorStop(1,'#18120000')
    c.fillStyle=g;c.fillRect(0,0,s,s)
  })
  // Batch repeated details by geometry and material, including contact shadows.
  const cube=new THREE.BoxGeometry(),pole=new THREE.CylinderGeometry(.42,.55,1,8),plane=new THREE.PlaneGeometry()
  const lampGlass=new THREE.MeshStandardMaterial({roughness:.33})
  lampGlass.userData.evening=0xffd697
  const paint=new THREE.MeshStandardMaterial({roughness:.82})
  const stone=new THREE.MeshStandardMaterial({map:concrete})
  const ao=new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
  const batches=new Map<THREE.Material,{geo:THREE.BufferGeometry,mats:THREE.Matrix4[],colors:number[]}[]>()
  const partColor=new THREE.Color()
  const rot=new THREE.Euler(),q=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3()
  function part(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,color:Tint,ry=0,rx=0,rz=0){
    if(!batches.has(mat))batches.set(mat,[])
    const list=batches.get(mat)!
    let batch=list.find(o=>o.geo===geo)
    if(!batch){batch={geo,mats:[],colors:[]};list.push(batch)}
    batch.mats.push(new THREE.Matrix4().compose(pos.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz,'YXZ')),scale.set(w,h,d)))
    partColor.set(color)
    batch.colors.push(partColor.r,partColor.g,partColor.b)
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:Tint,ry=0,mat:THREE.Material=paint)=>part(cube,mat,x,y,z,w,h,d,color,ry)
  const shadow=(x:number,z:number,w:number,d:number)=>part(plane,ao,x,.026,z,w,d,1,0xffffff,0,-Math.PI/2)
  const benchRows=[14,27,37,48]
  // Concentrate the existing ground grid around the footpaths. World UVs
  // stay continuous, with no extra decal passes or coplanar surfaces.
  const lawnX=[0,5,10,12,13,14,15,16,17,18,19,19.5,20,20.7,21.5,23,25,26,27,28,29,32,38,46,55,66,79,93,108,124,141,160,180]
  const lawnZ=[-180,-150,-120,-95,-75,-58,-44,-32,-22,-13,-6,0,5,9,11,12,13,14,15,16,17,19,21,23,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,42,44,46,47,48,49,50,51,53,55,57,60,64,69,75,82,90,99,109,120,132,145,158,170,180]
  function wearAt(x:number,z:number){
    const u=Math.abs(x)
    if(u<11||u>30||z<10||z>52)return 0
    const jitter=.13*Math.sin(x*2+z*3)
    const rack=Math.max(0,1-((u-27)/1.9)**2-((z-34)/2.8)**2)
    let wear=rack
    for(const row of benchRows){
      const gap=z-row+jitter
      if(Math.abs(gap)>3)continue
      const seat=1-((u-19.5)/1.7)**2-(gap/1.65)**2
      const trail=u>=11&&u<=18?1-Math.abs(gap+.42*Math.sin(u+row))*.9:0
      wear=Math.max(wear,seat,trail*.73)
    }
    return wear
  }
  // Two worn shortcuts from the bench by the pavement to the carpet racks.
  // Sample the same curve for the soil and the height of individual tufts.
  function rackPath(x:number,z:number){
    const u=Math.abs(x)
    if(u<19||u>27||z<32||z>39)return 0
    const t=(u-19)/8
    const line=37-3*t+(.54*Math.sign(x)+.16*Math.sin(u*1.7))*Math.sin(t*Math.PI)
    const width=1.02+.14*Math.sin(x*2.7+z)
    return Math.max(0,1-((z-line)/width)**2)
  }
  const paths=streetSurface()
  function surface(x:number,z:number,w:number,d:number,y:number,material:THREE.MeshStandardMaterial,tile:number){
    const divisions=material===grass?lawnX.length*2-2:1
    if(y>0)paths.add(x,z-d/2+.35,x,z+d/2-.35,w,y)
    const walkway=material===paving
    const vertical=d>w
    const along=Math.min(48,Math.ceil(Math.max(w,d)/3))
    const rows=material===grass?lawnZ.length-1:1
    const g=new THREE.PlaneGeometry(w,d,walkway?(vertical?4:along):divisions,walkway?(vertical?along:4):rows),uv=g.attributes.uv
    if(walkway){
      // A narrow weathered strip along both edges, with varying width and
      // staining. Preserve the world-space texture scale after moving vertices.
      const tone=new THREE.BufferAttribute(new Float32Array(uv.count*3),3)
      const p=g.attributes.position
      for(let i=0;i<uv.count;i++){
        const side=vertical?uv.getX(i):uv.getY(i)
        const t=vertical?p.getY(i)-z:p.getX(i)+x
        const damp=.5+.3*Math.sin(t*.92+x)+.2*Math.sin(t*2.7+z)
        const band=(.08+.22*damp)/Math.min(w,d)
        if(side===.25||side===.75){
          const u=side<.5?band:1-band
          if(vertical){uv.setX(i,u);p.setX(i,w*(u-.5))}
          else{uv.setY(i,u);p.setY(i,d*(u-.5))}
        }
        const edge=side===0||side===1
        const shade=edge?.72-.26*damp:1-.06*damp
        tone.setXYZ(i,shade,shade+(edge?.055:0),shade*(edge?.78:.97))
      }
      g.setAttribute('color',tone);material.vertexColors=true
    }
    if(material===grass){
      const tint=new THREE.BufferAttribute(new Float32Array(uv.count*3),3)
      for(let i=0;i<uv.count;i++){
        const col=i%(divisions+1)-divisions/2
        const a=Math.sign(col)*lawnX[Math.abs(col)],b=-lawnZ[Math.floor(i/(divisions+1))]
        g.attributes.position.setXY(i,a,b)
        uv.setXY(i,.5+a/w,.5+b/d)
        const meadow=Math.sin(a*.18+Math.cos(b*.31))*Math.cos(b*.24+a*.12)
        const patch=.5+.19*meadow+.18*Math.sin(a*.65+b*.31)+.13*Math.cos(b*.84-a*.16)
        const dry=Math.max(0,meadow)*.19
        const wear=Math.max(wearAt(a,-b),rackPath(a,-b)*.67)
        tint.setXYZ(i,.42+.36*patch+dry+.79*wear,.72+.22*patch-.12*wear,.39+.35*patch-dry-.17*wear)
      }
      g.setAttribute('color',tint)
      material.vertexColors=true
    }
    for(let i=0;i<uv.count;i++) uv.setXY(i,(x+(uv.getX(i)-.5)*w)/tile,(-z+(uv.getY(i)-.5)*d)/tile)
    const mesh=new THREE.Mesh(g,material)
    mesh.position.set(x,y,z);mesh.rotation.x=-Math.PI/2;groundLayer(mesh,y);scene.add(mesh)
  }
  surface(0,0,360,360,0,grass,3.8)
  surface(24,3,18,2.4,.012,paving,2.4)
  surface(0,56,70,2.4,.012,paving,2.4)
  for(const x of [-18,18])surface(x,29,2.3,55,.015,paving,2.4)
  surface(-100,52.7,14.4,5.4,.019,paving,2.4)
  // Connect the existing zebra and pavement to the mapped access road.
  surface(-119,30.5,7,61,.013,asphalt,3.6)
  surface(-114.38,29,2.12,60,.014,paving,2.4)
  surface(-111,24,3.8,31,.016,asphalt,3.6)
  surface(-113,42,6,5,.018,asphalt,3.6)
  for(let n=0;n<6;n++)box(-111,.028,9+n*6,3.7,.01,.095,0xd4cfbb)
  for(let n=0;n<6;n++)shadow(-106+n*2.35,50,5.4,2.45)
  surface(-27,7.5,2.28,9,.017,paving,2.4)
  // Short precast edging between the cross paths. Keep the centre clear
  // and avoid a coplanar strip over the OSM pavement at the junctions.
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const z=5.19+i*.96
      const x=side*(1.343+.006*Math.sin(i*3+side))
      const top=.063+.006*Math.cos(i*2+side)
      box(x,(top-.02)/2,z,.096,top+.02,.947,[0xafa997,0x99978c,0xaba899][(i+side+1)%3],0,stone)
      box(x+.067*side,.025,z,.043,.023,.955,0x655f46)
    }
  }
  // A continuous paved apron under the full entrance canopy.
  surface(0,1.5,4.84,3,.018,paving,2.4)
  surface(0,7.5,2.6,9,.018,paving,2.4)
  for(const x of [-36.5,36.5])surface(x,29,4,43,.012,asphalt,3.6)
  for(const x of [-36.5,36.5]) for(let z=8;z<=50;z+=6)
    box(x,.02,z,3.8,.01,.09,0xd5cfaf)
  // OSM pavement is at .025 + .001 m. Separate the translucent contact
  // shadow from it without changing pavement geometry or foot support.
  part(plane,ao,0,.036,0,72,5,1,0xffffff,0,-Math.PI/2)

  const leafMap=texture(512,(c,s)=>{
    // Branchlets diverge from five curved leaders. Keep the original three
    // samples per cluster and seven per leaf to preserve the estate seed.
    const clusters=Array.from({length:145},(_,i)=>{
      const axis=(i%5)*tau/5-.94
      const t=rand(),side=(rand()-.5)*(1.36-.61*t),depth=rand()
      const arc=axis+.19*Math.sin(4*t+axis)
      // Leave space for the outer leaves and their mip levels at the edges.
      const r=38+149*t
      return {x:256+r*Math.cos(arc+side),y:256+r*Math.sin(arc+side),
        u:256+r*.63*Math.cos(arc),v:256+r*.63*Math.sin(arc),depth,arc,side,i,rim:t*t}
    }).sort((a,b)=>a.depth-b.depth)
    for(let i=0;i<5;i++){
      const a=i*tau/5-.94
      c.beginPath();c.moveTo(256,273)
      c.quadraticCurveTo(256+60*Math.cos(a+.3),256+60*Math.sin(a+.3),256+136*Math.cos(a),256+136*Math.sin(a))
      c.strokeStyle='#55442d';c.lineWidth=4;c.stroke()
    }
    // Compose the LCG once for skipped leaves. Keep the same seed for later
    // trees, shrubs and parked vehicles without 126875 discarded samples.
    let jumpA=1,jumpB=0
    for(let i=0;i<125*7;i++){
      jumpA=Math.imul(jumpA,1664525)
      jumpB=Math.imul(jumpB,1664525)+1013904223
    }
    // Quantise only the paint lookup. Reserve lighter, warmer tones for
    // exposed upper shoots and cooler, denser greens for lower clusters.
    const leafPaint:string[]=[]
    for(const {x,y,u,v,depth,arc,side,i,rim} of clusters){
      c.strokeStyle='#54472c';c.lineWidth=1.6;c.beginPath();c.moveTo(u,v)
      c.quadraticCurveTo((u+x)/2,(y+v)/2+7,x,y);c.stroke()
      const clusterRadius=24+10*Math.sin(i*17)
      for(let j=0;j<50;j++){
        const a=rand()*tau,r=rand()**.55*clusterRadius
        const sinA=Math.sin(a)
        const l=19+depth*16+rim*8+(256-y)*.036-10*sinA*r/36+rand()*14
        // Cooler leaves near the shaded stem, yellow-green at shoot tips.
        const hue=90+rand()*19-l*.3-9*rim+5*(.5-depth),length=rand()*5+5,width=rand()*2.2+2,tilt=rand()-.5
        const px=x+r*Math.cos(a),py=y+r*sinA,angle=arc+side+tilt*1.6+.47*sinA
        const ca=Math.cos(angle),sa=Math.sin(angle)
        const dx=length*ca,dy=length*sa,wx=2*width*sa,wy=2*width*ca
        const h=Math.round(hue/2)*2,light=Math.round(l/2)*2
        const key=h*64+(light>>1)
        c.fillStyle=leafPaint[key]??=('hsl('+h+','+(light>46?38:light<26?28:32)+'%,'+light+'%)')
        c.beginPath();c.moveTo(px-dx,py-dy)
        c.quadraticCurveTo(px-wx,py+wy,px+dx,py+dy)
        c.quadraticCurveTo(px+wx,py-wy,px-dx,py-dy);c.fill()
        // A folded blade catches light on its upper half. Keep the centre
        // crease aligned with the stem without touching the cutout boundary.
        if(length>7.5&&light>=32){
          const side=ca<0?1:-1
          c.fillStyle='#ffed9f32'
          c.beginPath();c.moveTo(px-.93*dx,py-.93*dy)
          c.quadraticCurveTo(px-side*wx*.9,py+side*wy*.9,px+.93*dx,py+.93*dy)
          c.fill()
        }
      }
      seed=(Math.imul(seed,jumpA)+jumpB)>>>0
    }
    grit(c,s,19)
  })
  // Leaf sprays are cutouts viewed from both sides. Edge-on fragments
  // have little visible area but pay for all anisotropic samples.
  leafMap.anisotropy=1
  leafMap.wrapS=leafMap.wrapT=THREE.ClampToEdgeWrapping
  // Rounded clumps carry the volume. Smaller leaf sprays break up the silhouette.
  const foliage=new THREE.MeshLambertMaterial({map:leafMap,alphaTest:.34,alphaToCoverage:true,side:THREE.DoubleSide})
  const coreMap=texture(256,(c,s)=>{
    c.fillStyle='#43572f';c.fillRect(0,0,s,s)
    // Group the interior into shaded boughs and warm shoots. Broader
    // underpainting replaces the first 2400 overdrawn leaves. Advance the
    // same six samples per skipped leaf to keep the layout reproducible.
    for(let i=0;i<2400*6;i++)seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const shade=['#617943b6','#526f42ad','#273f32b6','#40583cac','#879858b1']
    const sun=['#9fac60ae','#80954eab','#395230be','#546a39b4','#b1bc6fa4']
    for(let i=0;i<5000;i++){
      const tone=Math.floor(rand()*5),x=rand()*s,y=rand()*s
      const phase=tau*(x*3+y*2)/s
      const exposed=Math.sin(phase)+.63*Math.cos(tau*(y*5-x)/s)>-.35
      c.fillStyle=(exposed?sun:shade)[tone]
      const scale=i<2300?1.44:1
      c.beginPath()
      c.ellipse(x,y,(rand()*5+2)*scale,(rand()*3+1)*scale,rand()*tau,0,tau)
      c.fill()
    }
    grit(c,s,26)
    // Break the solid silhouette into groups of leaves without extra triangles.
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<420;i++){
      const x=(i*67.32)%256,y=(i*119.75)%256
      c.beginPath();c.ellipse(x,y,3+i%8,2+i%4,i*2.39,0,tau);c.fill()
    }
    c.globalCompositeOperation='source-over'
  })
  coreMap.repeat.set(3,2)
  const coreMat=new THREE.MeshLambertMaterial({map:coreMap,vertexColors:true,alphaTest:.43,alphaToCoverage:true})
  coreMat.userData.snowCover=true
  const volume=new THREE.IcosahedronGeometry(.44,1)
  const distantVolume=new THREE.IcosahedronGeometry(.47,0)
  // Bake deeper shade in the lower crown and round out the coarse LOD normals.
  for(const geo of [volume,distantVolume]){
    const vertices=geo.attributes.position
    const colors=new THREE.BufferAttribute(new Float32Array(vertices.count*3),3)
    const v=new THREE.Vector3()
    for(let i=0;i<vertices.count;i++){
      v.fromBufferAttribute(vertices,i)
      const lobe=Math.sin(v.x*12+v.y*9)*Math.cos(v.z*22-v.x*7)
      // Vary leaf density where smaller boughs meet the crown. An
      // asymmetrical shoulder avoids the ball silhouette on distant trees.
      const shoulder=Math.sin(6*v.x-4*v.z+v.y)*(.48-v.y)
      const brightness=.78+.67*v.y+.084*lobe+.082*shoulder
      // Yellow-green tips on exposed shoots, cooler light under the canopy.
      const tips=THREE.MathUtils.smoothstep(v.y+.075*lobe,.04,.43)
      colors.setXYZ(i,brightness*(.94+.14*tips),brightness,brightness+.07-.14*v.y-.09*tips)
      v.multiplyScalar(.82+.074*lobe+.047*shoulder)
      v.x+=.22*v.y*v.y;v.z-=.069*v.y
      vertices.setXYZ(i,v.x,v.y,v.z)
      v.normalize()
      geo.attributes.normal.setXYZ(i,v.x,v.y,v.z)
    }
    geo.setAttribute('color',colors)
  }
  // Fold a hexagon over a central ridge. The leaves reach at most
  // 187 + 34 + 10 px from the centre. All six sides stay outside that
  // radius, skipping 27% of the square UV area with the same four faces.
  const spray=new THREE.BufferGeometry()
  spray.setAttribute('position',new THREE.Float32BufferAttribute([
    -.25,.44,-.066, .28,.47,-.047, -.47,.006,.052, .47,.025,.048,
    -.28,-.48,-.12, .26,-.42,-.15
  ],3))
  spray.setAttribute('uv',new THREE.Float32BufferAttribute([
    .218,.966, .782,.966, 0,.5, 1,.5, .218,.034, .782,.034
  ],2))
  spray.setIndex([0,2,1,1,2,3,2,4,3,3,4,5])
  spray.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(18),3))
  for(let i=0;i<spray.attributes.position.count;i++){
    const p=spray.attributes.position
    const n=new THREE.Vector3(p.getX(i),.82+p.getY(i),.62).normalize()
    spray.attributes.normal.setXYZ(i,n.x,n.y,n.z)
  }
  // Wrapped fissures and raised bark scales use their own seed. Height
  // repeats cleanly so forked limbs and trunks can share one material.
  const barkMap=texture(256,(c,s)=>{
    let state=9423
    const noise=()=> (state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
    const img=c.createImageData(s,s)
    // The 256 px bark tile wraps at integer harmonics. Reuse its sine
    // samples for the grooves and tint the exposed lip along each split.
    const sine=Float32Array.from({length:s},(_,i)=>Math.sin(tau*i/s))
    const mask=s-1,q=s/4
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const warp=tau*x/s+.052*sine[(5*x+y)&mask]+.018*sine[(8*x-3*y+q)&mask]+.009*sine[(29*x+6*y)&mask]
      const ridge=Math.cos(warp*19+sine[(y+4*x)&mask])
      const fissure=Math.max(0,Math.sin(43*warp+.9*sine[(4*y+x+q)&mask]))
      const square=fissure*fissure,split=square*square*square
      const fleck=sine[(9*x+3*y)&mask]*sine[(22*x+5*y+q)&mask]
      const lip=38*(square-split)
      const tone=168+ridge*28-split*(53+31*fleck)+lip+24*fleck+40*(noise()-.5)
      const i=(y*s+x)*4
      // Pale grey-green lichen grows in broken patches on raised bark.
      // Integer frequencies preserve the seam of the repeating trunk tile.
      const colony=sine[(4*x+3*y)&mask]+sine[(x-5*y)&mask]+.48*fleck
      const lichen=Math.max(0,colony-1.42)*(1-split)
      img.data[i]=tone+4+lichen*27;img.data[i+1]=tone+lichen*50
      img.data[i+2]=tone-6+lichen*36;img.data[i+3]=255
    }
    c.putImageData(img,0,0)
    for(let i=0;i<1900;i++){
      const x=noise()*s,y=noise()*s,length=2+noise()**2*20
      c.fillStyle=noise()<.65?'#251f1a37':'#ffefd541'
      c.beginPath();c.ellipse(x,y,.4+noise(),length,.23*(noise()-.5),0,tau);c.fill()
    }
  })
  barkMap.repeat.set(1,3)
  const bark=new THREE.MeshStandardMaterial({map:barkMap,roughness:.96})
  // The detailed trunk already has its own instance batch. Share the bark
  // texture but bake damp ground and moss into its lowest two rings only.
  const trunkBark=bark.clone()
  trunkBark.vertexColors=true
  // Nonuniform ring spacing confines the root flare to the lowest 40 cm.
  const bole=new THREE.CylinderGeometry(.24,.54,1,9,4,true)
  {
    const p=bole.attributes.position
    const color=new THREE.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<p.count;i++){
      const level=Math.floor(i/10),a=(i%10)*tau/9
      const ridge=.76*Math.cos(4*a)+.24*Math.sin(3*a+.6)
      const y=[1,.72,.35,.057+.021*ridge,-.004][level]
      const r=[.23,.355,.454,.52,.86][level]*(1+ridge*[.055,.071,.084,.19,.38][level])
      p.setXYZ(i,r*Math.sin(a)+y*y*.68,y-.5,r*Math.cos(a)+.11*Math.sin(y*5))
      bole.attributes.uv.setXY(i,(i%10)/9+.035*Math.sin(y*5),y)
      const moss=level>=3?.5+.5*Math.cos(a*2-.5):0
      const light=level===4?.48+.15*ridge:level===3?.82+.11*ridge:1
      color.setXYZ(i,light*(1-.23*moss),light*(1+.11*moss),light*(1-.14*moss))
    }
    bole.setAttribute('color',color)
    bole.computeVertexNormals()
    // Both sides of the UV seam share one smooth surface.
    const normals=bole.attributes.normal,left=new THREE.Vector3(),right=new THREE.Vector3()
    for(let i=0;i<p.count;i+=10){
      left.fromBufferAttribute(normals,i).add(right.fromBufferAttribute(normals,i+9)).normalize()
      normals.setXYZ(i,left.x,left.y,left.z)
      normals.setXYZ(i+9,left.x,left.y,left.z)
    }
  }
  // Three five-sided tapered sections per fork have fewer triangles than
  // the old single capped cylinder, with no end discs inside the joints.
  const twig=new THREE.CylinderGeometry(.235,.5,1,5,1,true)
  function limb(x:number,y:number,z:number,u:number,v:number,t:number,diameter:number,color:number){
    const dx=u-x,dy=v-y,dz=t-z,horizontal=Math.hypot(dx,dz)
    part(twig,bark,(u+x)*.5,(v+y)*.5,(t+z)*.5,diameter,Math.hypot(dx,dy,dz)+diameter*.4,diameter,
      color,Math.atan2(dx,dz),Math.atan2(horizontal,dy))
  }
  // Bake canopy occlusion into the instance tint. Cooler lower branches
  // and warm young tips keep their depth with mobile shadow maps disabled.
  const sprayColor=new THREE.Color()
  function leafTint(tint:Tint,dy:number,lobe:number){
    const light=.93+.48*dy+.058*lobe
    sprayColor.set(tint)
    sprayColor.r*=light+.11*dy
    sprayColor.g*=light
    sprayColor.b*=light-.19*dy
    return sprayColor
  }
  function crown(x:number,y:number,z:number,w:number,h:number,tint:Tint){
    const a=rand()*tau
    const near=Math.hypot(x,z-25)<65&&w>1
    const streetTree=x< -50&&z>0&&z<75&&w>2
    part(near||streetTree?volume:distantVolume,coreMat,x,y,z,w,h*.93,w*.9,tint,a)
    // On columnar trees a full-height rotated spray can poke far beyond
    // the crown. Limit its reach and keep the tall axis close to vertical.
    // The full height still drives placement and the distant silhouette.
    const leafHeight=Math.min(h,w*1.35)
    const tilt=Math.min(1,w/h)
    if((near||streetTree)&&w>2&&h>2){
      for(let j=0;j<(near?5:3);j++){
        const angle=a+2.4*j,lobe=Math.sin(angle*3),spread=(.28+.055*lobe)*w
        const dy=(j-3)*.06+.041*lobe
        part(spray,foliage,x+spread*Math.sin(angle),y+h*dy,z+spread*Math.cos(angle),
          w*.41,leafHeight*(.41+.094*Math.sin(angle)),w*.52,leafTint(tint,dy,lobe),angle+.42,(-.68+.21*lobe)*tilt,.61*lobe*tilt)
      }
    }
    const count=near?(w<2?20:18):streetTree?11:5
    for(let i=0;i<count;i++){
      const phi=a+i*2.39996,lobe=Math.sin(3*phi),dy=(i+.5+.32*lobe)/count-.5
      const r=(.314+.042*lobe)*Math.sqrt(1-4*dy*dy)
      // Stagger the tiers without moving the horizontal batch boundaries.
      // Group the lower, older shoots into draping fans and taper new growth.
      const tier=Math.sin(5*phi+a)
      const lift=dy*.75+.045*tier*(1-4*dy*dy)
      const spread=.97+.13*Math.sin(phi*7)-.12*dy
      const roll=Math.cos(phi*3)
      const shortShrub=w<2&&h<=w
      part(spray,foliage,x+w*r*Math.sin(phi),y+h*lift,z+w*r*Math.cos(phi),
        w*(w<2?.39:.48)*spread,leafHeight*(shortShrub?.83:.45+.04*roll+.035*tier),w*.46,leafTint(tint,lift/.75,lobe),
        phi+.34*roll,(-lift*2.4+.14*lobe)*tilt,(.74*roll+.13*tier)*tilt)
    }
  }
  // Three silver birches on the grass strip beside the 37–43 footpath.
  // One shared wrap for white bark, short lenticels and dark peeling scars.
  const silverMap=texture(128,(c,s)=>{
    c.fillStyle='#dedbd1';c.fillRect(0,0,s,s)
    for(let i=1;i<=360;i++){
      const x=i*71%s,y=i*31%127
      c.fillStyle=i%13===0?'#423e3a':i%4?'#746f6038':'#fff9ee83'
      c.fillRect(x,y,2+i%11,i%13===0?2:1)
      if(i%13===0){
        c.fillStyle='#62584b'
        c.fillRect(x+3,y-2,3+i%5,3)
      }
    }
  })
  silverMap.repeat.set(1,4)
  const silverBark=new THREE.MeshStandardMaterial({map:silverMap,vertexColors:true,roughness:.93})
  function birch(x:number,z:number,h:number){
    const tilt=.095*Math.sin(x*1.12),width=h*.028
    const dx=Math.cos(tilt)*width*.68-Math.sin(tilt)*h*.62
    const tint=x< -20?0x9ca99e:0x9aaba9
    solid(x,h*.24,z,width,h*.48,width)
    part(bole,silverBark,x-h*.31*Math.sin(tilt),h*.31*Math.cos(tilt),z,width,h*.62,width,0xffffff,0,0,tilt)
    shadow(x,z,1.08,1.22)
    canopy(x,z,h*.42,tilt)
    for(let i=0;i<5;i++){
      const a=i*2.4+x,top=i===4
      const spread=top?0:h*(.115+.043*Math.sin(a))
      const u=x+dx+spread*Math.sin(a),v=z+spread*Math.cos(a)
      const y=h*(top?.78:.49+.055*i)
      const joint=.27+i*.064
      const bx=x+dx*joint/.62-width*.68*(joint/.62)*(1-joint/.62)
      limb(bx,joint*h,z,u,y,v,width*(top?.54:.38),0xe5dfcf)
      const w=h*(top?.29:.21),length=h*(top?.55:.4)
      part(volume,coreMat,u,y,v,w,length,w*.9,tint,a)
      // Outer foliage hangs below the supporting limb, with the tips
      // staggered vertically. Reuse the same wind and distance culling.
      for(let j=0;j<14;j++){
        const angle=a+j*2.4,t=Math.sin(3*angle),r=w*(.34+.055*t)
        const lift=.12-j*.026
        part(spray,foliage,u+r*Math.sin(angle),y+length*lift,v+r*Math.cos(angle),
          w*.33,length*(.42+.18*t),w*.33,leafTint(tint,lift,t),angle,.25*t,.16*Math.cos(angle))
      }
    }
  }
  birch(-5,8.5,8.6)
  birch(-3.48,12.42,9.3)
  function tree(x:number,z:number,h:number){
    if(x>45&&x<67&&z>-19&&z<37||x>51&&x<112&&z>70&&z<106||x<-123&&Math.abs(z-33)<5||x>20&&x<34&&z>39&&z<52)return
    if((x===-10||x===-33)&&z<10){
      // Preserve the deterministic layout after replacing two trees.
      // Original tree used width, tint, five height/yaw pairs and a top yaw.
      for(let i=0;i<13;i++)rand()
      birch(x,z,h)
      return
    }
    const w=h*(rand()*.41+.43),trunk=h*.042
    const tint=pick([0xc2cb93,0x97ae89,0xb4be94,0xadc2a6,0xe3d894])
    const lean=Math.sin(x*.71+z*.44)
    solid(x,h*.24,z,trunk,h*.48,trunk)
    const family=Math.cos(.72*x+2.31*z)
    const upright=family>.43
    const breadth=w*(upright?.7:1.04-.07*family)
    const barkTint=family<-.45?0xb4afa3:family>.43?0x837d70:0x998473
    const distant=Math.hypot(x,z-20)>62
    const spin=lean*3.1
    part(distant?pole:bole,distant?bark:trunkBark,x,h*.31,z,trunk,h*.62,trunk*(1+.085*family),barkTint,spin)
    canopy(x,z,breadth,spin)
    shadow(x,z,1.12+trunk*2.7,1.08+trunk*2.45)
    if(distant){
      crown(x,h*.61,z,breadth,h*(upright?.84:.68),tint)
      crown(x+lean*.17*breadth,h*.78,z+.09*breadth,breadth*.74,h*.54,tint)
      return
    }
    for(let i=0;i<5;i++){
      const a=i*2.39996+lean,r=(.26+.072*Math.cos(a*3+family))*breadth
      const y=(.5+rand()*.235+.04*Math.sin(i+spin))*h
      const joint=(.25+.036*i+.018*Math.sin(i+spin))*h
      const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r
      const bx=x+Math.sin(a+.26*lean)*r*.58,bz=z+Math.cos(a+.26*lean)*r*.58
      const by=joint+(y-joint)*.41
      const thick=trunk*(.53-.04*i)
      limb(x+trunk*.16*Math.cos(spin),joint,z-trunk*.16*Math.sin(spin),bx,by,bz,thick,barkTint)
      limb(bx,by,bz,u,y,v,thick*.63,barkTint)
      limb(bx,by,bz,bx+Math.sin(a+1.12)*r*.4,y-.035*h,bz+Math.cos(a+1.12)*r*.4,thick*.42,barkTint)
      crown(u,y,v,breadth*(.54+.1*Math.cos(a)),h*(.36+.07*Math.sin(a+lean)+(upright?.11:0)),tint)
    }
    crown(x+lean*.12*breadth,h*(upright?.84:.79),z+family*.1*breadth,breadth*.73,h*(upright?.58:.42),tint)
  }
  for(const sign of [-1,1]){
    for(const [x,z,h] of [[10,7,9],[26,8,11],[22,20,7],[30,27,10],[24,40,9],[31,51,13],[9,52,9],[34,-8,12]])
      if(!(sign<0&&x===22))tree(sign<0&&x===26?-33:sign*x,z+rand()*2-1,h+rand()*2)
    for(let z=-14;z<60;z+=9){
      if(Math.abs(z-3)>2&&Math.abs(z-56)>2) tree(sign*48,z,8+rand()*6)
    }
    for(let i=0;i<22;i++){
      const x=sign*(3+rand()*27),z=5.6+rand()*.53
      if(Math.abs(x+27)<=1.75||Math.abs(x-22)<=6)continue
      // Vary the hedge along its length, keeping the walkway clear and
      // contact shading aligned with the actual base of each shrub.
      const growth=Math.sin(x*.84+z*2.7),height=.61+.116*growth+.056*Math.cos(x*3)
      const width=1.48+.12*growth
      const tint=pick([0xa9a782,0x78966a,0x9ca771])
      if(x> -15.6&&x<9){rand();continue}
      crown(x,height*.397,z+1.6,width,height,tint)
      shadow(x,z+1.6,width*1.41,width*.91)
    }
  }
  for(const s of [-1,1]){
    for(const [x,z,h] of [[5,73,9],[17,74,14],[25,59,7],[32,72,13],[52,74,11],[61,60,8],[66,72,16],[57,46,16],[63,31,9],[56,13,12],[61,-4,9],[49,-14,8]]){
      tree(s*x,(s<0&&x===61&&z===60?52:z)+rand()*.65,h+rand()*2)
    }
    for(let n=0;n<28;n++){
      const x=s*(2+n*1.05),z=58.6+rand()*.72
      if(Math.abs(Math.abs(x)-18)<2||n%11===5)continue
      const h=.68+rand()*1.14
      const width=2.01+.095*Math.sin(x*2+z)
      crown(x,h*.396,z,width,h,pick([0x93a86f,0xacc584,0xd9c589]))
      shadow(x,z,width*1.55,width*1.18)
    }

  }
  // Fine blades and seed heads along the well-used paths.
  const grassCard=plane.clone()
  for(let i=0;i<4;i++)grassCard.attributes.normal.setXYZ(i,0,.92,.392)
  const blades=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,map:texture(128,(c,s)=>{
    for(let i=0;i<100;i++){
      const x=rand()*86+21,y=rand()*64+12+Math.abs(x-64)*.88,dx=rand()*40-20
      const tip=pick(['#cdd681','#839843','#aebb55','#a3ac51','#e4d795'])
      const blade=c.createLinearGradient(x,128,x+dx,y)
      blade.addColorStop(0,'#444a22');blade.addColorStop(.6,'#899840');blade.addColorStop(1,tip)
      c.fillStyle=blade
      c.beginPath();c.moveTo(x-1.6,s);c.quadraticCurveTo(x-2,y+22,x+dx,y)
      c.quadraticCurveTo(x+1.6,y+26,x+1.6,s);c.fill()
      if(rand()<.09){c.fillStyle='#efe4a4';c.fillRect(x+dx,y,2,9)}
    }
  }),alphaTest:.33})
  for(let i=0;i<2200;i++){
    const x=(rand()>.5?1:-1)*(2+rand()*32),z=4.4+rand()*50
    if(Math.abs(x)<14.4&&z>9&&z<51||Math.abs(Math.abs(x)-18)<1.35)continue
    const height=.055+rand()*.16
    if(x< -20&&x> -34&&z>11&&z<23)continue
    if(Math.abs(x+27)<1.36&&z<12){rand();continue}
    if(x>16.9&&x<27.1&&z<8.6)continue
    if(x>22.65&&x<28.9&&z>13&&z<27){rand();continue}
    const angle=rand()*tau
    // Foot traffic trims the grass along the paving and under the benches.
    // Keep consuming the same random samples so parked cars do not move.
    const path=Math.abs(Math.abs(x)-18)-1.15
    const seat=Math.abs(Math.abs(x)-20)<.68&&benchRows.some(b=>Math.abs(z-b)<1.32)
    if(seat||path<.32||wearAt(x,z)>.48)continue
    const patch=Math.sin(x*.75+z*.21)*Math.cos(z*.81-x*.17)
    const trampled=rackPath(x,z)
    const h=height*Math.min(1,.32+path*.57)*(.91-.09*patch)*(1-.8*trampled)
    const tint=patch>.36||trampled>.32?0xc6bb88:h>.15?0x97ad81:0xb3bf97
    for(let j=0;j<3;j++){
      const turn=angle+j*(2.094+.23*patch),dx=Math.sin(turn),dz=Math.cos(turn)
      const tip=h*(.89+.11*dx)
      part(grassCard,blades,x+.09*dx,tip*.31,z+.09*dz,tip*2.38,tip*.75,1,tint,turn,-.27+.11*dz)
    }
    // Smaller companion tufts soften the regular spacing beside the paths.
    for(let j=1;j<=2;j++){
      const dx=.28*Math.sin(angle+j*2.4),dz=.26*Math.cos(angle+j*2.4)
      part(grassCard,blades,x+dx,h*.17,z+dz,h*2.3,h*.45,1,0xc3c6a9,angle+j,-.21)
    }
  }
  const slat=new THREE.MeshStandardMaterial({roughness:.83,map:texture(512,(c,s)=>{
    c.fillStyle='#e3e3da';c.fillRect(0,0,s,s)
    // Keep wear independent of the random seed used for layout.
    let state=405
    const next=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296
    for(let i=0;i<850;i++){
      const y=next()*s
      c.fillStyle=next()<.55?'#76634542':'#ffffeb4a'
      c.fillRect(next()*s-36,y,6+next()*145,1+next()*3)
    }
    for(const y of [0,s-4])for(let i=0;i<80;i++){
      c.fillStyle='#977a5980';c.fillRect(next()*s,y-next()*9,3+next()*33,3+next()*14)
    }
    // UVs span 2.09 m by 12 cm. Paint at plank scale so knots and
    // recessed washers remain round once stretched over the boards.
    c.scale(1,2.09/.12)
    for(let i=0;i<4;i++){
      const x=94+next()*320,y=4+next()*21
      for(let j=3;j>=1;j--){
        c.beginPath();c.ellipse(x,y,5*j,j*.91,0,0,tau)
        c.strokeStyle='#59492f4d';c.lineWidth=.48;c.stroke()
      }
      c.fillStyle='#59492f70';c.fillRect(x-3,y-.75,6,1.5)
    }
    for(const x of [60,452]){
      for(const [dy,r,color] of [[.7,4.7,'#76421c77'],[0,3.8,'#39362d'],[0,2.9,'#a8a496'],[.25,2.2,'#514c40'],[-.45,1.7,'#d9d3be']] as const){
        c.fillStyle=color;c.beginPath();c.arc(x,14.7+dy,r,0,tau);c.fill()
      }
    }
  })})
  const plank=cube.clone()
  const grainUV=plank.attributes.uv
  // The long axis is local Z on both the seat and the upright boards.
  for(let i=0;i<grainUV.count;i++){
    const p=plank.attributes.position,n=plank.attributes.normal
    if(!n.getZ(i))grainUV.setXY(i,p.getZ(i)+.5,(n.getY(i)?p.getX(i):p.getY(i))+.5)
    else grainUV.setXY(i,.05+p.getX(i)*.055,p.getY(i)+.5)
  }
  // Match the old courtyard goal. Leave the line and the net unobstructed.
  {
    const {x,z}=goalSeat
    solid(x,.46,z,2.09,.92,.64)
    shadow(x,z,3.2,1.55)
    for(const s of [-1,1]){
      box(x+s*.8,.2,z,.14,.4,.52,0xb5b0a7,0,stone)
      box(x+s*.8,.62,z-.25,.07,.69,.05,0x404039)
    }
    const tint=new THREE.Color()
    for(let i=0;i<4;i++)part(plank,slat,x,.433,z+(i-1.5)*.136,.119,.067,2.09,tint.set(0x48705a).multiplyScalar(1.11-.035*i),Math.PI/2+i%2*Math.PI)
    for(let i=0;i<3;i++)part(plank,slat,x,.65+i*.135,z-.218,.055,.116,2.09,tint.set(0x48705a).multiplyScalar(.93+.062*i),Math.PI/2+i%2*Math.PI)
  }
  function bench(x:number,z:number){
    const sign=Math.sign(x),wood=pick([0x48705a,0x9f4f2f,0x467368])
    solid(x,.46,z,.64,.92,2.08)
    shadow(x,z,1.55,3.2)
    for(const s of [-1,1]){
      box(x,.2,z+s*.8,.52,.4,.14,0xb5b0a7,0,stone)
      box(x+sign*.25,.62,z+s*.8,.05,.69,.07,0x404039)
    }
    const tint=new THREE.Color(wood)
    for(let i=0;i<4;i++)part(plank,slat,x+(i-1.5)*.136,.433,z,.119,.067,2.09,tint.set(wood).multiplyScalar(1.11-.035*i),i%2*Math.PI)
    for(let i=0;i<3;i++)part(plank,slat,x+sign*.218,.65+i*.135,z,.055,.116,2.09,tint.set(wood).multiplyScalar(.93+.062*i),i%2*Math.PI)
  }
  for(const sign of [-1,1]){
    for(const z of benchRows)bench(20*sign,z)
    for(const z of [8,30,51]){
      const x=sign*16
      solid(x,2.8,z,.25,5.6,.25)
      part(pole,stone,x,2.8,z,.19,5.6,.19,0xaaa799)
      part(pole,stone,x,.42,z,.32,.84,.32,0x686967)
      box(x+sign*.64,5.57,z,1.41,.08,.08,0x555754)
      box(x+sign*1.4,5.54,z,.8,.17,.35,0x535953)
      box(x+sign*1.4,5.45,z,.71,.12,.32,0xf5ebca,0,lampGlass)
      shadow(x,z,.92,.92)
    }
    // Tubular carpet-beating frame.
    const x=sign*27,z=34
    for(const s of [-1,1]){
      part(pole,paint,x,1.22,z+s*1.65,.084,2.44,.084,0x337b72)
      solid(x,1.22,z+s*1.65,.12,2.44,.12)
    }
    for(const y of [1.32,2.4])part(pole,paint,x,y,z,.082,3.32,.082,0x337b72,0,Math.PI/2)
    solid(x,1.32,z,.09,.08,3.32)
  }
  // The play area sits east of the pitch, behind the line of benches.
  function playground(){
    const blue=0x31798c,red=0xb24932,yellow=0xe6b24e,iron=0x49453d
    const pipe=new THREE.CylinderGeometry(.5,.5,1,8)
    const sand=new THREE.MeshStandardMaterial({map:texture(256,c=>{seed=painter.draw(c,256,seed)})})
    // Faded paint on the steel tube A-frames, with concrete footings.
    const x=25.8,z=16
    part(pipe,stone,x,2.54,z,.116,4.52,.116,red,0,0,Math.PI/2)
    solid(x,2.54,z,4.52,.116,.116)
    for(const s of [-1,1]){
      const end=x+s*2.08
      part(pipe,stone,end,1.22,z,.058,1.27,.058,yellow,0,Math.PI/2)
      for(const d of [-1,1]){
        const dz=1.13*d
        part(pipe,stone,end,1.27,z+dz/2,.095,Math.hypot(2.54,dz),.095,blue,0,-Math.atan2(dz,2.54))
        box(end,.074,z+dz,.26,.148,.27,0xa69b83,0,stone)
        shadow(end,z+dz,.85,.85)
        for(let i=0;i<4;i++)solid(end,.3175+i*.635,z+dz*(.875-.25*i),.145,.635,.37)
      }
      const seat=x+s*.915
      shadow(seat,z,1.38,4.8)
      shadow(seat,z,.91,1.01)
      for(const d of [-1,1]){
        const u=seat+d*.283
        part(pipe,paint,u,2.54,z,.174,.107,.174,iron,0,0,Math.PI/2)
        part(pipe,paint,u,1.5,z,.025,2.017,.025,iron)
        for(let i=0;i<19;i++)
          part(pipe,paint,u,.55+i*.104,z,.035,.048,.035,0x928979)
        box(u,.466,z,.06,.113,.322,iron)
        solid(u,1.5,z,.05,2,.05)
      }
      for(let i=-1;i<=1;i++)box(seat,.482,z+i*.098,.613,.064,.091,s>0?yellow:red,0,stone)
      solid(seat,.47,z,.64,.105,.32)
    }
    // Recessed sand and a border of concrete slabs with painted timber seats.
    const sx=25.7,sz=24
    box(sx,.061,sz,4.58,.122,4.58,0xfff8ec,0,sand)
    solid(sx,.061,sz,4.58,.122,4.58)
    for(const s of [-1,1]){
      for(let i=-2;i<=2;i++){
        box(sx+i*.98,.136,sz+s*2.37,.971,.272,.195,0xb7af9f,0,stone)
        box(sx+s*2.37,.136,sz+i*.903,.195,.272,.895,0xb7af9f,0,stone)
      }
      box(sx,.297,sz+2.37*s,4.94,.053,.31,s>0?blue:red,0,stone)
      box(sx+2.37*s,.297,sz,.31,.053,4.41,yellow,0,stone)
      solid(sx,.16,sz+2.37*s,4.94,.32,.31)
      solid(sx+2.37*s,.16,sz,.31,.32,4.41)
      shadow(sx,sz+2.37*s,7.3,1.28)
      shadow(sx+2.37*s,sz,1.28,7.3)
    }
    // Sandcastle with an upturned pail and a little shovel.
    for(const s of [-1,1])for(const d of [-1,1]){
      part(pole,sand,sx+.27*s,.303,sz+.27*d,.29,.36,.29,0xf5ebd7)
      box(sx+s*.27,.21,sz,.17,.176,.52,0xf1e5d2,0,sand)
      box(sx,.207,sz+d*.27,.52,.171,.16,0xf1e5d2,0,sand)
    }
    part(pole,paint,sx+.88,.236,sz+.84,.235,.228,.235,red)
    part(pipe,paint,sx+.88,.145,sz+.84,.268,.025,.268,yellow)
    box(sx+1.23,.154,sz+.32,.049,.043,.47,blue)
    box(sx+1.23,.154,sz+.063,.147,.05,.17,yellow)
    // Two joined ladders and overhead monkey bars.
    for(const s of [-1,1]){
      const end=31+s*.58
      for(const d of [-1,1]){
        const p=17+1.62*d
        part(pipe,stone,end,1.04,p,.082,2.08,.082,red)
        shadow(end,p,1,1)
      }
      part(pipe,stone,end,2.06,17,.079,3.37,.079,blue,0,Math.PI/2)
      solid(31,1,17+s*1.62,1.25,2,.09)
      for(let i=1;i<=6;i++)
        part(pipe,stone,31,.295*i,17+s*1.62,.047,1.18,.047,i%2?yellow:blue,0,0,Math.PI/2)
    }
    for(let i=-5;i<=5;i++)
      part(pipe,stone,31,2.06,17+.324*i,.052,1.16,.052,yellow,0,0,Math.PI/2)
    solid(31,2.06,17,1.26,.084,3.36)
  }
  // Use one cylinder per wheel. The caps sample the rim; the tread samples
  // a narrow strip at the edge of the same texture.
  const wheels=new THREE.CylinderGeometry(.5,.5,1,16)
  const wheelUV=wheels.attributes.uv
  for(let i=0;i<34;i++)wheelUV.setXY(i,wheelUV.getX(i),.004+.019*wheelUV.getY(i))
  const rubber=new THREE.MeshStandardMaterial({roughness:.72,map:texture(256,c=>{
    c.fillStyle='#242425';c.fillRect(0,0,256,256)
    const ring=c.createRadialGradient(128,128,0,128,128,128)
    for(const [offset,tone] of [
      [0,'#77736d'],[.16,'#a39f96'],[.18,'#494744'],[.23,'#c7c1af'],
      [.42,'#979389'],[.52,'#605e58'],[.56,'#d7cdb7'],[.59,'#858076'],
      [.61,'#171718'],[.75,'#393938'],[.8,'#2b2b2c'],[.85,'#373635'],[.95,'#242425']
    ] as const)ring.addColorStop(offset,tone)
    c.fillStyle=ring;c.fillRect(0,0,256,256)
    c.translate(128,128)
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      c.fillStyle='#302f2e';c.beginPath();c.ellipse(0,54,10,6,0,0,tau);c.fill()
      if(i%3===0){
        c.fillStyle='#393837';c.beginPath();c.arc(0,31,6,0,tau);c.fill()
        c.fillStyle='#d2c9b9';c.fillRect(-3,28,6,6)
      }
    }
  })})
  const lacquer=new THREE.MeshStandardMaterial({roughness:.36,metalness:.18})
  const autoGlass=new THREE.MeshStandardMaterial({roughness:.19,metalness:.14,map:texture(128,(c,s)=>{
    const tint=c.createLinearGradient(0,0,0,s)
    tint.addColorStop(0,'#2c3b4b');tint.addColorStop(.21,'#89a4ad')
    tint.addColorStop(.64,'#3b505b');tint.addColorStop(1,'#202a32')
    c.fillStyle=tint;c.fillRect(0,0,s,s)
    c.fillStyle='#cee1e925'
    for(const x of [30,39,82]){
      c.beginPath();c.moveTo(x,0);c.lineTo(x+6,0);c.lineTo(x-25,s);c.lineTo(x-31,s);c.fill()
    }
  })})
  const cabin=cube.clone()
  const verticesCab=cabin.attributes.position
  for(let i=0;i<verticesCab.count;i++){
    if(verticesCab.getY(i)>0)verticesCab.setXYZ(i,verticesCab.getX(i)*.866,.5,verticesCab.getZ(i)*.62)
  }
  cabin.computeVertexNormals()
  // Two shared stamped shells, with the arch cut into the silhouette.
  function shell(len:number,width:number){
    const body=new THREE.Shape(),end=len/2-.022
    body.moveTo(-end,.28)
    for(const sign of [-1,1]){
      const axle=sign*len*.315
      body.lineTo(axle-.35,.28)
      body.absarc(axle,.28,.35,Math.PI,0,true)
    }
    body.lineTo(end,.28);body.lineTo(end,.774);body.lineTo(end-.17,.863)
    body.lineTo(len*.27,.899);body.lineTo(-len*.34,.899)
    body.lineTo(-end,.83);body.closePath()
    const geo=new THREE.ExtrudeGeometry(body,{depth:width-.044,bevelSegments:2,bevelSize:.022,bevelThickness:.022,curveSegments:6})
    return geo.translate(0,0,-width/2+.022).rotateY(-Math.PI/2)
  }
  const compact=shell(3.12,1.44),saloon=shell(4.19,1.67)
  const plates=['SZC 2681','SZA 5497','SZK 1632'].map(text=>new THREE.MeshLambertMaterial({map:texture(128,(c,s)=>{
    c.fillStyle='#161717';c.fillRect(0,0,s,s);c.fillStyle='#efebdf'
    c.scale(1,4);c.font='bold 24px monospace';c.textAlign='center';c.fillText(text,64,24,120)
  })}))
  function car(x:number,z:number,dir:number,small:boolean){
    const len=small?3.12:4.19,width=small?1.44:1.67
    const color=pick([0xc84c25,0xedc55d,0xcac6a9,0x963639,0x648082,0x32608c,0xede7d6,0x7d8f46])
    const trim=0x292a29, yaw=dir>0?0:Math.PI
    const piece=(u:number,y:number,v:number,w:number,h:number,d:number,t:Tint)=>box(x+u*dir,y,z+v*dir,w,h,d,t)
    solid(x,.72,z,width,1.44,len)
    shadow(x,z,width*1.72,len*1.37)
    part(small?compact:saloon,lacquer,x,0,z,1,1,1,color,yaw)
    piece(0,.29,0,width-.34,.17,len-.46,trim)
    const cab=len*(small?.64:.58),span=width-.11
    part(cabin,autoGlass,x,1.15,z-dir*.14,span,.49,cab,0xffffff,yaw)
    piece(0,1.411,-.14,span*.88,.055,cab*.64,color)
    const plate=plates[Math.abs(Math.round(x+z))%plates.length]
    for(const s of [-1,1]){
      const end=s*len/2
      piece(0,.39,end,width+.05,.14,.12,trim)
      piece(0,.638,end,width*.55,.21,.03,trim)
      part(plane,plate,x,.593,z+dir*(end+s*.026),.475,.118,1,0xffffff,yaw+(s<0?Math.PI:0))
      for(const row of [.696,.741])piece(0,row,end+s*.023,width*.47,.012,.016,0x898982)
      for(const d of [-1,1]){
        piece(d*width*.38,.67,end,.29,.2,.05,s>0?0xe9e1c4:0xcb3420)
        piece(d*width*.45,.67,end+s*.029,.065,.18,.018,0xef9127)
        const slope=.19*cab
        part(cube,lacquer,x+dir*d*span*.466,1.15,z+dir*(-.14+s*cab*.405),
          .069,Math.hypot(.49,slope),s<0?.12:.062,color,yaw,-s*Math.atan2(slope,.49),d*.182)
        part(wheels,rubber,x+d*(width/2-.063),.29,z+s*len*.315,.552,.22,.552,0xffffff,0,0,Math.PI/2)
      }
      part(cube,paint,x+dir*s*span*.47,1.15,z-dir*.14,.041,.5,.078,trim,yaw,0,s*.183)
      piece(s*width/2,.675,0,.026,.044,len-.09,trim)
      piece(s*width/2,.494,-.14,.009,.42,.009,trim)
      if(!small)piece(s*width/2,.816,-.87,.028,.04,.16,trim)
      piece(s*width/2,.816,.09,.028,.04,.16,trim)
      piece(s*(width/2+.033),.99,cab*.31,.18,.104,.126,trim)
    }
  }
  for(const s of [-1,1]) for(let i=0;i<7;i++){
    if(i===2||rand()<.16)continue
    car(s*36.5,11+i*6,rand()<.5?1:-1,rand()<.56)
  }
  for(const s of [-1,1])for(let i=0;i<6;i++)car(s*(7+i*5.2),68.4,rand()<.5?1:-1,i%3===0)
  // Narrow, resident-tended beds below the ground-floor windows.
  const bloom=new THREE.IcosahedronGeometry(.5)
  for(const side of [-1,1]){
    const x=side*6.6
    box(x,.04,.94,6.9,.082,1.24,0x573f2b,0,stone)
    for(let i=0;i<14;i++)box(x+i*.5-3.25,.074,1.56,.488,.15,.083,0xafa79b,0,stone)
    for(const s of [-1,1])box(x+s*3.46,.074,.94,.085,.15,1.25,0xafa79b,0,stone)
    for(let i=0;i<28;i++){
      const u=x+rand()*6.44-3.22,v=.6+rand()*.63
      const height=.18+rand()*.32
      crown(u,height*.5+.061,v,.6,height,0x778960)
      const tone=pick([0xeae3bc,0xefaf30,0xc5332b,0xca4e71])
      for(let j=0;j<4;j++)part(bloom,paint,u+rand()*.24-.12,height+rand()*.07,v+rand()*.25-.125,.106,.08,.105,tone)
    }
  }
  // Worn enamel street signs on the lamp posts beside the pitch.
  const enamel=new THREE.MeshStandardMaterial({map:texture(512,(c,s)=>{
    c.fillStyle='#153754';c.fillRect(0,0,s,s)
    c.strokeStyle='#e7e6d9';c.lineWidth=7;c.strokeRect(10,18,492,476)
    c.fillStyle='#fffbea';c.font='bold 80px Arial';c.textAlign='center'
    c.save();c.scale(1,3.8);c.fillText('Łucznicza',256,91,460);c.restore()
    grit(c,s,14)
  })})
  for(const s of [-1,1]){
    box(s*16,2.49,8.11,1.48,.36,.04,0x767d74)
    part(plane,enamel,s*16,2.49,8.135,1.46,.345,1,0xffffff)
  }
  // Street furniture, cast iron access covers and recessed drains.
  for(let i=0;i<5;i++){
    const x=-110+i*14,z=64-(x+119)*5/77
    for(const s of [-1,1]){
      const b=z+s*3.12
      box(x,.025,b,.54,.021,.42,0x353330)
      for(let k=-3;k<=3;k++)box(x+k*.065,.041,b,.024,.016,.365,0x766e61)
    }
    part(pole,paint,x+3,.024,z,.63,.009,.63,0x49443e)
    for(let k=-2;k<=2;k++)box(x+3,.028,z+k*.075,.35,.006,.02,0x635e54)
  }
  for(const [x,z] of [[-114,8],[-114,39],[-114,76],[-124.5,53],[-97,57.5],[-71,56],[-51,55],[-126,84]]){
    part(pole,stone,x,3.55,z,.21,7.1,.21,0xc0b8a7)
    part(pole,paint,x,.34,z,.3,.68,.3,0x565956)
    solid(x,3.55,z,.21,7.1,.21)
    const dx=x===-114?-1:x< -120?1:0,dz=dx?0:1
    box(x+dx*.92,7.05,z+dz*.92,dx?2:.075,.08,dx?.075:2,0x494d4a)
    box(x+dx*1.94,7.02,z+dz*1.94,dx?.97:.41,.23,dx?.41:.97,0x596062)
    box(x+dx*1.94,6.88,z+dz*1.94,dx?.86:.33,.09,dx?.33:.86,0xffefc7,0,lampGlass)
    shadow(x,z,1.4,1.4)
  }
  for(const z of [12,18,24,36])car(-111,z,z===18?-1:1,z!==24)
  for(const z of [5,17,35,48])tree(-109.5,z,7+rand()*2)
  for(const x of [-103,-89,-67,-55])tree(x,70.5,8+rand()*3)
  playground()
  // Keep the new detailing after the seeded district layout.
  for(const side of [-1,1]){
    for(let i=0;i<32;i++){
      const x=side*(1.85+i*.99)
      if(Math.abs(x+27)<1.7||Math.abs(Math.abs(x)-18)<1.73)continue
      box(x,.008,4.24,.975,.064,.087,pick([0x99978c,0x897f74,0xa59c90]),0,stone)
      if(i%3===0)part(grassCard,blades,x,.044,4.33,.37,.14,1,0xc3b579,rand()*.45)
    }
    for(const z of benchRows){
      const x=side*20
      for(const end of [-1,1]){
        shadow(x,z+end*.8,1.08,.56)
      }
    }
  }
  scene.add(privet())
  for(const [x,z,bx,bz] of borders){
    const count=Math.ceil(Math.hypot(bx-x,bz-z)/.64)
    for(let i=0;i<count;i++){
      const t=(i+.5)/count
      shadow(x+(bx-x)*t,z+(bz-z)*t,x===bx?.94:1.55,x===bx?1.55:.94)
    }
  }
  // Ochre globe lights along the pedestrian side of the access road.
  const globe=new THREE.SphereGeometry(.235,12,8)
  for(const x of [-14.4,-32.8,-53.5]){
    part(pole,paint,x,1.97,10.05,.093,3.94,.093,0xb19454)
    part(pole,paint,x,.22,10.05,.18,.44,.18,0x635c48)
    part(pole,paint,x,3.91,10.05,.29,.12,.29,0x534b3a)
    part(globe,lampGlass,x,4.12,10.05,1,1,1,0xf5f2e4)
  }
  // Old tyres planted with marigolds beside the footpaths.
  const tyre=new THREE.TorusGeometry(.298,.096,9,36)
  const blossom=new THREE.IcosahedronGeometry(.5,0)
  for(const [x,z,tint] of [[-3.3,6.35,0xacc7c1],[3.32,6.35,0xe0d4b8],[15.65,10,0x7dadae],[-15.65,10,0xcdab69],[20.7,16,0xbbcecf],[-20.65,25,0x8db0ae]]){
    shadow(x,z,1.49,1.45)
    part(tyre,stone,x,.108,z,1,1,1,tint,0,Math.PI/2)
    part(pole,stone,x,.077,z,.523,.154,.523,0x413328)
    for(let i=0;i<36;i++){
      const a=i*tau/36
      box(x+.394*Math.sin(a),.11,z+.394*Math.cos(a),.04,.082,.009,rand()<.13?0x4c4941:tint,a,stone)
    }
    for(let j=0;j<20;j++){
      const a=j*2.4,r=.045+.132*Math.sqrt(j/20),h=.265+rand()*.19
      const u=x+r*Math.sin(a),v=z+r*Math.cos(a)
      part(pole,paint,u,(h+.15)*.5,v,.011,h-.15,.011,0x546334)
      part(blossom,paint,u,.236,v,.122,.18,.114,pick([0x879440,0x4c702c,0x627633]),a,.68)
      const col=pick([0xffc333,0xff8424,0xe06018,0xffdc61])
      for(let k=0;k<5;k++)part(blossom,paint,u+.028*Math.sin(k*1.257),h,v+.028*Math.cos(k*1.257),.049,.043,.049,col)
      part(blossom,paint,u,h+.015,v,.038,.03,.038,0x974018)
    }
  }
  // A glazed notice board near the flower bed.
  const boardX=-4.95
  for(const sign of [-1,1]){
    const x=boardX+sign*.71
    box(x,1,1.49,.062,2,.065,0x385554)
    box(x,.12,1.49,.19,.24,.21,0x807d70,0,stone)
    shadow(x,1.49,.65,.73)
  }
  box(boardX,1.48,1.49,1.73,1.1,.112,0x284944)
  box(boardX,2.05,1.49,1.86,.05,.29,0x3e544f)
  solid(boardX,1.04,1.49,1.72,2.08,.16)
  const notices=texture(768,c=>{
    c.fillStyle='#243f3d';c.fillRect(0,0,768,768)
    c.save();c.scale(1,1.58);c.textAlign='center'
    c.fillStyle='#ece6cd';c.font='bold 34px Arial';c.fillText('OGŁOSZENIA   •   ŁUCZNICZA',384,42)
    c.fillStyle='#946841';c.fillRect(5,60,758,422)
    const notes=[
      ['TURNIEJ','PODWÓRKOWY','Łucznicza','vs Tarczowa','Sobota  16⁰⁰'],
      ['UWAGA!','W środę','od 8 do 14','brak ciepłej','wody'],
      ['KUPIĘ','KASETY VHS','filmy i bajki','tel. 45 43 37'],
      ['ZGUBIONO','klucze od piwnicy','z brelokiem'],
      ['DYSKOTEKA','uFISZA','PIĄTEK   20⁰⁰'],
      ['ZEBRANIE','MIESZKAŃCÓW','VII piętro • 18⁰⁰']
    ]
    notes.forEach((lines,i)=>{
      c.save();c.translate(136+248*(i%3),i<3?187:389);c.rotate((rand()-.5)*.11)
      const h=i<3?105:76
      c.fillStyle='#29150075';c.fillRect(-107,-h+6,223,h*2)
      c.fillStyle=['#e6c66b','#e6e1d3','#cbddd9','#ece7cf','#28385b','#efdda4'][i]
      c.fillRect(-111,-h,222,h*2)
      c.fillStyle=i===4?'#ffcd81':i===1?'#942e27':'#2e3135'
      lines.forEach((line,n)=>{
        c.font=n?'bold 23px Arial':'bold 31px Georgia'
        c.fillText(line,0,-h+41+n*34,201)
      })
      c.fillStyle='#962a19';c.beginPath();c.arc(0,8-h,5,0,tau);c.fill();c.restore()
    })
    c.restore();grit(c,768,24)
  })
  part(plane,new THREE.MeshStandardMaterial({map:notices,roughness:.48}),boardX,1.48,1.55,1.64,1.02,1,0xffffff)
  // Children's chalk drawings on the slabs. Alpha testing keeps the depth pass stable.
  const chalk=texture(512,c=>{
    c.lineWidth=5;c.lineJoin='round';c.textAlign='center';c.font='bold 44px cursive'
    for(const [i,[col,row]] of [[0,0],[0,1],[-1,2],[1,2],[0,3],[-1,4],[1,4],[0,5]].entries()){
      c.save();c.translate(256+col*68,456-row*72);c.rotate(rand()*.07-.035)
      c.strokeStyle=['#eee8c4','#b9dee0','#e9bab7'][i%3];c.fillStyle=c.strokeStyle
      c.strokeRect(-66,-35,132,70);c.fillText(String(i+1),0,15);c.restore()
    }
    c.strokeStyle='#ffeca6';c.beginPath();c.arc(255,94,83,Math.PI,2*Math.PI);c.stroke()
    const img=c.getImageData(0,0,512,512)
    for(let i=3;i<img.data.length;i+=4)img.data[i]*=rand()*.94
    c.putImageData(img,0,0)
  })
  const chalkMat=new THREE.MeshLambertMaterial({map:chalk,transparent:true,opacity:.93,depthWrite:false})
  for(const x of [7,-11])part(plane,chalkMat,x,.021,3,1.99,3.8,1,0xffffff,x>0?-Math.PI/2:Math.PI/2,-Math.PI/2)
  // A wool rug folded over the eastern frame, with a matching shorter back.
  const wool=texture(512,c=>{
    for(const [i,color] of ['#45242b','#e2c283','#263844','#b99360','#7a2c2e'].entries()){
      const d=[0,7,12,39,45][i];c.fillStyle=color;c.fillRect(d,d,512-d*2,512-d*2)
    }
    for(let i=0;i<17;i++)for(const [x,y] of [[25+i*29,25],[25+i*29,487],[25,25+i*29],[487,25+i*29]]){
      c.save();c.translate(x,y);c.rotate(.785);c.fillStyle='#d5bc7b';c.fillRect(-7,-7,14,14);c.restore()
    }
    for(let x=76;x<512;x+=60)for(let y=76;y<512;y+=60){
      c.save();c.translate(x,y);c.rotate(.785)
      for(const [i,color] of ['#c99358','#422434','#f2ca84','#343e43'].entries()){
        const d=19-i*5;c.fillStyle=color;c.fillRect(-d,-d,2*d,2*d)
      }
      c.restore()
    }
    for(let i=0;i<512;i+=2){c.fillStyle='#26182034';c.fillRect(i,0,1,512)}
    grit(c,512,53)
  })
  const cloth=new THREE.MeshLambertMaterial({map:wool,side:THREE.DoubleSide})
  const drape=new THREE.PlaneGeometry(1.81,1.72,26,12)
  const vertices=drape.attributes.position
  for(let i=0;i<vertices.count;i++){
    const u=vertices.getX(i),v=(.86-vertices.getY(i))/1.72
    vertices.setZ(i,v*(.036*Math.sin(u*19)+.018*Math.cos(u*32)))
    vertices.setY(i,vertices.getY(i)+v*.016*Math.sin(u*7))
  }
  drape.computeVertexNormals()
  for(const side of [-1,1])part(drape,cloth,27+side*.114,1.56,34,1,1,1,0xffffff,side*Math.PI/2,-.07)
  box(27,2.425,34,.111,.045,1.81,0x622627)
  solid(27,1.56,34,.29,1.72,1.81)
  shadow(27,34,1.43,3.35)
  const wind=breeze()
  const patches:THREE.InstancedMesh[]=[]
  const crowns:THREE.InstancedMesh[]=[],sprigs:THREE.InstancedMesh[]=[]
  const detailShadows:THREE.InstancedMesh[]=[]
  const leavesInWind=wind.waving(foliage,true),grassInWind=wind.waving(blades,false)
  for(const [mat,list] of batches)for(const {geo,mats,colors} of list){
    const triangles=(geo.index?.count??geo.attributes.position.count)/3
    for(const ids of spatialBatches(mats,triangles)){
      const mesh=new THREE.InstancedMesh(geo,mat===blades?grassInWind:mat===foliage?leavesInWind:mat,ids.length)
      const rgb=new THREE.InstancedBufferAttribute(new Float32Array(ids.length*3),3)
      ids.forEach((id,i)=>{
        mesh.setMatrixAt(i,mats[id])
        rgb.setXYZ(i,colors[id*3],colors[id*3+1],colors[id*3+2])
      })
      mesh.instanceColor=rgb
      mesh.userData.grass=mat===blades
      mesh.userData.crown=mat===coreMat||mat===foliage
      mesh.castShadow=mat!==chalkMat&&mat!==ao&&mat!==blades&&mat!==foliage&&geo!==blossom&&geo!==bloom
      mesh.receiveShadow=mat!==ao
      mesh.matrixAutoUpdate=false
      if(mat===blades||geo===volume||geo===spray||geo===twig){
        // Wind can displace the highest spray by 14 cm in a storm.
        plantBounds(mesh,geo===spray?.15:mat===blades?.26:0)
      }else mesh.computeBoundingSphere()
      if(mat===blades)patches.push(mesh)
      if(geo===volume)crowns.push(mesh)
      if(geo===spray||geo===twig)sprigs.push(mesh)
      if(mesh.castShadow&&(geo===twig||geo===wheels||geo===tyre||geo===cube&&mat===paint&&ids.every(id=>mats[id].getMaxScaleOnAxis()<4.5)))
        detailShadows.push(mesh)
      scene.add(mesh)
    }
  }
  let previousLow=false
  function updateDetail(eye:THREE.Vector3,low:boolean,fov:number,rangeScale=1){
    // Use the nearest edge of each cluster so close trees retain their
    // silhouette. A zoomed lens restores detail before the player approaches.
    const magnification=Math.max(rangeScale,.74/Math.tan(fov*Math.PI/360)*rangeScale)
    for(const mesh of crowns){
      const limit=(mesh.geometry===volume?36:31)*magnification
      mesh.geometry=low&&!withinDetail(eye,mesh.boundingSphere!,mesh.boundingBox!,limit)?distantVolume:volume
    }
    for(const mesh of sprigs){
      const range=(mesh.visible?52:46)*magnification
      mesh.visible=!low||withinDetail(eye,mesh.boundingSphere!,mesh.boundingBox!,range)
    }
    if(previousLow!==low){
      // The solid canopy still casts and receives shadows. Avoid PCF on
      // overlapping, double-sided leaf cards in the mobile profile.
      for(const mesh of sprigs)if(mesh.geometry===spray)mesh.receiveShadow=!low
      for(const mesh of detailShadows)mesh.castShadow=!low
      previousLow=low
    }
    // A fully faded patch is underground. Keep seasonal visibility independent.
    for(const mesh of patches){
      mesh.count=withinDetail(eye,mesh.boundingSphere!,mesh.boundingBox!,22)?mesh.instanceMatrix.count:0
    }
  }
  return {yardReady:painter.ready(),lawn:grass,wind,updateDetail,paths}
}
