import * as T from 'three'
import {courtyard} from './courtyard'
import {life} from './life'
import {locals,spots} from './pub'
import {person,animatePeople} from './people'
import {nearest,inside,type Row} from './cityGround'
import './life.css'

export function community(scene:T.Scene,pos:T.Vector3,rows:()=>Row[],driving:()=>boolean){
 const frame=document.createElement('iframe'),tasks=document.createElement('dialog')
 frame.title='Osiedle 1996';frame.id='zone';frame.hidden=true
 tasks.id='activities'
 document.body.append(frame,tasks)
 const action=document.getElementById('door') as HTMLButtonElement
 const status=document.createElement('div');status.id='news';document.body.append(status)
 let timer=0
 function toast(s:string){status.textContent=s;clearTimeout(timer);timer=window.setTimeout(()=>status.textContent='',3600)}
 const questFeet=new T.Vector3(),canvas=document.createElement('canvas')
 const game=life(questFeet,()=>{},()=>{},toast,{doors:[],mural:{canvas,p:canvas.getContext('2d')!,map:new T.CanvasTexture(canvas)}},[])
 const court=new T.Scene(),feet=new T.Vector3()
 court.rotation.y=-Math.PI/2;court.position.set(-6.1,0,.2)
 scene.add(court)
 const yard=courtyard(court,feet,game.reward)
 // The frontage steps back beyond the recessed entry.
 for(const node of court.children)if(node.userData.window||node.position.x===8&&node.position.y>4)node.position.z-=2.3
 const actors=court.children.filter((o):o is T.Group=>o instanceof T.Group)
 const shade=document.createElement('canvas');shade.width=shade.height=64
 const ctx=shade.getContext('2d')!,gradient=ctx.createRadialGradient(32,32,1,32,32,32)
 gradient.addColorStop(0,'#1c130cb0');gradient.addColorStop(1,'#1c130c00')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false})
 const plane=new T.PlaneGeometry(1.35,.88)
 const neighbours=locals.map(([name,,,shirt])=>{
  const model=person(shirt);scene.add(model)
  const contact=new T.Mesh(plane,shadow);contact.rotation.x=-Math.PI/2;contact.position.y=.024;model.add(contact)
  const c=document.createElement('canvas');c.width=256;c.height=64
  const p=c.getContext('2d')!;p.fillStyle='#132c32db';p.fillRect(0,0,256,64)
  p.font='bold 34px Arial';p.textAlign='center';p.fillStyle='#fff4cc';p.fillText(name,128,45,236)
  const tag=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}))
  tag.scale.set(1.42,.355,1);tag.position.y=2.1;model.add(tag)
  return {model,tag}
 })
 // Local gameplay positions are projected onto the nearest mapped pedestrian way.
 const anchors=[[-13,-31],[-13,-38],[-11,-6],[-11,-16],[-13,-50],[-12,-60],[-11,6],[-65.6,57.3],[308.5,246.5],[-11,-72]]
 let last:Row[]|undefined,hidden=-2,address='',who=-1,ready=false,destination=''
 function locate(){
  const data=rows()
  if(last!==data||hidden!==game.hidden){
   last=data;hidden=game.hidden
   const paths=data.filter(r=>r[0]===3),blocks=data.filter(r=>r[0]===1)
   neighbours.forEach(({model},i)=>{
    const [x,z]=i===2&&hidden>=0?[-6-spots[hidden][1],spots[hidden][0]]:anchors[i]
    const {px,pz,dist}=nearest(paths,x,z)
    model.position.set(px,.03,pz)
    model.userData.placed=dist<35&&!blocks.some(r=>inside(r[1],px,pz))
   })
   for(const r of data)if(r[0]===7&&r[3].startsWith('Łucznicza ')){
    const [[a,b]]=r[1],p=nearest(paths,a,b)
    doors.set(r[3],r[3]==='Łucznicza 43'?[-6.1,.2]:[p.px,p.pz])
   }
  }
  let best=5.6;address=''
  for(const [name,[x,z]] of doors){
   const d=Math.hypot(pos.x-x,pos.z-z)
   if(d<best){best=d;address=name}
  }
 }
 const doors=new Map<string,number[]>()
 function send(){frame.contentWindow?.postMessage(destination,location.origin);frame.contentWindow?.focus()}
 function visit(name:string){
  tasks.close();destination=name;yard.silence()
  frame.hidden=false
  if(!frame.src)frame.src='/?classic=1&zone=1'
  if(ready)send()
 }
 window.addEventListener('message',e=>{
  if(e.source!==frame.contentWindow||e.origin!==location.origin)return
  if(e.data==='prepared'){ready=true;send()}
  if(e.data==='outside'){frame.hidden=true;game.refresh();window.focus()}
 })
 tasks.innerHTML='<form method="dialog"><button>× Zamknij</button></form><h2>Niebuszewo ’96</h2>'
 for(const [id,title] of [['boisko','Boisko · mecz i Sylwester'],['pub','Pub Pod Sumem · DJ'],['sklep','U Fisza · automaty'],['plac','Plac zabaw'],['rower','Rower i graffiti'],['sanki','Górka'],['menu','Postać · pogoda · multiplayer'],['resume','Wznów pobyt na osiedlu']]){
  const b=document.createElement('button');b.textContent=title;b.onclick=()=>visit(id);tasks.append(b)
 }
 document.getElementById('tasks')!.onclick=()=>tasks.showModal()
 action.onclick=()=>{
  if(yard.interact()||yard.neighbours96.talk())return
  if(who>=0){
   const [,x,z]=locals[who],point=who===2&&hidden>=0?spots[hidden]:[x,z]
   questFeet.set(point[0],0,point[1]);game.interact()
  }else if(address)visit(address)
 }
 function update(dt:number){
  feet.set(pos.z-.2,0,-pos.x-6.1)
  court.visible=feet.lengthSq()<110*110
  if(court.visible){
   yard.update(dt,!driving(),false)
   for(const actor of actors)if(actor.visible)animatePeople(dt,actor,false)
  }else document.getElementById('voices')!.textContent=''
  if(hidden!==game.hidden)locate()
  who=-1;let best=2.5
  neighbours.forEach(({model,tag},i)=>{
   const d=model.position.distanceTo(pos)
   model.visible=model.userData.placed&&d<65
   if(!model.visible)return
   tag.visible=d<11
   if(d<best){best=d;who=i}
   if(d<9)model.rotation.y=Math.atan2(pos.x-model.position.x,pos.z-model.position.z)
   animatePeople(dt,model,false)
  })
  const label=(court.visible&&(yard.action()||yard.neighbours96.action))||
   (who>=0?'Rozmawiaj · '+locals[who][0]:address?address+' · Wejdź':'')
  action.hidden=driving()||!label
  if(action.textContent!==label)action.textContent=label
 }
 return {get away(){return !frame.hidden},update,locate}
}
