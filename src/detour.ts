export type Point={x:number,z:number}
type Node=Point&{cost:number,rank:number,parent?:Node}
type Clear=(a:Point,b:Point)=>boolean
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)

// Search only when the direct swept capsule hits something. Yield after
// each expansion so an unreachable goal never stalls a mobile frame.
export function* detour(start:Point,end:Point,clear:Clear):Generator<void,Point[]>{
 if(clear(start,end))return [end]
 const open:Node[]=[{...start,cost:0,rank:0}]
 const costs=new Map<number,number>([[0,0]])
 const stride=.8
 const key=(a:Point)=>Math.round((a.x-start.x)/stride)*1024+Math.round((a.z-start.z)/stride)
 for(let n=0;open.length&&n<180;n++){
  let best=0
  for(let i=1;i<open.length;i++)if(open[i].rank<open[best].rank)best=i
  const p=open[best]
  open[best]=open[open.length-1];open.pop()
  if(costs.get(key(p))!==p.cost)continue
  if(p.parent&&clear(p,end)){
   const points:Point[]=[end]
   let step:Node|undefined=p
   while(step?.parent){points.push({x:step.x,z:step.z});step=step.parent}
   return points.reverse()
  }
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
   if(!x&&!z)continue
   const q={x:p.x+x*stride,z:p.z+z*stride}
   const cost=p.cost+distance(p,q),id=key(q)
   if((costs.get(id)??Infinity)<=cost+.001||!clear(p,q))continue
   costs.set(id,cost)
   open.push({...q,cost,rank:cost+1.25*distance(q,end),parent:p})
  }
  yield
 }
 return []
}
