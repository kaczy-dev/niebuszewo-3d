// Limit the change of the complete horizontal velocity vector so an
// abrupt target switch cannot instantly reverse a runner's momentum.
export function chaseVelocity(v:{x:number,z:number},dx:number,dz:number,limit:number,dt:number){
 const distance=Math.hypot(dx,dz)
 const gain=distance>.03?Math.min(4,limit/distance):0
 const ax=dx*gain-v.x,az=dz*gain-v.z
 const braking=ax*v.x+az*v.z<0
 const scale=Math.min(1,(braking?15:10)*dt/(Math.hypot(ax,az)||1))
 v.x+=ax*scale;v.z+=az*scale
 return Math.hypot(v.x,v.z)
}

export function approachSpeed(distance:number,speed:number,stopping:boolean){
 // v² = 2 a s, leaving a small margin around the stop point.
 return stopping?Math.min(speed,Math.sqrt(Math.max(0,4*(distance-.1)))):speed
}
