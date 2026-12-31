type Point={x:number,z:number}
type Runner={p:Point,side:number,index:number,velocity:Point,group:{visible:boolean}}
const limit=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi))

// Keep a passing angle as the dribbler changes wings. The two red runners
// stay staggered, while the sole blue outfielder opens the opposite flank.
export function supportRun(ball:Point,side:number,index:number){
 const wing=side===1?(ball.x>1?-1:1):index===1?1:-1
 const width=limit(5.5+wing*ball.x*.24,3.8,8.5)
 const depth=wing*ball.x>0?3.2:5.7
 return {x:wing*width,z:limit(ball.z+side*depth,16,44)}
}

// Return a playable target in pitch coordinates. Include remote humans:
// occupied bot slots track their positions, but the AI velocity is stale.
export function outlet(ball:Point,kicker:Runner,players:Runner[],hero:Point){
 const side=kicker.side
 let best=-Infinity,target:Point|undefined
 function consider(q:Point,velocity?:Point){
  if(Math.abs(q.x)>10.8||q.z<13.4||q.z>46.6)return
  const gap=Math.hypot(q.x-ball.x,q.z-ball.z)
  if(gap<3||gap>(kicker.index===0?18:13))return
  const lead=Math.min(.56,gap*.06)
  const x=limit(q.x+(velocity?.x??0)*lead,-10.4,10.4)
  const z=limit(q.z+(velocity?.z??0)*lead,13.8,46.2)
  const dx=x-ball.x,dz=z-ball.z,d2=dx*dx+dz*dz
  if(d2<6.25||dz*side<-.8)return
  let space=5
  for(let i=0;i<=players.length;i++){
   const other=players[i]
   if(other?other.side===side:side===1)continue
   const rival=other?.p??hero
   const rx=rival.x-ball.x,rz=rival.z-ball.z
   const t=(dx*rx+dz*rz)/d2
   if(t<=.08)continue
   const clearance=Math.hypot(rx-dx*Math.min(1,t),rz-dz*Math.min(1,t))
   if(clearance<(t>.85?1.55:1.13))return
   space=Math.min(space,clearance)
  }
  const score=dz*side*.54+space-.13*gap
  if(score>best){best=score;target={x,z}}
 }
 if(side===1)consider(hero)
 for(const mate of players)if(mate!==kicker&&mate.side===side&&mate.index!==0)
  consider(mate.p,mate.group.visible?mate.velocity:undefined)
 return target
}
