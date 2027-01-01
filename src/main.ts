import {goalSeat} from './goalSeat'
import {shotBuffer} from './ballControl'
import {shotGuide} from './shotGuide'
import {away,inCellar} from './continuity'
import {disco29} from './disco29'
import {basement} from './basement'
import {nightDefense} from './night'
import {initSave,gameStorage,saveGame} from './save'
import {targetLabel} from './targetLabel'
import {entrance43} from './entrance43'
import {preparePitch} from './preparePitch'
import * as pitchFrame from './pitchFrame'
import {hillSurface,treadSurface,stairSpeed,stairContact} from './support'
import {onRoof as aboveBlock,roofHeight,deckHeight} from './roofSpace'
import {roofParty} from './roofParty'
import {pierzyna} from './pierzyna'
import {rotation,toWorld,toLocal} from './pitchFrame'
import {metropolis,toOSM} from './metropolis'
import {atlas} from './atlas'
import {nearest} from './cityGround'
import {venue} from './arcade'
import {frameBudget} from './frameBudget'
import {streetName} from './west'
import './style.css'
import {flat37} from './flat37'
import {lift,liftFloor} from './lift'
import {courtyard} from './courtyard'
import {wardrobe} from './wardrobe'
import {motion,followsSlope,gaitAdvance,stepDirection} from './motion'
import {room,botSlots,red,signals} from './room'
import {cameraRig} from './camera'
import {places} from './places'
import {weather,events,seasons} from './seasons'
import {street,type Goal} from './street'
import {vehicles} from './vehicles'
import './life.css'
import {tapWalk} from './tapWalk'
import {Routes} from './routes'
import {life} from './life'
import {pub} from './pub'
import {peerMarkers} from './peerMarkers'
import {controls,mapView,touch,tapSlop} from './mobile'
import {AtlasFrame} from './atlasFrame'
import * as T from 'three'
import {WebGPURenderer} from 'three/webgpu'
import R from '@dimforge/rapier3d-compat'
import {block} from './block'
import {estate} from './estate'
import {football} from './football'
import {person,crowdRenderer,soleProbe} from './people'
import {newYear,partyGoal} from './newYear'
import {groundShade} from './ground'
import {environment} from './world'
import {backgroundAudio,setBackgroundAudio,setVoiceAudio,sound,mute,unlock,ambience,pauseAudio} from './sound'
import {pitchRadar} from './radar'
const hudNodes=new Map<string,HTMLElement>()
function el(s:string){
 const cached=hudNodes.get(s)
 if(cached?.isConnected)return cached
 const node=document.querySelector<HTMLElement>(s)!
 if(node)hudNodes.set(s,node)
 return node
}
const msg=(s:string,t:string)=>{const a=el(s);if(a.textContent!==t)a.textContent=t}
const params=new URLSearchParams(location.search)
async function init(){
 performance.mark('boot-init')
 const pitchReady=preparePitch(touch)
 const renderer=new WebGPURenderer({antialias:!touch,forceWebGL:params.has('gl')})
 const engines=Promise.all([R.init(),renderer.init(),initSave()])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1,.085,360)
 // Build the sky and start the bicycle request while WASM and GPU initialise.
 const environmentReady=environment(scene,touch)
 await engines
 performance.mark('boot-engines')
 const backend='isWebGPUBackend' in renderer.backend?'WebGPU':'WebGL 2'
 const canvas=renderer.domElement as HTMLCanvasElement
 document.body.prepend(canvas)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09
 const world=new R.World({x:0,y:-9.81,z:0})
 const routes=new Routes()
 routes.pitch()
 const shade=groundShade()
 function solid(x:number,y:number,z:number,w:number,h:number,d:number,tilt=0){
  shade.footprint(x,y,z,w,h,d)
  routes.obstacle(x,y,z,w,h,d)
  const shape=R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(.65)
  if(tilt)shape.setRotation({x:Math.sin(tilt/2),y:0,z:0,w:Math.cos(tilt/2)})
  world.createCollider(shape)
 }
 solid(0,-.5,0,50000,1,50000)

 // Fetch OSM in parallel with synchronous estate geometry and materials.
 const district=street(scene,solid)
 const town=metropolis(scene,world,district.doors)
 let sector:[number,number]=[0,0]
 try{
  const p=JSON.parse(gameStorage.getItem('resume96')||'null')?.pos
  if(Array.isArray(p)&&p.length===4&&p.every(Number.isFinite)&&Math.hypot(p[0],p[2])>130&&Math.max(Math.abs(p[0]),Math.abs(p[2]))<=2000)sector=toOSM(p[0],p[2])
 }catch{/* Leave the initial sector at the estate. */}
 const firstSector=town.load(...sector)
 const {lawn,wind,updateDetail,paths,yardReady}=estate(scene,solid,shade.canopy)
 const {door,floorHeight,upperFloors,updateFacade}=block(scene,solid)
 const panel=world.createCollider(R.ColliderDesc.cuboid(.9,1.2,.045).setTranslation(0,1.2,.026))
 const updateRoof=roofParty(scene)
 const updateWindow=pierzyna(scene)

 const updateClub=pub(scene,solid)
 const updateShop=places(scene,solid)
 const fleet=vehicles(scene,Math.atan2(26.1,.8)),climate=weather(scene,solid,lawn)
 performance.mark('boot-estate')
 const [env,,pitchImage]=await Promise.all([environmentReady,firstSector,pitchReady,yardReady])
 performance.mark(pitchImage?'pitch-worker':'pitch-fallback')
 performance.mark('boot-sector')
 const streetHeight=(x:number,z:number)=>Math.max(paths.at(x,z),town.streetHeight(x,z))
 const renderCrowd=crowdRenderer(scene,streetHeight)
 function supportModel(p:T.Vector3,grounded:boolean){
  if(p.y< -4)return
  if(p.y<.06)p.y=Math.max(p.y,streetHeight(p.x,p.z)+.002)
  if(aboveBlock(p))p.y=Math.max(p.y,deckHeight(p.x,p.z))
  else if(grounded)p.y=treadSurface(p.x,p.y,p.z)
 }
 const profile=climate.profile
 world.createCollider(R.ColliderDesc.trimesh(new Float32Array(profile.attributes.position!.array),new Uint32Array(profile.index!.array)))
 let entry:Goal|undefined
 let notice=0
 function notify(t:string){msg('#notice',t);notice=2.6}
 const team: T.Group[]=[]
 const pendingKick=shotBuffer(),guideShot=shotGuide()
 const sport=football(scene,world,solid,shirt=>{
  const player=person(shirt);player.userData.team=shirt;team.push(player);return player
 },notify,()=>sound('ball'),lawn.map,pitchFrame,pitchImage)
 const radar=pitchRadar(team)
 const blueHero=person(0x2864c0),redHero=person(0xc03126)
 let avatar=blueHero;redHero.visible=false;scene.add(blueHero,redHero)
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
 const capsule=world.createCollider(R.ColliderDesc.capsule(.57,.29),body)
 const controller=world.createCharacterController(.012)
 controller.enableAutostep(.24,.09,false)
 controller.enableSnapToGround(.25)
 controller.setApplyImpulsesToDynamicBodies(false)
 controller.setSlideEnabled(true)
 const feet=new T.Vector3(),last=new T.Vector3(),forward=new T.Vector3(),move=new T.Vector3(),eye=new T.Vector3()
 let yaw=0,pitch=0,vy=0,ground=false,open=false,torch=false,playing=false,started=false
 let crouchUntil=0,elapsed=0,charge=-1,clock=0,chirp=4,low=touch,crouch=false,stats=false
 const keys=new Set<string>()
 let leaving=false,hints=true,eyeHeight=1.63,gait=0,lastGait=0,twist=0,lastYaw=0
 const motor=motion()
 const skull=new R.Ball(.275),identity=new T.Quaternion(),up=new T.Vector3(0,1,0)
 let center=.86
 function posture(low:boolean){
  if(low===crouch)return
  if(!low&&world.castShape({x:feet.x,y:feet.y+.99,z:feet.z},identity,up,skull,0,.45,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule))return
  center=low?.64:.86;crouch=low
  capsule.setHalfHeight(center-.29)
  body.setTranslation({x:feet.x,y:feet.y+center,z:feet.z},true)
  world.propagateModifiedBodyPositionsToColliders()
 }
 const night=nightDefense(scene,el('#hud'))
 const markChosen=targetLabel(el('#hud'))
 const walkingTarget=tapWalk(scene,camera,world,capsule,feet,notify)
 const rig=cameraRig(camera,world,capsule)
 const updateFlat=flat37(scene,solid)
 const tv=scene.getObjectByName('telewizor37')!
 solid(-3.47,21.6,-4.9,.12,2.88,9.3)
 const disco=disco29(scene)
 const inDisco=()=>feet.x< -3.4&&feet.x> -16&&feet.z> -9.7&&feet.z<0&&Math.abs(feet.y-20.16)<1.55
 let lastStrike=0,lastClap=0
 const cellarExit:Goal=['Schody na parter',0,-16.55]
 const discoExit:Goal=['Wyjście na klatkę',-3.55,-1.85]
 const cellar=basement(scene,world)
 const below=()=>inCellar(feet.x,feet.y,feet.z)
 const insideFlat=()=>feet.x< -3.4&&feet.x> -15.8&&feet.z> -9.6&&feet.z<0&&feet.y>9*floorHeight-.5&&feet.y<10*floorHeight
 const onRoof=()=>aboveBlock(feet)
 const inside=()=>inDisco()||below()||insideFlat()||!onRoof()&&Math.abs(feet.x)<3.5 && feet.z<0 && feet.z>-13
 const gate43=entrance43()
 const fiszu=person(0x263953,30)
 fiszu.name='Fiszu · Bramka 43'
 fiszu.position.set(-1.64,.018,-1.23)
 fiszu.rotation.y=1.1
 scene.add(fiszu)
 let receiptUntil=0,fiszuLine=0
 const inReach=()=>Math.abs(feet.x)<1.17&&feet.z>-.36&&feet.z<1.15
 function warp(x:number,y:number,z:number,a=0){
  pendingKick.clear()
  gate43.reset()
  walkingTarget.stop()
  motor.reset(a);ground=false;twist=0
  if(crouch){crouch=false;center=.86;capsule.setHalfHeight(.57)}
  const terrain=hillSurface(x,z)
  if(terrain>0&&!climate.sledding)y=Math.max(y,terrain+.14)
  feet.set(x,y+.018,z);last.copy(feet);rig.snap();lastGait=gait;lastYaw=yaw=a;pitch=-.11;vy=0;eyeHeight=feet.y+1.63
  body.setTranslation({x,y:feet.y+.86,z},true)
  world.propagateModifiedBodyPositionsToColliders()
 }
 const city=life(feet,()=>{menu(true);el('#menu').hidden=true},run,notify,district,fleet.goals.slice(0,2),fleet.goals[2])
 const yard=courtyard(scene,feet,city.reward,city.galazka,city.trader)
 yard.halls.bindSociety(city.community)
 const party=newYear(scene,feet)
 city.setEvent(yard.neighbours96.eventGoal)
 yard.neighbours96.bindRecall(city.remember,city.rumours,()=>climate.period)
 city.addGoals([partyGoal,...yard.neighbours96.goals])
 let oldPeriod=0,oldView=0
 function beginParty(){
  oldPeriod=climate.period;oldView=rig.mode
  party.begin();el('#keyKeyX').hidden=false;climate.timeOfDay(2)
  rig.select(0);pitchWarp(19.65,22,Math.PI/2);pitch=.38
  seasonUI()
 }
 function endParty(){
  if(!party.active)return
  charge=-1;gesture=0;gestureUntil=0
  party.stop();el('#keyKeyX').hidden=true;climate.timeOfDay(oldPeriod);rig.select(oldView);rig.snap()
  pitch=-.11;seasonUI();notify('Do zobaczenia za rok!')
 }
 const map=mapView(el('#hud'),routes)
 const atlasFrame=new AtlasFrame()
 let travelling=false,streetLabel='',nextStreet=0
 const lookout=toOSM(8,20)
 const roofView=toOSM(1,29)
 const gps=atlas(el('#hud'),town.rows,async(x,z)=>{
  if(sport.playing||climate.active||party.active||lobby.active||travelling){notify('Zakończ aktywność przed podróżą');return}
  travelling=true
  try{
   if(!await town.load(x,z)){notify('Brak mapy w tym miejscu');return}
   const pierzynaView=Math.hypot(x-lookout[0],z-lookout[1])<.01
   const roof=Math.hypot(x-roofView[0],z-roofView[1])<.01
   const target=roof?[1,29]:pierzynaView?[8,20]:town.arrival(x,z)
   if(!target){await town.load(...toOSM(feet.x,feet.z));notify('Wybierz pobliską ulicę');return}
   city.release();dismount();entry=undefined
   const onField=pitchFrame.pitchArrival(target[0],target[1])
   const arrival=town.arrivalYaw(target[0],target[1])
   warp(target[0],0,target[1],roof||pierzynaView?0:onField?rotation+Math.PI:arrival)
   pitch=roof?.94:pierzynaView?.79:onField?-.4:-.11;nextStreet=0;notice=0;msg('#notice','')
   world.step()
  }catch{notify('Nie udało się pobrać mapy')}
  finally{travelling=false;menu(false)}
 },()=>{menu(true);el('#menu').hidden=true},()=>{if(!travelling)menu(false)},()=>city.reputation)
 function look(dx:number,dy:number){
  if(!playing)return
  const change=rig.rotate(dx,dy)
  yaw+=change.yaw;pitch=T.MathUtils.clamp(pitch+change.pitch,-1.47,1.43)
 }
 function zoom(amount:number){if(playing)notify(rig.zoom(amount))}
 const stick=controls(el('#hud'),(x,y)=>look(x*.006,y*.006),zoom,()=>{tap=undefined;walkingTarget.stop()})
 canvas.addEventListener('wheel',e=>{
  if(!playing||!e.deltaY)return
  e.preventDefault();zoom(-T.MathUtils.clamp(e.deltaY*(e.deltaMode?.04:.0016),-.24,.24))
 },{passive:false})
 const clothes=wardrobe(scene,resize,()=>{resize();draw(0)})
 const kits=Array.from({length:5},(_,i)=>{
  const model=person(red(i)?0xc03126:0x2864c0);model.visible=false;scene.add(model);return model
 })
 const peers=kits.slice()
 const markers=peerMarkers(scene)
 const tour:Goal[]=[['Pub',-27,14],['Balkon',-124,33],['Szkoła',187.7,-332.3]]
 let visited=0,previousVisit=0
 let networkBall:number[]|undefined
 let gesture=0,gestureUntil=0,film=false
 const lens=document.createElement('div')
 lens.id='filmLens';canvas.after(lens)
 function setFilm(enabled:boolean){
  film=enabled;document.body.classList.toggle('cinematic',film)
  try{localStorage.setItem('film96',film?'1':'0')}catch{}
 }
 try{setFilm(localStorage.getItem('film96')==='1')}catch{}
 function gestureMenu(){
  if(sport.playing||climate.active){if(lobby.active)lobby.toggleChoices();return}
  city.gestures(id=>{
   if(id>=5){if(!lobby.signal(id-5))notify('Odczekaj chwilę przed kolejnym sygnałem');return}
   if(id===4){setFilm(!film);notify(film?'Tryb filmowy':'Naturalne kolory');return}
   if(id===3){gesture=0;return}
   if(fleet.moving||city.sitting||city.riding||!ground){notify('Stań na ziemi');return}
   if(!rig.mode){rig.select(1);pitch=-.17}
   gesture=id;gestureUntil=clock+(id===1?2:11)
  },lobby.active?signals:[])
 }
 // The street and the original stairwell 43 share one continuous space.
 // Reused interiors need a separate identifier to hide unrelated occupants.
 function roomId(){
  if(!entry)return 0
  const address=entry[0].slice('Łucznicza '.length).toLowerCase()
  const number=parseInt(address,10)
  const suffix=address.match(/[a-z]$/)?.[0]
  return number*32+(suffix?suffix.charCodeAt(0)-96:0)
 }
 let eventRound=0,eventStatus=0
 let request=-1,requestUntil=0
 function vehicleMode(){
  if(request>=0&&performance.now()>requestUntil){request=-1;notify('Brak potwierdzenia pojazdu')}
  return request>=0?request+3:city.riding?2:fleet.index
 }
 const lobby=room(()=>[feet.x,feet.y,feet.z,fleet.moving||atPitch()&&!city.riding?yaw:avatar.rotation.y-Math.PI,avatar.userData.speed||0,avatar.userData.air||0,avatar.userData.squat||0,clothes.selected,gesture,roomId(),vehicleMode()],()=>{
  const b=sport.ball.translation()
  return {event:[eventRound,eventStatus,climate.checkpoint,Math.min(19999,climate.elapsed)],vehicles:fleet.states,ball:[b.x,b.y,b.z],bots:team.map(m=>[m.position.x,m.position.z,m.rotation.y,m.userData.speed||0]),
   match:sport.playing,score:sport.score.split(':').map(Number),period:climate.period,season:climate.season,rain:climate.rain,door:open,visited}
 },(s,id)=>{
  fleet.mirror(s.vehicles,id,city.riding)
  if(city.riding&&fleet.states[2][0]!==id)city.release()
  if(fleet.moving&&fleet.states[fleet.index][0]!==id)dismount()
  if(request>=0){
   const i=request,owner=fleet.states[i][0]
   if(!playing||s.match||city.riding||city.sitting||entry||performance.now()>requestUntil)request=-1
   else if(owner>=0){
    request=-1
    if(owner!==id)notify('Pojazd zajęty')
    else if(fleet.near(feet)===i)mount(i)
    else notify('Podejdź bliżej pojazdu')
   }
  }
  if(s.period!==climate.period){
   climate.timeOfDay(s.period)
   seasonUI()
  }
  if(s.season!==climate.season){climate.set(s.season);seasonUI()}
  const [round,status,checkpoint,elapsed]=s.event
  if(playing&&status===1&&round!==eventRound){
   eventRound=round;eventStatus=1
   beginRoute(id)
  }
  if(status===1&&eventStatus===1)climate.follow(checkpoint,elapsed)
  if(eventStatus===1&&(status===0||s.match||status===2&&climate.season!==2)){
   if(status===2&&eventRound===round&&climate.active){
    city.reward();notify('Trasa drużyny · '+elapsed.toFixed(1)+' s · +5 zł')
   }
   if(climate.active)climate.set(climate.season)
   eventStatus=0;seasonUI()
  }
  if(s.rain!==climate.rain)climate.toggleRain()
  open=s.door&&!entry;visited=s.visited
  if(s.match&&!sport.playing){
   if(party.active)endParty()
   if(!playing)return
   city.release();dismount();entry=undefined
   pitchWarp([0,5,5,-5,0][id],[0,33,27,35,17][id],red(id)?0:Math.PI)
   notify(red(id)?'Czerwoni · atakujesz w górę radaru':'Niebiescy · atakujesz w górę radaru')
  }
  if(!s.match&&sport.playing){leaving=false;notify('Koniec meczu · '+s.score.join(' : '))}
  networkBall=s.ball
  sport.mirror(s.match,s.score,s.ball,s.bots)
 },(id,p,kind,power)=>{
  if(kind==='door'){
   if(!entry&&!p[9]&&p[1]<1&&Math.hypot(p[0],p[2])<2.8&&!inReach())open=!open
  }else if(playing)sport.remote(p,red(id)?-1:1,kind,power)
 },()=>{
  request=-1
  for(const row of fleet.states)row[0]=-1
  if(climate.active)climate.set(climate.season)
  eventRound=eventStatus=0
  visited=previousVisit=0;networkBall=undefined;sport.stop();sport.seats([]);leaving=false
  notify('Wrócono do gry solo')
 },id=>{
  city.release();dismount();entry=undefined
  warp([0,-1.3,1.3,-2.6,2.6][id],0,6)
 },()=>playing,(id,p)=>{
  if(!p||sport.playing||climate.active||p[9])fleet.release(id)
  else fleet.remote(id,p[10],p[0],p[1],p[2],p[3])
 },{
  store:gameStorage,characterId:()=>saveGame.characterId,worldId:()=>saveGame.homeId,
  enter:id=>{checkpoint();switchWorld(id)},
  exit:()=>{switchWorld(saveGame.homeId);restoreWorld()},
  event:e=>{if(!e.replay&&!e.local)notify(e.label)}
 })
 city.community.onRecord(kind=>lobby.social(kind))
 function switchWorld(id:string){
  saveGame.selectWorld(id);city.refresh();yard.halls.bindSociety(city.community)
  tv.visible=city.antenna===2
 }
 let resumeCaption=''
 let savingAt=0,resuming=false,resumePower=-1,previousActivity=false
 function checkpoint(){
  if(!started||travelling||lobby.guest)return
  const solo=!lobby.active
  const active=night.active||party.active||sport.playing||climate.active
  if(!solo&&active)return
  const currentVehicle=city.riding?2:fleet.index
  const vehicles=fleet.states.map(([,x,y,z,a],i)=>i===currentVehicle?[-1,feet.x,feet.y,feet.z,yaw]:[-1,x,y,z,a])
  gameStorage.setItem('world96',JSON.stringify({season:climate.season,period:climate.period,rain:climate.rain,vehicles}))
  if(solo){
   const state={v:2,savedAt:Date.now(),pos:[feet.x,feet.y,feet.z,yaw],pitch,vy,ground,mode:rig.mode,
    entry:entry?.[0],currentVehicle,open,torch,oldPeriod,oldView,charge:charge>=0?charge:resumePower,
    night:night.capture(),beforeNight,match:sport.capture(),route:climate.capture(),party:party.capture(),
    courtyard:yard.capture(),neighbours:yard.neighbours96.capture(),city:city.capture(),halls:yard.halls.capture(),drive:fleet.capture(),doorAngle:door.rotation.y}
   gameStorage.setItem('resume96',JSON.stringify(state))
   previousActivity=active
  }
  if(ground&&!active&&!entry&&!city.riding&&!fleet.moving&&!city.sitting)
   gameStorage.setItem('position96',JSON.stringify([feet.x,feet.y,feet.z,yaw]))
  if(saveGame.status==='error')notify('Zapis niedostępny · sprawdź wolne miejsce')
 }
 function restoreWorld(){
  tv.visible=city.antenna===2
  try{
   const w=JSON.parse(gameStorage.getItem('world96')||'null')
   const raw=JSON.parse(gameStorage.getItem('resume96')||'null')
   const r=raw?.v===2?raw:null
   const active=!!(r?.match||r?.night||r?.route||r?.party||gameStorage.getItem('table96'))
   const time=away(r?.savedAt,Date.now(),w?.period??0,w?.rain===true,active)
   if(w){
    if([0,1,2,3].includes(w.season)&&w.season!==climate.season)climate.set(w.season)
    if([0,1,2].includes(time.period))climate.timeOfDay(time.period)
    if(time.rain!==climate.rain)climate.toggleRain()
    if(Array.isArray(w.vehicles)&&w.vehicles.length===fleet.states.length&&w.vehicles.every((v:number[])=>Array.isArray(v)&&v.length===5&&v[0]===-1&&v.every(Number.isFinite)))fleet.mirror(w.vehicles,-2)
   }
   const pos=r?.pos??JSON.parse(gameStorage.getItem('position96')||'null')
   if(!Array.isArray(pos)||pos.length!==4||!pos.every(Number.isFinite))return
   const [x,y,z,a]=pos
   const basement=inCellar(x,y,z)
   if(Math.abs(x)>2000||Math.abs(z)>2000||!basement&&y<-.1||y>38)return
   if(basement){cellar.update(true,0);world.step()}
   if(!r){
    const hit=world.castRay(new R.Ray({x,y:y+.42,z},{x:0,y:-1,z:0}),.95,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule)
    if(!hit||world.intersectionWithShape({x,y:y+.93,z},new T.Quaternion(),new R.Capsule(.52,.28),R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,capsule)){warp(0,0,6);return}
   }
   warp(x,r?y-.018:y,z,a)
   if(!r)return
   resuming=true
   entry=district.doors.find(d=>d[0]===r.entry)
   open=r.open===true;torch=r.torch===true
   if(Number.isFinite(r.pitch))pitch=T.MathUtils.clamp(r.pitch,-1.45,1.45)
   if(Number.isFinite(r.vy))vy=T.MathUtils.clamp(r.vy,-20,6)
   if([0,1,2,3,4].includes(r.mode))rig.select(r.mode)
   if(Number.isFinite(r.doorAngle))door.rotation.y=T.MathUtils.clamp(r.doorAngle,-Math.PI/2,0)
   city.restore(r.city)
   yard.halls.restore(r.halls)
   yard.restore(r.courtyard,time.seconds)
   yard.neighbours96.restore(r.neighbours,time.seconds)
   if(r.night&&Array.isArray(r.beforeNight)&&r.beforeNight.length===7&&r.beforeNight.every(Number.isFinite)&&night.restore(r.night)){
    beforeNight=r.beforeNight;document.body.classList.add('defense')
    el('#keyKeyX').hidden=false;msg('#keyKeyX','Wyjdź')
   }else if(r.match&&sport.restore(r.match)){
    if(r.charge>=0&&r.charge<=1)resumePower=r.charge
   }else if(r.route)climate.restore(r.route)
   else if(r.party){
    oldView=r.oldView;oldPeriod=r.oldPeriod;party.restore(r.party)
    el('#keyKeyX').hidden=false
   }else if([0,1,2].includes(r.currentVehicle)){mount(r.currentVehicle);fleet.restore(r.drive)}
   previousActivity=active
   const place=night.active?'Nocna obrona · fala '+night.state.wave:sport.playing?'Mecz · '+sport.score:
    party.active?'Sylwester':climate.active?events[climate.season]:basement?'Piwnica 43':
    inDisco()?'Domówka 29':insideFlat()?'Mieszkanie 37':entry?.[0]??(inside()?'Klatka 43':'Osiedle')
   resumeCaption=place+' · '+new Date(r.savedAt).toLocaleString('pl-PL',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
   seasonUI()
  }catch{notify('Nie udało się odczytać miejsca powrotu')}
 }
 window.addEventListener('pagehide',()=>{checkpoint();void saveGame.flush()})
 // Include the quest that triggered a reward in the same IndexedDB revision.
 gameStorage.onProgress(()=>{if(started&&!lobby.active)checkpoint()})

 function syncPeers(delta:number){
  fleet.smooth(delta)
  if(lobby.slot===0&&!sport.playing){
   for(const p of lobby.players.values())tour.forEach(([,x,z],i)=>{
    if(Math.hypot(p[0]-x,p[1],p[2]-z)<3)visited|=1<<i
   })
  }
  if(visited!==previousVisit){
   notify(visited===7?'Razem na osiedlu · wszystkie miejsca odwiedzone!':'Razem na osiedlu · '+tour.filter((_,i)=>visited&(1<<i)).length+'/3')
   previousVisit=visited
  }
  const seats:number[]=[]
  peers.forEach((m,i)=>{
   const p=lobby.players.get(i)
   const available=i===0||lobby.ready.has(i)
   const visible=!!p&&i!==lobby.slot&&available&&p[9]===roomId()&&fleet.states[0][0]!==i
   if(p&&i>0&&available){
    const seat=botSlots[i];seats.push(seat)
    if(sport.playing)team[seat].position.copy(toLocal({x:p[0],y:p[1],z:p[2]}))
   }
   if(visible&&p){
    const outfit=sport.playing?kits[i]:clothes.model(i,p[7])
    if(outfit!==m){
     m.visible=false
     peers[i]=m=outfit
    }
    const t=m.visible?1-Math.exp(-delta*17):1
    m.userData.wave=p[8]===1;m.userData.dance=p[8]===2
    m.position.x+=(p[0]-m.position.x)*t;m.userData.rawY=(m.userData.rawY??p[1])*(1-t)+p[1]*t;m.position.y=m.userData.rawY;m.position.z+=(p[2]-m.position.z)*t
    const scooter=fleet.states[1][0]===i,cycling=fleet.states[2][0]===i
    m.userData.pose=cycling?'ride':''
    if(scooter)m.position.y+=.16
    else if(!cycling)supportModel(m.position,p[5]<.2)
    const angle=p[3]+Math.PI-m.rotation.y
    m.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*t;m.userData.speed=scooter?0:p[4];m.userData.air=p[5];m.userData.squat=p[6]
   }
   m.visible=visible
   markers.update(i,visible&&hints,m.position,feet,p?.[6]??0)
  })
  sport.seats(seats)
 }
 const bike=scene.getObjectByName('rower')

 warp(0,0,6)
 function enterRoof(){
  warp(0,roofHeight,.38,-1.09)
  notify('Impreza na dachu · wróć do zielonych drzwi, żeby zjechać')
 }
 const elevator=lift(()=>{menu(true);el('#menu').hidden=true;pauseAudio(false)},run,n=>{
  if(n===12)return enterRoof()
  warp(2.22,n*floorHeight,-2.03,Math.PI/2)
  notify(n===10?'Piętro 10 · Ula i pan Władek':n===7?'Piętro 7 · Domówka w mieszkaniu 29':n===9?'Piętro 9 · Mieszkanie 37 na wprost':n===11?'Piętro 11 · Drzwi 45–46':n?'Piętro '+n:'Parter')
 },height=>{feet.y=height})
 let lights43=0,stories43=0,duetUntil=0
 function openTable(kind:'Karty'|'Szachy'|'Bilard'){
  menu(true);el('#menu').hidden=true;pauseAudio(false)
  import('./tables').then(({tables})=>tables(kind,lobby,run)).catch(()=>{run();notify('Nie udało się otworzyć stołu. Odśwież grę.')})
 }
 function buildingAction(use=false){
  if(onRoof()){
   if(Math.hypot(feet.x,feet.z+1.55)<2.95){
    if(use)elevator.open(12)
    return 'Winda'
   }
   if(Math.hypot(feet.x-8.5,feet.z+3.8)>6)return ''
   if(use){
    gesture=gesture===2?0:2
    gestureUntil=clock+120
    if(gesture&&!rig.mode){rig.select(1);pitch=-.17}
   }
   return gesture===2?'Przestań':'Tańcz'
  }
  if(entry||!inside())return ''
  const {x,y,z}=feet
  const near=(a:number,b:number,r:number)=>Math.hypot(x-a,z-b)<r
  if(insideFlat()){
   if(near(-3.52,-1.85,1.52)){
    if(use){sound('door',true);warp(-2.2,9*floorHeight,-1.85,-Math.PI/2)}
    return 'Wyjdź na klatkę'
   }
   if(near(-12.52,-8.33,1.85)){
    if(city.antenna===1){
     if(use){
      tv.visible=true
      rig.select(0);rig.snap()
      yaw=Math.atan2(x+12.52,z+8.33)
      pitch=-Math.atan2(.7,Math.hypot(x+12.52,z+8.33))
      city.tune()
     }
     return 'Dostrój TV'
    }
    if(use){tv.visible=!tv.visible;sound('door',true)}
    return tv.visible?'Wyłącz TV':'Włącz TV'
   }
   return ''
  }
  if(inDisco()){
   if(near(-3.55,-1.85,1.8)){
    if(use){gesture=0;warp(-2.2,20.16,-1.85,-Math.PI/2);sound('door',true)}
    return 'Na klatkę'
   }
   if(x< -13){
    if(use){lights43=(lights43+1)%3;sound('clap',true);notify(['Światła · Kolor','Światła · Bursztyn','Światła · Błękit'][lights43])}
    return 'Zmień światła'
   }
   if(z< -6.9){
    if(use){gesture=2;gestureUntil=duetUntil=clock+14;sound('clap',true);yard.say('Anka','Dobra, teraz wszyscy tak jak ty!')}
    return 'Poprowadź taniec'
   }
   if(use){gesture=gesture===2?0:2;gestureUntil=clock+120;if(gesture)sound('clap',true)}
   return gesture===2?'Przestań':'Tańcz'
  }
  if(Math.abs(y-20.16)<.4&&near(-3.23,-1.85,1.56)){
   if(use){warp(-5,20.16,-2.36,1.14);disco(true,clock);sound('door',true);notify('Domówka · Wyjdź na parkiet, żeby tańczyć')}
   return 'Domówka · 29'
  }
  if(below()){
   if(z> -18.1&&Math.abs(x)<1.1){
    if(use){gesture=0;warp(.3,0,-1.7,Math.PI);sound('door',true)}
    return 'Na parter'
   }
   if(z> -19.65&&Math.abs(x)<1.1){
    if(use)notify('Wejdź po stopniach do tabliczki PARTER')
    return 'Schody ↑'
   }
   if(Math.abs(x)>2.48&&Math.abs(z+22)<3.85){
    if(use)openTable(x<0?'Karty':'Szachy')
    return x<0?'Karty':'Szachy'
   }
   if(z< -25.7&&Math.abs(x)>2.6){
    if(use)yard.say('Basia',['Zbyszek twierdzi, że gra w szachy od dziecka. Dalej czeka na swój ruch.','Klucz do piwnicy? W doniczce na siódmym. Tylko nie podlewaj!','Na parkiecie w 29 idź pod tylną ścianę. Możesz poprowadzić taniec.'][stories43++%3])
    return 'Plotki'
   }
   if(z< -24.8){
    if(use){gesture=gesture===2?0:2;gestureUntil=clock+120}
    return gesture===2?'Przestań':'Tańcz'
   }
   if(use)openTable('Bilard')
   return 'Bilard'
  }
  if(y<.55&&(near(-3.08,-1.85,1.22)||x>-.5&&x<1.6&&z<-.78&&z> -2.45&&liftFloor(x,y,z)<0)){
   if(use){cellar.update(true,0);warp(0,-6.2,-16.55);sound('door',true);notify('Zejdź po schodach · parkiet za bilardem')}
   return 'Piwnica'
  }
  if(Math.abs(y-9*floorHeight)<.3&&near(-3.23,-1.85,1.56)){
   if(use){sound('door',true);warp(-4.55,9*floorHeight,-1.85,Math.PI/2)}
   return 'Wejdź · 37'
  }
  if(Math.abs(y-11*floorHeight)<.3&&near(0,-1.7,1.15)){
   if(use)enterRoof()
   return 'Na dach'
  }
  if(y<1&&x<-.65&&near(-1.64,-1.23,1.3)){
   if(use)notify(fiszuLine++%2?'Fiszu · Paragon? Pokażę ci na kalkulatorze.':'Fiszu · Dwa złote za wejście. Winda w cenie, ale przycisk wciskasz sam!')
   return 'Fiszu'
  }
  const floor=liftFloor(x,y,z)
  if(floor>=0){if(use)elevator.open(floor);return 'Winda'}
  if(!city.mail&&Math.abs(y-11*floorHeight)<.3&&near(-2.44,-3.32,1.75)){
   if(use)city.letter()
   return 'Weź list'
  }
  if(city.mail===1&&Math.abs(y-4*floorHeight)<.4&&yard.neighbours96.action==='Leon'){
   if(use)city.letter()
   return 'Oddaj list'
  }
  return hallTalk(use)
 }
 function hallTalk(use:boolean){
  const name=yard.halls.action
  if(name==='Pomachaj'){
   if(use){
    gesture=1;gestureUntil=clock+2
    if(!rig.mode){rig.select(1);pitch=-.17}
   }
   return name
  }
  if(name==='Wróć do Uli'){
   if(use)notify('Ula czeka po drugiej stronie korytarza')
   return name
  }
  if(name==='Pan Janek'&&!city.antenna){
   if(use)city.janek()
   return 'Pan Janek'
  }
  if(name==='Pan Janek'&&city.antenna===1){
   if(use)notify('Dostrój TV w mieszkaniu 37, potem wróć do Janka.')
   return 'TV · 37'
  }
  if(use&&name)yard.halls.talk()
  return name
 }
 const atDoor=()=>Math.hypot(feet.x,feet.z)<2.65&&feet.y<1
 function pitchWarp(x:number,z:number,a:number){
  const p=toWorld({x,y:0,z});warp(p.x,0,p.z,a+rotation)
 }
 const atPitch=()=>{
  const p=toLocal(feet)
  return Math.abs(p.x)<15&&p.z>9&&p.z<51
 }
 const entrance=()=>feet.y<.8&&district.doors.find(([,x,z])=>Math.hypot(feet.x-x,feet.z-z)<1.86)
 const atSled=()=>climate.season===2&&Math.hypot(feet.x-56,feet.z+10)<2.5
 function exitDoor(){
  if(!entry)return
  const [,x,z]=entry
  warp(x,0,z,town.entryAngles.get(entry)??Math.PI)
  entry=undefined;sound('door',true)
 }
 function mount(i:number){
  const [,x,y,z]=fleet.states[i]
  if(i===2){
   walkingTarget.stop();city.rideBike()
   if(!rig.mode)rig.select(1)
   warp(x,y,z,yaw);pitch=-.19
   return
  }
  fleet.mount(i);rig.context(true,i===0);warp(x,y,z,fleet.drive(0,0,0,move));pitch=-.19
  if(i===0)capsule.setShape(new R.Cuboid(.81,.85,1.74))
  notify(touch?'Drążek · gaz, hamulec i skręt':'W/S gaz i hamulec · A/D skręt · E wysiądź')
 }
 function dismount(){
  request=-1
  if(lobby.slot===0)fleet.release(0)
  if(city.riding)city.release()
  if(!fleet.moving)return
  capsule.setRotationWrtParent({x:0,y:0,z:0,w:1})
  capsule.setShape(new R.Capsule(.57,.29))
  fleet.mount(-1);rig.context(false,false)
 }
 let beforeNight=[0,0,6,0,0,1,0]
 function finishNight(result='left'){
  if(!night.active)return
  night.stop();document.body.classList.remove('defense')
  const [x,y,z,a,time,mode,tilt]=beforeNight
  climate.timeOfDay(time);rig.select(mode);warp(x,y,z,a);pitch=tilt
  el('#keyKeyX').hidden=true;msg('#keyKeyX','Wyjdź z pokazu')
  if(result==='won')city.reward()
  seasonUI()
  notify(result==='won'?'Boisko obronione! +5 zł':result==='lost'?'Koniec obrony · spróbuj ponownie':'Wracasz z nocnej obrony')
 }
 const stops=el('#stops43') as HTMLDialogElement
 el('#visit43').onclick=()=>stops.showModal()
 stops.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  stops.close()
  if(i===5)return
  const [x,y,z,a]=[[0,-8,-20.3,0],[.3,0,-1.7,0],[-5,20.16,-2.36,1.14],[-4.55,25.92,-1.85,Math.PI/2],[0,0,28,Math.PI]][i]
  if(i===0)cellar.update(true,0)
  if(i===2)disco(true,clock)
  warp(x,y,z,a);run()
  notify(['Bilard · Karty po lewej · szachy po prawej','Piwnica przy wejściu · winda po prawej','Tańcz · przy kolumnach zmienisz światła','Mieszkanie 37 · telewizor w salonie','Wybierz Mecz 3×3, żeby spotkać trenera'][i])
 })
 el('#night').onclick=()=>{
  if(night.active){finishNight();run();return}
  if(lobby.active||party.active||sport.playing||climate.active||fleet.moving||city.riding||city.sitting||entry)return
  checkpoint()
  beforeNight=[feet.x,feet.y,feet.z,yaw,climate.period,rig.mode,pitch]
  gesture=0;charge=-1;climate.timeOfDay(2);rig.select(1);warp(0,0,30);pitch=-.25
  night.start();document.body.classList.add('defense');seasonUI()
  el('#keyKeyX').hidden=false;msg('#keyKeyX','Wyjdź')
  run();notify('Broń boiska · łom trafia najbliższego wroga')
 }
 function seasonUI(){
  ;(el('#visit43') as HTMLButtonElement).disabled=!!(night.active||party.active||sport.playing||climate.active||fleet.moving||city.riding||city.sitting||entry||travelling)
  msg('#night',night.active?'Zakończ obronę':'Nocna obrona')
  ;(el('#night') as HTMLButtonElement).disabled=!night.active&&(lobby.active||party.active||sport.playing||climate.active||fleet.moving||city.riding||city.sitting||!!entry)
  const n=climate.season
  msg('#season','Pora roku · '+seasons[n]+' ↻')
  msg('#date',seasons[n]!.toUpperCase()+' 1996')
  msg('#weather',climate.season===2?(climate.rain?'Śnieżyca':'Śnieg'):climate.rain?'Deszcz':'Pogodnie')
  msg('#daylight','Pora dnia · '+['Dzień','Zachód','Noc'][climate.period]+' ↻')
  ;(el('#daylight') as HTMLButtonElement).disabled=night.active||party.active||lobby.guest
  msg('#event',party.active?'Zakończ pokaz':climate.active?'Zakończ wydarzenie':'▶ '+events[n])
  for(const id of ['#event','#season','#weather'])(el(id) as HTMLButtonElement).disabled=night.active|| (party.active?id!=='#event':sport.playing||lobby.guest||(climate.active&&id==='#season'))
 }
 function startEvent(){
  if(party.active){endParty();run();return}
  if(sport.playing||lobby.guest)return
  if(climate.active){eventStatus=0;climate.set(climate.season);run();return}
  if(lobby.active){
   eventRound=eventRound%19000+1;eventStatus=1
   for(const row of fleet.states)row[0]=-1
  }
  beginRoute(0);run()
 }
 function beginRoute(id:number){
  city.release();dismount();entry=undefined;climate.start();seasonUI()
  if(climate.sledding){warp(56+[0,-.7,.7,-1.4,1.4][id],4.52,-9,Math.PI);pitch=-.19;notify(touch?'Skręcaj drążkiem · Traf w 3 z 5 bramek':'A/D · Traf w 3 z 5 bramek')}
  else{const [,x,z]=climate.goal;warp(x+[0,-1,1,-2,2][id],0,z+4);notify(lobby.active?'Zbierajcie znaczniki razem':'Zbieraj znaczniki po kolei')}
 }
 const daylight=el('#daylight') as HTMLButtonElement
 daylight.disabled=false
 daylight.onclick=()=>{
  if(lobby.guest)return
  climate.timeOfDay((climate.period+1)%3)
  daylight.textContent='Pora dnia · '+['Dzień','Zachód','Noc'][climate.period]+' ↻'
  draw(0)
 }
 el('#weather').onclick=()=>{climate.toggleRain();seasonUI();draw(0)}
 el('#season').onclick=()=>{climate.set((climate.season+1)%4);seasonUI();draw(0)}
 el('#event').onclick=startEvent
 function selectedTalk(use:boolean){
  const actor=walkingTarget.focus
  if(!actor||!canWalkToPoint()||sport.playing)return ''
  if(walkingTarget.active){if(use)walkingTarget.stop();return 'Zatrzymaj'}
  if(actor.userData.hallResident){
   if(!yard.halls.action)return ''
   return hallTalk(use)
  }
  if(!yard.neighbours96.approach.includes(actor)||feet.distanceToSquared(actor.position)>2.1**2)return ''
  if(use)yard.neighbours96.talk()
  return actor.userData.targetName as string
 }
 function interact(){
  if(night.active){night.attack(feet);return}
  if(selectedTalk(true)){walkingTarget.stop();return}
  walkingTarget.stop()
  if(party.active){
   if(party.fire()){gesture=1;gestureUntil=clock+.65}
   return
  }
  if(climate.sledding)return
  if(climate.active){notify('Dokończ wydarzenie lub zakończ je w menu.');return}
  if(city.riding){dismount();return}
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
   if(party.near){city.invitation(beginParty);return}
   if(buildingAction(true))return
   if(entry&&atDoor()){exitDoor();return}
   const doorGoal=entrance()
   if(doorGoal){
    entry=doorGoal;open=false;door.rotation.y=0;sound('door',true);warp(0,0,-1.7)
    notify(doorGoal[0]+(touch?' · Dotknij „Wyjdź” przy drzwiach':' · E przy drzwiach, aby wyjść'));return
   }
   if(atSled()&&!lobby.active){startEvent();return}
   const i=entry?-1:fleet.near(feet)
   if(i>=0){
    if(lobby.guest){
     if(fleet.states[i][0]>=0){notify('Pojazd zajęty');return}
     request=i;requestUntil=performance.now()+3500
     notify(i===2?'Czekam na rower…':'Czekam na kluczyki…');return
    }
    if(lobby.active&&!fleet.claim(0,i,feet.x,feet.y,feet.z)){notify('Pojazd zajęty');return}
    mount(i);return
   }
  }
  if(!sport.playing&&!city.riding&&!city.sitting&&yard.interact()){
   gesture=1;gestureUntil=clock+1.6
   return
  }
  if(!sport.playing&&!climate.active&&yard.neighbours96.action==='Gesty'){gestureMenu();return}
  if(!sport.playing){
   const local=city.action(yard.neighbours96.distance)
   if((!local||local==='Usiądź')&&yard.neighbours96.talk())return
  }
  if(!sport.playing&&city.interact()){
   if(city.sitting&&insideFlat())pitch=-.08
   else if(city.sitting||city.riding){if(!rig.mode)rig.select(1);pitch=-.19}
   if(city.sitting)yaw=insideFlat()?-.103:city.bench===goalSeat.z?Math.PI:feet.x>0?Math.PI/2:-Math.PI/2
   return
  }
  if(!sport.playing&&yard.neighbours96.talk())return
  if(atDoor()){
   if(inReach()){notify('Cofnij się o krok, żeby poruszyć drzwi.');return}
   if(lobby.guest){lobby.send('door');return}
   open=!open;sound('door',true)
  }else if(sport.playing){if(lobby.guest)lobby.send('tackle');else sport.tackle()}
  else if(atPitch()&&!climate.active){if(lobby.guest){notify('Mecz rozpoczyna gospodarz.');return}sport.start();pitchWarp(0,28.5,Math.PI);pitch=touch&&innerHeight>innerWidth?-.61:touch?-.49:-.31}
  else if(!sport.playing)gestureMenu()
 }
 const socialAllowed=()=>!party.active&&!climate.active&&!sport.playing&&!fleet.moving&&!city.riding&&!city.sitting
 const audioPref=el('#backgroundAudio') as HTMLInputElement
 const voicePref=el('#voiceAudio') as HTMLInputElement
 try{
  audioPref.checked=localStorage.getItem('ambience96')!=='off'
  voicePref.checked=localStorage.getItem('voices96')!=='off'
 }catch{}
 setVoiceAudio(voicePref.checked)
 voicePref.onchange=()=>{
  setVoiceAudio(voicePref.checked)
  if(!voicePref.checked)yard.silence()
  try{localStorage.setItem('voices96',voicePref.checked?'on':'off')}catch{}
 }
 setBackgroundAudio(audioPref.checked)
 audioPref.onchange=()=>{
  setBackgroundAudio(audioPref.checked)
  try{localStorage.setItem('ambience96',audioPref.checked?'on':'off')}catch{}
 }
 const budget=frameBudget()
 let bufferWidth=0,bufferHeight=0,bufferScale=0
 function resize(){
  const scale=clothes.open?Math.min(1.6,Math.max(1.2,devicePixelRatio)):low?budget.scale*Math.min(1.05,Math.sqrt(740000/(innerWidth*innerHeight))):budget.scale*Math.min(Math.max(1.25,devicePixelRatio),1.85,Math.sqrt(3200000/(innerWidth*innerHeight)))
  if(innerWidth===bufferWidth&&innerHeight===bufferHeight&&scale===bufferScale)return
  bufferWidth=innerWidth;bufferHeight=innerHeight;bufferScale=scale
  camera.aspect=bufferWidth/bufferHeight;camera.updateProjectionMatrix()
  canvas.style.width=bufferWidth+'px';canvas.style.height=bufferHeight+'px'
  renderer.setDrawingBufferSize(bufferWidth,bufferHeight,scale)
 }
 msg('#quality',low?'Grafika · płynność':'Grafika · wysoka')
 resize();addEventListener('resize',()=>{resize();if(!playing)draw(0)})
 function menu(on:boolean){
  pendingKick.clear()
  if(on){if(charge>=0&&sport.playing)resumePower=charge;checkpoint();lobby.closeChoices()}
  if(on){
   seasonUI()
   ;(el('#room') as HTMLButtonElement).disabled=night.active||!lobby.active&&(sport.playing||climate.active||party.active||fleet.moving||city.riding)
  }
  walkingTarget.stop()
  playing=!on;crouchUntil=0;keys.clear();charge=-1;city.play(!on);stick.reset()
  pauseAudio(on)
  if(on)yard.silence()
  msg('#subtitle',leaving?'Opuszczasz boisko. Zakończyć mecz?':sport.playing?'Mecz do trzech goli · '+sport.score:'Łucznicza 43')
  el('#menu').hidden=!on;el('#hud').hidden=on
  el('#quit').hidden=!sport.playing||lobby.guest
  if(on){msg('#go',resuming&&!started?'Kontynuuj grę':'Wróć do gry');if(document.pointerLockElement)document.exitPointerLock()}
  else started=true
 }
 function run(){
  if(leaving){const p=toLocal(feet);pitchWarp(T.MathUtils.clamp(p.x,-10,10),T.MathUtils.clamp(p.z,15,45),yaw-rotation);leaving=false}
  unlock();menu(false)
  if(resumePower>=0&&sport.playing){strikeBall(resumePower,false);resumePower=-1}
 }
 function lockMouse(){
  if(touch||document.pointerLockElement)return
  const promise=canvas.requestPointerLock?.()
  promise?.catch(()=>notify('Przeciągaj myszą, aby się rozglądać.'))
 }
 el('#quality').onclick=()=>{low=!low;resize();msg('#quality',low?'Grafika · płynność':'Grafika · wysoka');draw(0)}
 el('#help').onclick=()=>{el('section').hidden=true;el('aside').hidden=false}
 el('#back').onclick=()=>{el('section').hidden=false;el('aside').hidden=true}
 el('#quit').onclick=()=>{leaving=false;sport.stop();pitchWarp(0,14.4,Math.PI);run();checkpoint();void saveGame.flush()}
 document.addEventListener('pointerlockchange',()=>{if(!touch&&!document.pointerLockElement&&playing)menu(true)})
 addEventListener('blur',()=>{if(playing)menu(true)})
 addEventListener('keydown',e=>{
  if(playing&&lobby.active&&!el('#teamChoices').hidden){
   if(e.code==='Escape'){lobby.closeChoices();return}
   if(/^Digit[1-9]$/.test(e.code)){
    if(!e.repeat){lobby.signal(Number(e.code.slice(-1))-1);lobby.closeChoices()}
    return
   }
  }
  if(e.code==='Escape'&&playing)menu(true)
  if(!playing||e.repeat)return
  if(e.code==='Space')e.preventDefault()
  if(touch&&e.code==='ControlLeft')crouchUntil=clock+.16
  if(night.active&&['KeyQ','KeyR','KeyY','KeyZ'].includes(e.code))return
  keys.add(e.code)
  switch(e.code){
   case 'KeyL':lockMouse();break
   case 'KeyQ':if(!sport.playing&&!climate.active)city.journal();else notify('Zakończ rozgrywkę, aby wybrać zadanie.');break
   case 'KeyE':interact();checkpoint();break
   case 'KeyY':{
    const npc=socialAllowed()&&yard.neighbours96.encounter()
    if(npc)city.social(npc)
    break
   }
   case 'KeyX':if(night.active)finishNight();else endParty();break
   case 'KeyZ':gestureMenu();break
   case 'KeyF':torch=!torch;break
   case 'KeyM':city.toggle();const muted=mute();yard.mute(muted);notify(muted?'Dźwięk wyłączony':'Dźwięk włączony');break
   case 'KeyV':notify(rig.select(rig.mode+(e.shiftKey?-1:1)));break
   case 'Digit1':case 'Digit2':case 'Digit3':case 'Digit4':case 'Digit5':notify(rig.select(Number(e.code.slice(-1))-1));break
   case 'KeyG':notify(rig.overhead());break
   case 'KeyB':notify(rig.swap());break
   case 'Digit0':case 'Numpad0':rig.reset();pitch=-.11;notify('Kamera wycentrowana');break
   case 'Equal':case 'NumpadAdd':zoom(.18);break
   case 'Minus':case 'NumpadSubtract':zoom(-.18);break
   case 'KeyR':if(!party.active&&!lobby.guest&&!sport.playing&&atPitch()){
     sport.reset();sport.ball.setTranslation({x:feet.x+forward.x*1.35,y:.34,z:feet.z+forward.z*1.35},true)
   }break
   case 'KeyP':stats=!stats;break
   case 'KeyH':hints=!hints;el('#guide').hidden=!hints;break
   case 'Space':walkingTarget.stop();if(!fleet.moving&&!climate.sledding&&!city.sitting&&!city.riding)motor.jump();break
  }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('mousemove',e=>{
  if(touch||!playing||(!document.pointerLockElement&&!e.buttons))return
  look(e.movementX*.0022,e.movementY*.0022)
 })
 function canWalkToPoint(){
  return playing&&!night.active&&!fleet.moving&&!city.riding&&!city.sitting&&!climate.sledding&&!party.active
 }
 let lastClick=-1000,clickX=0,clickY=0,runToPoint=false
 function ballInReach(distance=1.95){
  if(!atPitch())return false
  const p=sport.ball.translation()
  return Math.hypot(feet.x-p.x,feet.z-p.z)<distance&&Math.abs(feet.y-p.y)<1.55
 }
 let tap:{id:number,x:number,y:number,time:number}|undefined
 // A second finger can land on a HUD button outside the canvas.
 addEventListener('pointerdown',e=>{if(!e.isPrimary)tap=undefined},true)
 canvas.addEventListener('pointerdown',e=>{
  tap=undefined
  if(!canWalkToPoint()||!e.isPrimary||e.button!==0)return
  if(e.pointerType==='mouse'&&ballInReach())return
  tap={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}
 })
 canvas.addEventListener('pointermove',e=>{
  if(tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>tapSlop)tap=undefined
 })
 canvas.addEventListener('pointercancel',()=>{tap=undefined})
 canvas.addEventListener('pointerup',e=>{
  const start=tap;tap=undefined
  if(!start||start.id!==e.pointerId||e.timeStamp-start.time>400||!canWalkToPoint())return
  if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>tapSlop)return
  const locked=!!document.pointerLockElement
  if(e.pointerType==='mouse'&&walkingTarget.active&&e.timeStamp-lastClick<360&&Math.hypot(e.clientX-clickX,e.clientY-clickY)<14){
   runToPoint=true;lastClick=-1000;notify('Bieg do celu');return
  }
  runToPoint=false;lastClick=e.timeStamp;clickX=e.clientX;clickY=e.clientY
  walkingTarget.select(locked?innerWidth/2:e.clientX,locked?innerHeight/2:e.clientY,entry||sport.playing?undefined:feet.z>0?yard.neighbours96.approach:inside()&&!insideFlat()?yard.halls.approach:undefined)
 })
 addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('mousedown',e=>{
  if(!playing||touch&&e.isTrusted||e.target instanceof Element&&e.target.closest('#roomBadge,#teamChoices'))return
  if(night.active){if(e.button===0)night.attack(feet);return}
  if(e.button===2&&walkingTarget.active){walkingTarget.stop();runToPoint=false;return}
  if(fleet.moving||party.active||climate.active||!ballInReach(sport.playing&&touch?3:1.95)||city.riding||city.sitting)return
  if(e.button===0)charge=0
  if(e.button===2)strikeBall(.48,true)
 })
 function strikeBall(power:number,pass:boolean,direction=yaw,buffer=true){
  if(buffer&&sport.playing&&!lobby.guest&&ballInReach(3)&&(!sport.canKick||!ballInReach())){
   pendingKick.arm(power,pass,direction)
   return
  }
  pendingKick.clear()
  if(lobby.guest)lobby.send(pass?'pass':'shot',power)
  else if(!sport.kick(power,pass,direction))return
  avatar.userData.kick=.3
  avatar.userData.force=pass?.38:.5+.5*power
 }
 addEventListener('cancel-shot',()=>{charge=-1;pendingKick.clear()})
 addEventListener('mouseup',e=>{
  if(playing&&charge>=0&&e.button===0){
   strikeBall(charge,false);charge=-1
  }
 })
 const dt=1/60
 function tick(){
  lastYaw=yaw;lastGait=gait
  clock+=dt;notice-=dt;chirp-=dt
  if(chirp<0){if(backgroundAudio&&feet.z>0)sound('bird',false,Math.sin(clock));chirp=4+Math.random()*9}
  if(charge>=0)charge=Math.min(1,charge+dt*1.25)
  const angle=door.rotation.y=T.MathUtils.damp(door.rotation.y,open?-Math.PI/2:0,12,dt)
  panel.setTranslation({x:-.9+.9*Math.cos(angle),y:1.2,z:.026-.9*Math.sin(angle)})
  panel.setRotation({x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)})
  forward.set(-Math.sin(yaw),0,-Math.cos(yaw))
  const k=(s:string)=>Number(keys.has(s))
  if(keys.size)look((k('ArrowRight')-k('ArrowLeft'))*dt*2,(k('ArrowDown')-k('ArrowUp'))*dt*1.6)
  const turn=k('KeyD')-k('KeyA')+stick.x
  const sled=climate.sledding
  if(sled)last.copy(feet)
  let result=!lobby.guest||sled?climate.step(feet,turn):undefined
  if(lobby.slot===0&&climate.active&&!sled){
   for(const id of lobby.ready){
    const p=lobby.players.get(id)
    if(!p||p[9]||p[10]!==-1||Math.abs(p[1])>1.6)continue
    result=climate.collect(p[0],p[2])
    if(result)break
   }
  }
  if(result&&lobby.active)eventStatus=lobby.guest?0:2
  if(result){if(result.won)city.reward();notify(result.message+(result.won?' · +5 zł':''))}
  if(sled){
   body.setNextKinematicTranslation({x:feet.x,y:feet.y+center,z:feet.z})
   world.step();return
  }
  posture(!fleet.moving&&(keys.has('ControlLeft')||clock<crouchUntil)&&!city.riding&&!city.sitting)
  const intensity=Math.hypot(stick.x,stick.z)
  const sprint=keys.has('ShiftLeft')?1:stick.autoSprint?T.MathUtils.smoothstep(intensity,.71,1):0
  const speed=city.riding?10:stairSpeed(feet.x,feet.y,feet.z,crouch?1.8:4+sprint*(3.2+city.boost))
  move.set(turn,0,k('KeyS')-k('KeyW')+stick.z).clampLength(0,1).multiplyScalar(speed).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
  const grip=inside()||atPitch()?1:climate.season===2?.62:climate.rain?.83:1
  if(walkingTarget.active){
   if(!canWalkToPoint()||move.lengthSq()>.0001||keys.has('KeyS')||keys.has('KeyW'))walkingTarget.stop()
   else walkingTarget.drive(dt,move,runToPoint&&!crouch&&!inside()?7.2+city.boost:speed,grip)
  }
  if(fleet.moving)yaw=fleet.drive(k('KeyW')-k('KeyS')-stick.z,turn,dt,move,keys.has('Space'),grip)
  else if(city.sitting){motor.reset(yaw);move.setScalar(0)}
  else{
   const free=rig.mode!==0&&rig.mode!==2&&(!atPitch()||walkingTarget.active&&!sport.playing)
   const focus=walkingTarget.focus
   const aim=focus&&!walkingTarget.active&&move.lengthSq()<.0001
   const facing=aim?Math.atan2(feet.x-focus.position.x,feet.z-focus.position.z):yaw
   if(motor.update(dt,move,facing,ground,free&&!aim,grip,crouch,city.riding)){vy=4.8;ground=false}
  }
  if(fleet.index===0)capsule.setRotationWrtParent({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)})
  if(city.riding||fleet.moving){
   if(Math.abs(feet.x)<1.6&&feet.z>0&&feet.z<1.6&&move.z<0)move.z=0
   if(Math.abs(feet.x+27)<1.6&&feet.z>10.9&&feet.z<12&&move.z>0)move.z=0
  }
  const walking=move.lengthSq()>0
  move.y=(vy=Math.max(-20,vy-14*dt))*dt
  controller.computeColliderMovement(capsule,move,R.QueryFilterFlags.EXCLUDE_DYNAMIC)
  const m=controller.computedMovement()
  const supported=ground,impact=-vy
  ground=controller.computedGrounded()
  if(fleet.moving)fleet.contact(Math.hypot(m.x,m.z)/dt)
  if(ground&&vy<0)vy=0
  if(vy>0&&m.y<move.y*.35)vy=0
  last.copy(feet);feet.add(m)
  if(gate43.enter(last,feet,!!entry)){
   receiptUntil=clock+3.4
   notify(city.fee())
  }
  if(feet.y< -4&&!below()){warp(0,0,6);world.step();return}
  const base=below()?-8:hillSurface(feet.x,feet.z)
  if(feet.y<base||followsSlope(feet.y,base,vy,supported,ground)){
   feet.y=base+.012
   if(vy<=0){ground=true;vy=0}
  }
  body.setNextKinematicTranslation({x:feet.x,y:feet.y+center,z:feet.z})
  if(!fleet.moving)motor.resolve(m,dt,ground?impact:0)
  avatar.userData.speed=Math.hypot(m.x,m.z)/dt
  if(ground&&walking&&avatar.userData.speed>.04&&!fleet.moving&&!city.riding&&!motor.sliding){
   const direction=stepDirection(m.x,m.z,motor.facing)
   twist=T.MathUtils.damp(twist,direction.twist,13,dt)
   gait+=direction.sign*gaitAdvance(avatar.userData.speed*dt,avatar.userData.speed,crouch,Math.abs(feet.x)<1.8&&feet.z<=-3.4&&feet.z>=-6.28?m.y:0)
   if(Math.floor(gait*2)!==Math.floor(lastGait*2))sound('step',inside())
  }else twist=T.MathUtils.damp(twist,0,14,dt)
  const match=sport.playing
  if(lobby.slot===0)for(const id of lobby.ready){
   const p=lobby.players.get(id)
   if(p)sport.remoteDribble(p,red(id)?-1:1)
  }
  if(sport.playing&&!lobby.guest){
   const buffered=pendingKick.take(sport.canKick&&ballInReach())
   if(buffered)strikeBall(buffered.power,buffered.pass,buffered.yaw,false)
  }else pendingKick.clear()
  if(!lobby.guest)sport.step(feet,forward,walking&&!city.riding&&!fleet.moving)
  world.step()
  if(lobby.guest&&networkBall){
   const [x,y,z]=networkBall;sport.ball.setTranslation({x,y,z},true)
  }
  if(match&&!sport.playing)pitchWarp(0,14.5,Math.PI)
  if(sport.playing&&!atPitch()){if(lobby.guest)pitchWarp(0,30,yaw-rotation);else{leaving=true;menu(true)}}

 }
 const frames:number[]=[]
 let fps=0,prev=performance.now(),sec=0,count=0
 let nextGuardCall=0
 function draw(delta:number,prepareOnly=false){
  const level=Math.max(0,Math.round(feet.y/floorHeight))
  const hero=sport.playing?(red(lobby.slot)?redHero:blueHero):clothes.model(-1,clothes.selected)
  if(hero!==avatar){avatar.visible=false;avatar=hero}
  const alpha=T.MathUtils.clamp(elapsed/dt,0,1)
  if(walkingTarget.active&&!atPitch()&&!fleet.moving&&!stick.looking&&!keys.has('KeyC')){
   yaw+=rig.follow(yaw,motor.facing,delta)
  }
  const viewYaw=fleet.moving?T.MathUtils.lerp(lastYaw,yaw,alpha):yaw
  avatar.position.lerpVectors(last,feet,alpha)
  const cameraBase=avatar.position.y
  const standing=!fleet.moving&&!climate.sledding&&!city.sitting
  if(standing&&!city.riding)supportModel(avatar.position,ground)
  avatar.userData.onStairs=ground&&standing&&!city.riding&&Math.abs(feet.x)<1.9&&feet.z< -2.95&&feet.z> -6.73&&feet.y<31.95
  motor.animate(avatar.userData,standing)
  const phase=T.MathUtils.lerp(lastGait,gait,alpha)
  avatar.userData.gait=standing&&!city.riding?phase:undefined
  avatar.userData.twist=standing&&!city.riding?twist:0
  avatar.userData.jumpPhase=T.MathUtils.clamp((4.8-vy)/9.6,0,.96)
  if(clock>=gestureUntil||sport.playing||!standing||city.riding||crouch||!ground||gesture===2&&motor.speed>.5)gesture=0
  avatar.userData.wave=gesture===1;avatar.userData.dance=gesture===2
  avatar.rotation.y=(standing&&!rig.close?motor.interpolate(alpha):viewYaw)+Math.PI
  fleet.sync(avatar.position,viewYaw)
  if(fleet.index===1)avatar.position.y+=.16
  avatar.userData.pose=city.sitting||climate.sledding?'seat':city.riding?'ride':''
  if(city.sitting){
   if(insideFlat()){avatar.position.set(-13,9*floorHeight+.1,-3.7);avatar.rotation.y=Math.PI}
   else if(city.bench===goalSeat.z){
    avatar.position.set(goalSeat.x,.015,goalSeat.z)
    avatar.rotation.y=0
   }
   else{
    avatar.position.set(Math.sign(feet.x)*20,.015,city.bench??feet.z)
    avatar.rotation.y=feet.x>0?-Math.PI/2:Math.PI/2
   }
  }
  if(city.riding){
   const heading=move.x*move.x+move.z*move.z>.000001?Math.atan2(-move.x,-move.z):yaw
   avatar.rotation.y=heading+Math.PI
   fleet.cycle(avatar.position,heading)
  }
  const guard=city.guard.state
  const wasChasing=guard.chasing
  if(playing&&!prepareOnly)city.guard.update(routes,delta,feet.x,feet.z,city.late,
   !entry&&!inside()&&!fleet.moving&&!city.riding&&!sport.playing&&!night.active&&!party.active&&!climate.active&&Math.abs(feet.y)<1.2)
  if(guard.chasing&&!wasChasing)notify('Gienek szuka cię za dług u Fisza!')
  if(guard.near&&clock>=nextGuardCall){
   nextGuardCall=clock+12
   notify('Gienek: „Stój! Fisz czeka na kasę!” · Porozmawiaj')
  }
  updateClub(feet,clock,city.hidden,yaw,delta,guard)
  updateShop(feet,delta)
  if(playing&&!prepareOnly&&!entry&&!inside()&&!fleet.moving&&!city.riding&&!sport.playing&&!night.active&&!party.active&&!climate.active&&notice<=0&&Math.abs(feet.x)<90&&Math.abs(feet.z)<90)city.streetStory(delta)
  city.update(rig.heading)
  updateFlat(feet,city.antenna===2,clock)
  fiszu.visible=!entry&&feet.y<4&&fiszu.position.distanceToSquared(feet)<19**2
  if(fiszu.visible){
   const angle=Math.atan2(feet.x-fiszu.position.x,feet.z-fiszu.position.z)-fiszu.rotation.y
   fiszu.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-5*delta))
   fiszu.userData.collect=clock>=receiptUntil&&feet.y<1&&feet.z>-.18&&feet.z<3.6&&Math.abs(feet.x)<1.55
  }
  if(playing&&night.active){
   const result=night.update(delta,feet,avatar)
   if(result)finishNight(result)
  }
  if(playing&&!night.active)city.community.tick(delta)
  yard.halls.waitFor(walkingTarget.focus)
  yard.neighbours96.waitFor(walkingTarget.focus)
  disco(inDisco(),clock,lights43,clock<duetUntil&&gesture===2)
  if(playing&&inDisco()&&clock>lastClap){sound('clap',true);lastClap=clock+7+Math.random()*5}
  if(playing&&!night.active&&feet.z>0&&Math.hypot(feet.x-4.72,feet.y-3,feet.z-1)<12&&Math.floor(clock/.94)>lastStrike){
   lastStrike=Math.floor(clock/.94);sound('hammer',false,.25)
  }
  cellar.update(below(),delta)
  yard.neighbours96.train(delta,sport.playing,sport.score,playing&&!night.active)
  yard.update(delta,playing&&!below()&&!night.active&&!party.active&&!sport.playing&&!climate.active&&!fleet.moving&&!city.riding&&!city.sitting,!entry&&!insideFlat(),gesture===1,crouch,avatar.userData.land,gesture===2)
  avatar.visible=started&&fleet.index!==0
  syncPeers(delta)
  if(bike){
   const [owner,x,y,z,heading]=fleet.states[2]
   const rider=city.riding?avatar:owner>=0?peers[owner]:undefined
   if(rider&&(city.riding||rider.visible)){
    bike.position.copy(rider.position);bike.rotation.y=rider.rotation.y-Math.PI/2
   }else{
    bike.position.set(x,y,z);bike.rotation.y=heading+Math.PI/2
   }
  }
  const ball=sport.sync(lobby.guest?1:alpha)
  avatar.userData.windup=charge>=0&&ground&&Math.hypot(feet.x-ball.x,feet.z-ball.z)<1.95?charge:0
  ambience(delta,feet.x,feet.y,feet.z,yaw,inside(),ball.x,ball.z)
  eye.copy(avatar.position)
  if(standing&&!city.riding)eye.y=cameraBase
  const stride=ground&&rig.bob&&standing&&!city.riding&&!motor.sliding?Math.min(1,avatar.userData.speed/4):0
  const head=eye.y+(city.sitting?1.2:city.riding?1.65:1.63-avatar.userData.squat*.44-avatar.userData.land*.16)+.018*stride*Math.sin(phase*Math.PI*4)
  eyeHeight=T.MathUtils.damp(eyeHeight,head,ground?19:42,delta)
  eye.y=eyeHeight
  rig.context(fleet.moving||climate.sledding,fleet.index===0)
  const rush=T.MathUtils.smoothstep(fleet.moving?fleet.kmh/5:motor.speed,4,10)
  stick.samplePinch()
  rig.update(eye,viewYaw,pitch,delta,atPitch(),keys.has('KeyC'),film?rush*6:0,avatar.userData.windup>0)
  markChosen(walkingTarget.focus,camera)
  radar(sport.playing&&hints,feet,rig.heading,ball,lobby.slot,lobby.players.get(0))
  const location=atlasFrame.locate(entry,entry?town.entryAngles.get(entry):undefined,feet)
  const [east,south]=toOSM(location.x,location.z)
  if(!travelling)town.update(east,south)
  const destination=below()?cellarExit:inDisco()?discoExit:climate.active?climate.goal:city.goal
  const mapYaw=rig.heading+atlasFrame.angle
  gps(east,south,mapYaw-Math.PI/2,!sport.playing&&hints&&!insideFlat(),toOSM(destination[1],destination[2]),lobby.active?atlasFrame.peers(markers.dots):undefined,atlasFrame.meeting(lobby.meetingAt(roomId())))
  if(performance.now()>nextStreet){
   nextStreet=performance.now()+600
   streetLabel=entry?.[0]??(Math.hypot(feet.x,feet.z)<32?'Łucznicza 43':nearest(town.rows(),east,south,true).label)
   el('#hud').dataset.coords=location.x.toFixed(1)+','+location.z.toFixed(1)
  }
  map(location,mapYaw,destination,!sport.playing&&hints&&!insideFlat(),lobby.players,lobby.slot,roomId())
  party.update(delta,camera,low)
  if(party.active&&party.done)endParty()
  const beatTime=city.musicTime??clock
  updateRoof(beatTime,eye)
  updateWindow(beatTime,eye,clock,()=>{if(playing&&!night.active&&notice<=0)yard.say('Remont · I piętro','Kurwa, co to za fuszerka?!')})
  if(!started){camera.position.set(6,1.65,11);camera.lookAt(-3,4,0)}
  wind.update(delta,climate.rain)
  const visibleArea=updateDetail(camera,low,low?budget.foliageRange:1)
  const eyePos=camera.position
  // Only cull the street through opaque interior walls, never through the lobby door.
  const enclosed=insideFlat()&&eyePos.y>25.9&&eyePos.y<28.65&&eyePos.x< -3.4&&eyePos.x> -15.7&&eyePos.z<-.4&&eyePos.z> -9.45
  const stairs=!onRoof()&&Math.abs(eyePos.x)<3.3&&eyePos.z<-.45&&eyePos.z> -8.3&&
   (eyePos.y>2.88||camera.matrixWorld.elements[10]>.85)
  town.occlude(enclosed||stairs)
  updateFacade(camera.position,visibleArea)
  upperFloors.visible=!low||Math.max(feet.y,camera.position.y)>2.6||Math.abs(feet.x)<5&&feet.z<1
  const refresh=env(delta,camera,feet,torch||night.active,level,climate.rain,climate.period,low,gesture,peers,budget.shadowInterval)
  renderCrowd(camera,avatar,low,delta,rig.close,ball,refresh)
  if(notice<=0)msg('#notice',!entry&&feet.y<1&&feet.z>-.18&&feet.z<3.3&&Math.abs(feet.x)<1.15?'Fiszu · Haracz za wejście do 43 · 2 zł':'')
  el('#score').hidden=!sport.playing&&!party.active
  msg('#score',party.active?party.status+(touch?'':'  ·  X Wyjdź'):lobby.active?'Niebiescy '+sport.score+' Czerwoni':'MY   '+sport.score+'   ONI')
  const inClub=feet.z>12&&feet.z<22&&feet.x< -21&&feet.x> -33
  const shop=feet.x>17&&feet.x<27&&feet.z>.4&&feet.z<8.4
  const roomName=venue(feet.x,feet.y,feet.z)
  climate.update(feet,clock,delta,inside()||inClub||shop||!!roomName)
  const address=entry?.[0]??'Łucznicza 43'
  if(lobby.active&&!lobby.meetingAt(roomId())){
   const next=tour.find((_,i)=>!(visited&(1<<i)))
   msg('#roomBadge',(sport.playing?(red(lobby.slot)?'Czerwoni':'Niebiescy'):next?'Razem · '+next[0]:'Trasa ✓')+' · '+lobby.players.size+'/5')
  }
  msg('#place',inDisco()?'DOMÓWKA · 29':below()?'PIWNICA · 43':onRoof()?'DACH 43 · IMPREZA':party.active?'SYLWESTER · 96/97':stats?backend+' · '+fps+' FPS · '+(1000/Math.max(1,fps)).toFixed(1)+' ms':fleet.moving?fleet.goals[fleet.index]![0]+' · '+fleet.kmh+' km/h':shop?'ANKA':inClub?'PUB uFISZA':insideFlat()?'MIESZKANIE 37':atPitch()?'BOISKO':Math.abs(feet.x)<4&&feet.z<0&&feet.z>-13?(entry?address.toUpperCase():'KLATKA 43')+'  /  '+(level?'PIĘTRO '+level:'PARTER'):roomName||(entrance()||undefined)?.[0]||streetLabel||streetName(feet.x,feet.z)|| (Math.hypot(feet.x-187.7,feet.z+332.3)<18?'SP 35':seasons[climate.season]!.toUpperCase()+' · ŁUCZNICZA'))
  const doorGoal=entrance(),vehicle=entry?-1:fleet.near(feet)
  const localAction=city.action(yard.neighbours96.distance)
  const nearbyAction=localAction==='Usiądź'?yard.neighbours96.action||localAction:localAction||yard.neighbours96.action
  const act=night.active?'Łom':selectedTalk(false)||(party.active?party.action:climate.active?'':sport.playing?'Odbiór':fleet.moving?'Wysiądź':climate.sledding?'Slalom':city.riding||city.sitting?city.action():party.near?'Sylwek':buildingAction()||(entry&&atDoor()?'Wyjdź':doorGoal?doorGoal[0]:atSled()&&!lobby.active?'Sanki':vehicle>=0?(fleet.states[vehicle][0]>=0?'Zajęty':fleet.goals[vehicle]![0]):yard.action()||nearbyAction||(atDoor()&&!inReach()?(open?'Zamknij':'Otwórz'):atPitch()?'Mecz 3×3':'')))
  if(touch){
   el('#keyShiftLeft').hidden=stick.autoSprint||fleet.moving||climate.sledding||city.riding||city.sitting
   el('#keySpace').hidden=climate.sledding
   el('#keyControlLeft').hidden=fleet.moving||climate.sledding
   el('#keyKeyG').setAttribute('aria-pressed',String(rig.mode===4))
   msg('#keyKeyG',rig.mode===4?'Wróć':'Z góry')
   msg('#keyControlLeft',motor.speed>5.3&&!city.riding?'Wślizg':'Kucnij')
   msg('#keySpace',fleet.moving?'Hamuj':'Skok')
   el('#keyKeyE').hidden=climate.sledding
   msg('#keyKeyE',lobby.guest&&act==='Mecz 3×3'?'Czekaj na start':act.replace('Rozmawiaj · ','').replace('Wsiądź na rower','Rower')||(climate.active?'Akcja':'Gesty'))
   for(const id of ['#keyL','#keyR','#keyKeyR'])el(id).hidden=night.active||party.active||fleet.moving||climate.active||!atPitch()||city.riding||((sport.playing||lobby.guest)&&id==='#keyKeyR')
  }
  const prompt=act&&!sport.playing?(touch?'':('E   '+act)):atDoor()&&!inReach()?'E   '+(open?'Zamknij drzwi':'Otwórz drzwi')
    :atPitch()&&!sport.playing?'E   Zagraj 3 na 3'
    :clock<9&&feet.lengthSq()<100&&!yard.speaking&&!inside()&&!atPitch()?(touch?'Dotknij ziemi, aby podejść':'Kliknij, aby iść · 2× bieg · PPM stop'):''
  const socialName=socialAllowed()&&yard.neighbours96.socialName
  if(touch)el('#keyKeyY').hidden=night.active||!socialName
  msg('#action',climate.active?climate.progress:hints&&!city.riding&&!city.sitting?touch&&prompt.startsWith('E ')?'':prompt+(!touch&&socialName?' · Y   '+socialName+' · Wybór':''):'')
  msg('#guide',night.active?'E / LPM  Łom  ·  X  Wyjdź':party.active?'E  Odpal rakietę   ·   X  Wyjdź z pokazu':fleet.moving?'W/S  Gaz i hamulec · A/D  Skręt · G  Z góry · E  Wyjście':climate.active?'Esc  Menu wydarzenia':atPitch()?'LPM  Strzał   ·   PPM  Podanie   ·   '+(sport.playing?'E  Odbiór':'R  Przywołaj piłkę')+'   ·   V  Kamera':'Q  Cele   ·   Z  Gesty   ·   E  Akcja   ·   V  Kamera   ·   G  Z góry   ·   Kółko  Zoom   ·   Esc  Menu')
  guideShot(camera,ball,yaw,charge,sport.playing?(red(lobby.slot)?-1:1):0)
  if(touch&&atPitch()){
   const ready=ballInReach()&&(lobby.guest||sport.canKick)
   el('#keyL').classList.toggle('ready',ready)
   el('#keyR').classList.toggle('ready',ready)
  }
  if(prepareOnly)return
  if(params.has('qa'))renderer.info.reset()
  if(traceFrames)renderStart=performance.now()
  renderer.render(scene,camera)
 }
 const traceFrames=params.has('qa')&&params.has('profile')
 let renderStart=0
 let missedFrames=0
 document.addEventListener('visibilitychange',()=>{
  prev=performance.now()
  elapsed=0;last.copy(feet);lastYaw=yaw;lastGait=gait
  sec=count=missedFrames=0
  if(document.hidden){
   tap=undefined;keys.clear();walkingTarget.stop()
   if(playing)menu(true)
   void saveGame.flush()
  }
 })
 function frame(now:number){
  requestAnimationFrame(frame)
  const diff=Math.max(0,now-prev);prev=now
  if(elevator.active){
   elevator.update(Math.min(.15,diff*.001))
   if(elevator.active)renderer.render(elevator.studio,elevator.lens)
   return
  }
  if(clothes.open){
   clothes.preview(Math.min(.05,diff/1000))
   renderer.render(clothes.studio,clothes.lens)
   return
  }
  if(!playing)return
  const activeNow=sport.playing||night.active||party.active||climate.active
  if(now>savingAt||activeNow!==previousActivity){
   savingAt=now+(activeNow?750:3500);checkpoint()
   previousActivity=activeNow
  }
  if(params.has('qa')){frames.push(diff);if(frames.length>12000)frames.shift()}
  if(diff>500){count=sec=missedFrames=0}
  else{sec+=diff;count++;if(low&&diff>42)missedFrames++}
  if(sec>=1000){
   fps=Math.round(count*1000/sec);count=sec=0
   if(budget.sample(fps,missedFrames))resize()
   missedFrames=0
  }
  const delta=Math.min(.12,diff*.001)
  // Bound catch-up work after a stall without changing the fixed physics step.
  elapsed+=low?Math.min(delta,4*dt):delta
  const start=traceFrames?performance.now():0
  while(elapsed>=dt&&playing){tick();elapsed-=dt}
  const simulated=traceFrames?performance.now():0
  draw(delta)
  if(traceFrames){
   const end=performance.now()
   if(end-start>16||diff>50)console.log('frame-ms', ...[diff,simulated-start,renderStart-simulated,end-renderStart].map(Math.round))
  }
 }
 el('#online').addEventListener('close',()=>{seasonUI();el('#quit').hidden=!sport.playing||lobby.guest})
 shade.apply(scene)
 // Queue programs before the very first WebGL draw, otherwise the driver
 // synchronously links the menu's materials one at a time.
 world.step();restoreWorld();seasonUI();draw(0,true)
 performance.mark('boot-scene')
 // WebGL links new material variants synchronously on first sight. Warm the
 // whole visible district before play, including objects behind the camera.
 if(backend==='WebGL 2'){
  msg('#status','Przygotowywanie materiałów osiedla…')
  const culled:T.Object3D[]=[]
  // Nearby nameplates are normally hidden until the player approaches.
  const hidden:T.Object3D[]=[]
  scene.traverse(o=>{
   if(o.userData.warmup&&!o.visible){hidden.push(o);o.visible=true}
  })
  scene.traverseVisible(o=>{if(o.frustumCulled){culled.push(o);o.frustumCulled=false}})
  let progress=0
  try{await renderer.compileAsync(scene,camera,null,event=>{
   if(!event.total)return
   const percent=Math.floor(20*event.loaded/event.total)*5
   if(percent>progress){
    progress=percent
    msg('#status','Materiały osiedla · '+percent+'%')
   }
  })}
  catch(error){console.warn('Shader warmup',error)}
  finally{
   for(const o of culled)o.frustumCulled=true
   for(const o of hidden)o.visible=false
  }
 }
 performance.mark('boot-shaders')
 msg('#status','Ustawianie kamery…')
 // compileAsync links shaders but does not exercise every instance buffer.
 // Draw a small overview from the pitch before showing the menu. Keep the
 // same camera and target so the driver can reuse the render pipelines.
 if(low&&backend==='WebGL 2'){
  // Upload every near OSM cell in the small warmup pass, including the
  // trees behind the camera. Restore independent culling before play.
  const cells:T.Object3D[]=[]
  scene.traverseVisible(o=>{if(o.userData.treeCell&&o.frustumCulled){cells.push(o);o.frustumCulled=false}})
  const viewport=renderer.getViewport(new T.Vector4())
  const fov=camera.fov,aspect=camera.aspect
  const position=camera.position.clone(),orientation=camera.quaternion.clone()
  try{
   camera.position.set(-19,1.65,30)
   camera.lookAt(-44,9,30)
   camera.aspect=2;camera.fov=78;camera.updateProjectionMatrix()
   updateDetail(camera,true)
   env(0,camera,feet,false,0,climate.rain,climate.period,true)
   renderCrowd(camera,avatar,true,0,rig.close,sport.sync(1))
   renderer.setViewport(0,0,96,48)
   renderer.render(scene,camera)
  }finally{
   for(const cell of cells)cell.frustumCulled=true
   renderer.setViewport(viewport)
   camera.position.copy(position);camera.quaternion.copy(orientation)
   camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
   updateDetail(camera,true)
  }
 }
 // On mobile the first playable frame doubles as the menu background.
 // Keep its shadow map and full-size render target when the player taps Go.
 started=true
 try{
  if(!resuming)tick()
  draw(0)
 }finally{
  started=false
 }
 if(!low)draw(0)
 performance.mark('game-ready')
 el('#go').addEventListener('pointerdown',()=>{
  pauseAudio(true);unlock()
 },{once:true})
 el('#room').removeAttribute('disabled')
 el('#dress').removeAttribute('disabled')
 msg('#status',backend+'    /    '+ 'Łucznicza 43 · Szczecin')
 msg('#go',resuming?'Kontynuuj grę':'Wejdź na osiedle')
 el('#go').removeAttribute('disabled')
 el('#go').onclick=()=>{
  run()
  if(!lobby.active&&below()&&gameStorage.getItem('table96')){
   menu(true);el('#menu').hidden=true
   import('./tables').then(({pendingTable,tables})=>{
    const kind=pendingTable()
    if(kind)tables(kind,lobby,run)
    else run()
   }).catch(()=>{run();notify('Nie udało się wznowić partii')})
  }
 }
 if(resuming){
  menu(true)
  msg('#subtitle',resumeCaption)
 }
 if(saveGame.status==='recovered')msg('#status','Przywrócono poprzedni zapis')
 if(saveGame.status==='error')msg('#status','Nie można zapisać gry na tym urządzeniu')
 if(params.get('entrance')==='43'){warp(0,0,-1.7);menu(false)}
 const probe=params.has('qa')?soleProbe():undefined
 function contactHeight(x:number,z:number){
  if(onRoof())return deckHeight(x,z)
  if(inDisco())return 20.16
  if(below())return -8
  if(inside())return insideFlat()?9*floorHeight:stairContact(x,feet.y,z)
  return Math.max(streetHeight(x,z),hillSurface(x,z))
 }
 if(probe)Object.assign(window,{stepSample:()=>({
  phase:avatar.userData.gait??gait,ground,feet:feet.toArray(),capsule:body.translation().y,
  shoes:probe(avatar,contactHeight)
 })})
 if(params.has('qa'))Object.assign(window,{qa:{flushSave:()=>saveGame.flush(),project:(x:number,y:number,z:number)=>new T.Vector3(x,y,z).project(camera).toArray(),soles:()=>probe!(avatar,streetHeight),music:()=>city.musicState,stream:town.metrics,metrics:()=>({calls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles}),warp,look:(angle:number)=>{pitch=angle},run:()=>menu(false),clear:()=>frames.length=0,state:()=>({guard:{...city.guard.state},night:night.active?night.state:null,meeting:lobby.meetingAt(roomId()),visiblePeers:peers.map(m=>m.visible),walkTarget:walkingTarget.target,modelY:avatar.position.y,streetHeight:streetHeight(feet.x,feet.z),party:party.state,period:climate.period,film,gesture,skid:avatar.userData.skid,yard:yard.state,outfit:clothes.selected,visited,slot:lobby.slot,clients:Array.from(lobby.players),season:climate.season,event:climate.active,checkpoint:climate.checkpoint,address:entry?.[0],vehicles:fleet.states,vehicle:fleet.index,x:feet.x,y:feet.y,z:feet.z,third:rig.mode!==0,ground,vy,crouch,facing:motor.facing,speed:motor.speed,mode:rig.mode,zoom:rig.zoomFactor,arm:rig.distance,orbit:rig.orbit,fov:camera.fov,yaw,pitch,leaving,riding:city.riding,sitting:city.sitting,hidden:city.hidden,open,playing:sport.playing,score:sport.score,ball:sport.ball.translation(),backend,frames})}})
 requestAnimationFrame(frame)
}
init().catch(e=>{console.error(e);msg('#status','Problem z grafiką · '+e.message)})
