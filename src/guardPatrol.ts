import {Routes} from './routes'

const patrol=[[-27,9],[-18,6],[-8,7],[0,6],[-12,9],[-27,9],[-28,13]] as const
export function guardPatrol(){
 const state={x:-28.3,z:13.1,speed:0,facing:2.45,chasing:false,near:false}
 let stop=0,wait=20,next=0,path:number[][]=[],index=0,planner:Routes|undefined
 function reset(x=-28.3,z=13.1){
  Object.assign(state,{x,z,speed:0,chasing:false,near:false})
  stop=0;wait=20;next=index=0;path=[]
 }
 function update(routes:Routes,dt:number,x:number,z:number,late:boolean,available:boolean){
  if(dt<=0)return
  const gap=Math.hypot(x-state.x,z-state.z)
  const chase=late&&available&&Math.max(Math.abs(x),Math.abs(z))<149
  if(chase!==state.chasing){
   state.chasing=chase;next=0;wait=0
   if(!chase)stop=patrol.length-1
  }
  state.speed=0
  state.near=chase&&gap<1.85
  if(state.near){next=0;state.facing=Math.atan2(x-state.x,z-state.z);return}
  if(!chase&&wait>0){wait-=dt;return}
  const gx=chase?x:patrol[stop]![0],gz=chase?z:patrol[stop]![1]
  if(!chase&&Math.hypot(gx-state.x,gz-state.z)<.65){
   stop=(stop+1)%patrol.length;wait=stop===0?18:1.6;next=0;return
  }
  next-=dt
  if(next<=0){
   planner??=routes.pedestrian()
   path=planner.path(state.x,state.z,gx,gz,true)
   index=0;next=chase ? (gap>42 ? 2.5 : .55) : 3
   if(!path.length&&!chase)stop=(stop+1)%patrol.length
  }
  const point=path[index]
  if(!point)return
  const dx=point[0]!-state.x,dz=point[1]!-state.z,d=Math.hypot(dx,dz)
  if(d<.05){index++;return}
  const move=Math.min(d,Math.min(dt,.1)*(chase?4.65:1.42))
  state.x+=dx*move/d;state.z+=dz*move/d
  state.facing=Math.atan2(dx,dz);state.speed=move/dt
  if(move>=d)index++
 }
 return {state,update,reset}
}
