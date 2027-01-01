import {expect,it,vi,afterEach} from 'vitest'
import * as T from 'three'
import {person} from './people'

afterEach(()=>{vi.unstubAllGlobals()})

it('shares a filtered skin and hair map without tinting accessories',()=>{
 const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},setLineDash(){},stroke(){},createLinearGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8Array(0)}),putImageData(){}}
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>context})})
 const heads=[[0x174d45,28],[0x2864c0,4],[0x2864c0,5],[0x263953,30],[0x916944,6]].map(([shirt,id])=>{
  const pivot=person(shirt,id).getObjectByName('neckPivot')!
  return pivot.children.find(o=>o.userData.eyes) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 })
 const map=heads[0].material.map as T.DataTexture
 expect(map.generateMipmaps).toBe(true)
 expect(map.wrapS).toBe(T.RepeatWrapping)
 const {width,height,data}=map.image
 const middle=4*width*(height/2)
 if(!data)throw Error("Missing face pixels")
 expect(data.slice(middle,middle+width*4).every(v=>v===255)).toBe(true)
 for(const [index,head] of heads.entries()){
  expect(head.material.map).toBe(map)
  const uv=head.geometry.getAttribute('uv')
  const rows=new Set<number>()
  for(let i=0;i<uv.count;i++)rows.add(uv.getY(i))
  expect(rows.has(.5)).toBe(true)
  expect(Math.min(...rows)).toBeGreaterThan(0)
  expect(Math.min(...rows)).toBeLessThan(.45)
  expect(Math.max(...rows)).toBeLessThan(1)
  expect(Math.max(...rows)>.55).toBe(index!==0)
  for(const name of ['position','color','uv'])expect(head.geometry.getAttribute(name).array.every(Number.isFinite)).toBe(true)
 }
})
