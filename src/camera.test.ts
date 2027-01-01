import {afterEach,expect,it,vi} from 'vitest'
import * as T from 'three'
import type R from '@dimforge/rapier3d-compat'
import {cameraRig} from './camera'

afterEach(()=>vi.unstubAllGlobals())

function setup(){
  vi.stubGlobal('document',{querySelector:()=>({})})
  let wall=Infinity
  const world={castShape:(_p:unknown,_r:unknown,_v:unknown,_s:unknown,_gap:number,end:number)=>
    wall<end?{time_of_impact:wall}:null}
  const camera=new T.PerspectiveCamera(73,1.6,.1,100)
  const rig=cameraRig(camera,world as unknown as R.World,{} as R.Collider)
  const eye=new T.Vector3(0,1.6,0)
  function frame(dt=1/60){
    rig.update(eye,0,0,dt,false,false)
    return rig.distance
  }
  for(let i=0;i<90;i++)frame()
  return {rig,frame,block:(distance:number)=>{wall=distance}}
}

it('eases a rapid zoom but immediately clears a wall outside the target distance',()=>{
  const {rig,frame,block}=setup()
  rig.zoom(Math.log(2))
  const first=frame()
  expect(first).toBeGreaterThan(3.5)
  expect(first).toBeLessThan(4)
  block(2.9)
  expect(frame()).toBeCloseTo(2.875)
  block(.4)
  expect(frame()).toBe(0)
  block(Infinity)
  for(let i=0;i<90;i++)frame()
  expect(rig.distance).toBeCloseTo(2)
})

it('tracks the same zoom at 30, 60 and 120 fps without overshooting',()=>{
  for(const fps of [30,60,120]){
    const {rig,frame}=setup()
    rig.zoom(Math.log(2))
    let previous=rig.distance
    for(let i=0;i<fps/5;i++){
      const d=frame(1/fps)
      expect(d).toBeLessThan(previous)
      expect(d).toBeGreaterThan(2)
      previous=d
    }
    expect(previous).toBeCloseTo(2+2*Math.exp(-2.4),4)
  }
})
