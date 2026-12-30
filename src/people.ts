import clips from './moves.json'
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88})
const actors: {root:THREE.Group,hips:THREE.Group,upper:THREE.Group,head:THREE.Group,legs:THREE.Group[],knees:THREE.Group[],arms:THREE.Group[],elbows:THREE.Group[],phase:number,time:number,pace:number}[]=[]

function joint(parent:THREE.Group,x:number,y:number,z=0) {
  const part=new THREE.Group()
  part.position.set(x,y,z)
  parent.add(part)
  return part
}

// Bake every rigid piece into a single draw call, including trims and facial features.
function tailor(target:THREE.Group){
  const pieces:THREE.BufferGeometry[]=[]
  function part(geometry:THREE.BufferGeometry,color:number,x:number,y:number,z:number,rx=0,rz=0){
    geometry.rotateX(rx)
    geometry.rotateZ(rz)
    geometry.translate(x,y,z)
    const rgb=new THREE.Color(color)
    const n=geometry.getAttribute('position').count
    const colors=new Float32Array(n*3)
    for(let i=0;i<n;i++)rgb.toArray(colors,3*i)
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
    pieces.push(geometry)
  }
  return {
    oval:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0)=>
      part(new THREE.SphereGeometry(1,12,9).scale(w,h,d),color,x,y,z,rx,rz),
    taper:(color:number,x:number,y:number,z:number,top:number,bottom:number,h:number,depth=1,rx=0,rz=0)=>
      part(new THREE.CylinderGeometry(top,bottom,h,12).scale(1,1,depth),color,x,y,z,rx,rz),
    strip:(color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0)=>
      part(new THREE.BoxGeometry(w,h,d),color,x,y,z,rx,rz),
    finish:()=>{
      const mesh=new THREE.Mesh(mergeGeometries(pieces),cloth)
      mesh.castShadow=true
      mesh.receiveShadow=true
      target.add(mesh)
      for(const g of pieces)g.dispose()
    }
  }
}

export function person(shirt:number){
  const id=actors.length
  const root=new THREE.Group()
  const hips=joint(root,0,.92)
  const upper=joint(hips,0,.04)
  const head=joint(upper,0,.64,.012)
  const legs:THREE.Group[]=[],knees:THREE.Group[]=[],arms:THREE.Group[]=[],elbows:THREE.Group[]=[]
  const sport=shirt===0x2864c0 || shirt===0xc03126
  const skin=[0xe5a87f,0xf2bc92,0xbf8157,0xd99570][id%4]
  const hair=[0x3e281b,0x90542e,0x271e1a,0xb58850,0x563222][id%5]
  const white=0xf5f2e6,ink=0x202534
  const shorts=sport?ink:[0x344c6b,0x554539,0x283544][id%3]
  const trim=sport?white:ink
  const belt=tailor(hips)
  belt.oval(shorts,0,.005,-.012,.186,.126,.132)
  belt.finish()
  const torso=tailor(upper)
  torso.taper(shirt,0,.186,0,.211,.181,.42,.71)
  torso.oval(shirt,0,.372,0,.247,.111,.149)
  torso.taper(shirt,0,.011,0,.18,.194,.099,.72)
  torso.taper(skin,0,.487,0,.077,.088,.148)
  torso.taper(trim,0,.46,0,.094,.116,.032,.92)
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
    torso.strip(ink,0,.21,.145,.013,.43,.01,.07)
    for(const s of [-1,1]) torso.strip(trim,.099*s,.093,.119,.088,.016,.016,0,s*.65)
  }
  torso.finish()
  const face=tailor(head)
  face.oval(skin,0,.045,0,.122,.151,.133)
  face.oval(skin,0,-.013,.028,.107,.116,.113)
  face.oval(skin,0,-.052,.068,.074,.069,.069)
  face.oval(skin,0,.009,.139,.021,.036,.027,-.27)
  face.oval(0x8e5142,0,-.038,.14,.036,.005,.006)
  for(const s of [-1,1]){
    face.oval(skin,s*.118,.008,-.009,.022,.042,.026)
    face.oval(white,s*.046,.039,.127,.022,.01,.008)
    face.oval(0x37291e,s*.045,.039,.134,.009,.01,.006)
    face.oval(hair,s*.049,.063,.125,.031,.006,.007,0,s*.13)
    face.oval(hair,s*.108,.077,-.021,.02,.061,.079)
  }
  face.oval(hair,0,.108,-.023,.133,.107,.147)
  face.oval(hair,0,.049,-.087,.114,.118,.059)
  if(id%3!==2)face.oval(hair,.02,.129,.077,.113,.051,.068,0,.19)
  if(!sport && id%2===1){
    face.oval(ink,0,.147,-.008,.141,.09,.151)
    face.oval(ink,0,.115,.124,.136,.013,.108)
  }
  face.finish()
  for(const s of [-1,1]){
    const thigh=joint(hips,s*.095,0)
    legs.push(thigh)
    const leg=tailor(thigh)
    leg.taper(sport?skin:shorts,0,-.289,0,.079,.059,.236,1.15)
    leg.oval(sport?skin:shorts,0,-.404,.003,.061,.068,.066)
    leg.taper(shorts,0,-.108,0,.101,.091,.315,1.21)
    if(sport) leg.strip(white,s*.095,-.109,0,.009,.303,.021,0,-s*.029)
    leg.finish()
    const shin=joint(thigh,0,-.403)
    knees.push(shin)
    const calf=tailor(shin)
    const sock=sport?white:shorts
    calf.taper(sock,0,-.22,-.008,.065,sport?.041:.065,.355,1.1)
    if(sport){
      calf.oval(sock,0,-.156,-.023,.064,.125,.063)
      for(const y of [-.069,-.101])calf.taper(shirt,0,y,-.008,.066,.066,.017,1.11)
    }
    calf.oval(0x191c21,0,-.442,.05,.07,.065,.142,-.11)
    calf.oval(0x514f47,0,-.49,.05,.073,.023,.146)
    for(const z of [.058,.083,.108])calf.strip(white,0,-.374-z*.26,z,.072,.006,.009,.24)
    calf.finish()
    const shoulder=joint(upper,s*.226,.384)
    arms.push(shoulder)
    const arm=tailor(shoulder)
    const fabric=sport?skin:shirt
    arm.oval(shirt,0,-.032,0,.087,.104,.09)
    arm.taper(shirt,0,-.105,0,.086,.073,.156)
    arm.taper(trim,0,-.174,0,.075,.075,.022)
    arm.taper(fabric,0,-.238,0,.064,.047,.149)
    arm.oval(fabric,0,-.302,0,.05,.058,.055)
    arm.finish()
    const elbow=joint(shoulder,0,-.302)
    elbows.push(elbow)
    const forearm=tailor(elbow)
    forearm.taper(fabric,0,-.133,0,.054,.034,.269)
    forearm.oval(skin,0,-.306,0,.041,.081,.05)
    forearm.oval(skin,-s*.033,-.283,.033,.018,.046,.021)
    forearm.finish()
  }
  root.userData.speed=0
  root.userData.kick=0
  actors.push({root,hips,upper,head,legs,knees,arms,elbows,phase:id*1.6,time:id*2,pace:0})
  return root
}

// Local joint angles in radians, sampled offline from Quaternius UAL.
const sample=new Float32Array(13)
function blend(clip:number[][],cycle:number,weight:number){
  if(weight<=0)return
  const t=(cycle%1)*clip.length,index=Math.floor(t)
  const a=clip[index],b=clip[(index+1)%clip.length]
  for(let i=0;i<sample.length;i++)sample[i]+=weight*(a[i]+(b[i]-a[i])*(t-index)-sample[i])
}

export function animatePeople(dt:number,hero:THREE.Group,firstPerson:boolean){
  for(const actor of actors){
    const {root,hips,upper,head,legs,knees,arms,elbows}=actor
    if(!root.visible)continue
    const {air=0,squat=0,land=0,lean=0,brake=0,pose,dance}=root.userData
    const speed=Math.abs(root.userData.speed||0)
    actor.time+=dt
    actor.phase+=dt*Math.min(2.05,.48+speed*.26)
    actor.pace=THREE.MathUtils.damp(actor.pace,speed,13,dt)
    const {time,phase,pace}=actor
    const kick=Math.min(1,Math.max(0,root.userData.kick/.3))
    root.userData.kick=Math.max(0,root.userData.kick-dt)
    const strike=Math.sin(kick*Math.PI)*1.27
    if(dance)blend(clips.Dance,time*.68,1)
    else{
      blend(clips.Idle,time*.4,1)
      blend(clips.Walk,phase,Math.min(1,pace/1.5))
      blend(clips.Jog_Fwd,phase,THREE.MathUtils.smoothstep(pace,1.7,4.2))
      blend(clips.Sprint,phase,THREE.MathUtils.smoothstep(pace,4.2,7.2))
      blend(tempoCrouch(pace),phase,squat)
      blend(clips.Jump,time*.8,air)
    }
    const ride=pose==='ride'
    hips.position.y=pose?(ride?.94:.54):sample[0]*1.036-land*.18
    upper.visible=root!==hero||!firstPerson
    upper.rotation.set(pose?(ride?.26:0):sample[1]*.62+brake+land*.25-strike*.12,pose?0:sample[2]*.74,pose?0:lean)
    head.rotation.x=-upper.rotation.x*.74
    head.rotation.y=-upper.rotation.y*.7+Math.sin(time*1.27)*.043
    for(let i=0;i<2;i++){
      const side=i===0?-1:1,base=3+i*5
      const pedal=ride?.39*side*Math.sin(phase*6.28):0
      legs[i].rotation.x=pose?(ride?-.84:-1.55)+pedal:sample[base]-land*.55-(i===1?strike:0)
      legs[i].rotation.z=side*.035
      knees[i].rotation.x=pose?(ride?1.2:1.55)-pedal*.72:sample[base+1]+land*1.1
      if(!pose&&air<.2){
        const angle=legs[i].rotation.x+knees[i].rotation.x
        const reach=.403*Math.cos(legs[i].rotation.x)+.49*Math.cos(angle)+.05*Math.sin(angle)
        const sole=Math.hypot(.023*Math.cos(angle),.146*Math.sin(angle))
        hips.position.y=Math.max(hips.position.y,reach+sole)
      }
      arms[i].rotation.x=pose?(ride?-1.28:-.24):sample[base+2]-strike*.22
      arms[i].rotation.z=pose?side*.12:sample[base+4]*.78
      elbows[i].rotation.x=pose?-.43:sample[base+3]
    }
  }
}
function tempoCrouch(speed:number){return speed>.22?clips.Crouch_Fwd:clips.Crouch_Idle}
