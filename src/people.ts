import {faceDetail} from './faceDetail'
import {onRoof,deckHeight} from './roofSpace'
import {stairContact} from './support'
import {gaitAdvance} from './motion'
import {jacketMesh,fabric} from './tailoring'
import clips from './moves.json'
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const complexion=faceDetail()
const cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88})
type Actor={
  distant:boolean,detailScale:number,shoulderYaw:number,teach:number,lessonTime:number,collect:number,sip:number,can?:THREE.Object3D,
  cap:boolean,longHair:boolean,sneaker:number,
  shirt:number,skin:number,hair:number,shorts:number,sport:boolean,casters:THREE.Mesh[],casting:boolean,
  root:THREE.Group,hips:THREE.Group,upper:THREE.Group,head:THREE.Group,
  legs:THREE.Group[],knees:THREE.Group[],arms:THREE.Group[],elbows:THREE.Group[],
  phase:number,time:number,pace:number,danceWeight:number,wave:number,waveTime:number,blink:number[],eyes:()=>void,blinkPeriod:number,older:boolean
}
const actors:Actor[]=[]

// Shared indexed templates keep the silhouette budget for large surfaces.
// Clone before transforming because the parts are merged in joint space.
const tinyOval=new THREE.SphereGeometry(1,7,5)
const smallOval=new THREE.SphereGeometry(1,9,6)
const largeOval=new THREE.SphereGeometry(1,12,9)
const trimBox=new THREE.BoxGeometry()
const partTransform=new THREE.Matrix4()
const partAngles=new THREE.Euler(0,0,0,'ZXY')
const partScale=new THREE.Vector3()
function ovalTemplate(w:number,h:number,d:number){
  const radius=Math.max(w,h,d)
  return radius<.035?tinyOval:radius<.09?smallOval:largeOval
}
function ovalShape(w:number,h:number,d:number){
  return ovalTemplate(w,h,d).clone().scale(w,h,d)
}

function joint(parent:THREE.Group,x:number,y:number,z=0) {
  const part=new THREE.Group()
  part.position.set(x,y,z)
  parent.add(part)
  return part
}

// Taper both corners into the socket. Bake the upper lid shadow into the
// sclera so blinking and gaze changes still use the same head material.
function eyeWhite(side:number){
  const mesh=tinyOval.clone(),p=mesh.getAttribute('position')
  const dye=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)
    const arch=1-u*u
    p.setXYZ(i,
      side*.046+.0205*u,
      .037+.001*side*u+v*(.005+.003*arch),
      .119-.004*side*u+.008*p.getZ(i))
    dye[i]=.97-.31*THREE.MathUtils.smoothstep(v,.12,.96)-.17*u*u
  }
  mesh.userData.dye=dye
  mesh.computeVertexNormals()
  return mesh
}

// One folded surface per ear. The helix curls back into the head and the
// forward-facing bowl catches a soft rim of light above the lobe.
function earShape(side:number){
  const shape=new THREE.BufferGeometry()
  const p:number[]=[],uv:number[]=[],dye:number[]=[],indices:number[]=[]
  const sections=12
  const rings=[[0,.001,.49],[.28,.003,.58],[.49,.011,.95],[.67,.008,.69],
    [.84,.015,1.08],[1,.009,.91],[.91,-.007,.77],[.57,-.019,.65]]
  for(let k=0;k<rings.length;k++){
    const [r,depth,tone]=rings[k]
    for(let i=0;i<sections;i++){
      const a=i*2*Math.PI/sections,y=r*Math.cos(a),z=r*Math.sin(a)
      const lobe=THREE.MathUtils.smoothstep(-y,.42,.85)
      const forward=z*(.022+.004*y)-.006*y+.004*(1-r)
      const rise=depth*(1-.5*lobe)+.003*lobe
      p.push(side*(.119+rise-.43*forward),.008+.041*y,-.009+forward+.4*rise)
      uv.push(.5+.5*z,.5+.5*y)
      dye.push(tone+.09*y+.12*lobe)
      if(!k)continue
      const n=(k-1)*sections+i,m=(k-1)*sections+(i+1)%sections
      indices.push(n,n+sections,m+sections)
      if(k>1)indices.push(n,m+sections,m)
    }
  }
  if(side<0)indices.reverse()
  shape.setIndex(indices)
  shape.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  shape.userData.dye=dye
  shape.computeVertexNormals()
  return shape
}
const ears=[earShape(-1),earShape(1)]

function eyeLid(side:number,upper:boolean){
  const mesh=tinyOval.clone(),p=mesh.getAttribute('position')
  const dye=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const u=p.getY(i),v=-p.getX(i)
    const arch=1-u*u,outer=side*u
    // Let the lower lid roll into the cheek. The dark edge faces the
    // eyeball, with a warmer band on the ridge just below it.
    const depth=upper?.0022:.0042
    p.setXYZ(i,
      side*.046+.021*u,
      .037+(upper?.0075:-.009)*arch+.001*outer+depth*v,
      .118+.0058*arch-.006*outer+.0035*p.getZ(i))
    dye[i]=upper?.8+.33*v:1.16-.37*v*v-.14*v
  }
  mesh.userData.dye=dye
  mesh.computeVertexNormals()
  return mesh
}

// Only the front cap of the iris is visible. Darken the rim and the area
// shaded by the upper lid, leaving a warmer, lighter crescent below.
function irisCap(){
  const shape=new THREE.BufferGeometry()
  const points:number[]=[],uv:number[]=[],indices:number[]=[],dye:number[]=[]
  const segments=12
  for(const [ring,radius,z,gain] of [[0,0,.005,.14],[1,.0036,.0048,.14],
    [2,.0042,.0045,1.23],[3,.0064,.0038,1],[4,.0076,.0023,.36]]){
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments,x=Math.cos(a),y=Math.sin(a)
      // The top and bottom of the iris disappear under the lids.
      const height=radius*y
      points.push(radius*x,THREE.MathUtils.clamp(height,-.0067,.0058),z)
      uv.push(.5+.5*x,.5+.5*y)
      dye.push(gain*(1-.42*y)*(ring===2||ring===3?1.19+.15*Math.cos(5*a):1))
      if(ring){
        const n=(ring-1)*segments+i,m=(ring-1)*segments+(i+1)%segments
        indices.push(n,n+segments,m+segments)
        if(ring>1)indices.push(n,m+segments,m)
      }
    }
  }
  shape.setIndex(indices)
  shape.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  shape.userData.dye=dye
  shape.computeVertexNormals()
  return shape
}
const irisTemplate=irisCap()
// Continuous lip profile. The recessed seam stretches into the mouth opening
// when talking, and both corners wrap back into the cheek instead of floating.
function lipsShape(variant:number,older:boolean){
  const shape=new THREE.BufferGeometry()
  const points:number[]=[],uv:number[]=[],indices:number[]=[],dye:number[]=[]
  const width=.03+.002*Math.sin(variant*3.4)
  const fullness=(older?.83:1)+.09*Math.cos(variant*2.7)
  const tilt=.0012*Math.sin(variant*1.7)
  const profile=[
    [-.010,.124,.76],[-.006,.137,.95],[-.003,.14,1.08],[-.0015,.139,.79],
    [-.001,.137,.27],[.001,.137,.23],[.0016,.14,.63],[.004,.139,.76],[.008,.124,.91]
  ]
  for(let col=0;col<=12;col++){
    const u=col/6-1,arch=1-u*u
    const bow=Math.exp(-((Math.abs(u)-.33)**2)/.049)
    const seam=-.037+tilt*u+.0009*bow-.0007*u*u
    for(let row=0;row<profile.length;row++){
      const [y,z,tone]=profile[row]
      const rise=y>0?.77+.41*bow:1
      points.push(width*u,seam+y*arch*rise*fullness,.118+(z-.118)*arch)
      uv.push(col/12,row/(profile.length-1))
      dye.push(tone*(.72+.28*arch))
      if(col){
        const n=(col-1)*profile.length+row,m=n+profile.length
        if(row<profile.length-1){
          if(col<12)indices.push(n,m,m+1)
          if(col>1)indices.push(n,m+1,n+1)
        }
      }
    }
  }
  shape.setIndex(indices)
  shape.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  shape.userData.dye=dye
  shape.computeVertexNormals()
  return shape
}
// These surfaces never depend on an actor. Copy the templates before
// colouring and merging them so animated heads keep independent vertices.
const eyeShapes=[-1,1].map(side=>({
  sclera:eyeWhite(side),top:eyeLid(side,true),bottom:eyeLid(side,false)
}))

// The folded lapel follows the chest at three heights, meeting the neck
// band at the top. Mirror the pattern, keeping triangle winding intact.
function lapel(side:number){
  const g=new THREE.BoxGeometry(1,1,1,1,2,1)
  const p=g.getAttribute('position'),tone=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*side+.5,v=p.getY(i),front=p.getZ(i)
    const x=v>0?.017+.055*u:v===0?.011+.072*u:.045+.019*u
    const y=v>0?.455+.014*u:v===0?.435+.005*u:.414-.021*u
    const z=v>0?.114-.043*u:v===0?.132-.012*u:.147-.002*u
    p.setXYZ(i,side*x,y,z+front*.007)
    // Sample a patch between the back and side seam, away from pockets.
    g.attributes.uv.setXY(i,(45+u*31)/512,(90+v*42)/256)
    tone[i]=front<0?.38:v===0?1.12-.32*u:.68+.1*u
  }
  g.userData.lapel=true
  g.userData.dye=tone
  g.computeVertexNormals()
  return g
}

// Flatten the back of the hand and narrow it towards the wrist.
function palm(side:number){
  const mesh=smallOval.clone(),p=mesh.getAttribute('position')
  const dye=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),t=(1-p.getY(i))*.5
    const arch=.003*(1-z*z)
    p.setXYZ(i,.025*x+side*(arch-.004*t),-.239-.104*t,.043*z*(.86+.44*t))
    dye[i]=.87+.13*Math.sin(t*Math.PI)-.08*Math.max(0,-side*x)
  }
  mesh.userData.dye=dye
  mesh.computeVertexNormals()
  return mesh
}

// Relaxed fingers curl toward the palm, more at the little finger.
// Bend the same small oval template without introducing finger joints.
function finger(side:number,digit:number){
  const length=[.069,.075,.07,.057][digit]
  const radius=[.0104,.0106,.0102,.009][digit]
  const mesh=tinyOval.clone(),p=mesh.getAttribute('position')
  const dye=new Float32Array(p.count)
  mesh.userData.dye=dye
  for(let i=0;i<p.count;i++){
    const t=(1-p.getY(i))*.5
    dye[i]=.79+.18*Math.sin(t*Math.PI)+.095*side*p.getX(i)-.12*Math.sin(2*Math.PI*t)**8
    const width=radius*(1.15-.28*t+.08*Math.sin(3*Math.PI*t))
    const curl=(.022+.004*digit)*t*t
    p.setXYZ(i,
      p.getX(i)*width*1.17+side*(.003-curl),
      -.31-length*t+.009*t*t,
      p.getZ(i)*width+(.029-digit*.019)*(1+.06*t))
  }
  mesh.computeVertexNormals()
  return mesh
}

// Only vertex colours vary between hands. Clone before tailor adds
// actor-specific colour attributes and merges the pieces into the forearm.
const hands=[-1,1].map(side=>[palm(side),...Array.from({length:4},(_,i)=>finger(side,i))])

// Flat tread, bevelled rubber edge and a toe that rolls upward.
// Keep the contact points in animateActor aligned with these rings.
function shoeSole(){
  const rows=[[0,-.513,.42],[.94,-.513,.48],[1,-.507,.62],
    [1,-.499,.92],[.975,-.476,1],[0,-.476,.82]]
  const g=new THREE.LatheGeometry(rows.map(([r,y])=>new THREE.Vector2(r,y)),12)
  const p=g.getAttribute('position'),dye=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=p.getX(i)
    const width=.072+.009*z+.024*z*z
    const lift=.022*Math.max(0,z-.5)+.028*Math.max(0,-z-.84)
    p.setXYZ(i,x*width,p.getY(i)+lift,.05+.149*z)
    dye[i]=rows[i%rows.length][2]
  }
  g.userData.dye=dye
  smoothLathe(g,rows.length)
  return g
}

// Probe the rounded outsole, including the leading edge before the ankle
// crosses the riser. Only the local player on a flight needs this pass.
let solePoints:ReturnType<typeof shoeSole>['attributes']['position']|undefined
const shoePoint=new THREE.Vector3()
function fitStairs(a:Actor,dt:number){
 const enabled=a.root.userData.onStairs
 const lifts=a.root.userData.stairLifts??=[0,0]
 let clearance=Infinity
 for(let i=0;i<2;i++){
  const leg=a.legs[i],knee=a.knees[i]
  leg.position.y=0
  if(!enabled){lifts[i]=0;continue}
  const points=solePoints??=shoeSole().getAttribute('position')
  knee.updateWorldMatrix(true,false)
  let lift=-Infinity
  for(let j=0;j<points.count;j++){
   const v=shoePoint.fromBufferAttribute(points,j).applyMatrix4(knee.matrixWorld)
   const h=stairContact(v.x,a.root.position.y,v.z)
   if(Number.isFinite(h))lift=Math.max(lift,h-v.y)
  }
  lifts[i]=Math.max(0,Math.min(.18,lift),lifts[i]-dt*1.6)
  clearance=Math.min(clearance,lifts[i]-lift)
 }
 if(!enabled)return
 // Share the rise between pelvis and legs while keeping the rear foot planted.
 const rise=(lifts[0]+lifts[1])*.5
 // On descent both soles can clear the next step while the controller
 // is still on its ramp. Lower only the visual pose, keeping the stride.
 const settle=Number.isFinite(clearance)?THREE.MathUtils.clamp(clearance-.008,0,.085):0
 a.hips.position.y+=rise-settle
 for(let i=0;i<2;i++)a.legs[i].position.y=lifts[i]-rise
}

// Diagnostic only. Sample the same sole vertices and transforms as the model.
export function soleProbe(){
 const points=shoeSole().getAttribute('position'),v=new THREE.Vector3()
 return (hero:THREE.Group,height:(x:number,z:number)=>number)=>{
  const a=actors.find(a=>a.root===hero)!
  return a.knees.map(knee=>{
   knee.updateWorldMatrix(true,false)
   let heel=Infinity,toe=Infinity
   for(let i=0;i<points.count;i++){
    v.fromBufferAttribute(points,i).applyMatrix4(knee.matrixWorld)
    const gap=v.y-height(v.x,v.z)
    if(!Number.isFinite(gap))continue
    if(points.getZ(i)>.05)toe=Math.min(toe,gap)
    else heel=Math.min(heel,gap)
   }
   return {heel,toe}
  })
 }
}

// Shallow asymmetric creases on sleeves and trouser legs. Keep one surface per limb.
function foldedFabric(top:number,bottom:number,height:number,depth:number,side:number){
  const rings=[[0,1,.76],[.055,1.04,1],[.12,.97,.79],[.23,1.035,1.04],[.61,1,.97],[1,1,.8]]
  const mesh=new THREE.LatheGeometry(rings.map(([t,scale])=>
    new THREE.Vector2((bottom+(top-bottom)*t)*scale,(t-.5)*height)),10)
  const pos=mesh.getAttribute('position')
  const dye=new Float32Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const ring=i%rings.length
    const x=pos.getX(i)*side,z=pos.getZ(i)
    if(ring>0&&ring<4)pos.setY(i,pos.getY(i)+(.12*x-.1*z)*ring*.4)
    pos.setZ(i,z*depth)
    dye[i]=rings[ring][2]*(1+.12*x/top+.08*Math.max(z,0)/top)
  }
  mesh.userData.dye=dye
  smoothLathe(mesh,rings.length)
  // Close the cuffs using existing rim vertices, preserving the side normals.
  const index=Array.from(mesh.index!.array),step=rings.length,topRing=step-1
  for(let i=step;i<pos.count-2*step;i+=step){
    index.push(0,i+step,i,topRing,i+topRing,i+step+topRing)
  }
  mesh.setIndex(index)
  return mesh
}

// LatheGeometry duplicates the front meridian for UVs. Rejoin its normals
// after shaping so it doesn't cast a hard line down the middle of the face.
function smoothLathe(mesh:THREE.LatheGeometry,rings:number){
  mesh.computeVertexNormals()
  const n=mesh.getAttribute('normal')
  const a=new THREE.Vector3(),b=new THREE.Vector3()
  for(let i=0;i<rings;i++){
    const j=n.count-rings+i
    a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize()
    n.setXYZ(i,a.x,a.y,a.z)
    n.setXYZ(j,a.x,a.y,a.z)
  }
}

// One continuous sleeve cap, sloping inward towards the collar, with the
// shoulder pivot just below the top seam so arm swings keep it attached.
function sleeve(side:number){
  const rows=[[-.184,0,0],[-.182,.066,0],[-.14,.067,0],[-.095,.071,0],
    [-.052,.074,0],[-.015,.072,-.006],[.014,.064,-.015],[.037,.048,-.034],[.053,0,-.067]]
  const g=new THREE.LatheGeometry(rows.map(([y,r])=>new THREE.Vector2(r,y)),12)
  const p=g.getAttribute('position')
  const dye=new Float32Array(p.count)
  const bands=[.74,.81,1,.96,1.04,.94,.87,1,.98]
  for(let i=0;i<p.count;i++){
    const ring=i%rows.length
    // Occlusion on the inward side fades across the shoulder seam.
    const inner=THREE.MathUtils.smoothstep(-side*p.getX(i),-.01,.064)
    dye[i]=bands[ring]*(1-.32*inner*(1-THREE.MathUtils.smoothstep(p.getY(i),-.08,.035)))
    p.setX(i,p.getX(i)+side*rows[ring][2])
    p.setZ(i,p.getZ(i)*1.17)
  }
  g.userData.dye=dye
  smoothLathe(g,rows.length)
  return g
}

// Bake every rigid piece into a single draw call, including trims and facial features.
function tailor(target:THREE.Group,material=cloth){
  const pieces:THREE.BufferGeometry[]=[]
  const lids:[number,number][]=[]
  const irises:[number,number][]=[]
  let mouthStart=0,mouthEnd=0
  let count=0
  function part(geometry:THREE.BufferGeometry,color:number,x:number,y:number,z:number,rx=0,rz=0,w=1,h=1,d=1){
    if(material===complexion){
      const uv=geometry.getAttribute('uv')
      for(let i=0;i<uv.count;i++){
        if(geometry.userData.skin)uv.setY(i,(2+uv.getY(i)*51)/128)
        else if(geometry.userData.strands)uv.setXY(i,uv.getX(i)*geometry.userData.strands,(74+uv.getY(i)*51)/128)
        else uv.setXY(i,.5,.5)
      }
    }else if(material!==cloth&&geometry.type!=='LatheGeometry'&&!geometry.userData.lapel){
      const uv=geometry.getAttribute('uv')
      for(let i=0;i<uv.count;i++)uv.setXY(i,.015625,.96875)
    }
    if(rx||rz||x||y||z||w!==1||h!==1||d!==1){
      // One vertex pass for scale, local X rotation, Z rotation and offset.
      partTransform.makeRotationFromEuler(partAngles.set(rx,0,rz))
      partTransform.scale(partScale.set(w,h,d)).setPosition(x,y,z)
      geometry.applyMatrix4(partTransform)
    }
    const rgb=new THREE.Color(color)
    const n=geometry.getAttribute('position').count
    count+=n
    const colors=new Float32Array(n*3)
    const normal=geometry.getAttribute('normal')
    const position=geometry.getAttribute('position')
    const jacket=material!==cloth&&material!==complexion&&geometry.type==='LatheGeometry'
    for(let i=0;i<n;i++){
      const light=.9+.1*normal.getY(i)
      let shade=light*(geometry.userData.dye?.[i]??1),warmth=0
      if(jacket){
        // Bake contact shading into the existing patterned torso vertices.
        const x=Math.abs(position.getX(i)),y=position.getY(i)
        const side=THREE.MathUtils.smoothstep(x,.131,.209)
        const shoulder=THREE.MathUtils.smoothstep(y,.31,.445)
        const collar=shoulder*(1-THREE.MathUtils.smoothstep(x,.065,.143))
        const hem=1-THREE.MathUtils.smoothstep(y,.013,.055)
        shade*=1-.28*side*(1-shoulder)-.24*collar-.12*hem
      }
      if(geometry.userData.skin){
        const px=Math.abs(position.getX(i)),py=position.getY(i)
        const front=THREE.MathUtils.smoothstep(position.getZ(i),.03,.115)
        const socket=Math.exp(-((px-.047)**2/.0012+(py-.039)**2/.00033))
        warmth=front*Math.exp(-((px-.063)**2/.0014+(py+.002)**2/.00083))
        // Fade the root shadow towards the receding temples. A bare
        // scalp keeps the forehead's natural highlight all the way up.
        const temple=THREE.MathUtils.smoothstep(px,.065,.114)
        const roots=geometry.userData.bald?0:THREE.MathUtils.smoothstep(py,.055-.024*temple,.112-.033*temple)
        shade*=1-.32*front*socket-(.17+.12*temple)*roots
        warmth*=geometry.userData.flush
        warmth+=.24*temple*THREE.MathUtils.smoothstep(py,-.055,.005)*(1-roots)
        shade+=.06*front*(1-temple)*THREE.MathUtils.smoothstep(py,.039,.084)*(1-roots)
        // Soft contact under the lower lip and along the nasal wings.
        const groove=Math.exp(-((px-.019)**2/.00013+(py+.012)**2/.00026))
        const hollow=Math.exp(-(px*px/.00068+(py+.052)**2/.00014))
        shade*=1-front*(.15*groove+.17*hollow)
        // Bake the cheekbone highlight and the soft hollow below it.
        const cheek=THREE.MathUtils.smoothstep(px,.025,.074)*front
        shade+=cheek*(.09*THREE.MathUtils.smoothstep(py,-.016,.009)-.13)*
          (1-THREE.MathUtils.smoothstep(py,.01,.036))
        // Blend the malar ridge into the temples and soften the jaw below the mouth.
        const ridge=Math.exp(-((px-.059)**2/.0016+(py-.012)**2/.00038))
        shade+=front*(.14*ridge+.08*Math.exp(-((py+.073)**2)/.00052))+.08*warmth
        warmth+=.28*ridge*front
        // Blend the tear trough into the cheek instead of drawing a separate
        // crease over it. The inner corner is cooler, the temple stays warm.
        if(py>0 && py<.027){
          const trough=front*THREE.MathUtils.smoothstep(px,.008,.036)*
            (1-THREE.MathUtils.smoothstep(px,.041,.08))*(geometry.userData.older?1:.46)
          shade*=1-.19*trough
          warmth-=.46*trough
        }
        const jaw=1-THREE.MathUtils.smoothstep(py,-.085,-.008)
        // Stubble is denser at the jawline, lighter beside the mouth.
        // Let cool hair show through the skin colour on the existing rings.
        const stubble=geometry.userData.beard*front*jaw
          *(1+.4*THREE.MathUtils.smoothstep(px,.015,.075))
        shade*=1-jaw*.21-stubble
        warmth-=1.55*stubble
        warmth+=.42*front*Math.exp(-(px*px/.00045+(py+.012)**2/.0006))
      }
      colors[i*3]=rgb.r*shade*(1+.085*warmth)
      colors[i*3+1]=rgb.g*shade*(1-.12*warmth)
      colors[i*3+2]=rgb.b*shade*(1-.1*warmth)
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
    pieces.push(geometry)
  }
  return {
    lips:(draw:()=>void)=>{
      mouthStart=count;draw();mouthEnd=count
    },
    eyelid:(draw:()=>void)=>{
      const start=count
      draw()
      lids.push([start,count])
    },
    iris:(draw:()=>void)=>{
      const start=count;draw();irises.push([start,count])
    },
    custom:(geometry:THREE.BufferGeometry,color:number)=>part(geometry,color,0,0,0),
    pupil:(x:number,color:number)=>part(irisTemplate.clone(),color,x,.037,.126),
    folded:(color:number,y:number,z:number,top:number,bottom:number,h:number,depth:number,side:number)=>
      part(foldedFabric(top,bottom,h,depth,side),color,0,y,z),
    oval:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0)=>
      part(ovalTemplate(w,h,d).clone(),color,x,y,z,rx,rz,w,h,d),
    taper:(color:number,x:number,y:number,z:number,top:number,bottom:number,h:number,depth=1,rx=0,rz=0)=>
      part(new THREE.CylinderGeometry(top,bottom,h,12).scale(1,1,depth),color,x,y,z,rx,rz),
    strip:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0)=>
      part(trimBox.clone(),color,x,y,z,rx,rz,w,h,d),
    finish:()=>{
      const geometry=mergeGeometries(pieces)
      const mesh=new THREE.Mesh(geometry,material)
      if(lids.length){
        // Morph textures specialize shaders per head. Update just the eye
        // vertex ranges instead, so all heads share the same detail map.
        const pos=geometry.getAttribute('position') as THREE.BufferAttribute
        pos.setUsage(THREE.DynamicDrawUsage)
        const state=[0,0,0,0,0]
        // Store the original lip surface only for actors that actually emote.
        let lips:Float32Array|undefined,lastSmile=0,lastOpen=0
        const parts=lids.map(([a,b])=>{
          const base=pos.array.slice(a*3,b*3)
          const dy=new Float32Array(b-a)
          for(let i=a;i<b;i++){
            const u=(Math.abs(pos.getX(i))-.046)/.021
            dy[i-a]=(.033+.003*u*u+.001*u-pos.getY(i))*.94
          }
          return {a,b,base,dy}
        })
        let lastBlink=0,lastGaze=0,lastTilt=0
        mesh.userData.blink=state
        mesh.userData.eyes=()=>{
          const blink=Math.round(state[0]*64)/64,gaze=Math.round(state[1]*64)/64
          const tilt=Math.round(state[2]*32)/32
          const smile=Math.round(state[3]*16)/16,open=Math.round(state[4]*16)/16
          const eyesChanged=blink!==lastBlink||gaze!==lastGaze||tilt!==lastTilt
          if(!eyesChanged&&smile===lastSmile&&open===lastOpen)return
          pos.clearUpdateRanges()
          if(smile!==lastSmile||open!==lastOpen){
            lips??=new Float32Array(pos.array.slice(mouthStart*3,mouthEnd*3))
            for(let i=mouthStart;i<mouthEnd;i++){
              const j=(i-mouthStart)*3,x=lips[j],y=lips[j+1]
              const corner=Math.min(1,x*x/.0009)
              const jaw=THREE.MathUtils.clamp((-.0356-y)/.0028,0,1)
              pos.setXY(i,x*(1+.11*smile),y+.0055*smile*corner-.005*jaw*open*(1-corner))
            }
            pos.addUpdateRange(mouthStart*3,(mouthEnd-mouthStart)*3)
            lastOpen=open;lastSmile=smile
          }
          if(eyesChanged)for(const {a,b,base,dy} of parts){
            if(blink!==lastBlink){
              for(let i=a;i<b;i++)pos.setY(i,base[(i-a)*3+1]+dy[i-a]*blink)
              pos.addUpdateRange(a*3,(b-a)*3)
            }
            for(const [l,r] of irises)if(l>=a&&r<=b){
              const dyGaze=.0016*tilt*(1-blink)
              for(let i=l;i<r;i++)pos.setXY(i,base[(i-a)*3]+.004*gaze,base[(i-a)*3+1]+dy[i-a]*blink-dyGaze)
              if(blink===lastBlink)pos.addUpdateRange(l*3,(r-l)*3)
            }
          }
          pos.needsUpdate=true
          lastBlink=blink;lastGaze=gaze;lastTilt=tilt
        }
      }
      mesh.castShadow=true
      mesh.receiveShadow=true
      target.add(mesh)
      for(const g of pieces)g.dispose()
      return mesh
    }
  }
}

// Only rigid clothing is shared. Joints and animated faces stay independent.
const limbShapes=new Map<string,THREE.BufferGeometry>()
function dress(target:THREE.Group,key:string,build:()=>THREE.Mesh){
  const shape=limbShapes.get(key)
  if(!shape){
    limbShapes.set(key,build().geometry)
    return
  }
  const mesh=new THREE.Mesh(shape,cloth)
  mesh.castShadow=mesh.receiveShadow=true
  target.add(mesh)
}

// Scene traversal normally recomputes every bone and every accessory even
// when the silhouette batch has already sampled the joints it needs.
// Explicit updateWorldMatrix calls for hands, feet and props still work.
class ActorRig extends THREE.Group{
  override updateMatrixWorld(force?:boolean){
    if(this.visible&&this.parent?.visible!==false)super.updateMatrixWorld(force)
  }
}

export function person(shirt:number,identity?:number){
  const style=identity??shirt%7
  const older=[0x916944,0x345869,0x696b79,0x346080,0x797c83].includes(shirt)
  const fiszu=shirt===0x263953&&identity===30
  const darek=shirt===0x75452f&&identity===29
  const bald=shirt===0x174d45&&identity===28||identity!==undefined&&identity>=50&&identity<=52
  const longHair=[0x863353,0x794ab2,0xa24242,0xb25233,0xa34b89,0xb72d4b].includes(shirt)||identity===2
  const cap=fiszu||identity===1||shirt===0xf29436||shirt===0x45875a
  const glasses=shirt===0x696b79||shirt===0xa24242||identity===3
  const moustache=darek||older||shirt===0x857842
  const jacket=fiszu||identity===0||shirt===0x45875a||shirt===0x346080
  const denim=identity===3||shirt===0x797c83
  const apron=shirt===0xb25233
  const headphones=shirt===0xa34b89||identity===2
  const variant=identity??actors.length
  const id=actors.length
  const root=new THREE.Group()
  const hips=new ActorRig()
  hips.position.y=.92;root.add(hips)
  const upper=joint(hips,0,.04)
  upper.name='chest'
  const head=joint(upper,0,.624,.012)
  head.name='neckPivot'
  const legs:THREE.Group[]=[],knees:THREE.Group[]=[],arms:THREE.Group[]=[],elbows:THREE.Group[]=[]
  const sport=shirt===0x2864c0 || shirt===0xc03126
  const skin=[0xe5a87f,0xf2bc92,0xbf8157,0xd99570][variant%4]
  const hair=darek?0x5c4c41:older?[0x685d51,0x938a7e,0x665148][variant%3]:[0x3e281b,0x90542e,0x271e1a,0xb58850,0x563222][variant%5]
  const iris=[0x523424,0x364c59,0x4e5331,0x684433][style%4]
  const plaid=older&&!jacket&&!denim&&shirt!==0x345869
  const white=0xf5f2e6,ink=0x202534
  const shorts=sport||jacket?ink:denim?0x222531:[0x344c6b,0x554539,0x283544][variant%3]
  const sneaker=sport?0x191c21:denim?0x76452c:0x263344
  const trim=sport?white:ink
  if(!sport&&identity===undefined){
    const width=older?1.13:longHair?.93:1
    root.scale.set(width,.95+(style%4)*.025,width)
  }
  if(fiszu)root.scale.set(1.09,1.025,1.055)
  const accent=jacket?0xe8a84a:denim?0xbbd1d1:0xe9ded2
  const belt=tailor(hips)
  belt.oval(shorts,0,.005,-.012,.186,.126,.132)
  belt.finish()
  const weave=jacket?'track':denim?'denim':shirt===0x345869?'sailor':plaid?'plaid':longHair&&!headphones?'knit':'cotton'
  const torso=tailor(upper,sport?cloth:fabric(shirt,weave))
  if(sport){
    torso.taper(shirt,0,.186,0,.211,.181,.42,.71)
    torso.oval(shirt,0,.372,0,.247,.111,.149)
    torso.taper(shirt,0,.011,0,.18,.194,.099,.72)
  }else{
    torso.custom(jacketMesh(),0xffffff)
  }
  // Both ends are hidden by the head and shirt. Spend the cap triangles
  // on a narrower throat with soft shading under the chin instead.
  const neck=new THREE.CylinderGeometry(.062,.076,.152,12,2,true)
  const np=neck.getAttribute('position'),neckTone=new Float32Array(np.count)
  for(let i=0;i<np.count;i++){
    const x=np.getX(i),z=np.getZ(i),row=Math.floor(i/13)
    const throat=row===1
    np.setXYZ(i,x*(throat?.82:1),np.getY(i)+.487,z*(throat?.84:.94)+.004*row)
    neckTone[i]=throat?.94-.12*Math.abs(x)/.069:row===0?.73-.24*Math.max(0,z/.062):.58
  }
  neck.userData.dye=neckTone
  neck.computeVertexNormals()
  torso.custom(neck,skin)
  const collar=new THREE.CylinderGeometry(.073,.112,.041,18)
  const cpRim=collar.getAttribute('position')
  for(let i=0;i<cpRim.count;i++){
    const z=cpRim.getZ(i)
    cpRim.setXYZ(i,cpRim.getX(i),.466+cpRim.getY(i)-.12*z,.91*z)
  }
  collar.computeVertexNormals()
  torso.custom(collar,trim)
  if(sport){
    torso.strip(white,.102,.331,.13,.048,.055,.013)
    torso.strip(shirt,.102,.339,.139,.032,.012,.008)
    for(const side of [-1,1]){
      torso.strip(white,side*.039,.401,.128,.077,.019,.012,0,side*.54)
      torso.strip(white,side*.168,.449,.01,.111,.016,.03,0,-side*.24)
    }
    const digits=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011']
    const bars=[[0,.35],[-.045,.307],[-.045,.215],[0,.17],[.045,.215],[.045,.307],[0,.26]]
    bars.forEach(([x,y],i)=>{
      if(digits[(id+7)%10][i]==='1')torso.strip(white,x,y,-.145,x?.022:.11,x?.09:.022,.016,-.05)
    })
  }else{
    if(plaid){
      for(const [y,z] of [[.11,.144],[.19,.137],[.27,.151],[.35,.159]])torso.oval(0xe4d2b1,0,y,z,.009,.009,.006)
    }
    if(weave!=='knit'&&weave!=='sailor'){
      if(!plaid)torso.strip(0xd0c8b3,0,.34,.161,.014,.025,.006)
      for(const side of [-1,1])torso.custom(lapel(side),0xf3f3f6)
    }
    if(jacket||headphones)torso.oval(ink,0,.378,-.113,.162,.126,.082)
    if(shirt===0x344c39){
      torso.strip(0x243b31,.131,.069,.134,.157,.157,.073)
      torso.strip(0xb7a27a,.131,.143,.173,.155,.012,.014)
    }
    if(fiszu){
      // Embroidered shield and zip pull in the same baked jacket mesh.
      torso.strip(ink,-.113,.33,.15,.058,.061,.008)
      torso.strip(accent,-.113,.348,.156,.047,.008,.004)
      torso.strip(accent,-.113,.328,.156,.038,.007,.004)
      torso.strip(accent,-.113,.311,.156,.021,.005,.004)
    }
    if(apron){
      torso.strip(white,0,.16,.148,.27,.39,.021)
      torso.strip(0x9d4739,0,.083,.162,.17,.073,.012)
    }
    if(identity===1){
      torso.oval(0x492c21,0,.227,-.163,.165,.211,.093)
      torso.strip(0x975032,0,.145,-.245,.23,.118,.043)
      for(const s of [-1,1])torso.strip(0x492c21,s*.125,.266,.124,.037,.353,.034,0,s*.104)
    }
  }
  torso.finish()
  const face=tailor(head,complexion)
  head.scale.set(older?.794:longHair?.74:.77,.83+(style%3-1)*.026,.815)
  const jaw=fiszu?1.12:older?1.06:longHair?.89:1+(variant%3-1)*.05
  // Rings form the jaw, cheekbones, temples and crown as one continuous surface.
  const contour=[[-.12,.025,.048],[-.111,.055,.075],[-.098,.074,.089],[-.075,.089,.102],[-.056,.099,.108],[-.016,.111,.12],[.009,.115,.126],[.036,.117,.127],[.055,.118,.128],[.099,.116,.123],[.163,.083,.088],[.184,.001,.002]]
  if(bald)contour.splice(-2,2,[.136,.106,.114],[.164,.088,.094],[.186,.057,.062],[.196,.028,.03],[.199,.0001,.0001])
  const skull=new THREE.LatheGeometry(contour.map(([y,r])=>new THREE.Vector2(r,y)),20)
  const vertices=skull.getAttribute('position')
  for(let i=0;i<vertices.count;i++){
    const [y,r,d]=contour[i%contour.length]
    const cheek=Math.exp(-((y-.009)**2)/.0012)
    const temple=1+.026*Math.sin(variant*5.7)*cheek
    vertices.setX(i,vertices.getX(i)*(y<0?jaw:temple))
    const x=Math.abs(vertices.getX(i)),front=Math.max(0,vertices.getZ(i)/r)
    const relief=(older?.004:.006)*cheek*Math.exp(-((x-.066)**2)/.0008)
      -(older?.004*Math.exp(-((x-.079)**2/.0006+(y+.022)**2/.00065)):0)
      +.0035*Math.exp(-((x-.044)**2/.0012+(y-.055)**2/.00012))
      -.005*Math.exp(-((x-.045)**2/.00055+(y-.036)**2/.00018))
      +.003*Math.exp(-(x*x/.0004+(y-.034)**2/.001))
    // Form the chin in the jaw surface so its skin tone and normals blend.
    const chin=.009*front**6*Math.exp(-((y+.065)**2)/.00065)
    const hairline=bald?1:1-.075*THREE.MathUtils.smoothstep(y,.117,.161)
    vertices.setZ(i,vertices.getZ(i)*d/r*hairline+Math.max(0,.01-y)*.34+front*relief+chin)
  }
  skull.userData.skin=true
  skull.userData.bald=bald
  skull.userData.flush=1.15+.28*Math.sin(variant*2.7)
  skull.userData.older=older
  skull.userData.beard=fiszu?.24:darek?.23:longHair||sport?0:older?.11:variant%3===1?.18:.04
  smoothLathe(skull,contour.length)
  face.custom(skull,skin)
  const shadowTone=new THREE.Color(skin).multiplyScalar(older?.64:.78).getHex()
  const browTone=new THREE.Color(hair).multiplyScalar(.78).getHex()
  for(const s of [-1,1]){
    face.custom(eyeShapes[s>0?1:0].bottom.clone(),shadowTone)
    if(older)face.oval(shadowTone,s*.036,-.02,.124,.002,.016,.004,0,s*.49)
  }
  const lip=new THREE.Color(skin).lerp(new THREE.Color(0x923e39),older?.54:.49)
  const upperLip=lip.clone().multiplyScalar(.69).getHex()
  face.lips(()=>face.custom(lipsShape(variant,older),lip.getHex()))
  // Narrow bridge widening towards the tip, with side planes for the light.
  const nose=new THREE.LatheGeometry([
    new THREE.Vector2(0,-.018),new THREE.Vector2(.014,-.011),new THREE.Vector2(.016,-.004),
    new THREE.Vector2(.011,.013),new THREE.Vector2(.009,.039),new THREE.Vector2(0,.053)
  ],9)
  const bridge=nose.getAttribute('position')
  const noseTone=new Float32Array(bridge.count)
  const ridge=[.56,.79,1.09,1.035,.97,.94]
  const noseWidth=1+.1*Math.sin(variant*2.7)
  const projection=.003*Math.cos(variant*4.1)
  for(let i=0;i<bridge.count;i++){
    const y=bridge.getY(i),tip=1-THREE.MathUtils.smoothstep(y,-.005,.037)
    bridge.setX(i,bridge.getX(i)*noseWidth)
    noseTone[i]=ridge[i%6]-.17*THREE.MathUtils.smoothstep(Math.abs(bridge.getX(i)),0,.014)
    bridge.setZ(i,.136-.39*y+1.15*bridge.getZ(i)+tip*projection)
  }
  nose.userData.dye=noseTone
  smoothLathe(nose,6)
  face.custom(nose,skin)

  for(const s of [-1,1]){
    face.custom(ears[s>0?1:0].clone(),skin)
    face.oval(skin,s*.012*noseWidth,-.011,.14+projection,.011,.008,.01)
    face.oval(0x56372e,s*.01*noseWidth,-.016,.148+projection,.004,.0021,.003,0,s*.18)
    face.eyelid(()=>{
      face.custom(eyeShapes[s>0?1:0].sclera.clone(),0xebe1d6)
      face.iris(()=>{
        face.pupil(s*.045,iris)
        face.oval(white,s*.045-.002,.04,.131,.00145,.00145,.00145)
      })
      face.custom(eyeShapes[s>0?1:0].top.clone(),upperLip)
    })
    if(longHair&&!headphones)face.oval(0xd4ac61,s*.122,-.024,.008,.007,.009,.009)
    if(glasses){
      face.custom(new THREE.TorusGeometry(.033,.0035,5,16).translate(s*.047,.036,.139),ink)
      face.strip(ink,s*.096,.039,.074,.004,.006,.136)
    }
    if(moustache){
      const tuft=ovalShape(.028,.011,.011)
      const p=tuft.getAttribute('position'),dye=new Float32Array(p.count)
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),t=.5+s*x/.056,y=p.getY(i)
        p.setXYZ(i,s*.025+x,y*(.81-.27*t)-.023-.011*t*t,.138+p.getZ(i)-.012*t*t)
        dye[i]=.79+.33*y/.011+.14*Math.sin(470*x)
      }
      tuft.userData.dye=dye
      tuft.computeVertexNormals()
      face.custom(tuft,hair)
    }
    if(longHair)face.oval(hair,s*.105,-.017,-.057,.042,.157,.085)
    if(headphones){
      face.oval(ink,s*.143,.016,0,.035,.063,.055)
      face.oval(0xe4ac4b,s*.172,.016,0,.009,.04,.034)
    }
    // A single tapered arch follows the brow bone towards the temple.
    const brow=smallOval.clone(),bp=brow.getAttribute('position')
    const tint=new Float32Array(bp.count)
    for(let i=0;i<bp.count;i++){
      const u=bp.getX(i),v=bp.getY(i),t=.5+.5*s*u
      const x=.017+.06*t
      const arch=.0065*Math.sin(Math.PI*t)-.003*t*t+.002*t*Math.sin(variant)
      bp.setXYZ(i,s*x,.056+arch+v*(older?.0056:.0047)*(1-.55*t),
        .13-.033*(x/.077)**2+.004*bp.getZ(i))
      tint[i]=1.06-.22*t+.09*v
    }
    brow.userData.dye=tint
    brow.computeVertexNormals()
    face.custom(brow,browTone)
    if(!bald)face.oval(hair,s*.108,.077,-.021,.02,.061,.079)
  }
  if(!bald){
    // A continuous hairline replaces the intersecting fringe tufts. The
    // lower ring folds under the scalp and the forehead opens at the temples.
    const profile=[[.106,-.006],[.124,0],[.133,.018],[.133,.039],[.117,.067],
      [.09,.091],[.056,.104],[.024,.112],[.001,.114]]
    const crown=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),24)
    const cp=crown.getAttribute('position'),tone=new Float32Array(cp.count)
    const comb=variant%2?1:-1
    // Shape the existing rings into a cropped cut, a side sweep or a
    // fuller wave. Keep the hair under hats and headphone bands.
    const lift=cap||headphones?0:longHair?.009:older?.003:[-.009,.006,.017][variant%3]
    const partX=longHair?.012:.049+.012*Math.sin(variant*1.6)
    for(let i=0;i<cp.count;i++){
      const ring=i%profile.length
      const a=2*Math.PI*Math.floor(i/profile.length)/24
      const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i)
      const top=THREE.MathUtils.smoothstep(y,0,.114)
      const front=THREE.MathUtils.smoothstep(Math.cos(a),.04,.69)
      const part=Math.exp(-((comb*x-partX+.17*y)**2)/.00033)*front
      const wave=Math.sin(81*x+29*comb*y+style)
      const temple=THREE.MathUtils.smoothstep(Math.abs(x),.035,.112)
      const line=.028+front*(.073+(older?.013+.012*temple:0)+.004*wave+.009*part)
      const height=.104+y+(line-.104)*(1-top)
      const sweep=front*THREE.MathUtils.smoothstep(-comb*x,-.068,.032)
      const crest=4*top*(1-top)*sweep
      const rib=Math.sin(8*a+top*3.1*comb+variant)*Math.sin(Math.PI*top)
      cp.setXYZ(i,x-comb*(.012*top+.007*crest)+.002*rib*Math.sin(a),
        height+lift*(top+.66*crest)-.009*part*top,
        -.004+z*1.092+.007*front*(1-top)+.011*crest+.003*rib*Math.cos(a))
      tone[i]=(.74+.47*top+.13*wave*front-.39*part+.19*rib+.16*crest)*(ring===0?.68:1)
    }
    crown.userData.strands=comb
    crown.userData.dye=tone
    smoothLathe(crown,profile.length)
    face.custom(crown,new THREE.Color(hair).multiplyScalar(1.16).getHex())
    face.oval(hair,0,.049,-.087,.114,.118,.059)
  }
  if(glasses)face.strip(ink,0,.039,.14,.029,.006,.006)
  if(longHair){
    face.oval(hair,0,-.026,-.118,.128,.162,.064)
    if(!headphones){
      face.oval(hair,0,.047,-.173,.078,.073,.065)
      face.oval(shirt,0,.025,-.194,.047,.049,.043)
      face.oval(hair,0,-.075,-.204,.054,.126,.047,.13)
    }
  }
  if(headphones)face.custom(new THREE.TorusGeometry(.145,.013,6,20,Math.PI).scale(1,1.35,1).translate(0,.027,0),ink)
  if(cap){
    face.oval(ink,0,.144,-.008,.145,.096,.155)
    face.oval(ink,0,.115,.124,.136,.013,.108)
  }
  if(cap)face.strip(accent,0,.156,.141,.053,.025,.012)
  if(older&&shirt===0x696b79)face.taper(ink,0,.181,-.012,.105,.144,.082,1.16)
  const {blink,eyes}=face.finish().userData
  for(const s of [-1,1]){
    const thigh=joint(hips,s*.095,0)
    legs.push(thigh)
    dress(thigh,['leg',s,shorts,sport?skin:0,jacket,denim].join(':'),()=>{
      const leg=tailor(thigh)
      leg.taper(sport?skin:shorts,0,-.289,0,sport?.079:.095,sport?.059:.074,.25,1.15)
      leg.oval(sport?skin:shorts,0,-.404,.003,.074,.077,.077)
      leg.folded(shorts,-.108,0,.101,.091,.315,1.21,s)
      if(sport) leg.strip(white,s*.095,-.109,0,.009,.303,.021,0,-s*.029)
      if(jacket)leg.strip(accent,s*.095,-.125,0,.011,.274,.021,0,-s*.027)
      if(denim)leg.strip(0x485565,s*.088,-.131,0,.012,.144,.105)
      return leg.finish()
    })
    const shin=joint(thigh,0,-.403)
    knees.push(shin)
    dress(shin,['calf',s,shorts,sport?shirt:0,sneaker,accent,jacket].join(':'),()=>{
      const calf=tailor(shin)
      const sock=sport?white:shorts
      if(sport)calf.taper(sock,0,-.212,-.008,.065,.041,.39,1.1)
      else calf.folded(sock,-.212,-.008,.075,.062,.39,1.1,s)
      if(sport){
        calf.oval(sock,0,-.156,-.023,.064,.125,.063)
        for(const y of [-.069,-.101])calf.taper(shirt,0,y,-.008,.066,.066,.017,1.11)
      }
      calf.oval(sneaker,0,-.439,.042,.071,.061,.14,.12)
      calf.oval(sneaker,0,-.423,-.012,.07,.069,.083)
      calf.oval(sport?ink:0xd9d3be,0,-.46,.136,.065,.03,.063)
      calf.strip(sneaker,0,-.4,.071,.068,.018,.105,.39)
      if(jacket)calf.strip(accent,s*.071,-.18,0,.012,.35,.019,0,-s*.067)
      calf.custom(shoeSole(),sport?0x514f47:white)
      for(const z of [.05,.068,.086,.104])calf.strip(white,0,-.358-z*.42,z,.078,.006,.008,.38)
      calf.strip(accent,0,-.416,-.095,.032,.06,.008)
      calf.strip(sport?shirt:accent,s*.069,-.444,.043,.007,.012,.084,.31)
      calf.strip(sport?shirt:accent,s*.068,-.441,-.017,.007,.012,.054,-.52)
      return calf.finish()
    })
    const shoulder=joint(upper,s*.213,.384)
    arms.push(shoulder)
    const fabric=sport?skin:shirt
    dress(shoulder,['arm',s,shirt,sport?skin:0,accent,jacket,denim].join(':'),()=>{
      const arm=tailor(shoulder)
      arm.custom(sleeve(s),shirt)
      arm.taper(trim,0,-.174,0,.069,.068,.017,1.17)
      arm.taper(fabric,0,-.238,0,.064,.047,.149)
      arm.oval(fabric,0,-.302,0,.05,.058,.055)
      if(jacket||denim)arm.taper(accent,0,-.074,0,.075,.073,.024,1.17)
      return arm.finish()
    })
    const elbow=joint(shoulder,0,-.302)
    elbow.name=s===1?'hand':'leftHand'
    elbows.push(elbow)
    dress(elbow,['forearm',s,fabric,skin,sport].join(':'),()=>{
      const forearm=tailor(elbow)
      if(sport)forearm.taper(fabric,0,-.133,0,.054,.034,.269)
      else forearm.folded(fabric,-.133,0,.054,.034,.269,1,s)
      if(!sport)forearm.taper(ink,0,-.245,0,.039,.038,.033)
      for(const piece of hands[s>0?1:0])forearm.custom(piece.clone().rotateY(-s*.42),skin)
      forearm.oval(skin,-s*.029,-.298,.023,.014,.038,.015,-.4,-s*.35)
      return forearm.finish()
    })
  }
  root.userData.speed=0
  root.userData.kick=0
  const casters:THREE.Mesh[]=[]
  hips.traverse(o=>{if(o instanceof THREE.Mesh&&o.castShadow)casters.push(o)})
  actors.push({distant:false,detailScale:.94+.12*((id*.618034)%1),casters,casting:true,cap,longHair,sneaker,shirt,skin,hair:bald?skin:cap?ink:hair,shorts,sport,root,hips,upper,head,legs,knees,arms,elbows,phase:id*1.6,time:id*2,pace:0,danceWeight:0,
    blink,eyes,blinkPeriod:3.3+(id*1.37)%2,wave:0,waveTime:0,older,shoulderYaw:0,teach:0,lessonTime:0,collect:0,sip:0})
  return root
}

// Local joint angles in radians, sampled offline from Quaternius UAL.
const sample=new Float32Array(13)
function blend(clip:number[][],cycle:number,weight:number){
  if(weight<=0)return
  const t=((cycle-Math.floor(cycle))%1)*clip.length,index=Math.floor(t)
  const a=clip[index],b=clip[(index+1)%clip.length]
  for(let i=0;i<sample.length;i++)sample[i]+=weight*(a[i]+(b[i]-a[i])*(t-index)-sample[i])
}

export function animatePeople(dt:number,hero:THREE.Group,firstPerson:boolean){
  for(const actor of actors)if(actor.root===hero)animateActor(actor,dt,hero,firstPerson,false)
}

function animateActor(actor:Actor,dt:number,hero:THREE.Group,firstPerson:boolean,hidden:boolean,closeFace=true){
    const {root,hips,upper,head,legs,knees,arms,elbows}=actor
    const {air=0,squat=0,land=0,lean=0,brake=0,pose,dance}=root.userData
    const speed=Math.abs(root.userData.speed||0)
    actor.time+=dt
    // Walking follows distance; pedalling and idle breathing have their own clocks.
    actor.phase+=pose==='ride'?dt*Math.min(2.05,.48+speed*.26):
      gaitAdvance(speed*dt,speed,squat>.5)*(actor.older?1.06:1)
    // Release the walking pose a little faster when braking to a stop,
    // keeping the distance-driven foot phase intact.
    actor.pace=THREE.MathUtils.damp(actor.pace,speed,speed<.15?19:13,dt)
    const kick=Math.min(1,Math.max(0,root.userData.kick/.3))
    root.userData.kick=Math.max(0,root.userData.kick-dt)
    // Let the shoulder lead the salute. The forearm follows once the
    // hand has cleared the torso. Preserve the phase while lowering it.
    const teaching=root.userData.teach&&!root.userData.beer&&!pose&&!dance
    if(teaching||actor.teach){
      actor.lessonTime+=dt
      actor.teach=THREE.MathUtils.damp(actor.teach,teaching?1:0,teaching?9:12,dt)
      if(!teaching&&actor.teach<.001)actor.lessonTime=actor.teach=0
    }
    const requesting=root.userData.collect&&!teaching&&!pose&&!dance&&!root.userData.beer&&!root.userData.wave
    if(requesting||actor.collect){
      actor.collect=THREE.MathUtils.damp(actor.collect,requesting?1:0,requesting?7:10,dt)
      if(!requesting&&actor.collect<.001)actor.collect=0
    }
    const greeting=root.userData.wave&&!root.userData.beer&&!pose&&!teaching
    if(greeting||actor.wave>.001)actor.waveTime+=dt
    else actor.waveTime=0
    // Use a bounded envelope so the shoulder starts and stops gently.
    const duration=(greeting?.32:.41)*(actor.older?1.18:1)
    actor.wave=THREE.MathUtils.clamp(actor.wave+(greeting?dt:-dt)/duration,0,1)
    // Crossfade over roughly a quarter second, even while off camera.
    const target=dance&&!pose?1:0
    if(actor.danceWeight!==target){
      actor.danceWeight=THREE.MathUtils.damp(actor.danceWeight,target,target?10:14,dt)
      if(Math.abs(target-actor.danceWeight)<.001)actor.danceWeight=target
    }
    // Keep clocks and queued gestures current even outside the camera.
    if(hidden)return
    const {time,pace,danceWeight}=actor
    const phase=root===hero?(root.userData.gait??actor.phase):actor.phase
    const idle=1-THREE.MathUtils.smoothstep(pace,.05,1.1)
    const breath=Math.sin(time*1.72+.16*Math.sin(time*.49))
    const ready=!pose&&!dance?(root.userData.windup??0):0
    const force=root.userData.force??.82
    const strike=Math.sin(kick*Math.PI)*1.27*force
    const swing=ready*.68-strike
    const balance=ready*.15+strike*.1
    if(danceWeight<1){
      // Skip fully overwritten clips when a faster gait has full weight.
      if(pace<1.5)blend(clips.Idle,time*.4,1)
      if(pace<4.2)blend(clips.Walk,phase,Math.min(1,pace/1.5))
      if(pace<7.2)blend(clips.Jog_Fwd,phase,THREE.MathUtils.smoothstep(pace,1.7,4.2))
      blend(clips.Sprint,phase,THREE.MathUtils.smoothstep(pace,4.2,7.2))
      blend(tempoCrouch(pace),pace>.22?phase:time*.4,squat)
      blend(clips.Jump,root===hero?(root.userData.jumpPhase??0):time*.8,air)
    }
    blend(clips.Dance,time*.68,danceWeight)
    const ride=pose==='ride'
    hips.position.y=pose?(ride?.94:.54):sample[0]*1.036-land*.18
    if(root.userData.window){
      hips.position.y=.89
      for(const child of hips.children)child.visible=child===upper
    }
    upper.visible=root!==hero||!firstPerson
    upper.scale.set(1+.006*breath,.999+.008*breath,1+.019*breath)
    upper.rotation.set(pose?(ride?.26:0):sample[1]*.62+brake+land*.25-strike*.12,pose?0:sample[2]*.74,pose?0:lean)
    const twist=root===hero&&!pose?(root.userData.twist??0)*(1-danceWeight):0
    hips.rotation.y=twist
    upper.rotation.y-=twist*.84+swing*.28
    upper.rotation.z+=balance
    upper.rotation.x+=ready*.16
    if(!pose&&!root.userData.window){
      const shift=idle*(1-air)*(1-squat)*(1-danceWeight)
      upper.rotation.z+=.021*shift*Math.sin(time*1.35)
      upper.rotation.y+=.028*shift*Math.sin(time*.89)
    }
    const skid=root.userData.skid??0
    // In Walk the +X leg supports the body at cycle zero, the other at
    // half a cycle. Transfer weight without sliding both shoes sideways.
    const walking=!pose&&!root.userData.window&&pace<4.2
      ?(1-danceWeight)*(1-idle)*(1-THREE.MathUtils.smoothstep(pace,1.7,4.2))*(1-air)*(1-squat)*(1-skid)*(1-kick):0
    // Derive running twist from the sampled thighs rather than a second
    // timer. It stays in phase through speed changes and LOD transitions.
    const run=!pose&&!root.userData.window&&pace>1.7?
      THREE.MathUtils.smoothstep(pace,1.7,4.2)*(1-danceWeight)*(1-air)*(1-squat)*(1-skid)*(1-kick)*(1-land):0
    const stride=THREE.MathUtils.clamp(sample[3]-sample[8],-1.4,1.4)
    const drive=run*(actor.older?.75:1)
    const danceShift=danceWeight?Math.sin(time*.68*2*Math.PI)*danceWeight:0
    const sway=(walking?walking*Math.cos(phase*2*Math.PI)*(actor.older?.029:.022):0)+danceShift*.026
    // Pelvis advances with the leading leg, shoulders counter-rotate.
    const turn=walking*(sample[3]-sample[8])*.075+drive*stride*.052+danceShift*.074
    hips.rotation.y+=turn
    upper.rotation.y-=turn*1.35
    upper.rotation.z+=drive*stride*.018
    upper.rotation.x+=drive*.042
    upper.rotation.z+=danceShift*.045-actor.wave*.045
    upper.rotation.x+=actor.wave*.027
    // NPC pace lags the commanded speed. Tip forward on acceleration,
    // then recover over the heels when stopping. The hero has a motor.
    if(root!==hero&&!pose&&!root.userData.window)
      upper.rotation.x+=THREE.MathUtils.clamp((speed-pace)*.043,-.092,.12)*(1-danceWeight)*(1-air)
    hips.position.x=sway
    upper.rotation.z+=sway*.58
    upper.rotation.x-=.33*skid
    upper.rotation.z+=.18*skid
    if(actor.older&&!pose)upper.rotation.x+=.053
    if(root.userData.window)upper.rotation.x=.4
    // The motor filters turn load into lean. Use that same signal to
    // look through the bend while keeping the runner's gaze nearer level.
    const curve=root===hero&&!pose&&!firstPerson
      ?THREE.MathUtils.clamp(lean,-.32,.32)*(1-air)*(1-danceWeight)*(1-skid)*(1-squat)*
        THREE.MathUtils.smoothstep(pace,.8,3.8):0
    upper.rotation.y+=curve*.37
    const lookYaw=THREE.MathUtils.clamp((root.userData.lookYaw??0)+curve*1.12,-.65,.65)
    const lookPitch=THREE.MathUtils.clamp(root.userData.lookPitch??0,-.3,.3)
    // Let the eyes lead, then turn the neck and finally the shoulders.
    // Keep feet planted and leave scripted poses in control.
    const follow=root!==hero&&!pose&&!root.userData.window
      ?lookYaw*.29*idle*(1-danceWeight)*(1-squat)*(1-air):0
    actor.shoulderYaw=THREE.MathUtils.damp(actor.shoulderYaw,follow,actor.older?4:6,dt)
    upper.rotation.y+=actor.shoulderYaw
    const wavePhase=actor.waveTime*(actor.older?6.6:8.1)
    const nod=actor.waveTime>0?.075*actor.wave*Math.sin(wavePhase)*Math.exp(-actor.waveTime*1.9):0
    // A pair of explanatory beats, then a short pause for the listener.
    const teach=actor.teach*idle*(1-actor.wave)*(1-danceWeight)*(1-air)
    const beat=teach?actor.lessonTime%2.6:0
    const stress=teach&&beat<1.6?Math.sin(beat*Math.PI/.8)**2:0
    upper.rotation.y-=teach*(.09+.055*stress)
    // Lift the forearm first. Tip the can and head only near the lips.
    if(root.userData.sip||actor.sip){
      const drink=root.userData.sip&&root.userData.beer&&pose!=='ride'&&!root.userData.hide
      actor.sip=THREE.MathUtils.damp(actor.sip,drink?1:0,drink?5:6,dt)
      if(!drink&&actor.sip<.001)actor.sip=0
    }
    const sip=actor.sip*(1-air)*(1-danceWeight)
    const tip=THREE.MathUtils.smoothstep(sip,.64,.98)
    const pitch=THREE.MathUtils.lerp((root.userData.window?.13:-upper.rotation.x*.74)+lookPitch+nod+.09*teach*stress,-.16,tip)
    // At a jog the chest can sweep half a radian each way. Counter that
    // faster than an idle glance so the gaze stays on the path ahead.
    const tracking=(walking*.52+run)*(1-sip)*(1-ready)
    const yaw=THREE.MathUtils.lerp(-(upper.rotation.y+hips.rotation.y)*(.7+.24*tracking)+Math.sin(time*1.27)*.043+lookYaw,.035,sip)
    // Return to a neutral expression when the face becomes too small to animate.
    if(!closeFace&&hips.visible&&upper.visible&&actor.blink.some(v=>v!==0)){
      actor.blink.fill(0)
      actor.eyes()
    }
    if(closeFace&&hips.visible&&upper.visible){
      const blinkTime=time%actor.blinkPeriod
      actor.blink[0]=THREE.MathUtils.smoothstep(blinkTime,.6,.665)*(1-THREE.MathUtils.smoothstep(blinkTime,.69,.79))
      const glance=.18*Math.sin(Math.floor((time+actor.blinkPeriod)*.81)*7.31)
      const fixation=THREE.MathUtils.clamp((yaw-head.rotation.y)*1.45+glance,-1,1)
      const tilt=THREE.MathUtils.clamp((pitch-head.rotation.x)*2.1+lookPitch,-1,1)
      actor.blink[1]=THREE.MathUtils.damp(actor.blink[1],fixation*(1-actor.blink[0]),26,dt)
      actor.blink[2]=THREE.MathUtils.damp(actor.blink[2],tilt*(1-actor.blink[0]),26,dt)
      // Raise the corners on greeting, articulate the two teaching beats.
      actor.blink[3]=actor.wave*(1-sip)
      const talk=root.userData.talk
      // Short phrases, with a pause and a soft release before the reply.
      if(talk===undefined)actor.blink[4]=teach*stress+actor.collect*(.48+.38*Math.sin(time*16))
      else if(talk<0||talk>=3.1)actor.blink[4]=0
      else{
        const envelope=THREE.MathUtils.smoothstep(talk,0,.12)*(1-THREE.MathUtils.smoothstep(talk,2.7,3.1))
        const pause=THREE.MathUtils.smoothstep(Math.abs(talk-1.42),.07,.23)
        actor.blink[4]=envelope*pause*(.53+.31*Math.sin(talk*22)+.15*Math.sin(talk*11.7))
      }
      actor.eyes()
    }
    head.rotation.x=THREE.MathUtils.damp(head.rotation.x,pitch,14,dt)
    head.rotation.y=THREE.MathUtils.damp(head.rotation.y,yaw,11+29*tracking,dt)
    head.rotation.z=idle*(.021*Math.sin(time*1.16)-.053*actor.wave)-curve*.68
    // The motor already smooths lean and braking. Let the outside arm
    // open on a bend and both arms steady a stop, without a second timer.
    const steady=drive*(1-actor.wave)*(1-actor.teach)*(1-actor.collect)*(1-ready)
    const stop=steady*THREE.MathUtils.smoothstep(-brake,.02,.15)
    for(let i=0;i<2;i++){
      const side=i===0?-1:1,base=3+i*5
      const pedal=ride?.39*side*Math.sin(phase*6.28):0
      legs[i].rotation.x=pose?(ride?-.84:-1.55)+pedal:sample[base]-land*.55+(i===1?swing:-balance*.65)
      legs[i].rotation.z=side*.035-sway/.9
      knees[i].rotation.x=pose?(ride?1.2:1.55)-pedal*.72:sample[base+1]+land*1.1+(i===1?ready*.64:balance*1.28)
      if(skid){
        legs[i].rotation.x=THREE.MathUtils.lerp(legs[i].rotation.x,i?-1.35:-1.64,skid)
        knees[i].rotation.x=THREE.MathUtils.lerp(knees[i].rotation.x,i?.38:1.75,skid)
      }
      if(!pose&&air<.2){
        const angle=legs[i].rotation.x+knees[i].rotation.x
        const c=Math.cos(angle),s=Math.sin(angle)
        const reach=.403*Math.cos(legs[i].rotation.x)
        // Support envelope of shoeSole's rounded toe and heel. The
        // tilted shin also lowers one edge of the outsole during sway.
        const sole=s>0?Math.max(.513*c+.121*s,.504*c+.19*s,.496*c+.199*s):
          Math.max(.513*c-.072*s,.511*c-.091*s,.503*c-.099*s)
        const edge=.069*Math.abs(legs[i].rotation.z)
        hips.position.y=Math.max(hips.position.y,reach+sole+edge)
      }
      arms[i].rotation.x=pose?(ride?-1.28:-.24):sample[base+2]-side*swing*.38
      // Spread arms for balance on impact. The outside arm opens further
      // when the player lands in a turn.
      const brace=land*(1-squat*.6)*(1-danceWeight)*(1-actor.wave)
      arms[i].rotation.z=pose?side*.12:sample[base+4]*.78+side*(balance*1.9+brace*(.29+side*lean*.45))
      elbows[i].rotation.x=pose?-.43:sample[base+3]-drive*(.08-.055*side*stride)*(1-actor.wave)
      if(steady&&(curve||stop)&&!(i===0?root.userData.smoker:
        root.userData.beer||root.userData.hammer!==undefined||root.userData.crowbar!==undefined||root.userData.slap)){
        const outside=Math.max(0,side*curve)*steady
        const inside=Math.max(0,-side*curve)*steady
        arms[i].rotation.z+=side*(outside*.65+stop*.13)
        elbows[i].rotation.x+=outside*.34-inside*.26+stop*.14
      }
      if(root.userData.window){
        arms[i].rotation.x=-1.05
        elbows[i].rotation.x=-.89
      }
      const greetingArm=i===1&&actor.wave>.001
      // A relaxed hand rolls inward as the forearm swings forward.
      // Keep authored gestures and hand-held props in their own pose.
      const relaxed=(walking+drive*.7)*(1-actor.wave)*(1-teach)*(1-actor.collect)
      elbows[i].rotation.z=0
      elbows[i].rotation.y=!relaxed||root.userData.beer||root.userData.smoker||root.userData.hammer||root.userData.slap
        ?0:-side*relaxed*(.11-.08*sample[base+2])
      if(i===1&&teach&&!pose&&!root.userData.beer){
        arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,-.42-.35*stress,teach)
        arms[i].rotation.z=THREE.MathUtils.lerp(arms[i].rotation.z,.3+.11*stress,teach)
        elbows[i].rotation.x=THREE.MathUtils.lerp(elbows[i].rotation.x,-1.23+.46*stress,teach)
        elbows[i].rotation.y=-teach*(.42+.18*stress)
        elbows[i].rotation.z=-teach*.21
      }
      if(i===1&&actor.collect&&!pose){
        // Raise the arm first, then turn the palm up and give a small beckoning pulse.
        const reach=actor.collect*idle*(1-air)*(1-danceWeight)*(1-actor.wave)
        const pulse=Math.max(0,Math.sin(time*3))**4
        arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,-.54-.075*pulse,reach)
        arms[i].rotation.z=THREE.MathUtils.lerp(arms[i].rotation.z,-.035,reach)
        elbows[i].rotation.x=THREE.MathUtils.lerp(elbows[i].rotation.x,-1.13-.058*pulse,reach)
        elbows[i].rotation.y=1.48*reach*reach
      }
      if(greetingArm){
        const lift=THREE.MathUtils.smoothstep(actor.wave,0,1)
        const follow=THREE.MathUtils.smoothstep(actor.wave,.16,1)
        // Two sweeps and a short rest while a held greeting is active.
        const pulse=.22+.78*Math.cos(wavePhase*.18)**2
        const sweep=Math.sin(wavePhase-.9)*pulse
        arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,-1.89+.065*sweep,lift)
        arms[i].rotation.z=THREE.MathUtils.lerp(arms[i].rotation.z,.62+sweep*.14,lift)
        elbows[i].rotation.x=THREE.MathUtils.lerp(elbows[i].rotation.x,-1.09+.13*Math.cos(wavePhase-.9),follow)
        elbows[i].rotation.y=follow*(-1.16+.11*sweep)
        elbows[i].rotation.z=follow*.25*pulse*Math.sin(wavePhase-1.42)
      }
      if(i===1&&root.userData.beer){
        const hide=root.userData.hide??0
        // Let the carried object travel with the stride, but counter the
        // shoulder at the elbow so the grip stays level. Hand control back
        // to the scripted motion as the object is lifted or put away.
        const carry=stride*(walking*.095+drive*.065)*(1-hide)*(1-sip)
        arms[i].rotation.x=.12+hide*.31+carry
        arms[i].rotation.z=.15-hide*.2
        elbows[i].rotation.x=-1.38-.12*hide-carry
        elbows[i].rotation.z=-hide*.24
        if(sip||actor.can){
          actor.can??=elbows[i].getObjectByName('can')
          if(actor.can)actor.can.rotation.set(1.26+.526*tip,0,-.066*tip)
          arms[i].rotation.x=THREE.MathUtils.lerp(arms[i].rotation.x,-1.092,sip)
          arms[i].rotation.z=THREE.MathUtils.lerp(arms[i].rotation.z,-.142,sip)
          elbows[i].rotation.x=THREE.MathUtils.lerp(elbows[i].rotation.x,-2.048,sip)
          elbows[i].rotation.y=-.326*sip
          elbows[i].rotation.z=THREE.MathUtils.lerp(elbows[i].rotation.z,-.413,sip)
        }
      }
      if(i===1&&root.userData.crowbar!==undefined){
        const strike=root.userData.crowbar
        arms[i].rotation.x=-.25-strike*.91
        arms[i].rotation.z=.21+strike*.31
        elbows[i].rotation.x=-1.05+strike*.48
        upper.rotation.y-=strike*.32
      }
      if(i===1&&root.userData.slap){
        arms[i].rotation.z=1.96*root.userData.slap
        arms[i].rotation.x=-.24
        elbows[i].rotation.x=-.28
      }
      if(i===1&&root.userData.hammer!==undefined){
        arms[i].rotation.x=-.26-1.6*root.userData.hammer
        elbows[i].rotation.x=-.17-.85*root.userData.hammer
        upper.rotation.x=.66-.42*root.userData.hammer
      }
      if(i===0&&root.userData.smoker){
        arms[i].rotation.z=-.23
        const puff=root.userData.puff??0
        arms[i].rotation.x-=puff*.85
        elbows[i].rotation.x=-.76-.12*Math.sin(time*2.7)-puff*1.32
      }
    }
}
function tempoCrouch(speed:number){return speed>.22?clips.Crouch_Fwd:clips.Crouch_Idle}

// Share one draw call for distant silhouettes. The same animated joints drive
// both representations, so stride and gesture phases survive a LOD change.
export function crowdRenderer(scene:THREE.Scene,streetHeight:(x:number,z:number)=>number){
 const shell=new THREE.LatheGeometry([
  new THREE.Vector2(0,-.5),new THREE.Vector2(.39,-.38),
  new THREE.Vector2(.47,.02),new THREE.Vector2(.5,.32),new THREE.Vector2(0,.5)
 ],7)
 // Drop the zero-area faces at the two poles. The extra contour ring
 // then costs the same 42 triangles per part as the old straight shell.
 const faces:number[]=[]
 for(let sector=0;sector<7;sector++){
  const start=sector*5
  for(let row=0;row<4;row++){
   const a=start+row,b=a+5
   if(row>0)faces.push(a,b,a+1)
   if(row<3)faces.push(a+1,b,b+1)
  }
 }
 shell.setIndex(faces)
 // Bake the same falloff as the full figure into the shared silhouette.
 // Use position coordinates so the wrapped seam gets identical colours.
 const points=shell.getAttribute('position'),tones=new Float32Array(points.count*3)
 for(let i=0;i<points.count;i++){
  const shade=.91+.23*points.getY(i)-.23*Math.abs(points.getX(i))
  tones.set([shade,shade,shade],3*i)
 }
 shell.setAttribute('color',new THREE.BufferAttribute(tones,3))
 const maxParts=17
 const batch=new THREE.InstancedMesh(shell,new THREE.MeshLambertMaterial({vertexColors:true}),128*maxParts)
 // Prepare the colour attribute before the first distant pedestrian appears.
 batch.setColorAt(0,new THREE.Color())
 batch.instanceColor!.setUsage(THREE.DynamicDrawUsage)
 batch.userData.warmup=true
 batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 batch.frustumCulled=false;batch.count=0;batch.castShadow=batch.receiveShadow=true
 scene.add(batch)
 // One draw for nearby animated bodies in the sun camera only. Reuse
 // the silhouette geometry and joints without uploading colour data.
 const proxy=new THREE.InstancedMesh(shell,new THREE.MeshBasicMaterial(),64*maxParts)
 proxy.name='crowdSun'
 proxy.layers.set(1)
 proxy.castShadow=true
 proxy.frustumCulled=false
 proxy.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 proxy.count=0
 scene.add(proxy)
 let target=batch as THREE.InstancedMesh
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const c=canvas.getContext('2d')!,shade=c.createRadialGradient(32,32,1,32,32,32)
 shade.addColorStop(0,'#160d08ac');shade.addColorStop(.42,'#17110c65');shade.addColorStop(1,'#17110c00')
 c.fillStyle=shade;c.fillRect(0,0,64,64)
 const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}),384)
 shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);shadows.frustumCulled=false;shadows.count=0
 shadows.userData.warmup=true
 scene.add(shadows)
 const temp=new THREE.Matrix4(),color=new THREE.Color(),foot=new THREE.Vector3()
 function contact(x:number,z:number,radius:number,y=0){
  shadows.setMatrixAt(shadows.count++,temp.makeScale(radius,1,radius*.91).setPosition(x,y+.038,z))
 }
 function segment(joint:THREE.Group,y:number,z:number,w:number,h:number,d:number,tint:number){
  temp.makeScale(w,h,d).setPosition(0,y,z).premultiply(joint.matrixWorld)
  target.setMatrixAt(target.count,temp)
  if(target===batch)batch.setColorAt(target.count,color.setHex(tint))
  target.count++
 }
 const view=new THREE.Frustum(),projection=new THREE.Matrix4(),body=new THREE.Sphere(new THREE.Vector3(),2)
 return (camera:THREE.PerspectiveCamera,hero:THREE.Group,low:boolean,dt:number,firstPerson:boolean,ball:THREE.Vector3,refresh=true)=>{
  proxy.count=0
  batch.castShadow=!low
  if(low){
   camera.updateMatrixWorld()
   projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   view.setFromProjectionMatrix(projection,camera.coordinateSystem)
  }
  shadows.count=batch.count=0
  if(ball.distanceToSquared(camera.position)<80**2&&ball.y<2){
   const height=Math.max(0,ball.y-.135)
   contact(ball.x,ball.z,.52+height*.18)
  }
  const lens=1/Math.tan(camera.fov*Math.PI/360)
  // Preserve walking and medium portrait distances. At the long end of
  // a pinch, taper the extra range instead of expanding a whole city block.
  const limit=low?11*(lens<=2.4?lens:2.4+Math.log1p(lens-2.4)*.68):25*lens
  for(const a of actors){
   const {root,hips,upper,head,shirt,skin,hair,shorts,sport}=a
   if(!root.visible)continue
   if(root.parent!==scene){
    hips.visible=true;a.distant=false
    animateActor(a,dt,hero,firstPerson,false)
    continue
   }
   const distance=root.position.distanceToSquared(camera.position)
   // Keep contact shading further out, with hysteresis at the edge of the
   // mobile shadow range so a turning camera does not churn render lists.
   const casting=!low||root===hero||distance<(a.casting?7:5.8)**2
   a.casting=casting
   const simplified=low&&casting&&!root.userData.window&&proxy.count+maxParts<=proxy.instanceMatrix.count
   const full=casting&&!simplified
   if(a.casters.length&&a.casters[0].castShadow!==full){
    for(const mesh of a.casters)mesh.castShadow=full
   }
   // Phase detail switches across a crowd at the same depth. Retain the
   // same skeleton, gait phase and gesture clock across both models.
   const detailLimit=low?limit*a.detailScale:limit
   const far=root!==hero&&!root.userData.window&&distance>(detailLimit*(a.distant?.86:1))**2&&batch.count+maxParts<=batch.instanceMatrix.count
   // Keep contact shading on stable, flat surfaces.
   const pos=root.position
   a.distant=far
   hips.visible=!far
   // Off-camera non-casters need clocks only, even before reaching far LOD.
   if(low&&(far||!casting)){
    body.center.copy(pos);body.center.y+=1
    if(!view.intersectsSphere(body)){
     hips.visible=false
     animateActor(a,dt,hero,firstPerson,true)
     continue
    }
   }
   animateActor(a,dt,hero,firstPerson,false,!low||distance<detailLimit*detailLimit*.32)
   if(root===hero)fitStairs(a,dt)
   const cellarFloor=pos.y>=-8.025&&pos.y< -7.91&&pos.z< -19.56
   const partyFloor=pos.y>=20.14&&pos.y<20.25&&pos.x< -3.4&&pos.x> -16&&pos.z<0&&pos.z> -9.7
   if(shadows.count<=381&&distance<38**2&&(cellarFloor||partyFloor||(pos.y>=-.025&&pos.y<.09)||(onRoof(pos)&&pos.y<deckHeight(pos.x,pos.z)+.1))&&!root.userData.pose&&!root.userData.window){
    const surface=cellarFloor?-8:partyFloor?20.16:pos.y>1?deckHeight(pos.x,pos.z):streetHeight(pos.x,pos.z)
    contact(pos.x,pos.z,1.08,surface)
    if(distance<12**2)for(const knee of a.knees){
     knee.localToWorld(foot.set(0,-.485,.045))
     if(foot.y<surface+.15)contact(foot.x,foot.z,.35,surface)
    }
   }
   if(!far&&!(simplified&&refresh))continue
   target=far?batch:proxy
   // Both batches only read joint transforms. Skip the detailed
   // meshes and accessories here; update parents first, once per joint.
   root.updateWorldMatrix(true,false)
   hips.updateWorldMatrix(false,false)
   upper.updateWorldMatrix(false,false)
   head.updateWorldMatrix(false,false)
   segment(hips,0,0,.4,.27,.29,shorts)
   segment(upper,.225,0,.49,.566,.329,shirt)
   segment(head,.019,.012,.237,.308,.234,skin)
   segment(head,.125,-.018,.252,.166,.245,hair)
   if(a.cap)segment(head,.115,.124,.28,.036,.219,hair)
   else if(a.longHair)segment(head,-.028,-.106,.296,.36,.176,hair)
   for(let i=0;i<2;i++){
    a.legs[i].updateWorldMatrix(false,false)
    a.knees[i].updateWorldMatrix(false,false)
    a.arms[i].updateWorldMatrix(false,false)
    a.elbows[i].updateWorldMatrix(false,false)
    segment(a.legs[i],-.2,0,.22,.52,.245,shorts)
    segment(a.knees[i],-.205,0,.156,.54,.161,sport?0xf0f0eb:shorts)
    segment(a.knees[i],-.45,.05,.16,.135,.32,a.sneaker)
    segment(a.arms[i],-.123,0,.145,.388,.169,shirt)
    segment(a.elbows[i],-.161,0,.105,.421,.11,sport?skin:shirt)
    segment(a.elbows[i],-.31,0,.089,.136,.096,skin)
   }
  }
  proxy.visible=proxy.count>0
  if(proxy.visible){
   proxy.instanceMatrix.clearUpdateRanges()
   proxy.instanceMatrix.addUpdateRange(0,proxy.count*16)
   proxy.instanceMatrix.needsUpdate=true
  }
  shadows.visible=shadows.count>0
  if(shadows.visible){
   shadows.instanceMatrix.clearUpdateRanges()
   shadows.instanceMatrix.addUpdateRange(0,shadows.count*16)
   shadows.instanceMatrix.needsUpdate=true
  }
  batch.visible=batch.count>0
  if(!batch.visible)return
  for(const attr of [batch.instanceMatrix,batch.instanceColor!]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,batch.count*attr.itemSize);attr.needsUpdate=true
  }
 }
}
