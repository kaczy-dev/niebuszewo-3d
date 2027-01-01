import * as T from 'three'
import R from '@dimforge/rapier3d-compat'

const clamp=T.MathUtils.clamp
const damp=T.MathUtils.damp
const labels=['Z oczu','Za plecami','Znad ramienia','Szeroki','Z góry']
// Closed-form critical damping. Carry velocity across input samples, but
// brake on reversal so the camera never travels against the fingers.
class ZoomSpring {
 velocity=0
 step(value:number,target:number,dt:number){
  const gap=value-target
  if(gap*this.velocity>=0)this.velocity=0
  const rate=24,decay=Math.exp(-rate*dt)
  const c=this.velocity+rate*gap
  const remaining=(gap+c*dt)*decay
  if(remaining*gap<=0||Math.abs(remaining)<.00001){
   this.velocity=0
   return target
  }
  this.velocity=(this.velocity-rate*c*dt)*decay
  return target+remaining
 }
}
export function cameraRig(camera:T.PerspectiveCamera,world:R.World,player:R.Collider){
 const probe=new R.Ball(.16),rotation=new T.Quaternion(),offset=new T.Vector3()
 const settings={sensitivity:100,inverted:false,bob:true}
 try{
  const prefs=JSON.parse(localStorage.getItem('camera96')||'{}')
  if(Number.isFinite(prefs.sensitivity))settings.sensitivity=clamp(prefs.sensitivity,30,200)
  settings.inverted=prefs.inverted===true;settings.bob=prefs.bob!==false
 }catch{}
 const save=()=>{try{localStorage.setItem('camera96',JSON.stringify(settings))}catch{}}
 const sensitivity=document.querySelector<HTMLInputElement>('#sensitivity')!
 const percent=document.querySelector('#percent')!
 sensitivity.value=String(settings.sensitivity)
 const show=()=>percent.textContent=sensitivity.value+'%'
 show()
 sensitivity.oninput=()=>{settings.sensitivity=Number(sensitivity.value);show();save()}
 for(const key of ['inverted','bob'] as const){
  const check=document.querySelector<HTMLInputElement>('#'+key)!
  check.checked=settings[key];check.onchange=()=>{settings[key]=check.checked;save()}
 }
 let mode=1,foot=1,ride=1,mounted=false,car=false
 const previous=[1,1]
 let releaseDelay=0,compressed=false
 let shotLift=0,arm=0,side=1,orbit=0,hold=0,fov=73,heading=0,close=true
 const boom=new ZoomSpring(),lens=new ZoomSpring()
 const zooms=[1,1,1,1,1]
 const title=()=>car?['Z dachu','Za autem','Z boku','Szeroki','Z góry'][mode]:labels[mode]
 function context(driving:boolean,auto:boolean){
  if(driving!==mounted){
   mounted=driving;mode=mounted?ride:foot;snap()
  }
  car=auto
 }
 function snap(){
  boom.velocity=lens.velocity=0
  orbit=hold=arm=releaseDelay=0
  compressed=false
 }
 function select(n:number){
  boom.velocity=lens.velocity=0
  compressed=false;releaseDelay=0
  if(mode!==4)previous[Number(mounted)]=mode
  mode=(n+labels.length)%labels.length
  if(mounted)ride=mode
  else foot=mode
  return title()
 }
 function zoom(amount:number){
  zooms[mode]=clamp(zooms[mode]*Math.exp(amount),mode===0?.8:.6,mode===0?3:2)
  return title()+' · '+zooms[mode].toFixed(2).replace('.',',')+'×'
 }
 function reset(){
  orbit=hold=0;side=1;zooms[mode]=1
 }
 function rotate(dx:number,dy:number){
  const factor=settings.sensitivity*.01*Math.min(1,1/zooms[mode])
  if(!mounted)hold=1.35
  if(mounted){
   orbit=T.MathUtils.euclideanModulo(orbit-dx*factor+Math.PI,2*Math.PI)-Math.PI
   hold=1.5
  }
  return {yaw:mounted?0:-dx*factor,pitch:dy*factor*(settings.inverted?1:-1)}
 }
 // Automatic routes use world-space directions. Spring only on those routes
 // so that strafing by hand never turns into a circle as heading changes.
 function follow(yaw:number,facing:number,dt:number){
  if(hold>0||mounted||mode!==1||dt<=0)return 0
  const difference=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))
  return clamp(damp(0,difference,3.8,dt),-1.85*dt,1.85*dt)
 }
 function update(eye:T.Vector3,yaw:number,pitch:number,dt:number,field:boolean,rear:boolean,motionFov=0,charging=false){
  hold-=dt
  if(hold<=0)orbit=damp(orbit,0,5,dt)
  heading=yaw+(rear?Math.PI:orbit)
  const zoom=zooms[mode]
  const targetFov=mode===0?73/zoom:mode===2?62:mode===4?57:73
  const speedEffect=mode===4?0:motionFov*(1-T.MathUtils.smoothstep(zoom,1,1.3))
  fov=lens.step(fov,targetFov+speedEffect,dt)
  if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
  camera.position.copy(eye)
  if(car)camera.position.y+=.23
  const overhead=mode===4
  const followBall=mode===1&&field&&!mounted&&!rear
  shotLift=followBall?damp(shotLift,charging?1:0,charging?10:5,dt):0
  const tilt=overhead?clamp(-1.22+pitch*.4,-1.53,-.85):clamp(pitch,-1.25,1.22)
  camera.rotation.set(mode===0?pitch:tilt,heading,0,'YXZ')
  close=mode===0
  if(close){arm=0;return}
  const distance=(car?[0,6.6,5.1,10,14]:[0,4,2.1,7.5,11])[mode]/zoom
  const portrait=Math.min(1,Math.max(0,(1-camera.aspect)*2))
  const framing=distance*(1+portrait*(overhead?.24:.42))
  const reach=car?Math.max(3.9,framing):framing
  const across=mode===2?side*(car?.43:.34)*Math.min(1,camera.aspect):field&&!mounted&&mode===1?.16*Math.min(1,camera.aspect):0
  const lift=overhead?0:field&&!mounted?.51:mode===2?.14:.27
  // Orbit up around the player before the obstruction sweep. Keep the same
  // point framed instead of pitching down independently of the camera arm.
  const extra=shotLift>.001?shotLift*clamp(1.09-Math.atan2(lift-Math.sin(tilt),Math.cos(tilt)),0,.62):0
  camera.getWorldDirection(offset).negate()
  offset.y+=lift
  offset.x+=Math.cos(heading)*across;offset.z-=Math.sin(heading)*across
  offset.normalize()
  if(extra>0){
   const angle=Math.asin(offset.y)+extra
   const scale=Math.cos(angle)/Math.hypot(offset.x,offset.z)
   offset.x*=scale;offset.z*=scale;offset.y=Math.sin(angle)
  }
  // Sweep a volume so the near plane also clears corners and door frames.
  // Protect near-plane corners on wide phones, including when zoomed out.
  const halfHeight=camera.near*Math.tan(camera.fov*Math.PI/360)
  probe.radius=Math.max(.16,Math.hypot(camera.near,halfHeight,halfHeight*camera.aspect))
  // Sweep the entire interpolated arm, including the part still behind
  // the new zoom target. Only a physical obstruction may snap it inward.
  const next=releaseDelay>0&&reach>=arm?arm:boom.step(arm,reach,dt)
  const hit=world.castShape(camera.position,rotation,offset,probe,0,next,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,player)
  const limit=hit?Math.max(0,hit.time_of_impact-.025):next
  // Pull in instantly, but let a thin door jamb pass before easing back.
  // Hysteresis prevents repeated avatar flashes on the visibility boundary.
  if(hit&&limit<arm-.035)releaseDelay=.08
  else releaseDelay=Math.max(0,releaseDelay-dt)
  if(hit||releaseDelay>0)boom.velocity=0
  arm=limit
  compressed=arm<(car?2:.62)+(compressed?.13:0)
  close=compressed
  if(close){camera.rotation.x=pitch;return}
  camera.position.addScaledVector(offset,arm)
  camera.rotation.x-=Math.min(1,arm/2)*(lift*(.47+portrait*.36)+extra)
 }
 return {context,follow,select,overhead:()=>select(mode===4?previous[Number(mounted)]:4),zoom,rotate,update,reset,swap(){side*=-1;return select(2)+(side<0?' · lewe':' · prawe')},
  get mode(){return mode},get heading(){return heading},get bob(){return settings.bob},
  get close(){return close},get zoomFactor(){return zooms[mode]},get distance(){return close?0:arm},
  get orbit(){return orbit},snap}
}
