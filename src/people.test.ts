import {afterEach,expect,it,vi} from 'vitest'
import * as T from 'three'
import {animatePeople,crowdRenderer,person} from './people'

afterEach(()=>{vi.unstubAllGlobals()})

it('keeps gaze edits local to both iris caps and their highlights without touching another face',()=>{
  const face=()=>{
    const actor=person(0x2864c0,4)
    let result:T.Mesh|undefined
    actor.traverse(o=>{if(o instanceof T.Mesh&&o.userData.eyes)result=o})
    return result!
  }
  const a=face(),b=face()
  const pos=a.geometry.getAttribute('position') as T.BufferAttribute
  const other=b.geometry.getAttribute('position') as T.BufferAttribute
  expect(pos.array).not.toBe(other.array)
  a.userData.blink[1]=1
  a.userData.eyes()
  expect(pos.updateRanges).toHaveLength(2)
  for(const {start,count} of pos.updateRanges){
    expect(count).toBeLessThan(3*3*48)
    for(let i=start;i<start+count;i+=3){
      expect(pos.array[i]-other.array[i]).toBeCloseTo(.004,5)
      expect(pos.array[i+1]).toBe(other.array[i+1])
    }
  }
  expect(other.version).toBe(0)
})

it('tracks a nearby face with eyes and shoulders, skipping eye uploads in the distant crowd',()=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  const scene=new T.Scene(),hero=new T.Group(),npc=person(0x2864c0)
  scene.add(npc)
  const update=crowdRenderer(scene,()=>0)
  const camera=new T.PerspectiveCamera(70,1,.1,100),ball=new T.Vector3()
  camera.position.set(0,1.5,4)
  const frame=()=>update(camera,hero,true,1/60,false,ball)
  const chest=npc.getObjectByName('chest')!
  let eyes:T.Mesh|undefined
  chest.traverse(o=>{if(o instanceof T.Mesh&&o.userData.blink)eyes=o})
  const vertices=eyes!.geometry.getAttribute('position') as T.BufferAttribute
  npc.userData.lookPitch=.25
  npc.userData.lookYaw=.6
  frame()
  const initial=chest.rotation.y
  expect(eyes!.userData.blink[2]).toBeGreaterThan(0)
  expect(vertices.updateRanges.reduce((n,r)=>n+r.count,0)).toBeLessThan(vertices.array.length)
  for(let i=0;i<24;i++)frame()
  expect(chest.rotation.y).toBeGreaterThan(initial+.06)
  const version=vertices.version
  camera.position.z=30
  npc.userData.lookPitch=-.25
  for(let i=0;i<30;i++)frame()
  expect(vertices.version).toBe(version)
  camera.position.z=4
  for(let i=0;i<10;i++)frame()
  expect(eyes!.userData.blink[2]).toBeLessThan(0)
})

it('Łysy gestures with his forearm while teaching and relaxes after the lesson',()=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},setLineDash(){},stroke(){},createLinearGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8Array(0)}),putImageData(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  const scene=new T.Scene(),hero=new T.Group(),npc=person(0x174d45,28)
  scene.add(npc)
  const update=crowdRenderer(scene,()=>0)
  const camera=new T.PerspectiveCamera(70,1,.1,100),ball=new T.Vector3()
  camera.position.set(0,1.5,4)
  const hand=npc.getObjectByName('hand')!
  npc.userData.teach=true
  for(let i=0;i<24;i++)update(camera,hero,true,1/60,false,ball)
  expect(hand.rotation.y).toBeLessThan(-.5)
  npc.userData.teach=false
  for(let i=0;i<48;i++)update(camera,hero,true,1/60,false,ball)
  expect(hand.rotation.y).toEqual(0)
})

it('raises the can to the lip and relaxes the grip after a sip',()=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},setLineDash(){},stroke(){},createLinearGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8Array(0)}),putImageData(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  const scene=new T.Scene(),hero=new T.Group(),npc=person(0x75452f,29)
  scene.add(npc)
  const update=crowdRenderer(scene,()=>0)
  const camera=new T.PerspectiveCamera(70,1,.1,100),ball=new T.Vector3()
  camera.position.set(0,1.5,4)
  const hand=npc.getObjectByName('hand')!,can=new T.Group()
  can.name='can';can.position.set(-.022,-.34,.056);can.rotation.x=1.26
  hand.add(can)
  npc.userData.beer=true
  npc.userData.lookYaw=.58
  const chest=npc.getObjectByName('chest')!
  const rim=()=>chest.worldToLocal(can.localToWorld(new T.Vector3(0,.086,0)))
  const frame=()=>update(camera,hero,true,1/60,false,ball)
  frame()
  const rest=rim()
  npc.userData.sip=true
  frame()
  expect(rim().distanceTo(rest)).toBeLessThan(.08)
  for(let i=0;i<80;i++)frame()
  expect(rim().distanceTo(new T.Vector3(.008,.58,.161))).toBeLessThan(.015)
  npc.userData.sip=false
  for(let i=0;i<90;i++)frame()
  expect(rim().distanceTo(rest)).toBeLessThan(.01)
  expect(can.rotation.x).toBeCloseTo(1.26)
})

it('Fiszu holds his open palm forward, then lowers it after the toll',()=>{
  const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},setLineDash(){},stroke(){},createLinearGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8Array(0)}),putImageData(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
  const scene=new T.Scene(),hero=new T.Group(),npc=person(0x263953,30)
  scene.add(npc)
  const update=crowdRenderer(scene,()=>0)
  const camera=new T.PerspectiveCamera(70,1,.1,100),ball=new T.Vector3()
  camera.position.set(0,1.5,4)
  const hand=npc.getObjectByName('hand')!,chest=npc.getObjectByName('chest')!
  const frame=()=>update(camera,hero,true,1/60,false,ball)
  const palm=()=>chest.worldToLocal(hand.localToWorld(new T.Vector3(0,-.3,0)))
  frame()
  const rest=palm()
  npc.userData.collect=true
  frame()
  expect(palm().distanceTo(rest)).toBeLessThan(.12)
  for(let i=0;i<60;i++)frame()
  expect(palm().z).toBeGreaterThan(.42)
  expect(new T.Vector3(-1,0,0).transformDirection(hand.matrixWorld).y).toBeGreaterThan(.85)
  npc.userData.collect=false
  for(let i=0;i<60;i++)frame()
  expect(hand.rotation.y).toBe(0)
  expect(palm().distanceTo(rest)).toBeLessThan(.03)
})

it('changes only the mouth for a greeting and restores its resting surface exactly',()=>{
 const actor=person(0x2864c0,4)
 let face:T.Mesh|undefined
 actor.traverse(o=>{if(o instanceof T.Mesh&&o.userData.eyes)face=o})
 const pos=face!.geometry.getAttribute('position') as T.BufferAttribute
 const rest=pos.array.slice()
 const state=face!.userData.blink
 state[3]=1
 face!.userData.eyes()
 expect(pos.updateRanges).toHaveLength(1)
 const {start,count}=pos.updateRanges[0]
 let lift=0
 for(let i=start;i<start+count;i+=3){
  expect(rest[i+1]).toBeLessThan(-.025)
  lift=Math.max(lift,pos.array[i+1]-rest[i+1])
 }
 expect(lift).toBeGreaterThan(.004)
 state[3]=0;state[4]=1
 face!.userData.eyes()
 expect(pos.array.slice(start,start+count).some((v,i)=>v<rest[start+i]-.004)).toBe(true)
 state[4]=0
 face!.userData.eyes()
 expect(pos.array.every((v,i)=>v===rest[i])).toBe(true)
})

it('looks through a running bend and levels the head without steering the feet',()=>{
  const hero=person(0x2864c0,4)
  const chest=hero.getObjectByName('chest')!,head=hero.getObjectByName('neckPivot')!
  const run=(lean:number)=>{
    Object.assign(hero.userData,{speed:5,lean,gait:.25})
    for(let i=0;i<36;i++)animatePeople(1/60,hero,false)
  }
  run(.24)
  const right=head.rotation.y,shoulders=chest.rotation.y
  expect(head.rotation.z).toBeCloseTo(-.24*.68)
  run(-.24)
  expect(right-head.rotation.y).toBeGreaterThan(.28)
  expect(shoulders-chest.rotation.y).toBeCloseTo(.48*.37)
  expect(head.rotation.z).toBeCloseTo(.24*.68)
  expect(hero.rotation.y).toBe(0)
  run(0)
  expect(head.rotation.z).toBeCloseTo(0)
  hero.userData.skid=1
  run(.24)
  expect(head.rotation.z).toBeCloseTo(0)
})

it('keeps gaze forward through alternating shoulder swings at a jog',()=>{
  const runner=person(0x2864c0,4)
  const chest=runner.getObjectByName('chest')!,head=runner.getObjectByName('neckPivot')!
  const forward=new T.Vector3()
  runner.userData.speed=4.2
  for(const fps of [30,60]){
    let shoulders=0,gaze=0
    for(let i=0;i<2*fps;i++){
      runner.userData.gait=i*1.6/fps
      animatePeople(1/fps,runner,false)
      if(i<fps)continue
      shoulders=Math.max(shoulders,Math.abs(chest.getWorldDirection(forward).x))
      gaze=Math.max(gaze,Math.abs(head.getWorldDirection(forward).x))
    }
    expect(shoulders).toBeGreaterThan(.38)
    expect(gaze).toBeLessThan(shoulders*.52)
  }
})

it('opens the outside arm on running turns and braces with both arms under braking',()=>{
  const runner=person(0x2864c0,4)
  const left=runner.getObjectByName('leftHand')!,right=runner.getObjectByName('hand')!
  const pose=(lean:number,brake=0)=>{
    Object.assign(runner.userData,{speed:5,lean,brake,gait:.25})
    for(let i=0;i<24;i++)animatePeople(1/60,runner,false)
    return {left:left.parent!.rotation.z,right:right.parent!.rotation.z,elbow:right.rotation.x}
  }
  const straight=pose(0),a=pose(.25),b=pose(-.25),stop=pose(0,-.15)
  expect(a.right-straight.right).toBeGreaterThan(.12)
  expect(straight.left-b.left).toBeGreaterThan(.12)
  expect(a.elbow-b.elbow).toBeGreaterThan(.1)
  expect(stop.right-straight.right).toBeGreaterThan(.1)
  expect(straight.left-stop.left).toBeGreaterThan(.1)
  runner.userData.beer=true
  expect(pose(.25,-.15).right).toBeCloseTo(pose(0).right)
})

it('swings a carried prop with the stride while compensating its pitch at the elbow',()=>{
  const walker=person(0x2864c0,4)
  const hand=walker.getObjectByName('hand')!,arm=hand.parent!
  Object.assign(walker.userData,{speed:1.5,beer:true})
  for(let i=0;i<36;i++)animatePeople(1/60,walker,false)
  const swing=(hide:number)=>{
    walker.userData.hide=hide
    let min=Infinity,max=-Infinity
    for(let i=0;i<30;i++){
      walker.userData.gait=i/30
      animatePeople(1/30,walker,false)
      const pitch=arm.rotation.x
      min=Math.min(min,pitch);max=Math.max(max,pitch)
      expect(pitch+hand.rotation.x).toBeCloseTo(-1.26+.19*hide,5)
    }
    return max-min
  }
  expect(swing(0)).toBeGreaterThan(.07)
  expect(swing(1)).toBe(0)
})

it('rolls empty hands in opposite directions during a walk and releases the pose for props',()=>{
  const hero=person(0x2864c0,4)
  const left=hero.getObjectByName('leftHand')!,right=hero.getObjectByName('hand')!
  hero.userData.speed=1.5
  for(let i=0;i<36;i++)animatePeople(1/60,hero,false)
  expect(left.rotation.y).toBeGreaterThan(0)
  expect(right.rotation.y).toBeLessThan(0)
  const start=right.rotation.y
  for(let i=0;i<12;i++)animatePeople(1/60,hero,false)
  expect(Math.abs(right.rotation.y-start)).toBeGreaterThan(.001)
  hero.userData.beer=true
  animatePeople(1/60,hero,false)
  expect(right.rotation.y).toBe(0)
  hero.userData.beer=false
  hero.userData.speed=0
  for(let i=0;i<36;i++)animatePeople(1/60,hero,false)
  expect(left.rotation.y).toBe(0)
  expect(right.rotation.y).toBe(0)
})

it('leads a greeting with the shoulder and lowers the hand smoothly after an interruption',()=>{
  const hero=person(0x2864c0,4)
  const hand=hero.getObjectByName('hand')!
  hero.userData.wave=true
  animatePeople(1/60,hero,false)
  expect(Math.abs(hand.rotation.y)).toBeLessThan(.01)
  for(let i=0;i<16;i++)animatePeople(1/60,hero,false)
  expect(hand.rotation.y).toBeLessThan(-.9)
  hero.userData.wave=false
  for(let i=0;i<30;i++){
    const prev=hand.rotation.y
    animatePeople(1/60,hero,false)
    expect(Math.abs(hand.rotation.y-prev)).toBeLessThan(.15)
  }
  expect(hand.rotation.y).toBe(0)
})

it('staggers mobile detail changes at equal depth without restarting the run',()=>{
  const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  const scene=new T.Scene(),hero=new T.Group(),ball=new T.Vector3()
  const crowd=Array.from({length:6},()=>{
    const npc=person(0x2864c0,4)
    npc.userData.speed=5
    scene.add(npc)
    return npc.getObjectByName('chest')!.parent!
  })
  const camera=new T.PerspectiveCamera(80,1,.1,100)
  camera.position.set(0,1.5,20)
  const render=crowdRenderer(scene,()=>0)
  const counts:number[]=[]
  for(let fov=80;fov>=36;fov--){
    camera.fov=fov;camera.updateProjectionMatrix()
    render(camera,hero,true,1/60,false,ball)
    counts.push(crowd.filter(h=>h.visible).length)
  }
  expect(counts[0]).toBe(0)
  expect(counts.at(-1)).toBe(6)
  expect(new Set(counts).size).toBeGreaterThan(2)
  expect(counts).toEqual([...counts].sort((a,b)=>a-b))
  // The runner's pelvis can hold a clamped angle over several frames.
  // Sample a quarter second so the assertion works at any starting phase.
  const hips=crowd[0],angle=hips.rotation.y
  let excursion=0
  for(let i=0;i<15;i++){
    render(camera,hero,true,1/60,false,ball)
    excursion=Math.max(excursion,Math.abs(hips.rotation.y-angle))
  }
  expect(excursion).toBeGreaterThan(.01)
})

it('skips hidden bones during scene traversal and restores the current pose on return',()=>{
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})})
  const scene=new T.Scene(),hero=new T.Group(),npc=person(0x2864c0,4)
  scene.add(npc)
  npc.userData.speed=4
  const camera=new T.PerspectiveCamera(70,1,.1,100),ball=new T.Vector3()
  camera.position.set(0,1.5,11)
  const update=crowdRenderer(scene,()=>0)
  const joint=npc.getObjectByName('hand')!
  const track=vi.spyOn(joint,'updateMatrixWorld')
  const frame=()=>{update(camera,hero,true,1/60,false,ball);scene.updateMatrixWorld()}
  frame()
  expect(track).toHaveBeenCalledOnce()
  const before=joint.matrixWorld.clone()
  camera.rotation.y=Math.PI
  for(let i=0;i<18;i++)frame()
  expect(track).toHaveBeenCalledOnce()
  camera.rotation.y=0
  frame()
  expect(track).toHaveBeenCalledTimes(2)
  expect(joint.matrixWorld.equals(before)).toBe(false)
  camera.position.z=45
  frame()
  expect(track).toHaveBeenCalledTimes(2)
  camera.position.z=5
  frame()
  expect(track).toHaveBeenCalledTimes(3)
})

it('renders nearby mobile silhouettes only on sun refresh and restores detailed shadows',()=>{
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})})
  const scene=new T.Scene(),hero=new T.Group(),npc=person(0x2864c0,4)
  scene.add(npc)
  const camera=new T.PerspectiveCamera(70,1,.1,100),ball=new T.Vector3()
  camera.position.set(0,1.5,4)
  const update=crowdRenderer(scene,()=>0)
  const proxy=scene.getObjectByName('crowdSun') as T.InstancedMesh
  const head=npc.getObjectByName('neckPivot')!.children.find(m=>m.castShadow)!
  update(camera,hero,true,1/60,false,ball,true)
  expect(proxy.layers.test(camera.layers)).toBe(false)
  expect(proxy.castShadow).toBe(true)
  expect(proxy.count).toBeGreaterThan(12)
  expect(head.castShadow).toBe(false)
  const version=proxy.instanceMatrix.version
  update(camera,hero,true,1/60,false,ball,false)
  expect(proxy.instanceMatrix.version).toBe(version)
  camera.position.z=10
  update(camera,hero,true,1/60,false,ball,true)
  expect(proxy.count).toBe(0)
  expect(head.castShadow).toBe(false)
  update(camera,hero,false,1/60,false,ball,true)
  expect(head.castShadow).toBe(true)
  expect(proxy.visible).toBe(false)
})

it('alternates speaking, listening and a mid-sentence pause without leaving the lips open',()=>{
  const npc=person(0x2864c0,4)
  const face=npc.getObjectByName('neckPivot')!.children.find(o=>o.userData.eyes)!
  const mouth=(talk:number)=>{
    npc.userData.talk=talk
    animatePeople(1/60,npc,false)
    return face.userData.blink[4]
  }
  expect(mouth(.35)).toBeGreaterThan(.1)
  expect(mouth(1.42)).toBe(0)
  expect(mouth(2.1)).toBeGreaterThan(0)
  expect(mouth(3.2)).toBe(0)
  expect(mouth(-1)).toBe(0)
})
