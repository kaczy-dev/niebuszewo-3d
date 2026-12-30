import * as T from 'three'
import type {Goal} from './street'

export function vehicles(scene:T.Scene){
 const car=new T.Group(),scooter=new T.Group()
 scene.add(car,scooter)
 const cube=new T.BoxGeometry()
 const black=0x202327,paint=0xb2341d,chrome=0xbbbdba,orange=0xff7300
 const materials=new Map<number,T.MeshStandardMaterial>()
 function material(color:number){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,metalness:.28,roughness:.43}))
  return materials.get(color)!
 }
 function part(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  const m=new T.Mesh(cube,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;g.add(m);return m
 }
 function wheel(g:T.Group,x:number,z:number,r:number,w:number){
  for(const s of [1,.61,.29]){
   const m=new T.Mesh(new T.CylinderGeometry(r*s,r*s,w*(1.15-s*.15),24),material(s===1?black:s>.5?chrome:0x55585a))
   m.rotation.z=Math.PI/2;m.position.set(x,r,z);m.castShadow=true;g.add(m)
  }
 }
 part(car,0,.59,0,1.52,.62,3.33,paint)
 part(car,0,.92,0,1.49,.08,3.24,paint)
 part(car,0,1.18,.16,1.37,.55,1.81,0x263e48)
 part(car,0,1.49,.16,1.46,.1,1.91,paint)
 for(const s of [-1,1]){
  part(car,0,.39,s*1.7,1.57,.14,.13,black)
  part(car,0,.57,s*1.68,.54,.15,.035,0xeeeecc)
  part(car,0,1.17,.16+s*1,1.35,.61,.07,0x375261).rotation.x=-s*.39
  part(car,s*.696,1.21,.21,.048,.55,.09,paint)
  part(car,s*.765,.81,.07,.03,.046,.2,chrome)
  part(car,s*.81,1,-.66,.19,.12,.1,black)
  part(car,s*.53,.71,-1.68,.33,.2,.04,0xffe2a8)
  part(car,s*.58,.73,1.68,.23,.21,.04,0xff3d1a)
  for(const end of [-1,1]){
   part(car,s*.68,1.19,.16+end,.08,.61,.1,paint).rotation.x=-end*.39
   wheel(car,s*.71,end*1.05,.31,.19)
  }
 }
 part(scooter,0,.14,0,.23,.091,.93,black)
 part(scooter,0,.19,0,.21,.027,.85,orange)
 part(scooter,0,.66,-.41,.066,1.11,.066,black).rotation.x=.17
 part(scooter,0,.99,-.358,.071,.18,.072,orange).rotation.x=.17
 part(scooter,0,1.19,-.32,.68,.054,.054,black)
 for(const s of [-1,1]){
  wheel(scooter,0,s*.54,.144,.097)
  part(scooter,0,.18,s*.47,.11,.06,.22,orange)
 }
 car.position.set(-42,.03,4);scooter.position.set(4,.03,2)
 const goals:Goal[]=[['Samochód',-42,4],['KuKirin',4,2]]
 const models=[car,scooter]
 let index=-1,speed=0,heading=0,steer=0
 function near(p:T.Vector3){return models.findIndex((m,i)=>p.distanceTo(m.position)<(i?1.52:2.45))}
 function mount(i:number){
  index=i;speed=steer=0
  if(i>=0)heading=models[i]!.rotation.y
 }
 function drive(gas:number,turn:number,dt:number,move:T.Vector3,braking=false){
  const target=T.MathUtils.clamp(gas,-1,1)*(gas<0?4:index?8:16)
  speed=T.MathUtils.damp(speed,braking?0:target,braking?9:gas*speed<0?6:gas?1.4:2.7,dt)
  steer=T.MathUtils.damp(steer,T.MathUtils.clamp(turn,-1,1),10,dt)
  heading-=steer*T.MathUtils.clamp(speed*.45,-1,1)*dt*(index?2.45:1.55)
  move.set(-Math.sin(heading)*speed*dt,0,-Math.cos(heading)*speed*dt)
  return heading
 }
 function sync(pos:T.Vector3,viewYaw=heading){
  if(index<0)return
  const m=models[index]!,g=goals[index]!
  m.position.copy(pos);m.rotation.y=viewYaw;g[1]=pos.x;g[2]=pos.z
 }
 function contact(actual:number){
  if(actual<Math.abs(speed)*.55)speed=Math.sign(speed)*actual
 }
 return {contact,goals,mount,near,drive,sync,get index(){return index},get moving(){return index>=0},get kmh(){return Math.round(Math.abs(speed)*3.6)}}
}
