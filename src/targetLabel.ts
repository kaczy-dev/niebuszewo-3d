import {Vector3,type Group,type PerspectiveCamera} from 'three'

// One screen-space outline, independent of character detail level. No extra
// scene pass, duplicated limbs, or per-frame measurements of DOM rectangles.
export function targetLabel(hud:HTMLElement){
 const focus=document.createElement('div'),name=document.createElement('span')
 focus.className='npcFocus';focus.hidden=true
 focus.append(name);hud.prepend(focus)
 const head=new Vector3(),feet=new Vector3()
 return (actor:Group|undefined,camera:PerspectiveCamera)=>{
  if(!actor?.visible||!actor.parent){
   if(!focus.hidden)focus.hidden=true
   return
  }
  actor.getWorldPosition(feet)
  head.copy(feet);head.y+=1.9*actor.scale.y
  head.project(camera);feet.project(camera)
  if(head.z>1||head.z< -1||Math.abs(head.x)>1||Math.abs(head.y)>1){
   if(!focus.hidden)focus.hidden=true
   return
  }
  const who=actor.userData.targetName||actor.name||'Sąsiad'
  if(name.textContent!==who)name.textContent=who
  const screen=innerHeight/2
  const h=Math.round(Math.max(34,(head.y-feet.y)*screen))
  const w=Math.round(Math.max(24,h*.4))
  const x=Math.round((head.x+1)*innerWidth/2-w/2),y=Math.round((1-head.y)*screen)
  if(focus.hidden)focus.hidden=false
  focus.style.transform='translate3d('+x+'px,'+y+'px,0)'
  focus.style.width=w+'px'
  focus.style.height=h+'px'
 }
}
