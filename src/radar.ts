import type {Group,Vector3} from 'three'
import {toLocal,rotation} from './pitchFrame'
import {botSlots,red} from './room'

/** Top of the diagram is the opponent's goal (+Z). Looking upfield, right is -X. */
export function pitchRadar(players:Group[]){
 const canvas=document.createElement('canvas')
 canvas.width=320;canvas.height=440;canvas.id='radar'
 canvas.setAttribute('aria-label','Boisko. Atakujesz w górę, twoja pozycja jest żółta.')
 document.querySelector('#hud')!.append(canvas)
 const c=canvas.getContext('2d')!
 const field=document.createElement('canvas')
 field.width=320;field.height=440
 const bg=field.getContext('2d')!
 bg.strokeStyle='#fffa';bg.lineWidth=2
 bg.strokeRect(50,50,220,340)
 bg.beginPath();bg.moveTo(50,220);bg.lineTo(270,220);bg.stroke()
 bg.beginPath();bg.arc(160,220,36,0,Math.PI*2);bg.stroke()
 for(const sign of [-1,1]){
  const y=220+170*sign
  bg.strokeRect(105,y,110,-48*sign)
  bg.fillStyle=sign<0?'#ff8e77':'#78c7ff'
  bg.fillRect(135,y,50,10*sign)
 }
 const dot=(x:number,y:number,r:number,color:string)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();c.strokeStyle='#0e1c21';c.lineWidth=3;c.stroke()
 }
 return (active:boolean,hero:Vector3,yaw:number,ball:{x:number,z:number},slot:number,host?:number[])=>{
  canvas.hidden=!active
  if(!active)return
  hero=toLocal(hero);yaw-=rotation
  ball=toLocal({x:ball.x,y:0,z:ball.z})
  if(host){const p=toLocal({x:host[0],y:0,z:host[2]});host=[p.x,p.y,p.z]}
  c.clearRect(0,0,320,440);c.save()
  if(red(slot)){c.translate(320,440);c.rotate(Math.PI)}
  c.drawImage(field,0,0)
  const x=160-hero.x*10,y=220-(hero.z-30)*10
  c.save();c.translate(x,y);c.rotate(Math.PI-yaw)
  const cone=c.createRadialGradient(0,0,6,0,0,86)
  cone.addColorStop(0,'#ffd583b5');cone.addColorStop(1,'#ffd58300')
  c.fillStyle=cone;c.beginPath();c.moveTo(0,0);c.arc(0,0,86,-2.36,-.78);c.fill()
  c.restore()
  if(slot>0&&host)dot(160-host[0]*10,220-(host[2]-30)*10,9,'#73caff')
  players.forEach((p,i)=>{
   if(i!==botSlots[slot])dot(160-p.position.x*10,220-(p.position.z-30)*10,9,p.userData.team===0x2864c0?'#73caff':'#ff816d')
  })
  dot(x,y,11,'#ffc251')
  dot(160-ball.x*10,220-(ball.z-30)*10,6.6,'#fff')
  c.restore()
 }
}
