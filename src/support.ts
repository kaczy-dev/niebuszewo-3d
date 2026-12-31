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

// Slow before the first riser at either end of a flight. Match the ramp
// rather than just its footprint so the roof and adjacent flats stay free.
export function stairSpeed(x:number,y:number,z:number,speed:number){
 if(Math.abs(x)>1.78||Math.abs(x)<.14||z< -7.28||z> -2.4)return speed
 const run=(x<0?-1:1)*(z+4.84)+1.44
 const ramp=(x<0?0:1.44)+Math.max(0,Math.min(2.88,run))*.5
 const floor=Math.round((y-ramp)/2.88)
 if(floor<0||floor>=11||Math.abs(y-floor*2.88-ramp)>.31)return speed
 const gap=Math.max(0,-run,run-2.88)
 const limit=speed<=1.8?1.05:Math.min(2.45,1.68+Math.max(0,speed-4)*.24)
 return speed-Math.max(0,speed-limit)*(1-gap*gap*(3-2*gap))
}

// QA measures the actual boxes, independently of controller ramp smoothing.
export function stairContact(x:number,y:number,z:number){
 if(z>=-3.4)return Math.round(y/2.88)*2.88
 if(z<=-6.28)return Math.round((y-1.44)/2.88)*2.88+1.44
 if(Math.abs(x)<.06||Math.abs(x)>1.78)return NaN
 const run=x<0?-3.4-z:z+6.28
 const h=(x<0?0:1.44)+Math.min(8,1+Math.floor(run/.36))*.18
 return h+Math.max(0,Math.min(10,Math.round((y-h)/2.88)))*2.88
}

// The controller climbs a smooth ramp while the shoes meet individual treads.
export function treadSurface(x:number,y:number,z:number){
 if(Math.abs(x)<.14||Math.abs(x)>1.78||z< -6.44||z> -3.24)return y
 const left=x<0
 const offset=left?0:1.44
 const run=(left?-1:1)*(z+4.84)+1.44
 if(run<-.16||run>2.88)return y
 const i=Math.min(8,Math.floor(run/.36)+1)
 // Test contact against the continuous collision ramp. A few centimetres
 // of landing error must not disable support exactly as the tread rises.
 const ramp=offset+Math.max(0,run)*.5
 const floor=Math.round((y-ramp)/2.88)
 const clearance=y-floor*2.88-ramp
 if(floor<0||floor>=11||clearance<-.06||clearance>.24)return y
 const step=floor*2.88+offset+i*.18
 // Lift the model across the last 16 cm before a riser. Descending uses
 // the same curve in reverse and stopping midway never changes the pose.
 const lift=i===8?0:Math.max(0,1-(i*.36-run)/.16)
 return Math.max(y,step+.18*lift*lift*(3-2*lift))
}
