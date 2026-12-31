import * as T from 'three'
import {person} from './people'

export function disco29(scene:T.Scene){
 const room=new T.Group(),crowd:T.Group[]=[],lights:T.MeshLambertMaterial[]=[]
 const spots:T.PointLight[]=[]
 const cube=new T.BoxGeometry()
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  const m=new T.Mesh(cube,new T.MeshLambertMaterial({color}))
  m.position.set(x,20.16+y,z);m.scale.set(w,h,d);room.add(m)
  return m.material
 }
 function setup(){
  scene.add(room)
  for(let i=0;i<20;i++)box(-3.76-i*.6,.007,-4.9,.594,.014,9.25,[0x875338,0x966247,0xa0704e][i%3])
  box(-9.55,1.4,-9.48,12.16,2.8,.08,0x753540)
  box(-15.65,1.4,-4.9,.08,2.8,9.2,0x39314b)
  box(-9.55,1.4,-.33,12.16,2.8,.08,0x634337)
  box(-3.47,1.4,-4.9,.08,2.8,9.2,0x684338)
  box(-3.55,1,-1.85,.1,2,1.1,0x391e15)
  for(const z of [-2,-7.7]){
   box(-15,1,z,.8,2,.86,0x16131e)
   for(const y of [.5,1.4])box(-14.59,y,z,.05,.52,.52,0x494850)
  }
  for(let j=0;j<3;j++){
   const color=[0xff427b,0x53ceff,0xff9832][j]
   const l=new T.PointLight(color,10,6)
   l.position.set(-7-j*3,22.4,-4.9);room.add(l);spots.push(l)
   const m=box(-7-j*3,2.64,-4.9,2.6,.09,.15,color)
   m.emissive.setHex(color);lights.push(m)
  }
  for(let i=0;i<12;i++){
   const dancer=person(i<10?[0xa34b89,0xb25233,0x794ab2,0xa24242,0xb72d4b][i%5]:0x336875,60+i)
   dancer.name=i<10?'Tancerka '+(i+1):'Imprezowicz '+(i-9)
   dancer.userData.dance=true
   scene.add(dancer);crowd.push(dancer)
  }
 }
 return (active:boolean,t:number,mode=0,lead=false)=>{
  if(!crowd.length){if(!active)return;setup()}
  room.visible=active
  crowd.forEach((m,i)=>{
   m.visible=active
   if(!active)return
   const x=-6.5-i%4*2.15+.22*Math.sin(t*2+i)
   const z=-2.2-Math.floor(i/4)*2.65+.21*Math.cos(t*2+i)
   m.position.set(x,20.18,z)
   m.rotation.y=lead?Math.sin(t*3)*.65:Math.atan2(-9.6-x,-4.9-z)+.35*Math.sin(t+i)
  })
  if(active)lights.forEach((l,i)=>{
   const color=mode===1?0xff9944:mode===2?0x428cff:[0xff427b,0x53ceff,0xff9832][i]
   spots[i].color.setHex(color);l.emissive.setHex(color)
   l.emissiveIntensity=.9+.65*Math.sin(t*4+i*2)
  })
 }
}
