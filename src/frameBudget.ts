// Change render size only after sustained pressure or sustained headroom.
// The 60 Hz simulation is independent of the drawing buffer resolution.
export function frameBudget(){
 let level=0,slow=0,fast=0
 return {
  get scale(){return [1,.88,.76][level]!},
  sample(fps:number){
   slow=fps<32?slow+1:0
   fast=fps>51?fast+1:0
   if(slow>=2&&level<2)level++
   else if(fast>=6&&level>0)level--
   else return false
   slow=fast=0
   return true
  }
 }
}
