import * as frame from './pitchFrame'
import {beforeAll,afterEach,expect,it} from 'vitest'
import RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {football} from './football'

beforeAll(async()=>{ await RAPIER.init() })
let world:RAPIER.World
afterEach(()=>world.free())
function fixture(){
  world=new RAPIER.World({x:0,y:-9.81,z:0})
  function solid(x:number,y:number,z:number,w:number,h:number,d:number){
    world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z))
  }
  solid(0,-.5,30,50,1,80)
  const messages:string[]=[]
  const game=football(new THREE.Scene(),world,solid,()=>new THREE.Group(),s=>messages.push(s),()=>{})
  const player=new THREE.Vector3(0,0,29)
  const dir=new THREE.Vector3(0,0,1)
  function tick(){
    game.step(player,dir,false)
    world.step()
    game.sync()
  }
  function at(x:number,y:number,z:number){
    game.ball.setTranslation({x,y,z},true)
    tick()
  }
  return {game,tick,at,messages,player}
}
it('counts one point per full crossing and returns to practice at three',()=>{
  const {game,tick,at}=fixture()
  game.start()
  at(0,.3,47.1)
  expect(game.score).toBe('0 : 0')
  at(0,.3,47.35)
  for(let i=0;i<20;i++) tick()
  expect(game.score).toBe('1 : 0')
  at(0,.3,12.65)
  at(1,.3,47.35)
  expect(game.playing).toBe(true)
  at(0,.3,47.35)
  expect(game.playing).toBe(false)
  expect(game.score).toBe('3 : 1')
  expect(game.ball.translation().z).toBeCloseTo(16)
  game.start()
  expect(game.score).toBe('0 : 0')
})
it('restarts sideline, high and wide balls inside the pitch',()=>{
  const {game,at,messages}=fixture()
  game.start()
  for(const [x,y,z,label] of [[11.3,.3,29,"Aut"],[0,2.7,47.3,"Rzut rożny"],[3,.3,47.3,"Od bramki"]] as const) {
    at(x,y,z)
    expect(messages.at(-1)).toContain(label)
    expect(Math.abs(game.ball.translation().x)).toBeLessThan(11)
    expect(game.ball.translation().z).toBeLessThan(47)
    expect(game.score).toBe('0 : 0')
  }
})
it('a real shot passes under the bar in practice without awarding points',()=>{
  const {game,tick,at,messages}=fixture()
  at(0,.25,30)
  game.kick(1,false)
  for(let i=0;i<100;i++) tick()
  expect(messages.some(m=>m.startsWith('Gol!'))).toBe(true)
  expect(game.score).toBe('0 : 0')
})
it('prevents remote kicks and directs a pass to the advancing teammate',()=>{
  const {game,tick}=fixture()
  tick()
  game.kick(1,false)
  expect(game.ball.linvel().z).toBe(0)
  game.start()
  tick()
  game.kick(.1,true)
  expect(game.ball.linvel().x).toBeGreaterThan(0)
})
it('bots can finish an attack against an idle player',()=>{
  const {game,tick}=fixture()
  game.start()
  for(let i=0;i<60*90 && game.score==='0 : 0';i++) tick()
  expect(game.score).not.toBe('0 : 0')
})

it('protects the red kickoff after a blue goal until the pass is away',()=>{
  const {game,tick,at}=fixture()
  game.start()
  at(0,.3,47.35)
  game.kick(1,false)
  game.tackle()
  for(let i=0;i<69;i++) tick()
  expect(game.ball.translation().z).toBeCloseTo(30)
  tick()
  const v=game.ball.linvel()
  expect(Math.hypot(v.x,v.z)).toBeGreaterThan(5)
  game.tackle()
  game.kick(1,false)
  expect(game.ball.linvel()).toEqual(v)
})
it('awards alternating throw-ins and restarts without input',()=>{
  const {game,tick,at,messages,player}=fixture()
  game.start()
  player.set(9.6,0,29)
  at(11.4,.3,30)
  expect(messages.at(-1)).toMatch(/czerwoni/)
  for(let i=0;i<40;i++) tick()
  expect(game.ball.linvel().x).toBeLessThan(0)
  at(-11.4,.3,30)
  expect(messages.at(-1)).toMatch(/niebiescy/)
  for(let i=0;i<40;i++) tick()
  expect(game.ball.linvel().x).toBeGreaterThan(0)
})
it('a player capsule cannot bump the dead ball before a restart',()=>{
  const {game,tick,at}=fixture()
  game.start()
  at(0,.3,47.35)
  const capsule=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(.2,.86,30))
  world.createCollider(RAPIER.ColliderDesc.capsule(.57,.29),capsule)
  for(let i=0;i<10;i++) tick()
  expect(game.ball.translation().x).toBeCloseTo(0)
  expect(game.ball.translation().z).toBeCloseTo(30)
})

it('uses the release angle even before another simulation tick',()=>{
 const {game,at}=fixture()
 at(0,.25,30)
 expect(game.kick(.4,false,Math.PI/2)).toBe(true)
 expect(game.ball.linvel().x).toBeLessThan(-10)
 expect(Math.abs(game.ball.linvel().z)).toBeLessThan(.001)
 expect(game.kick(.4,false)).toBeFalsy()
})
it('interpolates only the visual position and snaps on reset',()=>{
 const {game,at,tick}=fixture()
 at(0,.25,30)
 const start=game.ball.translation()
 game.kick(.3,false)
 tick()
 const end=game.ball.translation()
 expect(game.sync(.5).z).toBeCloseTo((start.z+end.z)/2,5)
 expect(game.ball.translation()).toEqual(end)
 game.reset()
 expect(game.sync(0).z).toBeCloseTo(16)
})
it('loses speed on the pitch without rolling backwards',()=>{
 const {game,tick}=fixture()
 game.ball.setTranslation({x:0,y:.135,z:30},true)
 game.ball.setLinvel({x:.2,y:0,z:0},true)
 game.ball.setAngvel({x:0,y:0,z:-.2/.135},true)
 for(let i=0;i<60;i++){
  tick()
  expect(game.ball.linvel().x).toBeGreaterThan(-.003)
 }
 expect(Math.abs(game.ball.linvel().x)).toBeLessThan(.01)
})

it('keeps the courtyard sideline orientation, rolling physics and scoring in sync',()=>{
  world=new RAPIER.World({x:0,y:-9.81,z:0})
  const game=football(new THREE.Scene(),world,()=>{},()=>new THREE.Group(),()=>{},()=>{},null,frame)
  const player=frame.toWorld({x:0,y:0,z:28.5})
  const dir=frame.worldDir({x:0,y:0,z:1})
  game.start()
  const tick=()=>{game.step(player,dir,false);world.step();game.sync()}
  for(let i=0;i<6;i++)tick()
  const center=game.ball.translation()
  expect(center.x).toBeCloseTo(0,2)
  expect(center.z).toBeCloseTo(30,2)
  game.kick(.65,false,Math.PI+frame.rotation)
  expect(frame.localDir(game.ball.linvel()).z).toBeGreaterThan(5)
  game.ball.setTranslation(frame.toWorld({x:0,y:.3,z:47.5}),true)
  tick()
  expect(game.score).toBe('1 : 0')
})
