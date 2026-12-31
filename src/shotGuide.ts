import {Vector3,type Camera} from 'three'
import {shotHeading} from './ballControl'

export function shotGuide(){
 const meter=document.querySelector<HTMLElement>('#charge')!
 const bar=meter.querySelector('i')!
 const arrow=document.createElement('div')
 arrow.id='shotLine'
 arrow.hidden=true
 meter.after(arrow)
 const a=new Vector3(),b=new Vector3()
 return (camera:Camera,ball:Vector3,yaw:number,power:number,side:number)=>{
  const show=power>=0
  if(!show&&arrow.hidden&&!meter.classList.contains('loading'))return
  meter.classList.toggle('loading',show)
  bar.style.width=Math.round(Math.max(0,power)*100)+'%'
  arrow.hidden=true
  if(!show)return
  meter.dataset.power=bar.style.width
  const heading=side?shotHeading(ball.x,ball.z,yaw,side,power):yaw
  a.copy(ball);b.copy(ball)
  const reach=2.2+power*3.4
  b.x-=Math.sin(heading)*reach;b.z-=Math.cos(heading)*reach
  camera.updateMatrixWorld()
  a.project(camera);b.project(camera)
  if(Math.abs(a.z)>1||Math.abs(b.z)>1||Math.abs(a.x)>1||Math.abs(a.y)>1)return
  const dx=(b.x-a.x)*innerWidth/2,dy=(a.y-b.y)*innerHeight/2
  arrow.style.transform='translate('+((a.x+1)*innerWidth/2)+'px,'+((1-a.y)*innerHeight/2)+'px) rotate('+Math.atan2(dy,dx)+'rad)'
  arrow.style.width=Math.hypot(dx,dy)+'px'
  arrow.hidden=false
 }
}
