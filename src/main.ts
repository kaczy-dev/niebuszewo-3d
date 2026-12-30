import './style.css'
import {places} from './places'
import {weather,events,seasons} from './seasons'
import {street,type Goal} from './street'
import {vehicles} from './vehicles'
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
 places(scene,solid)
 const district=street(scene,solid),fleet=vehicles(scene),climate=weather(scene,solid)
 const profile=climate.profile
 world.createCollider(R.ColliderDesc.trimesh(new Float32Array(profile.attributes.position!.array),new Uint32Array(profile.index!.array)))
 let entry:Goal|undefined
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
 const city=life(feet,()=>{menu(true);el('#menu').hidden=true},run,notify,district,fleet.goals)
 const map=mapView(el('#hud'),routes)
 const stick=controls(el('#hud'),(dx,dy)=>{if(playing&&!fleet.moving&&!climate.sledding){yaw-=dx*.006;pitch=T.MathUtils.clamp(pitch-dy*.006,-1.47,1.43)}})
 const bike=scene.getObjectByName('rower')
 let parkedYaw=0
 warp(0,0,6)
 const atDoor=()=>Math.hypot(feet.x,feet.z)<2.65&&feet.y<1
 const atPitch=()=>Math.abs(feet.x)<15&&feet.z>9&&feet.z<51
 const entrance=()=>feet.y<.8&&district.doors.find(([,x,z])=>Math.hypot(feet.x-x,feet.z-z)<1.86)
 const atSled=()=>climate.season===2&&Math.hypot(feet.x-56,feet.z+10)<2.5
 function exitDoor(){
  if(!entry)return
  const [,x,z]=entry
  warp(x,0,z,district.doors.indexOf(entry)>=47?-Math.PI/2:Math.PI)
  entry=undefined;sound('door',true)
 }
 function dismount(){
  if(!fleet.moving)return
  capsule.setShape(new R.Capsule(.57,.29))
  fleet.mount(-1)
 }
 function seasonUI(){
  const n=climate.season
  msg('#season','Pora roku · '+seasons[n]+' ↻')
  msg('#date',seasons[n]!.toUpperCase()+' 1996')
  msg('#weather',climate.season===2?(climate.rain?'Śnieżyca':'Śnieg'):climate.rain?'Deszcz':'Pogodnie')
  msg('#event',climate.active?'Zakończ wydarzenie':'▶ '+events[n])
  for(const id of ['#event','#season','#weather'])(el(id) as HTMLButtonElement).disabled=sport.playing
 }
 function startEvent(){
  if(sport.playing)return
  if(climate.active){climate.set(climate.season);run();return}
  city.release();dismount();entry=undefined;climate.start();run()
  if(climate.sledding){warp(56,4.52,-9,Math.PI);third=true;pitch=-.19;notify('A/D lub drążek · Traf w 3 z 5 bramek')}
  else{const [,x,z]=climate.goal;warp(x,0,z+4);notify('Zbieraj znaczniki po kolei')}
 }
 el('#weather').onclick=()=>{climate.toggleRain();seasonUI();draw(0)}
 el('#season').onclick=()=>{climate.set((climate.season+1)%4);seasonUI();draw(0)}
 el('#event').onclick=startEvent
 function interact(){
  if(climate.sledding)return
  if(climate.active){notify('Dokończ wydarzenie lub zakończ je w menu.');return}
  if(fleet.moving){
   if(fleet.kmh>3){notify('Najpierw zahamuj.');return}
   const side=fleet.index===0?1.37:.72
   for(const a of [1,-1]){
    const x=Math.cos(yaw)*a,z=-Math.sin(yaw)*a
    if(world.castRay(new R.Ray({x:feet.x,y:feet.y+.5,z:feet.z},{x,y:0,z}),side+.35,true,undefined,undefined,capsule))continue
    dismount();warp(feet.x+x*side,feet.y,feet.z+z,yaw);return
   }
   notify('Brak miejsca na wyjście.');return
  }
  if(!sport.playing&&!city.riding&&!city.sitting){
   if(entry&&atDoor()){exitDoor();return}
   const doorGoal=entrance()
   if(doorGoal){
    entry=doorGoal;open=false;door.rotation.y=0;sound('door',true);warp(0,0,-1.7)
    notify(doorGoal[0]+' · E przy drzwiach, aby wyjść');return
   }
   if(atSled()){startEvent();return}
   const i=fleet.near(feet)
   if(i>=0){
    const [,x,z]=fleet.goals[i]!
    fleet.mount(i);third=true;pitch=-.21;warp(x,feet.y,z,fleet.drive(0,0,0,move))
    if(i===0)capsule.setShape(new R.Cylinder(.85,1.52))
    notify(touch?'Drążek · gaz, hamulec i skręt':'W/S gaz i hamulec · A/D skręt · E wysiądź');return
   }
  }
  if(!sport.playing&&city.interact()){
   if(city.sitting||city.riding){third=true;pitch=-.19}
   if(city.sitting)yaw=feet.x>0?Math.PI/2:-Math.PI/2
   return
  }
  if(atDoor()){
   if(inReach()){notify('Cofnij się o krok, żeby poruszyć drzwi.');return}
   open=!open;sound('door',true)
  }else if(sport.playing)sport.tackle()
  else if(atPitch()&&!climate.active){sport.start();warp(0,0,28.5,Math.PI);pitch=-.31}
 }
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(low?.72:Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight)
 }
 msg('#quality',low?'Grafika · płynność':'Grafika · wysoka')
 resize();addEventListener('resize',()=>{resize();if(!playing)draw(0)})
 function menu(on:boolean){
  if(on)seasonUI()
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
   case 'KeyQ':if(!sport.playing&&!climate.active)city.journal();else notify('Zakończ rozgrywkę, aby wybrać zadanie.');break
   case 'KeyE':interact();break
   case 'KeyF':torch=!torch;break
   case 'KeyM':city.toggle();notify(mute()?'Dźwięk wyłączony':'Dźwięk włączony');break
   case 'KeyV':if(fleet.moving||climate.sledding)break;third=!third;notify(third?'Widok zza pleców':'Widok z oczu');break
   case 'KeyR':if(!sport.playing&&atPitch()){
     sport.reset();sport.ball.setTranslation({x:feet.x+forward.x*1.35,y:.34,z:feet.z+forward.z*1.35},true)
   }break
   case 'KeyP':stats=!stats;break
   case 'KeyH':hints=!hints;el('#guide').hidden=!hints;break
   case 'Space':if(!fleet.moving&&ground&&!city.sitting&&!city.riding)vy=4.5;break
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('mousemove',e=>{
  if(touch||fleet.moving||climate.sledding||!playing||(!document.pointerLockElement&&!e.buttons))return
  yaw-=e.movementX*.0022;pitch=T.MathUtils.clamp(pitch-e.movementY*.0022,-1.47,1.43)
 })
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('mousedown',e=>{
  if(!playing||touch&&e.isTrusted)return
  if(fleet.moving||climate.active||!atPitch()||city.riding||city.sitting)return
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
  const turn=k('KeyD')-k('KeyA')+stick.x
  const sled=climate.sledding
  if(sled)last.copy(feet)
  const result=climate.step(feet,turn)
  if(result){if(result.won)city.reward();notify(result.message+(result.won?' · +5 zł':''))}
  if(sled){
   body.setNextKinematicTranslation({x:feet.x,y:feet.y+.86,z:feet.z})
   world.step();return
  }
  crouch=!fleet.moving&&keys.has('ControlLeft')&&!city.riding&&!city.sitting
  const speed=city.sitting?0:city.riding?10:crouch?1.8:keys.has('ShiftLeft')||Math.hypot(stick.x,stick.z)>.92?7.2+city.boost:4
  move.set(k('KeyD')-k('KeyA')+stick.x,0,k('KeyS')-k('KeyW')+stick.z).clampLength(0,1).multiplyScalar(speed*dt).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
  if(fleet.moving)yaw=fleet.drive(k('KeyW')-k('KeyS')-stick.z,turn,dt,move)
  if(city.riding||fleet.moving){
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
  if(!fleet.moving&&!city.riding&&walking&&ground&&(step-=Math.hypot(m.x,m.z))<0){sound('step',feet.z<0&&feet.z>-13&&Math.abs(feet.x)<4);step=speed>5?2.15:1.57}
  const match=sport.playing
  sport.step(feet,forward,walking&&!city.riding&&!fleet.moving);world.step()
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
  fleet.sync(avatar.position)
  if(fleet.index===1)avatar.position.y+=.16
  avatar.userData.pose=city.sitting||climate.sledding?'seat':city.riding?'ride':''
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
  map(feet,yaw,climate.active?climate.goal:city.goal,!sport.playing&&hints)
  avatar.scale.y=crouch?.74:1
  avatar.visible=started&&fleet.index!==0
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
   const side=fleet.moving||climate.sledding?0:Math.min(.35,camera.aspect*.21)
   back.x+=Math.cos(yaw)*side;back.z-=Math.sin(yaw)*side;back.normalize()
   const reach=fleet.index===0?6.6:4
   const hit=world.castRay(new R.Ray(eye,back),reach+.15,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule)
   const available=hit?Math.max(.05,hit.timeOfImpact-.22):reach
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
  const shop=feet.x>22&&feet.x<32&&feet.z>42&&feet.z<50
  climate.update(feet,clock,delta,inside()||inClub||shop)
  const address=entry?.[0]??'Łucznicza 43'
  msg('#place',stats?backend+' · '+fps+' FPS · '+(1000/Math.max(1,fps)).toFixed(1)+' ms':fleet.moving?fleet.goals[fleet.index]![0]+' · '+fleet.kmh+' km/h':shop?'SPOŻYWCZY':inClub?'PUB POD SUMEM':atPitch()?'BOISKO':Math.abs(feet.x)<4&&feet.z<0&&feet.z>-13?(entry?address.toUpperCase():'KLATKA 43')+'  /  '+(level?'PIĘTRO '+level:'PARTER'):feet.x<-110?'TARCZOWA':feet.x>50&&feet.z>69?'SP 35':seasons[climate.season]!.toUpperCase()+' · ŁUCZNICZA')
  const doorGoal=entrance(),vehicle=fleet.near(feet)
  const act=climate.active?'':sport.playing?'Odbiór':fleet.moving?'Wysiądź':climate.sledding?'Slalom':city.riding||city.sitting?city.action():entry&&atDoor()?'Wyjdź':doorGoal?doorGoal[0]:atSled()?'Sanki':vehicle>=0?fleet.goals[vehicle]![0]:city.action()||(atDoor()&&!inReach()?(open?'Zamknij':'Otwórz'):atPitch()?'Mecz 3×3':'')
  if(touch){
   for(const id of ['#keySpace','#keyControlLeft','#keyKeyV'])el(id).hidden=fleet.moving||climate.sledding
   el('#keyKeyE').hidden=climate.sledding
   msg('#keyKeyE',act.replace('Rozmawiaj · ','').replace('Wsiądź na rower','Rower')||'Akcja')
   for(const id of ['#keyL','#keyR','#keyKeyR'])el(id).hidden=fleet.moving||climate.active||!atPitch()||city.riding||(sport.playing&&id==='#keyKeyR')
  }
  const prompt=act&&!sport.playing?(touch?'':('E   '+act)):atDoor()&&!inReach()?'E   '+(open?'Zamknij drzwi':'Otwórz drzwi')
    :atPitch()&&!sport.playing?'E   Zagraj 3 na 3'
    :clock<9&&!inside()&&!atPitch()?'Klatka 43 przed tobą   ·   Boisko za plecami':''
  msg('#action',climate.active?climate.progress:hints&&!city.riding&&!city.sitting?prompt:'')
  msg('#guide',fleet.moving?'W/S  Gaz i hamulec · A/D  Skręt · E  Wyjście':climate.active?'Esc  Menu wydarzenia':atPitch()?'LPM  Strzał   ·   PPM  Podanie   ·   '+(sport.playing?'E  Odbiór':'R  Przywołaj piłkę')+'   ·   V  Kamera':'Q  Cele   ·   E  Akcja   ·   V  Kamera   ·   Esc  Menu')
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
 world.step();seasonUI();draw(0)
 msg('#status',backend+'    /    '+ 'Łucznicza 43 · Szczecin')
 msg('#go','Wejdź na osiedle');el('#go').removeAttribute('disabled');el('#go').onclick=run
 if(params.has('qa'))Object.assign(window,{qa:{warp,run:()=>menu(false),clear:()=>frames.length=0,state:()=>({season:climate.season,event:climate.active,address:entry?.[0],vehicle:fleet.index,x:feet.x,y:feet.y,z:feet.z,third,leaving,riding:city.riding,sitting:city.sitting,hidden:city.hidden,open,playing:sport.playing,score:sport.score,ball:sport.ball.translation(),backend,frames})}})
 requestAnimationFrame(frame)
}
init().catch(e=>{console.error(e);msg('#status','Problem z grafiką · '+e.message)})
