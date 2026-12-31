import {rigidParts} from './rigidParts'
import * as T from 'three'
import type {Goal} from './street'

export type VehicleState=[owner:number,x:number,y:number,z:number,yaw:number]
export function validFleet(rows:unknown):rows is VehicleState[]{
 return Array.isArray(rows)&&rows.length===3&&rows.every(row=>
  Array.isArray(row)&&row.length===5&&row.every(v=>Number.isFinite(v)&&Math.abs(v)<20000)&&
  [-1,0,1,2,3,4].includes(row[0])&&Math.abs(row[1])<=13500&&row[2]>=-5&&row[2]<40&&row[3]>=-18000&&row[3]<=9200
 )&&rows.every(([id],i)=>id===-1||rows.findIndex(row=>row[0]===id)===i)
}

export function vehicles(scene:T.Scene,parkingAngle=0){
 const car=new T.Group(),scooter=new T.Group()
 scene.add(car,scooter)
 const cube=new T.BoxGeometry()
 const black=0x202327,paint=0xb2341d,chrome=0xbbbdba,orange=0xff7300
 const metal=new T.MeshStandardMaterial({metalness:.28,roughness:.43})
 const cylinder=new T.CylinderGeometry(1,1,1,20)
 const chassis=rigidParts(cube,metal),rims=rigidParts(cylinder,metal)
 const part=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>chassis.add(color,x,y,z,w,h,d)
 function wheel(x:number,z:number,r:number,w:number){
  for(const s of [1,.61,.29]){
   const color=s===1?black:s>.5?chrome:0x55585a
   rims.add(color,x,r,z,r*s,w*(1.15-s*.15),r*s).rotation.z=Math.PI/2
  }
 }
 part(0,.59,0,1.52,.62,3.33,paint)
 part(0,.92,0,1.49,.08,3.24,paint)
 part(0,1.18,.16,1.37,.55,1.81,0x263e48)
 part(0,1.49,.16,1.46,.1,1.91,paint)
 for(const s of [-1,1]){
  part(0,.39,s*1.7,1.57,.14,.13,black)
  part(0,.57,s*1.68,.54,.15,.035,0xeeeecc)
  part(0,1.17,.16+s*1,1.35,.61,.07,0x375261).rotation.x=-s*.39
  part(s*.696,1.21,.21,.048,.55,.09,paint)
  part(s*.765,.81,.07,.03,.046,.2,chrome)
  part(s*.81,1,-.66,.19,.12,.1,black)
  part(s*.53,.71,-1.68,.33,.2,.04,0xffe2a8)
  part(s*.58,.73,1.68,.23,.21,.04,0xff3d1a)
  for(const end of [-1,1]){
   part(s*.68,1.19,.16+end,.08,.61,.1,paint).rotation.x=-end*.39
   wheel(s*.71,end*1.05,.31,.19)
  }
 }
 chassis.finish(car);rims.finish(car)
 part(0,.14,0,.23,.091,.93,black)
 part(0,.19,0,.21,.027,.85,orange)
 part(0,.66,-.41,.066,1.11,.066,black).rotation.x=.17
 part(0,.99,-.358,.071,.18,.072,orange).rotation.x=.17
 part(0,1.19,-.32,.68,.054,.054,black)
 for(const s of [-1,1]){
  wheel(0,s*.54,.144,.097)
  part(0,.18,s*.47,.11,.06,.22,orange)
 }
 chassis.finish(scooter);rims.finish(scooter)
 car.position.set(-51,.035,11.4);car.rotation.y=parkingAngle;scooter.position.set(4,.03,2)
 const goals:Goal[]=[['Samochód',-51,11.4],['KuKirin',4,2],['Rower',2.4,.64]]
 const models=[car,scooter]
 let index=-1,speed=0,heading=0,steer=0
 // Keep authoritative positions separate from interpolated visuals.
 const states:VehicleState[]=models.map(m=>[-1,m.position.x,m.position.y,m.position.z,m.rotation.y])
 // The bicycle uses the character controller and its own animated rider.
 states.push([-1,2.4,.03,.64,-Math.PI/2])
 const reach=[2.45,1.52,1.6]
 function near(p:T.Vector3){
  let nearest=-1,distance=Infinity
  for(let i=0;i<states.length;i++){
   const [,x,y,z]=states[i]
   const d=Math.hypot(p.x-x,p.y-y,p.z-z)
   if(d<reach[i]&&d<distance){nearest=i;distance=d}
  }
  return nearest
 }
 function release(id:number){
  for(const row of states)if(row[0]===id)row[0]=-1
 }
 function claim(id:number,i:number,x:number,y:number,z:number){
  const row=states[i]
  if(!row||row[0]!==-1||states.some(r=>r[0]===id))return false
  if(Math.hypot(x-row[1],y-row[2],z-row[3])>=reach[i])return false
  row[0]=id
  return true
 }
 function place(i:number,x:number,y:number,z:number,yaw:number){
  const row=states[i]
  row[1]=goals[i][1]=x;row[2]=y;row[3]=goals[i][2]=z;row[4]=yaw
 }
 // A late movement packet cannot acquire an unlocked vehicle.
 function remote(id:number,mode:number,x:number,y:number,z:number,yaw:number){
  if(mode===-1){release(id);return}
  if(mode>=3){claim(id,mode-3,x,y,z);return}
  if(states[mode]?.[0]===id)place(mode,x,y,z,yaw)
 }
 function mirror(rows:VehicleState[],self:number,riding=false){
  rows.forEach(([owner,x,y,z,yaw],i)=>{
   states[i][0]=owner
   if(owner!==self||(i===2?!riding:index!==i))place(i,x,y,z,yaw)
  })
 }
 function smooth(dt:number){
  for(let i=0;i<models.length;i++){
   if(i===index)continue
   const [owner,x,y,z,yaw]=states[i],m=models[i],p=m.position
   const t=owner<0||Math.abs(x-p.x)+Math.abs(z-p.z)>6?1:1-Math.exp(-dt*17)
   p.x+=(x-p.x)*t;p.y+=(y-p.y)*t;p.z+=(z-p.z)*t
   const a=yaw-m.rotation.y
   m.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*t
  }
 }
 function mount(i:number){
  index=i;speed=steer=0
  if(i>=0)heading=states[i][4]
 }
 function drive(gas:number,turn:number,dt:number,move:T.Vector3,braking=false,grip=1){
  const throttle=Math.abs(gas)<.045?0:T.MathUtils.clamp(gas,-1,1)
  const reversing=throttle*speed<0
  const target=braking||reversing?0:throttle*(throttle<0?4:index?8:16)
  const acceleration=braking?10:reversing?8:!throttle?2+Math.abs(speed)*1.25:
   Math.abs(target)<Math.abs(speed)?5:index?4.6:6.4
  const limit=acceleration*grip*dt
  speed+=T.MathUtils.clamp(target-speed,-limit,limit)
  const input=T.MathUtils.clamp(turn,-1,1)
  steer=T.MathUtils.damp(steer,input*(.67+.33*input*input),input?9:14,dt)
  // Bicycle model with a lateral acceleration limit. Reversing flips yaw.
  const wheelbase=index?.93:2.1
  const angular=speed*Math.tan(steer*(index?.56:.62))/wheelbase
  const maxYaw=Math.min(index?2.45:1.55,9*grip/Math.max(1,Math.abs(speed)))
  heading-=T.MathUtils.clamp(angular,-maxYaw,maxYaw)*dt
  move.set(-Math.sin(heading)*speed*dt,0,-Math.cos(heading)*speed*dt)
  return heading
 }
 function sync(pos:T.Vector3,viewYaw=heading){
  if(index<0)return
  const m=models[index]!
  m.position.copy(pos);m.rotation.y=viewYaw
  place(index,pos.x,pos.y,pos.z,viewYaw)
 }
 function contact(actual:number){
  if(actual<Math.abs(speed)*.55)speed=Math.sign(speed)*actual
 }
 function cycle(pos:T.Vector3,yaw:number){place(2,pos.x,pos.y,pos.z,yaw)}
 function capture(){return {speed,steer,heading}}
 function restore(v:ReturnType<typeof capture>){
  if(v&&index>=0&&[v.speed,v.steer,v.heading].every(Number.isFinite)){
   speed=T.MathUtils.clamp(v.speed,-4,16);steer=T.MathUtils.clamp(v.steer,-1,1);heading=v.heading
  }
 }
 return {capture,restore,states,claim,release,remote,mirror,cycle,smooth,contact,goals,mount,near,drive,sync,get index(){return index},get moving(){return index>=0},get kmh(){return Math.round(Math.abs(speed)*3.6)}}
}
