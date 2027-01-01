import {it,expect} from 'vitest'
import {benchRows,rackPath,wearAt} from './yardWear'

for(const sign of [-1,1]){
  it('connects the pavement to rack '+sign+' around the end of the bench',()=>{
    let last=35.27
    for(let i=0;i<=36;i++){
      const x=sign*(18+i*.25)
      const samples=Array.from({length:61},(_,n)=>32+n*.1)
      const z=samples.reduce((a,b)=>rackPath(x,a)>rackPath(x,b)?a:b)
      expect(Math.abs(z-last)).toBeLessThan(.35)
      expect(wearAt(x,z)).toBeGreaterThan(.85)
      if(Math.abs(Math.abs(x)-20)<.75)expect(z).toBeLessThan(35.6)
      last=z
    }
    expect(last).toBeCloseTo(34)
    for(const z of benchRows)expect(wearAt(sign*19.5,z)).toBeGreaterThan(.95)
    expect(wearAt(sign*23,40)).toBe(0)
  })
}
