import {expect,it} from 'vitest'
import {outlet,supportRun} from './footballTactics'

function runner(x:number,z:number,side:number,index=1){
 return {p:{x,z},velocity:{x:0,z:0},side,index,group:{visible:true}}
}
const away={x:22,z:20}
it('offers the blue player a diagonal and staggers red runners on the break',()=>{
 const ball={x:5,z:30}
 const blue=supportRun(ball,1,1)
 expect(blue.x).toBeLessThan(0)
 expect(blue.z).toBeGreaterThan(ball.z)
 const left=supportRun(ball,-1,2),right=supportRun(ball,-1,1)
 expect(left.x).toBeLessThan(0)
 expect(right.x).toBeGreaterThan(0)
 expect(left.z).toBeLessThan(right.z)
 expect(right.z).toBeLessThan(ball.z)
})
it('returns a pass to an unmarked human and refuses a blocked passing lane',()=>{
 const b=runner(3,29,1)
 const hero={x:-3,z:35}
 expect(outlet(b.p,b,[b],hero)).toEqual(hero)
 expect(outlet(b.p,b,[b,runner(0,32,-1)],hero)).toBeUndefined()
 expect(outlet(b.p,b,[b,runner(-3.2,35,-1)],hero)).toBeUndefined()
})
it('leads the moving receiver but ignores stale AI velocity on an occupied slot',()=>{
 const b=runner(0,35,-1)
 const mate=runner(4,29,-1,2)
 mate.velocity.z=-3
 expect(outlet(b.p,b,[b,mate],away)!.z).toBeLessThan(29)
 mate.group.visible=false
 expect(outlet(b.p,b,[b,mate],away)).toEqual(mate.p)
 expect(outlet(b.p,b,[b,mate],{x:2,z:32})).toBeUndefined()
})
it('picks the free forward on a goalkeeper release, regardless of iteration order',()=>{
 const keeper=runner(0,44,-1,0),left=runner(-6,34,-1),right=runner(6,34,-1,2)
 const blocker=runner(-3,39,1)
 for(const team of [[left,right],[right,left]]){
  expect(outlet(keeper.p,keeper,[keeper,...team,blocker],away)).toEqual(right.p)
 }
})
