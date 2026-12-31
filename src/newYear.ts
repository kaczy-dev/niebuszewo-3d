import * as T from 'three'
import {sylwek,toWorld} from './pitchFrame'
import {person} from './people'
import {sound} from './sound'
import type {Goal} from './street'

export const partyGoal:Goal=['NOWY ROK · Sylwek',sylwek.x,sylwek.z]
const colors=[0xffbd4c,0x68ccff,0xff4968,0x6affbb,0xba8eff,0xffec94]
const duration=36
export function newYear(scene:T.Scene,feet:T.Vector3){
 const host=person(0x962835)
 host.position.set(partyGoal[1],.015,partyGoal[2]);scene.add(host)
 const guests=[host]
 const board=document.createElement('canvas');board.width=512;board.height=112
 const ctx=board.getContext('2d')!
 ctx.fillStyle='#132237';ctx.fillRect(0,0,512,112)
 ctx.strokeStyle='#ffcb70';ctx.lineWidth=7;ctx.strokeRect(6,6,500,100)
 ctx.font='bold 59px Arial';ctx.textAlign='center';ctx.fillStyle='#fff0c0';ctx.fillText('★ NOWY ROK ★',256,78,476)
 const label=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(board)}))
 label.scale.set(1.74,.38,1);label.position.copy(host.position);label.position.y=2.26;scene.add(label)
 const labelSize=label.scale.clone()
 const glow=document.createElement('canvas');glow.width=glow.height=64
 const c=glow.getContext('2d')!,g=c.createRadialGradient(32,32,0,32,32,32)
 for(const [t,a] of [[0,1],[.14,.99],[.28,.49],[.55,.14],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 const sparks=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false
 }),4096)
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);sparks.frustumCulled=false
 sparks.visible=false;scene.add(sparks)
 const lamp=new T.PointLight(0xffcc88,0,23)
 lamp.position.copy(toWorld({x:13,y:5,z:22}));scene.add(lamp)
 const matrix=new T.Matrix4(),point=new T.Vector3(),size=new T.Vector3(),tint=new T.Color()
 const shells=Array.from({length:14},()=>({start:-99,z:0,x:0,dx:0,dz:0,h:0,color:new T.Color(),ring:false,boom:false}))
 let elapsed=-1,next=0,cursor=0,turn=0,cooldown=0,shots=0
 const active=()=>elapsed>=0
 function begin(){
  if(guests.length===1){
   for(const [i,color] of [0x45875a,0xa34b89,0x346080,0xf29436,0x863353,0x916944].entries()){
    const guest=person(color)
    guest.position.copy(toWorld({x:15.6+(i%2)*.82,y:0,z:22+[1,-1,2,-2,3,-3][i]*1.18}))
    scene.add(guest);guests.push(guest)
   }
  }
  for(const [i,guest] of guests.entries()){
   guest.userData.salute=0;guest.visible=true;guest.rotation.y=-Math.PI/2;guest.userData.dance=i%2===1
   guest.userData.lookPitch=-.38
  }
  elapsed=0;turn=cursor=shots=cooldown=0;next=5
  for(const s of shells)s.start=-99
 }
 function stop(){
  elapsed=-1;sparks.visible=false;lamp.intensity=0
  guests.forEach((p,i)=>{p.visible=!i;p.userData.wave=p.userData.dance=false;p.userData.lookPitch=0})
 }
 function launch(x:number,z:number,player=false){
  const n=cursor++,s=shells[n%shells.length]
  s.x=x;s.z=z;s.dx=-Math.min(14,Math.max(3,x-sylwek.x+9+Math.random()*5));s.dz=(sylwek.z-z)*.8+Math.sin(n*2.4)*(innerWidth<innerHeight?2.1:4)
  s.start=elapsed;s.h=10+Math.random()*6;s.ring=n%4===2;s.boom=false
  s.color.setHex(player?0xffdb73:colors[n%colors.length])
  sound('rocket',false,(sylwek.z-z)/6)
 }
 function fire(){
  if(!active()||elapsed<5||elapsed>duration-3||elapsed<cooldown)return false
  launch(feet.x,feet.z,true);shots++;cooldown=elapsed+.8;return true
 }
 function spark(camera:T.Camera,x:number,y:number,z:number,r:number,col:T.Color,k:number){
  if(sparks.count>=sparks.instanceMatrix.count)return
  matrix.compose(point.set(x,y,z),camera.quaternion,size.set(r,r,1))
  sparks.setMatrixAt(sparks.count,matrix)
  sparks.setColorAt(sparks.count++,tint.copy(col).multiplyScalar(k))
 }
 const white=new T.Color(0xfff9d6)
 function update(dt:number,camera:T.PerspectiveCamera,low:boolean){
  const distance=host.position.distanceTo(feet)
  label.visible=!active()&&distance<17
  label.scale.setScalar(Math.min(1,distance/3)).multiply(labelSize)
  if(!active()){
   host.visible=distance<65;host.userData.wave=distance<5
   host.rotation.y=Math.atan2(feet.x-host.position.x,feet.z-host.position.z)
   return
  }
  elapsed+=dt
  if(elapsed>=next&&elapsed<duration-3){
   const guest=guests[turn++%guests.length]
   guest.userData.salute=elapsed+.63
   launch(guest.position.x,guest.position.z)
   next+=elapsed>27?.29:.76
  }
  lamp.intensity=11+(lamp.intensity-11)*Math.exp(-dt*5)
  sparks.count=0
  for(const [i,guest] of guests.entries()){
   guest.userData.wave=elapsed<5||elapsed<guest.userData.salute
   const pulse=1+Math.sin(elapsed*5+i)*.3
   const hand=guest.getObjectByName('hand')
   if(hand){
    hand.localToWorld(point.set(0,-.42,.02))
    spark(camera,point.x,point.y,point.z,.32,white,pulse)
   }
  }
  for(const s of shells){
   const age=elapsed-s.start
   if(age>2.95)continue
   if(age<1.18){
    for(let i=0;i<23;i++){
     const t=(age-i*.015)/1.18
     if(t<0)break
     spark(camera,s.x+t*s.dx,1.4+t*(s.h-1.4)*(1.55-.55*t),s.z+t*s.dz,i?.22:.49,i?s.color:white,2-i*.085)
    }
    continue
   }
   if(!s.boom){
    s.boom=true;lamp.color.copy(s.color);lamp.intensity=128
    sound('burst',false,(sylwek.z-s.z-s.dz)/9)
   }
   const t=age-1.18,life=1-t/1.77
   const count=low?54:92
   for(let i=0;i<count;i++){
    const u=s.ring?i*2*Math.PI/count:i*2.399963
    const a=s.ring?0:1-2*(i+.5)/count,b=Math.sqrt(1-a*a)
    const power=(s.ring?4.7:4.3+1.45*Math.cos(i*13.9))
    for(let j=0;j<(low?3:4);j++){
     const tick=Math.max(0,t-j*.042),r=power*(1-Math.exp(-tick*1.95))
     const y=s.h+r*b*Math.sin(u)-1.96*tick*tick
     spark(camera,s.x+s.dx+r*a,y,s.z+s.dz+r*b*Math.cos(u)+tick*.47,(j?.21:.35)*(.45+.55*life),
       i%9?s.color:white,life*(j?1.32-j*.31:2.9+.7*Math.sin(i+age*18)))
    }
   }
   if(t<.38)spark(camera,s.x+s.dx,s.h,s.z+s.dz,8,s.color,(1-t/.38)*1.5)
  }
  sparks.visible=true
  for(const attr of [sparks.instanceMatrix,sparks.instanceColor!]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,sparks.count*attr.itemSize);attr.needsUpdate=true
  }
 }
 function capture(){return active()?{elapsed,next,cursor,turn,cooldown,shots,shells:shells.map(s=>({...s,color:s.color.getHex()}))}:null}
 function restore(v:NonNullable<ReturnType<typeof capture>>){
  if(!v||![v.elapsed,v.next,v.cursor,v.turn,v.cooldown,v.shots].every(Number.isFinite)||v.shells?.length!==shells.length)return
  begin();({elapsed,next,cursor,turn,cooldown,shots}=v)
  v.shells.forEach((s,i)=>Object.assign(shells[i],s,{color:new T.Color(s.color)}))
 }
 return {capture,restore,begin,stop,update,fire,get active(){return active()},get near(){return host.position.distanceTo(feet)<2.35},
  get done(){return elapsed>=duration||host.position.distanceTo(feet)>34},
  get status(){return elapsed<5?'Północ za '+Math.ceil(5-elapsed)+'…':elapsed<9?'Szczęśliwego 1997!':elapsed>=27?'Wielki finał!':'Twoje rakiety · '+shots},
  get action(){return elapsed<5?'Odliczanie':elapsed>=duration-3?'Finał':elapsed<cooldown?'Chwila…':'Odpal'},
  get state(){return {elapsed,shots,turn,sparks:sparks.visible?sparks.count:0}}}
}
