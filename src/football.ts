import {restartSpot,shotHeading} from './ballControl'
import {outlet,supportRun} from './footballTactics'
import {pitchPaint} from './pitchPaint'
import {MeshStandardNodeMaterial} from 'three/webgpu'
import {mix,positionWorld,texture,vec2,vec3} from 'three/tsl'
import {chaseVelocity} from './locomotion'
import {rigidParts} from './rigidParts'
import {groundLayer} from './ground'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

const radius = 0.135
// The mapped access road at the near goal rises to 49 mm.
const turfHeight = .052
const clamp = THREE.MathUtils.clamp
type Solid = (x:number,y:number,z:number,w:number,h:number,d:number)=>void
const identity=(v:RAPIER.Vector)=>new THREE.Vector3(v.x,v.y,v.z)
const localFrame={rotation:0,toWorld:identity,toLocal:identity,worldDir:identity,localDir:identity}

// The bare patches follow the centre line and the two goal mouths.
function dirt(lawn?:THREE.Texture|null,prepared?:ImageData) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({color:0xb59467})
  const canvas = document.createElement('canvas')
  canvas.width = prepared?.width ?? 1152
  canvas.height = prepared?.height ?? 1728
  const ctx = canvas.getContext('2d',{willReadFrequently:true})!
  const pixels=prepared??pitchPaint(ctx,!!lawn)
  ctx.putImageData(pixels,0,0)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  if(!lawn)return new THREE.MeshStandardMaterial({map,roughness:1})
  const material=new MeshStandardNodeMaterial({roughness:1})
  const pitchMap=texture(map)
  const turf=texture(lawn,vec2(positionWorld.x,positionWorld.z.negate()).div(3.8)).rgb
  material.colorNode=mix(turf.mul(vec3(.6,.83,.57)),pitchMap.rgb,pitchMap.a)
  return material
}

function pitch(scene:THREE.Group,solid:Solid,lawn?:THREE.Texture|null,prepared?:ImageData) {
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(24,36),dirt(lawn,prepared))
  surface.rotation.x = -Math.PI/2
  surface.position.set(0,turfHeight,30)
  groundLayer(surface,turfHeight)
  surface.renderOrder=-.1 // Keep the ground pass before the players.
  solid(0,turfHeight-.05,30,24,.1,36)
  scene.add(surface)
  const paint=0xece9d3,rust=0x985032
  const posts=rigidParts(new THREE.CylinderGeometry(1,1,1,10),new THREE.MeshStandardMaterial())
  const cord = new THREE.LineBasicMaterial({color:0xe6dcc0,transparent:true,opacity:.57,depthWrite:false})
  for(const s of [-1,1]) {
    const z=30+s*17
    // Tape identifies the defending team even from the far half.
    const tape=s===1?0xb53328:0x295696
    function pipe(x:number,y:number,depth:number,length:number,axis:'x'|'y'|'z',r=.067,mat=paint) {
      const tube=posts.add(mat,x,y,z+s*depth,r,length,r)
      if(axis==='x') tube.rotation.z=Math.PI/2
      if(axis==='z') tube.rotation.x=Math.PI/2
    }
    const net:number[]=[]
    for(const x of [-2.5,2.5]) {
      pipe(x,1.1,0,2.2,'y')
      pipe(x,.09,0,.18,'y',.069,rust)
      pipe(x,.43,0,.048,'y',.069,rust)
      pipe(x,1.87,0,.22,'y',.069,tape)
      pipe(x,2.035,0,.045,'y',.069,tape)
      pipe(x*.94,2.2,0,.37,'x',.069,tape)
      pipe(x,1.1,1,2.2,'y',.038,rust)
      pipe(x,2.2,.5,1,'z',.038,rust)
      pipe(x,.05,.5,1,'z',.038,rust)
      solid(x,1.1,z,.134,2.2,.134)
      solid(x,1.1,z+s*.55,.05,2.2,.9)
      for(let i=0;i<=7;i++) net.push(x,0,z+s*i/7,x,2.2,z+s*i/7)
      for(let i=0;i<=15;i++) net.push(x,i*2.2/15,z,x,i*2.2/15,z+s)
    }
    pipe(0,2.2,0,5.13,'x')
    pipe(0,2.2,1,5.06,'x',.038,rust)
    solid(0,2.2,z,5.13,.134,.134)
    solid(0,1.1,z+s,5,2.2,.05)
    // Slack in the back panel and roof, pinned along all four seams.
    // Both families of cords share one surface and the same draw call.
    function panel(u:number,v:number,roof:boolean){
      const bow=16*u*(1-u)*v*(1-v)
      net.push(5*u-2.5,roof?2.2-.11*bow:2.2*v,z+s*(roof?v:1+.16*bow))
    }
    for(const roof of [false,true]){
      const rows=roof?7:15
      for(let i=0;i<=34;i++)for(let j=0;j<4;j++){
        panel(i/34,j/4,roof);panel(i/34,(j+1)/4,roof)
      }
      for(let j=0;j<=rows;j++)for(let i=0;i<6;i++){
        panel(i/6,j/rows,roof);panel((i+1)/6,j/rows,roof)
      }
    }
    posts.finish(scene)
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(net,3))
    scene.add(new THREE.LineSegments(geo,cord))
  }
}

// Each corner of an icosahedron becomes a black pentagonal panel.
function leather() {
  const geo=new THREE.IcosahedronGeometry(radius,0)
  const pos=geo.getAttribute('position')
  const vertices:number[]=[], colors:number[]=[]
  const black=new THREE.Color(0x171b22), ivory=new THREE.Color(0xfff9df)
  function face(points:THREE.Vector3[],color:THREE.Color) {
    const c=points.reduce((a,b)=>a.add(b),new THREE.Vector3()).setLength(radius)
    for(let i=0;i<points.length;i++) {
      for(const v of [c,points[i]!,points[(i+1)%points.length]!]) {
        vertices.push(v.x,v.y,v.z)
        colors.push(color.r,color.g,color.b)
      }
    }
  }
  for(let i=0;i<pos.count;i+=3) {
    const corners=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(pos,i+j))
    const panel:THREE.Vector3[]=[]
    for(let j=0;j<3;j++) {
      const a=corners[j]!, b=corners[(j+1)%3]!, c=corners[(j+2)%3]!
      const cut=(v:THREE.Vector3)=>a.clone().lerp(v,1/3).setLength(radius*.97)
      face([a,cut(b),cut(c)],black)
      panel.push(cut(b),b.clone().lerp(a,1/3).setLength(radius*.97))
    }
    face(panel,ivory)
  }
  const panels=new THREE.BufferGeometry()
  panels.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  panels.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  panels.computeVertexNormals()
  return new THREE.Mesh(panels,new THREE.MeshStandardMaterial({vertexColors:true}))
}

export function football(scene:THREE.Scene,world:RAPIER.World,_solid:Solid,person:(shirt:number)=>THREE.Group,notify:(s:string)=>void,kickSound:()=>void,lawn?:THREE.Texture|null,frame=localFrame,prepared?:ImageData) {
  // Match rules and AI use pitch coordinates. The ball and its visual stay in
  // world space, including rotation and interpolation between physics ticks.
  const field=new THREE.Group()
  field.position.copy(frame.toWorld({x:0,y:0,z:0}))
  field.rotation.y=frame.rotation
  scene.add(field)
  pitch(field,(x,y,z,w,h,d)=>{
    const p=frame.toWorld({x,y,z})
    world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2)
      .setTranslation(p.x,p.y,p.z).setRotation(field.quaternion))
  },lawn,prepared)
  const mesh=leather()
  mesh.castShadow=true
  scene.add(mesh)
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setLinearDamping(.47).setAngularDamping(.86).setCcdEnabled(true))
  world.createCollider(RAPIER.ColliderDesc.ball(radius).setMass(.43).setFriction(.5).setRestitution(.59),body)
  const ball={
    translation:()=>frame.toLocal(body.translation()),
    linvel:()=>frame.localDir(body.linvel()),
    setTranslation:(p:RAPIER.Vector,wake:boolean)=>body.setTranslation(frame.toWorld(p),wake),
    setLinvel:(v:RAPIER.Vector,wake:boolean)=>body.setLinvel(frame.worldDir(v),wake),
    setAngvel:(v:RAPIER.Vector,wake:boolean)=>body.setAngvel(frame.worldDir(v),wake)
  }
  const bots=[1,1,-1,-1,-1].map((side,i)=>{
    const group=person(side===1?0x2864c0:0xc03126)
    field.add(group)
    return {group,side,velocity:new THREE.Vector3(),index:i<2?i:i-2,p:group.position}
  })
  const occupied=new Set<number>()
  function seats(entries:number[]){
    occupied.clear()
    if(playing)for(const i of entries)occupied.add(i)
    bots.forEach((b,i)=>b.group.visible=!occupied.has(i))
    if(taker&&!taker.group.visible)taker=undefined
  }
  const hero=new THREE.Vector3(), aim=new THREE.Vector3(0,0,1)
  let playing=false,blue=0,red=0,cool=0,lock=0,slide=0,clock=0
  let lastTouch=1,passWait=0,pace=0
  let taker:typeof bots[number]|undefined
  const protectedBall=()=>playing && (!!taker || (lastTouch<0 && lock>0))
  const score=()=>blue+' : '+red
  const previous=new THREE.Vector3(),rotation=new THREE.Quaternion()
  const current=new THREE.Vector3(),spin=new THREE.Quaternion()
  function remember(){
    previous.copy(body.translation())
    const q=body.rotation()
    rotation.set(q.x,q.y,q.z,q.w)
  }
  function sync(alpha=1){
    // A passing player capsule cannot move a dead ball before the restart.
    if(taker){
      ball.setTranslation({x:taker.p.x,y:radius+turfHeight+.006,z:taker.p.z+taker.side*.77},true)
      ball.setLinvel({x:0,y:0,z:0},true)
      ball.setAngvel({x:0,y:0,z:0},true)
    }
    current.copy(body.translation())
    const q=body.rotation()
    spin.set(q.x,q.y,q.z,q.w)
    // Render between simulation steps. Never interpolate a restart or warp.
    const blend=taker||current.distanceToSquared(previous)>1?1:alpha
    mesh.position.lerpVectors(previous,current,blend)
    mesh.quaternion.slerpQuaternions(rotation,spin,blend)
    return mesh.position
  }
  function place(x:number,z:number){
    ball.setTranslation({x,y:radius+turfHeight+.006,z},true)
    ball.setLinvel({x:0,y:0,z:0},true)
    ball.setAngvel({x:0,y:0,z:0},true)
    taker=undefined
    passWait=0
    cool=0
    lock=30
    slide=0
    remember()
    sync()
  }
  function formation(){
    bots.forEach(({group,p,side,index,velocity},i)=>{
      velocity.setScalar(0)
      if(playing) p.set([0,5,-4][index]!,0,30-side*[12,3,5][index]!)
      else p.set(-11.5,0,25+i*2)
      group.rotation.y=playing?(side===1?0:Math.PI):Math.PI/2
      group.userData.speed=0
    })
  }
  function reset(){
    formation()
    lastTouch=1
    place(0,playing?30:16)
  }
  function start(){
    blue=red=0
    playing=true
    reset()
    lock=85
    notify('Do trzech goli! Atakuj bramkę za czerwonymi.')
  }
  function stop(){
    playing=false
    reset()
  }
  function hit(x:number,z:number,speed:number,lift:number,delay:number,side=1){
    lastTouch=side
    const norm=Math.hypot(x,z)||1
    x*=speed/norm
    z*=speed/norm
    ball.setLinvel({x,y:lift,z},true)
    ball.setAngvel({x:z/radius*.65,y:0,z:-x/radius*.65},true)
    lock=delay
  }
  function kick(power:number,pass:boolean,yaw?:number){
    if(cool>0 || protectedBall()) return
    if(yaw!==undefined)yaw-=frame.rotation
    const p=ball.translation()
    if(Math.hypot(p.x-hero.x,p.z-hero.z)>1.95 || Math.abs(p.y-hero.y)>1.55){
      notify('Podejdź bliżej piłki.')
      return
    }
    if(!pass&&playing&&yaw!==undefined)yaw=shotHeading(p.x,p.z,yaw,1,power)
    const xAim=yaw===undefined?aim.x:-Math.sin(yaw),zAim=yaw===undefined?aim.z:-Math.cos(yaw)
    let x=xAim,z=zAim
    let speed=10+16*clamp(power,0,1)
    if(pass){
      speed=12
      if(playing){
        let best=-Infinity
        for(const b of bots){
          if(b.side<0||!b.group.visible) continue
          const dx=b.p.x-p.x,dz=b.p.z-p.z,d=Math.hypot(dx,dz)
          if(d<=1.3)continue
          const alignment=(dx*xAim+dz*zAim)/d
          let blocked=false
          for(const rival of bots){
            if(rival.side>0||!rival.group.visible)continue
            const rx=rival.p.x-p.x,rz=rival.p.z-p.z
            const along=(rx*dx+rz*dz)/(d*d)
            if(along>.04&&along<.96&&Math.abs(rx*dz-rz*dx)<1.25*d){blocked=true;break}
          }
          const rank=alignment-d*.017-(blocked?.43:0)
          if(rank>best){
            best=rank
            speed=clamp(5+d*1.05,8,24)
            const lead=Math.min(.57,d/speed*.76)
            x=clamp(b.p.x+b.velocity.x*lead,-10.4,10.4)-p.x
            z=clamp(b.p.z+b.velocity.z*lead,13.7,46.3)-p.z
          }
        }
      }
    }
    hit(x,z,speed,pass?.62:1+3.1*clamp(power,0,1),12)
    cool=13
    kickSound()
    return true
  }
  function tackle(){
    if(slide>0 || protectedBall()) return
    slide=56
    const p=ball.translation()
    if(Math.hypot(p.x-hero.x,p.z-hero.z)<2.35 && Math.abs(p.y-hero.y)<1){
      hit(aim.x,aim.z,7,.65,19)
      kickSound()
    }
  }
  function restart(side:number){
    const p=ball.translation()
    const mates=bots.filter(b=>b.side===side&&b.group.visible)
    if(!mates.length){lock=0;lastTouch=side;return}
    const gap=(b:typeof bots[number])=>Math.hypot(b.p.x-p.x,b.p.z-p.z)
    const receiver=mates.reduce((a,b)=>gap(a)<gap(b)?a:b)
    taker=receiver
    receiver.velocity.setScalar(0)
    receiver.group.userData.speed=0
    receiver.p.set(p.x,0,p.z-side*.77)
    receiver.group.rotation.y=side>0?0:Math.PI
    lock=40
    lastTouch=side
  }
  function boundary(p:RAPIER.Vector){
    if(Math.abs(p.x)<=11+radius && Math.abs(p.z-30)<=17+radius && p.y>-.5) return false
    if(Math.abs(p.z-30)>17+radius && Math.abs(p.x)<2.5-radius && p.y<2.2-radius && p.y>0){
      if(!playing){
        reset()
        notify('Gol! Piłka wraca na trening.')
      } else {
        if(p.z>30) blue++
        else red++
        if(Math.max(blue,red)===3){
          stop()
          notify((blue===3?'Wygrana! ':'Przegrana. ')+score()+' • Trening')
        } else {
          reset()
          restart(p.z>30?-1:1)
          lock=70
          notify((p.z>30?'Gol dla nas! ':'Gol dla czerwonych! ')+score())
        }
      }
    } else {
      if(playing){
        const spot=restartSpot(p.x,p.z,lastTouch,radius)
        place(spot.x,spot.z)
        restart(spot.side)
        notify(spot.label+'! Wznawiają '+(spot.side>0?'niebiescy.':'czerwoni.'))
      }else{
        place(clamp(p.x,-9.6,9.6),clamp(p.z,15,45))
        notify('Aut! Piłka wróciła na boisko.')
      }
    }
    return true
  }
  function step(worldPos:THREE.Vector3,worldAim:THREE.Vector3,moving:boolean){
    const pos=frame.toLocal(worldPos),dir=frame.localDir(worldAim)
    remember()
    // Rolling resistance on the hard-packed pitch. Preserve free flight and
    // bounce impulses, and stop the final slow roll without reversing it.
    if(!taker&&!body.isSleeping()&&previous.y<=radius+turfHeight+.009){
      const v=body.linvel(),speed=Math.hypot(v.x,v.z)
      if(Math.abs(v.y)<.12&&speed>.001){
        const scale=Math.max(0,1-.48/(60*speed))
        body.setLinvel({x:v.x*scale,y:v.y,z:v.z*scale},true)
        const w=body.angvel()
        body.setAngvel({x:w.x*scale,y:w.y,z:w.z*scale},true)
      }
    }
    pace=moving?clamp(hero.distanceTo(pos)*60,3,7.2):0
    hero.copy(pos)
    if(passWait>0) passWait--
    if(dir.lengthSq()>.01) aim.copy(dir)
    clock++
    if(lock>0) lock--
    if(slide>0) slide--
    if(cool>0) cool--
    const p=ball.translation()
    if(boundary(p)) return
    const v=ball.linvel()
    const near=(a:THREE.Vector3)=>Math.hypot(a.x-p.x,a.z-p.z)
    const dist=near(hero)
    if(taker){
      // A set piece belongs to a specific player until the first pass.
      const b=taker
      const targets=bots.filter(t=>t!==b && t.side===b.side&&t.group.visible).map(t=>t.p)
      if(b.side>0 && dist>3 && dist<18 && Math.abs(hero.x)<10 && hero.z>14 && hero.z<46) targets.unshift(hero)
      const target=targets.find(a=>near(a)>3 && near(a)<18) ?? targets[0] ?? hero
      b.group.rotation.y=Math.atan2(target.x-p.x,target.z-p.z)
      for(const other of bots){other.group.userData.speed=0;other.velocity.setScalar(0)}
      if(lock===0){
        taker=undefined
        b.group.userData.kick=.3
        const reach=near(target)
        hit(target.x-p.x-p.x*.06,target.z-p.z,clamp(4+reach*.82,7,17),.95,19,b.side)
        passWait=65
        kickSound()
      }
      return
    }
    if(moving && !protectedBall() && !cool && dist<1.12 && Math.abs(hero.y-p.y)<.8 && Math.hypot(v.x,v.z)<8 &&
       (p.x-hero.x)*aim.x+(p.z-hero.z)*aim.z>-.2){
      hit(aim.x*1.5+hero.x-p.x,aim.z*1.5+hero.z-p.z,pace+1.25,.25,9)
      cool=6
    }
    if(!playing) return
    for(const side of [1,-1]){
      const available=bots.filter(b=>b.side===side&&b.group.visible)
      if(!available.length)continue
      // Outside the defensive third, leave the loose ball to a field player.
      const chase=available.reduce((a,b)=>{
        if((p.z-30)*side> -10&&a.index===0)return b
        return near(a.p)<near(b.p)?a:b
      })
      for(const b of available){
        const {group,index,p:a}=b
        const keeper=index===0
        let x=keeper?clamp(p.x*.42,-2.1,2.1):index===1?5:-5
        let z=keeper?30-side*14:clamp(p.z+side*4,17,43)
        const pursuing=b===chase && (side<0 || dist>3 || near(a)<dist)
        if(!keeper&&!pursuing&&lastTouch===side){
          const run=supportRun(p,side,index)
          x=run.x;z=run.z
        }
        if(!keeper && !pursuing && lastTouch!==side){
          const marks=bots.filter(t=>t.side!==side && t.index!==0).map(t=>t.p)
          if(side<0 && Math.abs(hero.x)<11 && hero.z>13 && hero.z<47) marks.push(hero)
          const mark=marks.reduce((best,t)=>near(t)>near(best)?t:best)
          x=mark.x*.72+p.x*.28
          z=mark.z-side*1.35
        }
        if(pursuing){
          x=p.x+v.x*.13
          z=p.z+v.z*.13-side*.35
        }
        let dx=clamp(x,-10.7,10.7)-a.x,dz=clamp(z,13.4,46.6)-a.z
        for(const other of bots){
          if(other===b) continue
          const d=a.distanceTo(other.p)
          if(d<.82) {
            dx+=(a.x-other.p.x)*1.3
            dz+=(a.z-other.p.z)*1.3
          }
        }
        const distance=Math.hypot(dx,dz)
        const speed=chaseVelocity(b.velocity,dx,dz,pursuing?4.25:3.3,1/60)
        group.userData.speed=speed
        a.addScaledVector(b.velocity,1/60)
        const face=speed>.4?Math.atan2(b.velocity.x,b.velocity.z):distance>.2?Math.atan2(dx,dz):Math.atan2(p.x-a.x,p.z-a.z)
        const turn=face-group.rotation.y
        group.rotation.y+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.2,.2)
        if(lock || near(a)>1.04 || p.y>1.4) continue
        group.userData.kick=.3
        const goal=30+17*side
        const range=Math.abs(goal-p.z)
        const pressure=Math.min(side<0?dist:Infinity,...bots.filter(t=>t.side!==side).map(t=>near(t.p)))
        const passTo=keeper||(!passWait&&pressure<3.6)?outlet(p,b,bots,hero):undefined
        if(range<10 && Math.abs(p.x)<7){
          const defending=bots[side===1?2:0]!
          const corner=defending.p.x>0?-1:1
          hit(corner*(1.85+.22*Math.sin(clock*.071))-p.x,goal-p.z,16,1.9,22,side)
        } else if(passTo){
          const tx=passTo.x-p.x,tz=passTo.z-p.z
          hit(tx,tz,clamp(5+Math.hypot(tx,tz)*.95,8,22),.72,14,side)
          passWait=90
        } else if(keeper){
          // Clear down the wing instead of forcing a pass through a marker.
          hit((p.x>0?-7:7)-p.x,side*12,15,2.1,18,side)
        } else {
          const evade=pressure<2?(p.x>0?-2:2):0
          hit(-p.x*.64+evade,side*clamp(range,1,6),4.8,.22,12,side)
        }
        kickSound()
      }
    }
  }
  reset()
  function remoteDribble(p:number[],side:number){
    if(!playing||taker||cool>0||p[4]<.25||(lock>0&&lastTouch!==side))return
    const q=ball.translation(),yaw=p[3]-frame.rotation,x=-Math.sin(yaw),z=-Math.cos(yaw)
    const pos=frame.toLocal({x:p[0],y:p[1],z:p[2]})
    const dx=q.x-pos.x,dz=q.z-pos.z
    if(Math.hypot(dx,dz)>=1.12||Math.abs(q.y-pos.y)>=.8||dx*x+dz*z<=-.2)return
    const v=ball.linvel()
    if(Math.hypot(v.x,v.z)>=8)return
    hit(x*1.5-dx,z*1.5-dz,clamp(p[4],3,7.2)+1.25,.25,9,side)
    cool=6
  }
  function remote(p:number[],side:number,kind:string,power:number){
    const q=body.translation(),yaw=p[3]-frame.rotation
    if(taker||cool>0||Math.hypot(p[0]-q.x,p[2]-q.z)>2.35||Math.abs(p[1]-q.y)>1.55)return
    const shot=kind==='shot'
    const direction=shot&&playing?shotHeading(q.x,q.z,yaw,side,power):yaw
    hit(-Math.sin(direction),-Math.cos(direction),shot?10+16*power:kind==='pass'?12:7,shot?1+3.1*power:.62,12,side)
    cool=13;kickSound()
  }
  function mirror(match:boolean,score:number[],pos:number[],others:number[][]){
    taker=undefined;playing=match;blue=score[0];red=score[1]
    body.setTranslation({x:pos[0],y:pos[1],z:pos[2]},true)
    body.setLinvel({x:0,y:0,z:0},true)
    bots.forEach(({group,p,velocity},i)=>{
      velocity.setScalar(0)
      const [x,z,a,v]=others[i];p.set(x,0,z);group.rotation.y=a;group.userData.speed=v
    })
  }
  function capture(){
    if(!playing)return null
    const xyz=(v:RAPIER.Vector)=>[v.x,v.y,v.z]
    const q=body.rotation()
    return {
      version:1,blue,red,cool,lock,slide,clock,lastTouch,passWait,pace,
      taker:taker?bots.indexOf(taker):-1,hero:hero.toArray(),aim:aim.toArray(),
      ball:{p:xyz(body.translation()),q:[...xyz(q),q.w],v:xyz(body.linvel()),w:xyz(body.angvel()),sleep:body.isSleeping()},
      bots:bots.map(({p,velocity,group})=>({
        p:p.toArray(),v:velocity.toArray(),yaw:group.rotation.y,
        speed:group.userData.speed??0,kick:group.userData.kick??0
      }))
    }
  }
  function restore(raw:unknown):boolean{
    const s=raw as ReturnType<typeof capture>
    const int=(x:number,max:number)=>Number.isSafeInteger(x)&&x>=0&&x<=max
    const vec=(a:number[],max:number,length=3)=>Array.isArray(a)&&a.length===length&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<=max)
    if(!s||s.version!==1||!int(s.blue,2)||!int(s.red,2)||!int(s.cool,13)||!int(s.lock,85)||
       !int(s.slide,56)||!int(s.clock,Number.MAX_SAFE_INTEGER)||!int(s.passWait,90)||
       ![-1,1].includes(s.lastTouch)||!(s.taker===-1||int(s.taker,bots.length-1))||
       !Number.isFinite(s.pace)||s.pace<0||s.pace>7.2||!vec(s.hero,1000)||!vec(s.aim,2))return false
    const b=s.ball
    if(!b||!vec(b.p,1000)||!vec(b.v,500)||!vec(b.w,5000)||!vec(b.q,1.001,4)||
       Math.abs(Math.hypot(...b.q)-1)>.001||typeof b.sleep!=='boolean')return false
    if(!Array.isArray(s.bots)||s.bots.length!==bots.length||!s.bots.every(t=>t&&
       vec(t.p,100)&&vec(t.v,20)&&Number.isFinite(t.yaw)&&Number.isFinite(t.speed)&&
       Number.isFinite(t.kick)&&t.kick>=0&&t.kick<=.3))return false
    // Restore directly: start() would reset possession, formation and score.
    playing=true
    blue=s.blue;red=s.red;cool=s.cool;lock=s.lock;slide=s.slide;clock=s.clock
    lastTouch=s.lastTouch;passWait=s.passWait;pace=s.pace
    hero.fromArray(s.hero);aim.fromArray(s.aim)
    seats([])
    bots.forEach(({p,velocity,group},i)=>{
      const state=s.bots[i]
      p.fromArray(state.p);velocity.fromArray(state.v)
      group.rotation.y=state.yaw;group.userData.speed=state.speed;group.userData.kick=state.kick
    })
    taker=bots[s.taker]
    body.setTranslation(new THREE.Vector3().fromArray(b.p),true)
    body.setRotation(new THREE.Quaternion().fromArray(b.q),true)
    body.setLinvel(new THREE.Vector3().fromArray(b.v),true)
    body.setAngvel(new THREE.Vector3().fromArray(b.w),true)
    if(b.sleep)body.sleep()
    remember()
    mesh.position.copy(previous);mesh.quaternion.copy(rotation)
    return true
  }
  return {capture,restore,step,sync,start,stop,kick,tackle,reset,ball:body,remote,remoteDribble,mirror,seats,get canKick(){return cool<=0&&!protectedBall()},get playing(){return playing},get score(){return score()}}
}
