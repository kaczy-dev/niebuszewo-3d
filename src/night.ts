import * as T from 'three'
import {person} from './people'

export function nightDefense(scene:T.Scene,hud:HTMLElement){
 const panel=document.createElement('div')
 panel.id='nightStatus';panel.hidden=true;hud.append(panel)
 const bar=new T.Group()
 const steel=new T.MeshStandardMaterial({color:0xcdd4da,metalness:.48,roughness:.43})
 const paint=new T.MeshStandardMaterial({color:0xc23921,roughness:.64})
 function rod(length:number,x:number,y:number,angle:number,material:T.Material){
  const piece=new T.Mesh(new T.CylinderGeometry(.018,.019,length,7),material)
  piece.position.set(x,y,0);piece.rotation.z=angle;bar.add(piece)
 }
 rod(.7,0,.19,0,paint);rod(.11,0,-.20,0,steel)
 rod(.14,.047,.584,-.83,steel);rod(.08,.13,.62,1.8,steel)
 bar.rotation.z=-.42
 const enemies=Array.from({length:5},(_,i)=>({
  zombie:i%2===0,model:null as T.Group|null,hp:0,delay:0,wind:0,stun:0
 }))
 let carrier:T.Group|undefined
 let active=false,hp=100,wave=0,cooldown=0,flash=0,rest=0,kills=0
 function spawn(){
  wave++
  for(const [i,e] of enemies.entries()){
   if(i>wave+1)continue
   if(!e.model){
    const model=e.model=person(e.zombie?0x476547:0x301d26,i+40)
    scene.add(model)
    model.name=e.zombie?'Zombie':'Bandzior'
    const cap=new T.Mesh(new T.SphereGeometry(.136,10,7),new T.MeshLambertMaterial({color:e.zombie?0x74895a:0x171720,emissive:e.zombie?0x253315:0x140608}))
    cap.scale.set(1,1.14,1.14)
    cap.position.set(0,.026,.008)
    const head=model.getObjectByName('neckPivot')
    if(head){
     head.add(cap)
     const glow=new T.MeshBasicMaterial({color:e.zombie?0xbafd55:0xff6647})
     for(const side of [-1,1]){
      const eye=new T.Mesh(new T.BoxGeometry(.046,.016,.028),glow)
      eye.position.set(side*.044,.04,.153);cap.add(eye)
     }
    }
   }
   e.model.visible=true
   e.model.position.set([0,5,-6,7,-7][i],.04,[24,34,32,21,39][i])
   e.hp=e.zombie?2:1;e.delay=1+i*.36;e.wind=e.stun=0
  }
 }
 function start(){
  active=true;panel.hidden=false;hp=100;wave=kills=cooldown=flash=rest=0
  spawn()
 }
 function stop(){
  active=false;panel.hidden=true;bar.removeFromParent()
  if(carrier)delete carrier.userData.crowbar
  carrier=undefined
  for(const e of enemies){e.hp=0;if(e.model)e.model.visible=false}
 }
 function attack(pos:T.Vector3){
  if(!active||cooldown>0)return
  cooldown=.49
  let best=2.35,victim:typeof enemies[number]|undefined
  for(const e of enemies){
   if(!e.hp||!e.model)continue
   const d=e.model.position.distanceTo(pos)
   if(d<best){victim=e;best=d}
  }
  if(!victim)return
  victim.stun=.38;victim.wind=0;victim.delay=.8
  if(--victim.hp===0){victim.model!.visible=false;kills++}
 }
 function update(dt:number,pos:T.Vector3,hero:T.Group){
  if(!active)return
  if(Math.abs(pos.x)>11||Math.abs(pos.z-30)>15)return 'left'
  cooldown=Math.max(0,cooldown-dt);flash=Math.max(0,flash-dt)
  const hand=hero.getObjectByName('hand')
  if(hand&&bar.parent!==hand){hand.add(bar);bar.position.set(0,-.31,.04)}
  const strike=Math.sin(Math.PI*Math.min(1,(.49-cooldown)/.32))
  if(carrier&&carrier!==hero)delete carrier.userData.crowbar
  carrier=hero;hero.userData.crowbar=strike
  bar.rotation.x=1.2+strike*1.52
  let count=0,min=Infinity,danger=false
  for(const [i,e] of enemies.entries()){
   if(!e.hp||!e.model)continue
   count++
   const m=e.model,p=m.position,dx=pos.x-p.x,dz=pos.z-p.z,d=Math.hypot(dx,dz)
   min=Math.min(min,d)
   m.rotation.y=Math.atan2(dx,dz)
   e.delay=Math.max(0,e.delay-dt);e.stun=Math.max(0,e.stun-dt)
   const speed=e.stun>0?-1.8:e.wind>0||d<1.1?0:(e.zombie?.94:1.55)+wave*.14
   for(const other of enemies){
    if(other===e||!other.hp||!other.model)continue
    const q=other.model.position,x=p.x-q.x,z=p.z-q.z,r=Math.hypot(x,z)
    if(r>0&&r<.84){p.x+=x/r*dt;p.z+=z/r*dt}
   }
   p.x=T.MathUtils.clamp(p.x+dx/(d||1)*speed*dt,-10,10)
   p.z=T.MathUtils.clamp(p.z+dz/(d||1)*speed*dt,16,44)
   m.userData.speed=Math.abs(speed)
   m.userData.lean=e.zombie?.1*Math.sin(i+performance.now()*.005):0
   if(e.wind>0){
    danger=true;e.wind-=dt
    if(e.wind<=0){
     if(d<1.75&&flash<=0&&pos.y<.85){hp=Math.max(0,hp-(e.zombie?16:12));flash=.64}
     e.wind=0;e.delay=1.35
    }
   }else if(d<1.55&&!e.delay)e.wind=.63
   m.userData.teach=e.wind>0
   m.rotation.x=e.stun?-.23:e.wind?.22:e.zombie?.13:0
  }
  const status=hp+' HP  ·  Fala '+wave+'/3  ·  '+kills+'/12\n'+(!count?'Chwila oddechu':danger?'Atak! Uderz lub odskocz':min<2.35?'W zasięgu łomu':'Broń boiska · '+Math.ceil(min)+' m')
  if(panel.textContent!==status)panel.textContent=status
  const alert=flash>0?'hit':danger?'warn':''
  if(panel.dataset.alert!==alert)panel.dataset.alert=alert
  if(!hp)return 'lost'
  if(!count){
   if(wave===3)return 'won'
   rest+=dt
   if(rest>=2){rest=0;hp=Math.min(100,hp+20);spawn()}
  }
 }
 function capture(){
  if(!active)return null
  return {
   version:1,hp,wave,kills,cooldown,flash,rest,
   enemies:enemies.slice(0,wave+2).map(({model,hp,delay,wind,stun})=>({
    hp,delay,wind,stun,x:model!.position.x,z:model!.position.z,yaw:model!.rotation.y
   }))
  }
 }
 function restore(raw:unknown):boolean{
  const s=raw as ReturnType<typeof capture>
  const between=(v:number,min:number,max:number)=>Number.isFinite(v)&&v>=min&&v<=max
  if(!s||s.version!==1||!Number.isInteger(s.hp)||!between(s.hp,1,100)||![1,2,3].includes(s.wave)||
     !Number.isInteger(s.kills)||!between(s.kills,0,12)||!between(s.cooldown,0,.49)||
     !between(s.flash,0,.64)||!between(s.rest,0,2)||!Array.isArray(s.enemies)||
     s.enemies.length!==s.wave+2)return false
  if(!s.enemies.every((e,i)=>e&&Number.isInteger(e.hp)&&between(e.hp,0,enemies[i].zombie?2:1)&&
     between(e.delay,0,2.5)&&between(e.wind,0,.63)&&between(e.stun,0,.38)&&
     between(e.x,-10,10)&&between(e.z,16,44)&&Number.isFinite(e.yaw)))return false
  if(s.kills!==[0,0,3,7][s.wave]+s.enemies.filter(e=>!e.hp).length)return false
  stop()
  active=true;panel.hidden=false;wave=s.wave-1
  spawn()
  hp=s.hp;kills=s.kills;cooldown=s.cooldown;flash=s.flash;rest=s.rest
  s.enemies.forEach((state,i)=>{
   const e=enemies[i],m=e.model!
   e.hp=state.hp;e.delay=state.delay;e.wind=state.wind;e.stun=state.stun
   m.position.set(state.x,.04,state.z);m.rotation.y=state.yaw
   m.visible=e.hp>0;m.userData.teach=e.wind>0
   m.rotation.x=e.stun?-.23:e.wind?.22:e.zombie?.13:0
  })
  return true
 }
 return {capture,restore,get active(){return active},start,stop,attack,update,get state(){return {hp,wave,kills,cooldown}}}
}
