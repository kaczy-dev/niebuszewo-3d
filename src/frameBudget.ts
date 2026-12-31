// Change render size only after sustained pressure or sustained headroom.
// The 60 Hz simulation is independent of the drawing buffer resolution.
export function frameBudget(){
 const scales=[1,.88,.76,.66]
 let level=0,slow=0,fast=0
 return {
  get foliageRange(){return [1,1,.84,.72][level]!},
  get shadowInterval(){return level<2?3:level+2},
  get scale(){return scales[level]!},
  sample(fps:number,missedFrames=0){
   slow=fps<32||missedFrames>=4?slow+1:0
   fast=fps>51&&missedFrames<2?fast+1:0
   if(slow>=2&&level<scales.length-1)level++
   else if(fast>=6&&level>0)level--
   else return false
   slow=fast=0
   return true
  }
 }
}

// A camera orbit should not force a full sun pass on every frame.
// Keep the original cadence while walking and a bounded refresh for idle NPCs.
export function shadowSchedule(){
 let age=0,frames=0
 return (low:boolean,dt:number,distanceSq:number,interval:number,force:boolean)=>{
  age+=dt
  frames++
  const still=distanceSq<.04
  if(low&&!force&&dt>0&&distanceSq<16&&age<.125&&frames<(still?Math.max(6,interval):interval))return false
  frames=age=0
  return true
 }
}
