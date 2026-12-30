import {expect,it,vi} from 'vitest'
import {Scene,Vector3} from 'three'
import {peerBadge,peerMarkers,drawPeerDots} from './peerMarkers'

it('numbers match room slots, with a unique colour and visible host',()=>{
 const badges=Array.from({length:5},(_,i)=>peerBadge(i))
 expect(new Set(badges.map(m=>m.color)).size).toBe(5)
 expect(badges[0].label).toBe('Gospodarz · 1')
 expect(badges[4].label).toBe('Gracz 5')
})
it('reuses labels, hides absent players and keeps distant peers on the map only',()=>{
 const context={beginPath(){},roundRect(){},fill(){},stroke(){},fillText(){}}
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
 try{
  const scene=new Scene(),markers=peerMarkers(scene),feet=new Vector3()
  markers.update(0,true,new Vector3(3,0,2),feet,0)
  const tag=scene.children[0]
  expect(tag.name).toBe('Gospodarz · 1')
  markers.update(0,true,new Vector3(2,0,2),feet,1)
  expect(scene.children.length).toBe(1)
  expect(tag.position.y).toBeCloseTo(1.69)
  markers.update(0,true,new Vector3(32,0,2),feet,0)
  expect(tag.visible).toBe(false)
  expect(markers.dots[0].visible).toBe(true)
  markers.update(0,false,feet,feet,0)
  expect(markers.dots.some(m=>m.visible)).toBe(false)
 }finally{vi.unstubAllGlobals()}
})
it('uses OSM axes, clamps distant peers on the minimap and skips hidden peers',()=>{
 const c={save(){},restore(){},beginPath(){},arc:vi.fn(),fill(){},stroke(){},fillText:vi.fn()}
 drawPeerDots(c as unknown as CanvasRenderingContext2D,[{id:0,dx:0,dz:56,visible:true},{id:2,dx:40,dz:0,visible:false}],60,60,1,50,false)
 expect(c.arc).toHaveBeenCalledTimes(1)
 expect(c.arc.mock.calls[0][0]).toBeCloseTo(10)
 expect(c.arc.mock.calls[0][1]).toBeCloseTo(60)
})
