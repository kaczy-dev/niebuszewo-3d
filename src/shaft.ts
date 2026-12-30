import * as T from 'three'
import {rigidParts} from './rigidParts'

// Only the lift scene uses these meshes. All floors share a single atlas.
export function shaft(studio:T.Scene){
 const shell=new T.Group(),car=new T.Group()
 studio.add(shell,car)
 const concrete=new T.MeshStandardMaterial({roughness:.88})
 const box=new T.BoxGeometry()
 const walls=rigidParts(box,concrete),roof=rigidParts(box,concrete)
 for(const s of [-1,1]){
  walls.add(0x65645c,1.31*s,18,0,.1,46,3.8)
  walls.add(0x403f38,1.15*s,18,-.34,.12,46,.18)
  walls.add(0xb8b3a5,1.08*s,18,-.34,.038,46,.086)
  walls.add(0x292925,.94*s,18,-.96,.034,46,.034)
  walls.add(0x797065,.97*s,18,-1.47,.65,46,.12)
  for(let i=0;i<3;i++)roof.add(0x262525,.84*s+i*.042,3.3,.51,.025,7,.025)
 }
 const sheet=document.createElement('canvas')
 sheet.width=256;sheet.height=128*13
 const c=sheet.getContext('2d')!
 c.textAlign='center';c.font='bold 86px Arial'
 const atlas=new T.CanvasTexture(sheet)
 atlas.colorSpace=T.SRGBColorSpace
 const labels=new T.MeshBasicMaterial({map:atlas})
 for(let i=0;i<=12;i++){
  const y=i*2.88
  walls.add(0x282924,0,y+.98,-1.59,1.44,2.88,.12)
  for(const s of [-1,1]){
   walls.add(0x415a50,s*.32,y+1.09,-1.47,.628,2.17,.085)
   walls.add(0x252a26,s*.32,y+1.32,-1.416,.182,.71,.038)
   walls.add(i%3===0?0xc2b492:0xe9ca8f,s*.32,y+1.32,-1.391,.137,.64,.012)
   for(let j=0;j<4;j++)walls.add(0x383731,s*.32+(j-1.5)*.032,y+1.32,-1.38,.009,.64,.012)
   walls.add(0x47443c,s*1.14,y+.05,0,.27,.12,2.8)
  }
  walls.add(0x9b8973,0,y,-1.36,2.55,.085,.15)
  walls.add(0x423e38,0,y+2.42,-1.47,2.53,.39,.09)
  walls.add(0xffda92,.73,y+2.45,-1.37,.32,.067,.07)
  c.fillStyle='#192623';c.fillRect(0,i*128,256,128)
  c.fillStyle='#ffda91';c.fillText(i===0?'P':i===12?'DACH':String(i),128,i*128+96,230)
  const plane=new T.PlaneGeometry(.61,.305),uv=plane.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setY(j,(12-i+uv.getY(j))/13)
  const label=new T.Mesh(plane,labels)
  label.position.set(0,y+2.42,-1.41);shell.add(label)
 }
 roof.add(0x4e544f,0,-.08,0,1.96,.16,2.35)
 roof.add(0x292e2e,0,.016,-.25,1.08,.04,.86)
 roof.add(0x70766e,0,.044,-.25,1.01,.026,.79)
 for(let i=0;i<16;i++)roof.add(0x545851,0,.062,-.6+i*.047,.96,.012,.01)
 for(const s of [-1,1]){
  roof.add(0xc69b47,s*.85,.68,0,.05,.05,2.1)
  for(const z of [-1,0,1])roof.add(0x987339,s*.85,.34,z,.046,.68,.046)
 }
 roof.add(0x333532,0,.13,-.97,1.58,.26,.18)
 for(let i=0;i<14;i++)roof.add(i%2?0xe8a739:0x242526,(i-6.5)*.105,.136,-.866,.104,.18,.015).rotation.z=-.22
 walls.finish(shell);roof.finish(car)
 return {shell,car}
}
