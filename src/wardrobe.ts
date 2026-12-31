import {gameStorage} from './save'
import * as T from 'three'
import {person,animatePeople} from './people'

const outfits=[
 {name:'Dres z ortalionu',color:0x1c6969},
 {name:'Czapka i plecak',color:0xb54b31},
 {name:'Słuchawki i bluza',color:0x854680},
 {name:'Kurtka jeansowa',color:0x476988}
]

export function wardrobe(scene:T.Scene,resize:()=>void,restore:()=>void){
 const studio=new T.Scene()
 const lens=new T.PerspectiveCamera(36,1,.05,30)
 studio.background=new T.Color(0x172b32)
 const rim=new T.DirectionalLight(0xffc48b,3.8)
 rim.position.set(1,2,-2)
 const key=new T.DirectionalLight(0xffefd7,2.4)
 key.position.set(-2,3,3)
 studio.add(rim,key,new T.HemisphereLight(0xe4f6ff,0xd4a48b,1.58))
 const plinth=new T.Mesh(new T.CylinderGeometry(.76,.81,.11,48),new T.MeshStandardMaterial({color:0x40545a}))
 plinth.position.y=-.062
 studio.add(plinth)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')!
 const shade=ctx.createRadialGradient(64,64,0,64,64,64)
 shade.addColorStop(0,'#000b');shade.addColorStop(1,'#0000')
 ctx.fillStyle=shade;ctx.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(.96,.76),new T.MeshBasicMaterial({
  transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false
 }))
 shadow.rotation.x=-Math.PI/2
 studio.add(shadow)
 const closet=document.querySelector<HTMLElement>('#closet')!
 const label=document.querySelector<HTMLElement>('#outfit')!
 const menu=document.querySelector<HTMLElement>('#menu')!
 const models=new Map<string,T.Group>()
 let chosen=0,index=0,angle=-.35
 try{
  const saved=Number(gameStorage.getItem('outfit96'))
  if(Number.isInteger(saved)&&outfits[saved])chosen=saved
 }catch{}
 function model(slot:number,look:number){
  const id=slot+'-'+look
  let actor=models.get(id)
  if(!actor){
   actor=person(outfits[look].color,look)
   actor.visible=false
   models.set(id,actor)
   scene.add(actor)
  }
  return actor
 }
 function choose(step:number){
  model(-2,index).visible=false
  index=(index+step+outfits.length)%outfits.length
  const actor=model(-2,index)
  studio.add(actor)
  actor.visible=true
  label.textContent=outfits[index].name
 }
 function close(){
  model(-2,index).visible=false
  closet.hidden=true;menu.hidden=false;restore()
 }
 document.querySelector<HTMLButtonElement>('#dress')!.onclick=()=>{
  menu.hidden=true;closet.hidden=false;resize()
  index=chosen;choose(0)
 }
 document.querySelector<HTMLButtonElement>('#wear')!.onclick=()=>{
  chosen=index
  try{gameStorage.setItem('outfit96',String(chosen))}catch{}
  close()
 }
 document.querySelector<HTMLButtonElement>('#cancelLook')!.onclick=close
 document.querySelector<HTMLButtonElement>('#previousLook')!.onclick=()=>choose(-1)
 document.querySelector<HTMLButtonElement>('#nextLook')!.onclick=()=>choose(1)
 addEventListener('keydown',e=>{if(!closet.hidden&&e.code==='Escape')close()})
 let previousX=0
 closet.onpointerdown=e=>{
  if(e.target!==closet)return
  previousX=e.clientX;closet.setPointerCapture(e.pointerId)
 }
 closet.onpointermove=e=>{
  if(!closet.hasPointerCapture(e.pointerId))return
  angle+=(e.clientX-previousX)*.016;previousX=e.clientX
 }
 function preview(dt:number){
  const actor=model(-2,index)
  actor.rotation.y=angle
  lens.aspect=innerWidth/innerHeight
  const range=Math.max(4.62,1.7/lens.aspect)
  lens.position.set(0,1.08,range)
  lens.lookAt(0,.84,0)
  lens.updateProjectionMatrix()
  animatePeople(dt,actor,false)
 }
 return {get selected(){return chosen},get open(){return !closet.hidden},model,studio,lens,preview}
}
