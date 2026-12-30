// OSM 23459361, 42557623, 56446486, 56447138 and 56447335.
// Fit the western junction to the playable square, retaining its side streets.
type Segment = [number,number,number,number]
export const sosnowa:Segment[]=[
 [-132,-115,-119,0],[-119,0,-119,64],[-119,64,-122,132],
 [-121.6,-23,-155,-23],[-119,64,-155,68],[-120.5,97,-155,101]
]
export const tarczowa:Segment[]=[[-119,64,-42,59]]
export const streets=[...sosnowa,...tarczowa]
export function streetName(x:number,z:number){
 if(x>-32)return ''
 if(x< -122&&x> -130&&Math.abs(z-33)<6)return 'TARCZOWA'
 for(const segment of streets){
  const [a,b,u,v]=segment,dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  if((x-a-t*dx)**2+(z-b-t*dz)**2<49)return segment===tarczowa[0]?'TARCZOWA':'SOSNOWA'
 }
 return ''
}
