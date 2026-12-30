import './style.css'
import './life.css'
import {Routes} from './routes'
import {life} from './life'
import {pub} from './pub'
import {controls,mapView,touch} from './mobile'
import * as T from 'three'
import {WebGPURenderer} from 'three/webgpu'
import R from '@dimforge/rapier3d-compat'
import {block} from './block'
import {estate} from './estate'
import {football} from './football'
import {person,animatePeople} from './people'
import {environment} from './world'
import {sound,mute,unlock,ambience,pauseAudio} from './sound'
import {pitchRadar} from './radar'
const el=(s:string)=>document.querySelector<HTMLElement>(s)!
const msg=(s:string,t:string)=>{const a=el(s);if(a.textContent!==t)a.textContent=t}
const params=new URLSearchParams(location.search)
async function init(){
 await R.init()
 const renderer=new WebGPURenderer({antialias:true,forceWebGL:params.has('gl')})
 await renderer.init()
 const backend='isWebGPUBackend' in renderer.backend?'WebGPU':'WebGL 2'
 const canvas=renderer.domElement as HTMLCanvasElement
 document.body.prepend(canvas)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1,.045,360)
 const world=new R.World({x:0,y:-9.81,z:0})
 const routes=new Routes()
 function solid(x:number,y:number,z:number,w:number,h:number,d:number){
  routes.obstacle(x,y,z,w,h,d)
  world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(.65))
 }
 solid(0,-.5,0,300,1,300)
 for(const i of [-150,150]){solid(i,5,0,.4,10,300);solid(0,5,i,300,10,.4)}
 estate(scene,solid)
 const {door,floorHeight}=block(scene,solid)
 const panel=world.createCollider(R.ColliderDesc.cuboid(.9,1.2,.045).setTranslation(0,1.2,.026))
 const env=await environment(scene)
 const updateClub=pub(scene,solid)
 let notice=0
 function notify(t:string){msg('#notice',t);notice=2.6}
 const team: T.Group[]=[]
 const sport=football(scene,world,solid,shirt=>{
  const player=person(shirt);player.userData.team=shirt;team.push(player);return player
 },notify,()=>sound('ball'))
 const radar=pitchRadar(team)
 const avatar=person(0x2864c0);scene.add(avatar)
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const capsule=world.createCollider(R.ColliderDesc.capsule(.57,.29),body)
 const controller=world.createCharacterController(.012)
 controller.enableAutostep(.24,.09,false)
 controller.enableSnapToGround(.25)
 controller.setApplyImpulsesToDynamicBodies(false)
 controller.setSlideEnabled(true)
 const feet=new T.Vector3(),last=new T.Vector3(),forward=new T.Vector3(),move=new T.Vector3(),eye=new T.Vector3()
 let yaw=0,pitch=0,vy=0,ground=false,open=false,third=false,torch=false,playing=false,started=false
 let elapsed=0,charge=-1,step=0,clock=0,chirp=4,low=touch,crouch=false,stats=false
 const keys=new Set<string>()
 let leaving=false,hints=true,eyeHeight=1.63,travel=0,armLength=4
 const back=new T.Vector3()
 const inside=()=>Math.abs(feet.x)<3.5 && feet.z<0 && feet.z>-13
 const inReach=()=>Math.abs(feet.x)<1.17&&feet.z>-.36&&feet.z<1.15
 function warp(x:number,y:number,z:number,a=0){
  feet.set(x,y+.018,z);last.copy(feet);yaw=a;pitch=-.11;vy=0;eyeHeight=feet.y+1.63
  body.setTranslation({x,y:feet.y+.86,z},true)
  world.propagateModifiedBodyPositionsToColliders()
 }
 const city=life(feet,()=>{menu(true);el('#menu').hidden=true},run,notify)
 const map=mapView(el('#hud'),routes)
 const stick=controls(el('#hud'),(dx,dy)=>{if(playing){yaw-=dx*.006;pitch=T.MathUtils.clamp(pitch-dy*.006,-1.47,1.43)}})
 const bike=scene.getObjectByName('rower')
 let parkedYaw=0
 warp(0,0,6)
 const atDoor=()=>Math.hypot(feet.x,feet.z)<2.65&&feet.y<1
 const atPitch=()=>Math.abs(feet.x)<15&&feet.z>9&&feet.z<51
 function interact(){
  if(!sport.playing&&city.interact()){
   if(city.sitting||city.riding){third=true;pitch=-.19}
   if(city.sitting)yaw=feet.x>0?Math.PI/2:-Math.PI/2
   return
  }
  if(atDoor()){
   if(inReach()){notify('Cofnij się o krok, żeby poruszyć drzwi.');return}
   open=!open;sound('door',true)
  }else if(sport.playing)sport.tackle()
  else if(atPitch()){sport.start();warp(0,0,28.5,Math.PI);pitch=-.31}
 }
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(low?.72:Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight)
 }
 msg('#quality',low?'Grafika · płynność':'Grafika · wysoka')
 resize();addEventListener('resize',()=>{resize();if(!playing)draw(0)})
 function menu(on:boolean){
  playing=!on;keys.clear();charge=-1;city.play(!on);stick.x=stick.z=0
  pauseAudio(on)
  msg('#subtitle',leaving?'Opuszczasz boisko. Zakończyć mecz?':sport.playing?'Mecz do trzech goli · '+sport.score:'Łucznicza 43')
  el('#menu').hidden=!on;el('#hud').hidden=on
  el('#quit').hidden=!sport.playing
  if(on){msg('#go','Wróć do gry');if(document.pointerLockElement)document.exitPointerLock()}
  else started=true
 }
 function run(){
  if(leaving){warp(T.MathUtils.clamp(feet.x,-10,10),0,T.MathUtils.clamp(feet.z,15,45),yaw);leaving=false}
  unlock();menu(false)
  if(touch)return
  const promise=canvas.requestPointerLock?.()
  promise?.catch(()=>notify('Przeciągaj myszą, aby się rozglądać.'))
 }
 el('#quality').onclick=()=>{low=!low;resize();msg('#quality',low?'Grafika · płynność':'Grafika · wysoka');draw(0)}
 el('#help').onclick=()=>{el('section').hidden=true;el('aside').hidden=false}
 el('#back').onclick=()=>{el('section').hidden=false;el('aside').hidden=true}
 el('#quit').onclick=()=>{leaving=false;sport.stop();warp(0,0,14.4,Math.PI);run()}
 document.addEventListener('pointerlockchange',()=>{if(!touch&&!document.pointerLockElement&&playing)menu(true)})
 addEventListener('blur',()=>{if(playing)menu(true)})
 addEventListener('keydown',e=>{
  if(e.code==='Escape'&&playing)menu(true)
  if(!playing||e.repeat)return
  if(e.code==='Space')e.preventDefault()
  keys.add(e.code)
  switch(e.code){
   case 'KeyQ':if(!sport.playing)city.journal();else notify('Zakończ mecz, aby wybrać zadanie.');break
   case 'KeyE':interact();break
   case 'KeyF':torch=!torch;break
   case 'KeyM':city.toggle();notify(mute()?'Dźwięk wyłączony':'Dźwięk włączony');break
   case 'KeyV':third=!third;notify(third?'Widok zza pleców':'Widok z oczu');break
   case 'KeyR':if(!sport.playing&&atPitch()){
     sport.reset();sport.ball.setTranslation({x:feet.x+forward.x*1.35,y:.34,z:feet.z+forward.z*1.35},true)
   }break
   case 'KeyP':stats=!stats;break
   case 'KeyH':hints=!hints;el('#guide').hidden=!hints;break
   case 'Space':if(ground&&!city.sitting&&!city.riding)vy=4.5;break
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('mousemove',e=>{
  if(touch||!playing||(!document.pointerLockElement&&!e.buttons))return
  yaw-=e.movementX*.0022;pitch=T.MathUtils.clamp(pitch-e.movementY*.0022,-1.47,1.43)
 })
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('mousedown',e=>{
  if(!playing||touch&&e.isTrusted)return
  if(!atPitch()||city.riding||city.sitting)return
  if(e.button===0)charge=0
  if(e.button===2){sport.kick(.48,true);avatar.userData.kick=.3}
 })
 addEventListener('mouseup',e=>{
  if(playing&&charge>=0&&e.button===0){
   sport.kick(charge,false);avatar.userData.kick=.3;charge=-1
  }
 })
 const dt=1/60
 function tick(){
  clock+=dt;notice-=dt;chirp-=dt
  if(chirp<0){if(feet.z>0)sound('bird',false,Math.sin(clock));chirp=4+Math.random()*9}
  if(charge>=0)charge=Math.min(1,charge+dt*1.25)
  const angle=door.rotation.y=T.MathUtils.damp(door.rotation.y,open?-Math.PI/2:0,12,dt)
  panel.setTranslation({x:-.9+.9*Math.cos(angle),y:1.2,z:.026-.9*Math.sin(angle)})
  panel.setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)})
  forward.set(-Math.sin(yaw),0,-Math.cos(yaw))
  const k=(s:string)=>Number(keys.has(s))
  crouch=keys.has('ControlLeft')&&!city.riding&&!city.sitting
  const speed=city.sitting?0:city.riding?10:crouch?1.8:keys.has('ShiftLeft')||Math.hypot(stick.x,stick.z)>.92?7.2+city.boost:4
  move.set(k('KeyD')-k('KeyA')+stick.x,0,k('KeyS')-k('KeyW')+stick.z).clampLength(0,1).multiplyScalar(speed*dt).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
  if(city.riding){
   if(Math.abs(feet.x)<1.6&&feet.z>0&&feet.z<1.6&&move.z<0)move.z=0
   if(Math.abs(feet.x+27)<1.6&&feet.z>10.9&&feet.z<12&&move.z>0)move.z=0
  }
  const walking=move.lengthSq()>0
  move.y=(vy=Math.max(-20,vy-14*dt))*dt
  controller.computeColliderMovement(capsule,move,R.QueryFilterFlags.EXCLUDE_DYNAMIC)
  const m=controller.computedMovement()
  ground=controller.computedGrounded()
  if(ground&&vy<0)vy=0
  last.copy(feet);feet.add(m)
  body.setNextKinematicTranslation({x:feet.x,y:feet.y+.86,z:feet.z})
  avatar.userData.speed=Math.hypot(m.x,m.z)/dt
  if(ground)travel+=Math.hypot(m.x,m.z)
  if(!city.riding&&walking&&ground&&(step-=Math.hypot(m.x,m.z))<0){sound('step',feet.z<0&&feet.z>-13&&Math.abs(feet.x)<4);step=speed>5?2.15:1.57}
  const match=sport.playing
  sport.step(feet,forward,walking&&!city.riding);world.step()
  if(match&&!sport.playing)warp(0,0,14.5,Math.PI)
  if(sport.playing&&!atPitch()){leaving=true;menu(true)}
  if(feet.y< -4)warp(0,0,6)
 }
 const frames:number[]=[]
 let fps=0,prev=performance.now(),sec=0,count=0
 function draw(delta:number){
  const level=Math.max(0,Math.round(feet.y/floorHeight))
  avatar.position.lerpVectors(last,feet,Math.min(1,elapsed/dt))
  avatar.rotation.y=yaw+Math.PI
  avatar.userData.pose=city.sitting?'seat':city.riding?'ride':''
  if(city.sitting){
   avatar.position.set(Math.sign(feet.x)*20,.015,city.bench??feet.z)
   avatar.rotation.y=feet.x>0?-Math.PI/2:Math.PI/2
  }
  if(bike){
   if(city.riding){parkedYaw=move.x*move.x+move.z*move.z>.000001?Math.atan2(-move.z,move.x):yaw+Math.PI/2;avatar.rotation.y=parkedYaw+Math.PI/2}
   bike.rotation.y=parkedYaw
   if(city.riding)bike.position.copy(avatar.position)
   else bike.position.set(city.bike[1],.03,city.bike[2])
  }
  updateClub(feet,clock,city.hidden,yaw)
  city.update()
  map(feet,yaw,city.goal,!sport.playing&&hints)
  avatar.scale.y=crouch?.74:1
  avatar.visible=started
  sport.sync()
  const ball=sport.ball.translation()
  ambience(delta,feet.x,feet.y,feet.z,yaw,inside(),ball.x,ball.z)
  radar(sport.playing&&hints,feet,yaw,ball)
  eye.copy(avatar.position)
  const stride=ground?Math.min(1,avatar.userData.speed/4):0
  const head=eye.y+(city.sitting?1.2:city.riding?1.65:crouch?1.19:1.63)+.018*stride*Math.sin(travel*4)
  eyeHeight=T.MathUtils.damp(eyeHeight,head,ground?19:42,delta)
  eye.y=eyeHeight
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.position.copy(eye)
  if(third){
   camera.getWorldDirection(back).negate()
   back.y+=atPitch()?.52:.26
   const side=Math.min(.35,camera.aspect*.21)
   back.x+=Math.cos(yaw)*side;back.z-=Math.sin(yaw)*side;back.normalize()
   const hit=world.castRay(new R.Ray(eye,back),4.15,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule)
   const available=hit?Math.max(.05,hit.timeOfImpact-.22):4
   armLength=Math.min(available,T.MathUtils.damp(armLength,available,9,delta))
   if(armLength>.65){
    camera.position.addScaledVector(back,armLength)
    camera.rotation.x-=Math.min(1,armLength/4)*(atPitch()?.22:.12)
   }
  }else camera.position.addScaledVector(forward,.14)
  animatePeople(delta,avatar,!third||armLength<=.65)
  if(!started){camera.position.set(6,1.65,11);camera.lookAt(-3,4,0)}
  env(delta,camera,feet,torch,level)
  if(notice<=0)msg('#notice','')
  el('#score').hidden=!sport.playing
  msg('#score','MY   '+sport.score+'   ONI')
  const inClub=feet.z>12&&feet.z<22&&feet.x< -21&&feet.x> -33
  msg('#place',stats?backend+' · '+fps+' FPS · '+(1000/Math.max(1,fps)).toFixed(1)+' ms':inClub?'PUB POD SUMEM':atPitch()?'BOISKO':Math.abs(feet.x)<4&&feet.z<0&&feet.z>-13?'KLATKA 43  /  '+(level?'PIĘTRO '+level:'PARTER'):'ŁUCZNICZA 43')
  const act=sport.playing?'Odbiór':city.action()||(atDoor()&&!inReach()?(open?'Zamknij':'Otwórz'):atPitch()?'Mecz 3×3':'')
  if(touch){
   msg('#keyKeyE',act.replace('Rozmawiaj · ','').replace('Wsiądź na rower','Rower')||'Akcja')
   for(const id of ['#keyL','#keyR','#keyKeyR'])el(id).hidden=!atPitch()||city.riding||(sport.playing&&id==='#keyKeyR')
  }
  const prompt=act&&!sport.playing?(touch?'':('E   '+act)):atDoor()&&!inReach()?'E   '+(open?'Zamknij drzwi':'Otwórz drzwi')
    :atPitch()&&!sport.playing?'E   Zagraj 3 na 3'
    :clock<9&&!inside()&&!atPitch()?'Klatka 43 przed tobą   ·   Boisko za plecami':''
  msg('#action',hints&&!city.riding&&!city.sitting?prompt:'')
  msg('#guide',atPitch()?'LPM  Strzał   ·   PPM  Podanie   ·   '+(sport.playing?'E  Odbiór':'R  Przywołaj piłkę')+'   ·   V  Kamera':'Q  Cele   ·   E  Akcja   ·   V  Kamera   ·   Esc  Menu')
  el('#charge i').style.width=Math.max(0,charge*100)+'%'
  renderer.render(scene,camera)
 }
 function frame(now:number){
  requestAnimationFrame(frame)
  const diff=now-prev;prev=now
  if(!playing)return
  if(params.has('qa')){frames.push(diff);if(frames.length>12000)frames.shift()}
  sec+=diff;count++;if(sec>=1000){fps=Math.round(count*1000/sec);count=sec=0}
  const delta=Math.min(.12,diff*.001)
  elapsed+=delta
  while(elapsed>=dt&&playing){tick();elapsed-=dt}
  draw(delta)
 }
 world.step();draw(0)
 msg('#status',backend+'    /    '+ 'Łucznicza 43 · Szczecin')
 msg('#go','Wejdź na osiedle');el('#go').removeAttribute('disabled');el('#go').onclick=run
 if(params.has('qa'))Object.assign(window,{qa:{warp,run:()=>menu(false),clear:()=>frames.length=0,state:()=>({x:feet.x,y:feet.y,z:feet.z,third,leaving,riding:city.riding,sitting:city.sitting,hidden:city.hidden,open,playing:sport.playing,score:sport.score,ball:sport.ball.translation(),backend,frames})}})
 requestAnimationFrame(frame)
}
init().catch(e=>{console.error(e);msg('#status','Problem z grafiką · '+e.message)})
