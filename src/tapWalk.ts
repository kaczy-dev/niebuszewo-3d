import {stairRoute} from './stairRoute'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {detour,type Point} from './detour'
import {hillSurface} from './support'

export function tapWalk(scene:T.Scene,camera:T.PerspectiveCamera,world:R.World,player:R.Collider,
 feet:T.Vector3,notice:(text:string)=>void){
 const marker=new T.Mesh(new T.RingGeometry(.235,.31,36),new T.MeshBasicMaterial({
  color:0xffc350,side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.95,depthWrite:false
 }))
 marker.name='Cel marszu';marker.visible=false;marker.userData.warmup=true;scene.add(marker)
 const picker=new T.Raycaster(),uv=new T.Vector2(),up=new T.Vector3(0,0,1)
 const probe=new R.Capsule(.44,.305),rot=new T.Quaternion(),offset=new T.Vector3()
 const origin=new T.Vector3()
 let search:ReturnType<typeof detour>|undefined,path:Point[]=[],index=0
 let best=Infinity,stall=0,base=0
 const clear=(a:Point,b:Point)=>{
  origin.set(a.x,(base<0?base:Math.max(base,hillSurface(a.x,a.z)))+.94,a.z)
  offset.set(b.x-a.x,0,b.z-a.z)
  if(offset.lengthSq()<.0001)return true
  return !world.castShape(origin,rot,offset,probe,0,1,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,player)
 }
 let resident:T.Group|undefined,focus:T.Group|undefined,hallId:string|undefined
 function currentFocus(){
  if(focus&&(!focus.visible||focus.userData.hallResident!==hallId||
     Math.abs(feet.y-focus.position.y)>(hallId?.48:.6)||
     (!marker.visible&&feet.distanceToSquared(focus.position)>(hallId?1.6:2.1)**2)))stop()
  return focus
 }
 function stop(){
  focus=resident=hallId=undefined
  marker.visible=false;search=undefined;path=[];index=0;best=Infinity;stall=0
 }
 function arrive(){
  const actor=currentFocus()
  stop()
  if(actor){
   focus=actor;hallId=actor.userData.hallResident
   if(!currentFocus())notice('Sąsiad się oddalił')
  }
 }
 function select(x:number,y:number,locals?:T.Group[]){
  camera.updateMatrixWorld()
  picker.setFromCamera(uv.set(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  const {origin,direction}=picker.ray
  const ray=new R.Ray(origin,direction)
  const hit=world.castRayAndGetNormal(ray,90,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,player)
  if(locals){
   const low=new T.Vector3(),high=new T.Vector3(),point=new T.Vector3()
   let selected:T.Group|undefined,limit=Math.min(24,hit?.timeOfImpact??90)
   for(const actor of locals){
    if(!actor.visible||Math.abs(actor.position.y-feet.y)>.6)continue
    low.copy(actor.position);low.y+=.32
    high.copy(actor.position);high.y+=1.55*actor.scale.y
    if(picker.ray.distanceSqToSegment(low,high,point)>.34**2)continue
    const d=point.distanceTo(origin)
    if(d<limit){limit=d;selected=actor}
   }
   if(selected){
    const cancel=currentFocus()===selected
    stop()
    if(cancel)return
    const pos=selected.position
    hallId=selected.userData.hallResident
    base=hallId?pos.y:0
    focus=selected
    if(feet.distanceTo(pos)<(hallId?1.48:2.1)&&clear(feet,pos))return
    const approach=feet.clone().sub(pos).setY(0).setLength(hallId?1.14:1.38)
    const target=approach.clone().add(pos)
    if(hallId){
     // Keep the destination on this landing, clear of the stair opening
     // and of other residents. Prefer a direct route around the lift.
     let found=false
     for(const angle of [0,.62,-.62,1.24,-1.24,1.86,-1.86,2.48,-2.48,Math.PI]){
      target.copy(approach).applyAxisAngle(T.Object3D.DEFAULT_UP,angle).add(pos)
      if(Math.abs(target.x)>2.94||(pos.z<-6?target.z< -8.3||target.z> -6.68:target.z< -3.04||target.z>-.42))continue
      if(locals.some(a=>a!==selected&&a.visible&&a.position.distanceToSquared(target)<.67**2))continue
      if(clear(feet,target)&&clear(target,pos)){found=true;break}
     }
     if(!found){stop();notice('Podejdź z drugiej strony');return}
    }
    resident=selected
    marker.position.copy(target);marker.position.y+=.065
    marker.quaternion.setFromUnitVectors(up,new T.Vector3(0,1,0))
    marker.visible=true
    search=detour({x:feet.x,z:feet.z},target,clear)
    return
   }
  }
  if(!hit||hit.normal.y<.68){notice('Wskaż podłoże');return}
  const dest=ray.pointAt(hit.timeOfImpact)
  const distance=Math.hypot(dest.x-feet.x,dest.z-feet.z)
  if(distance<.28||(marker.visible&&marker.position.distanceTo(dest)<.42)){stop();return}
  if(distance>55){notice('Wybierz bliższe miejsce');return}
  const slope=hillSurface(dest.x,dest.z)||hillSurface(feet.x,feet.z)
  const stairs=stairRoute(feet,dest)
  // The basement is under the outdoor streets. Probe its own floor and
  // cross the ramp at the centre, clear of the handrails and flanking crates.
  const cellar=feet.y< -4&&dest.y< -4
  const onRamp=(p:{x:number,z:number})=>Math.abs(p.x)<1&&p.z> -19.56
  const descend=cellar&&onRamp(feet),ascend=cellar&&onRamp(dest)
  if(!stairs&&!slope&&!descend&&!ascend&&Math.abs(dest.y-feet.y)>1.55){notice('Wskaż miejsce na tym piętrze');return}
  stop()
  marker.quaternion.setFromUnitVectors(up,new T.Vector3().copy(hit.normal))
  marker.position.copy(dest).addScaledVector(hit.normal,.066)
  marker.visible=true
  base=cellar?-8:feet.y<.2||slope?0:feet.y
  const end={x:dest.x,z:dest.z}
  if(descend||ascend){
   const landing={x:0,z:-20.06}
   if(descend&&ascend)path=[end]
   else if(descend)search=viaRamp(landing,end,true)
   else search=viaRamp(landing,end,false)
  }
  else if(stairs)path=stairs
  else if(slope||Math.abs(dest.y-feet.y)>.24)path=[end]
  else search=detour({x:feet.x,z:feet.z},end,clear)
 }
 function* viaRamp(landing:Point,end:Point,down:boolean):Generator<void,Point[]>{
  const floor=yield* detour(down?landing:{x:feet.x,z:feet.z},down?end:landing,clear)
  if(!floor.length)return []
  return down?[landing,...floor]:[...floor,end]
 }
 function drive(dt:number,wish:T.Vector3,speed:number,grip:number){
  if(!marker.visible)return
  if(resident&&!currentFocus()){notice('Sąsiad się oddalił');return}
  if(search){
   const until=performance.now()+1.3
   for(let i=0;i<8;i++){
    const step=search.next()
    if(step.done){
     path=step.value;search=undefined
     if(!path.length){stop();notice('Nie ma przejścia');return}
     break
    }
    if(performance.now()>until)return
   }
   if(search)return
  }
  while(index<path.length-1&&Math.hypot(path[index].x-feet.x,path[index].z-feet.z)<.32){
   index++;stall=0;best=Infinity
  }
  const p=path[index],dx=p.x-feet.x,dz=p.z-feet.z,d=Math.hypot(dx,dz)
  const last=index===path.length-1
  if(last&&d<.15){arrive();return}
  if(d<best-.035){best=d;stall=0}
  else if((stall+=dt)>.85){stop();notice('Przejście zablokowane');return}
  const pace=Math.min(speed,Math.sqrt(2*18*grip*Math.max(.01,d-.09)),last?speed:2.9)
  wish.set(dx*pace/d,0,dz*pace/d)
 }
 return {select,stop,drive,get resident(){return resident},get focus(){return currentFocus()},get active(){return marker.visible},get target(){return marker.visible?marker.position.toArray():null}}
}
