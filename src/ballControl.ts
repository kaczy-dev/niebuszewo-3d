export function restartSpot(x:number,z:number,lastTouch:number,radius:number){
 const side=lastTouch>0?-1:1
 const flank=x<0?-1:1
 if(Math.abs(z-30)<=17+radius){
  return {x:flank*10.65,z:Math.max(14,Math.min(46,z)),side,label:'Aut'}
 }
 const end=z>30?1:-1
 return side===end
  ?{x:flank*10.45,z:30+end*16.45,side,label:'Rzut rożny'}
  :{x:flank*1.6,z:30+end*13.4,side,label:'Od bramki'}
}

// Only soften a small miss, preserving deliberate shots across the field.
export function shotHeading(x:number,z:number,yaw:number,side:number,power:number){
 const goal=30+17*side
 const forward=-Math.cos(yaw)
 const dz=goal-z
 if(forward*side<.38||dz*side<=0||Math.abs(dz)>19)return yaw
 const target=x-Math.sin(yaw)*dz/forward
 const wide=Math.abs(target)-2
 if(wide<=0||wide>1.5)return yaw
 const weight=(1-wide/1.5)*(1-.42*power)
 const adjusted=target-Math.sign(target)*Math.min(.85,wide)*weight
 return Math.atan2(x-adjusted,-dz)
}

export function shotBuffer(){
 let pending:{power:number,pass:boolean,yaw:number}|undefined,remaining=0
 return {
  arm(power:number,pass:boolean,yaw:number){pending={power,pass,yaw};remaining=12},
  clear(){pending=undefined},
  take(ready:boolean){
   if(!pending)return
   const kick=pending
   if(ready||--remaining<=0)pending=undefined
   return ready?kick:undefined
  }
 }
}
