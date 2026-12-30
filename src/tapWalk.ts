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
  origin.set(a.x,Math.max(base,hillSurface(a.x,a.z))+.94,a.z)
  offset.set(b.x-a.x,0,b.z-a.z)
  if(offset.lengthSq()<.0001)return true
  return !world.castShape(origin,rot,offset,probe,0,1,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,player)
 }
 function stop(){
  marker.visible=false;search=undefined;path=[];index=0;best=Infinity;stall=0
 }
 function select(x:number,y:number){
  camera.updateMatrixWorld()
  picker.setFromCamera(uv.set(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  const {origin,direction}=picker.ray
  const ray=new R.Ray(origin,direction)
  const hit=world.castRayAndGetNormal(ray,90,true,R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,player)
  if(!hit||hit.normal.y<.68){notice('Wskaż podłoże');return}
  const dest=ray.pointAt(hit.timeOfImpact)
  const distance=Math.hypot(dest.x-feet.x,dest.z-feet.z)
  if(distance<.28||(marker.visible&&marker.position.distanceTo(dest)<.42)){stop();return}
  if(distance>55){notice('Wybierz bliższe miejsce');return}
  const slope=hillSurface(dest.x,dest.z)||hillSurface(feet.x,feet.z)
  const stairs=stairRoute(feet,dest)
  if(!stairs&&!slope&&Math.abs(dest.y-feet.y)>1.55){notice('Wskaż miejsce na tym piętrze');return}
  stop()
  marker.quaternion.setFromUnitVectors(up,new T.Vector3().copy(hit.normal))
  marker.position.copy(dest).addScaledVector(hit.normal,.066)
  marker.visible=true
  base=feet.y<.2||slope?0:feet.y
  const end={x:dest.x,z:dest.z}
  if(stairs)path=stairs
  else if(slope||Math.abs(dest.y-feet.y)>.24)path=[end]
  else search=detour({x:feet.x,z:feet.z},end,clear)
 }
 function drive(dt:number,wish:T.Vector3,speed:number,grip:number){
  if(!marker.visible)return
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
  if(last&&d<.15){stop();return}
  if(d<best-.035){best=d;stall=0}
  else if((stall+=dt)>.85){stop();notice('Przejście zablokowane');return}
  const pace=Math.min(speed,Math.sqrt(2*18*grip*Math.max(.01,d-.09)),last?speed:2.9)
  wish.set(dx*pace/d,0,dz*pace/d)
 }
 return {select,stop,drive,get active(){return marker.visible},get target(){return marker.visible?marker.position.toArray():null}}
}
