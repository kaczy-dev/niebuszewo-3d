import {expect,it} from 'vitest'
import {spin,station,venue} from './arcade'
it('recognizes the counter and cabinets only from inside the venue',()=>{
 expect(venue(-100,0,50.2)).toBe('')
 expect(station(-100,0,45.55)).toBe('Irena')
 expect(station(-104,0,44.5)).toBe('Neon')
 expect(station(-96,0,44.5)).toBe('Siódemki')
 expect(station(-96,0,41.8)).toBe('')
 expect(station(-96,3,44)).toBe('')
})
it('uses only play tokens and cannot spin with zero tokens',()=>{
 expect(spin(0)).toBeNull()
 expect(spin(5,()=>0)?.credits).toBe(10)
 const pair=[.21,.21,.65],miss=[.1,.21,.43]
 expect(spin(5,()=>pair.pop()!)?.credits).toBe(5)
 expect(spin(5,()=>miss.pop()!)?.credits).toBe(4)
})
