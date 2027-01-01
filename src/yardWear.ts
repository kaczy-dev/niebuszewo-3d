export const benchRows=[14,27,37,48]

// Local metres. The bench spans z=35.96…38.04. Approach from the
// pavement around the free end, then fan out at the carpet-beating frame.
export function rackPath(x:number,z:number){
  const u=Math.abs(x)
  if(u<18||u>27.6||z<32||z>37)return 0
  const t=Math.min(1,(u-18)/9)
  const bend=Math.sin(t*Math.PI)
  const line=35.27-1.27*t+(.30*Math.sign(x)+.10*Math.sin(1.7*u))*bend
  const width=.77+.11*Math.sin(2.7*x+z)+.18*t
  return Math.max(0,1-((z-line)/width)**2)
}

export function wearAt(x:number,z:number){
  const u=Math.abs(x)
  if(u<11||u>30||z<10||z>52)return 0
  const jitter=.13*Math.sin(x*2+z*3)
  const rack=1-((u-27+jitter)/1.95)**2-((z-34)/2.95)**2
  let wear=Math.max(0,rack,rackPath(x,z)*.88)
  for(const row of benchRows){
    const gap=z-row+jitter
    if(Math.abs(gap)>3)continue
    const seat=1-((u-19.51)/1.52)**2-(gap/1.76)**2
    const trail=u<=18?1-Math.abs(gap+.42*Math.sin(u+row))*.94:0
    wear=Math.max(wear,seat,trail*.72)
  }
  return wear
}
