import {beforeAll,afterEach,expect,it,vi} from 'vitest'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import {football} from './football'
import {nightDefense} from './night'

vi.mock('./people',()=>({person:()=>new T.Group()}))
beforeAll(async()=>{ await R.init() })
const worlds:R.World[]=[]
afterEach(()=>{
 while(worlds.length)worlds.pop()!.free()
 vi.unstubAllGlobals()
})
const copy=<V>(x:V):V=>JSON.parse(JSON.stringify(x))
function field(){
 const world=new R.World({x:0,y:-9.81,z:0})
 worlds.push(world)
 world.createCollider(R.ColliderDesc.cuboid(25,.5,40).setTranslation(0,-.5,30))
 const game=football(new T.Scene(),world,()=>{},()=>new T.Group(),()=>{},()=>{})
 const hero=new T.Vector3(0,0,29),aim=new T.Vector3(0,0,1)
 function advance(count:number){
  for(let i=0;i<count;i++){
   game.step(hero,aim,false);world.step();game.sync()
  }
 }
 return {game,advance}
}
it('restores a shot in flight, bot momentum, and remaining kick cooldown',()=>{
 const a=field(),b=field()
 expect(a.game.capture()).toBeNull()
 a.game.start();a.advance(1)
 expect(a.game.kick(.85,false)).toBe(true)
 a.advance(4)
 const snap=copy(a.game.capture()!)
 expect(snap.ball.v[2]).toBeGreaterThan(10)
 expect(b.game.restore({...snap,ball:{...snap.ball,q:[0,0,0,0]}})).toBe(false)
 expect(b.game.playing).toBe(false)
 expect(b.game.restore(snap)).toBe(true)
 expect(b.game.kick(.25,true)).toBeUndefined()
 a.advance(4);b.advance(4)
 const state=a.game.capture()!,restored=b.game.capture()!
 expect(restored.cool).toBe(state.cool)
 expect(restored.bots).toEqual(state.bots)
 state.ball.p.forEach((v,i)=>expect(restored.ball.p[i]).toBeCloseTo(v,5))
})
it('keeps the awarded point and remaining delay before a set piece',()=>{
 const a=field(),b=field()
 a.game.start()
 a.game.ball.setTranslation({x:0,y:.3,z:47.35},true)
 a.advance(14)
 const saved=copy(a.game.capture()!)
 expect(saved.blue).toBe(1)
 expect(saved.taker).toBeGreaterThanOrEqual(0)
 expect(b.game.restore(saved)).toBe(true)
 b.advance(saved.lock-1)
 expect(b.game.capture()!.taker).toBe(saved.taker)
 b.advance(1)
 expect(b.game.capture()!.taker).toBe(-1)
 expect(b.game.score).toBe('1 : 0')
})
function defense(){
 vi.stubGlobal('document',{createElement:()=>({dataset:{}})})
 return nightDefense(new T.Scene(),{append(){}} as unknown as HTMLElement)
}
it('preserves attack wind-up, damage immunity and the crowbar recovery without offline damage',()=>{
 const a=defense(),b=defense(),hero=new T.Group(),p=new T.Vector3(0,0,24)
 a.start()
 for(let i=0;i<80;i++)a.update(1/60,p,hero)
 const saved=copy(a.capture()!)
 expect(saved.enemies[0].wind).toBeGreaterThan(0)
 expect(b.restore({...saved,kills:5})).toBe(false)
 expect(b.active).toBe(false)
 expect(b.restore(saved)).toBe(true)
 expect(b.capture()).toEqual(saved)
 for(let i=0;i<25;i++){
  a.update(1/60,p,hero);b.update(1/60,p,hero)
 }
 expect(b.state.hp).toBeLessThan(100)
 expect(b.capture()).toEqual(a.capture())
 b.attack(p)
 expect(a.restore(copy(b.capture()))).toBe(true)
 a.attack(p)
 expect(a.capture()).toEqual(b.capture())
})
it('continues the wave break instead of respawning defeated enemies',()=>{
 const a=defense(),hero=new T.Group(),p=new T.Vector3(0,0,30)
 a.start()
 const s=a.capture()!
 s.kills=3;s.hp=60;s.rest=1.98
 for(const e of s.enemies)e.hp=0
 expect(a.restore(copy(s))).toBe(true)
 a.update(.03,p,hero)
 expect(a.state).toMatchObject({wave:2,hp:80,kills:3})
})
