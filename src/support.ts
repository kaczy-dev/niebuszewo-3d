type Strip={x:number,z:number,ux:number,uz:number,length:number,r:number,y:number}
const cell=(x:number,z:number)=>Math.floor(x/12)*65536+Math.floor(z/12)

// Index road strips in local metres. Keep cosmetic offsets out of the
// controller so tiny asphalt seams never trigger a physical step.
export function streetSurface(){
 const bins=new Map<number,Strip[]>()
 function add(x:number,z:number,bx:number,bz:number,width:number,y:number){
  const length=Math.hypot(bx-x,bz-z)
  if(length<.01)return
  const ux=(bx-x)/length,uz=(bz-z)/length,r=width*.5
  const strip={x,z,ux,uz,length,r,y}
  const pad=r+.36
  for(let i=Math.floor((Math.min(x,bx)-pad)/12);i<=Math.floor((Math.max(x,bx)+pad)/12);i++)
   for(let j=Math.floor((Math.min(z,bz)-pad)/12);j<=Math.floor((Math.max(z,bz)+pad)/12);j++){
    const id=i*65536+j
    let list=bins.get(id)
    if(!list)bins.set(id,list=[])
    list.push(strip)
   }
 }
 function at(x:number,z:number){
  const strips=bins.get(cell(x,z))
  if(!strips)return 0
  let top=0
  for(const s of strips){
   const dx=x-s.x,dz=z-s.z,along=dx*s.ux+dz*s.uz
   if(along>=-.35&&along<=s.length+.35&&Math.abs(dx*s.uz-dz*s.ux)<=s.r)
    top=Math.max(top,s.y)
  }
  return top
 }
 return {add,at}
}
export const hillHeight=(z:number)=>Math.max(0,Math.min(4.6,(36-z)*.1,(z+18)*.58))
export function hillSurface(x:number,z:number){
 if(x<46||x>66||z< -18||z>36)return 0
 return .025+hillHeight(z)*Math.min(1,(10-Math.abs(x-56))/5)
}

// The controller climbs a smooth ramp while the shoes meet individual treads.
export function treadSurface(x:number,y:number,z:number){
 if(Math.abs(x)<.14||Math.abs(x)>1.78||z< -6.28||z> -3.4)return y
 const left=x<0
 const offset=left?0:1.44
 const i=Math.min(8,Math.floor(((left?-1:1)*(z+4.84)+1.44)/.36)+1)
 const top=offset+i*.18
 const floor=Math.round((y-top)/2.88)
 const step=floor*2.88+top
 return floor>=0&&floor<11&&step>y&&step-y<.2?step:y
}
