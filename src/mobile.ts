import {peerBadge} from './peerMarkers'
import {readStick,stickOrigin} from './stick'
import {streets} from './west'
import type {Routes} from './routes'
import type {Vector3} from 'three'
export const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
// Camera drag and tap-to-walk must never claim the same motion.
export const tapSlop=6
export function controls(hud:HTMLElement,look:(dx:number,dy:number)=>void,zoom:(amount:number)=>void,takeOver:()=>void){
 const pad=document.createElement('div')
 pad.id='touch';hud.append(pad)
 pad.innerHTML='<div id="stick"><i></i></div><div class="topkeys"></div><div class="actions"></div><div class="zoomKeys"></div>'
 const input={x:0,z:0,autoSprint:true,reset:resetTouches,get looking(){return fingers.size>0}}
 const grip=document.querySelector<HTMLInputElement>('#leftHand')!
 const sprint=document.querySelector<HTMLInputElement>('#autoSprint')!
 try{
  const saved=JSON.parse(localStorage.getItem('controls96')||'{}')
  grip.checked=saved.leftHand===true
  sprint.checked=saved.autoSprint!==false
 }catch{}
 function layout(){
  input.autoSprint=sprint.checked
  document.body.classList.toggle('leftHand',grip.checked)
  const button=pad.querySelector<HTMLElement>('#keyShiftLeft')!
  button.hidden=input.autoSprint
 }
 function saveLayout(){
  layout()
  try{localStorage.setItem('controls96',JSON.stringify({leftHand:grip.checked,autoSprint:sprint.checked}))}catch{}
 }
 grip.onchange=sprint.onchange=saveLayout
 const stick=pad.querySelector('#stick') as HTMLElement
 const nub=stick.firstChild as HTMLElement
 const origin={x:0,z:0}
 let owner=-1,centerX=0,centerY=0,radius=0,travel=0
 const move=(e:PointerEvent)=>{
  if(e.pointerId!==owner)return
  readStick(input,e.clientX-centerX-origin.x,e.clientY-centerY-origin.z,radius)
  nub.style.transform='translate('+input.x*travel+'px,'+input.z*travel+'px)'
 }
 stick.onpointerdown=e=>{
  if(owner>=0)return
  takeOver()
  const rect=stick.getBoundingClientRect()
  centerX=rect.left+rect.width/2;centerY=rect.top+rect.height/2
  radius=rect.width*.36;travel=(stick.clientWidth-nub.offsetWidth)/2
  stickOrigin(origin,e.clientX-centerX,e.clientY-centerY,radius)
  owner=e.pointerId;stick.setPointerCapture(owner);move(e)
 }
 stick.onpointermove=move
 const releaseStick=(e:PointerEvent)=>{
  if(e.pointerId!==owner)return
  owner=-1;input.x=input.z=0;nub.style.transform=''
 }
 stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=releaseStick
 // Keep secondary toggles out of the walking controls. The rear view
 // remains a hold button, so never collapse the tray on its pointerdown.
 const more=document.createElement('button'),extras=document.createElement('div')
 more.id='moreControls';more.type='button';more.textContent='•••'
 extras.id='extraControls';extras.hidden=true
 more.setAttribute('aria-controls',extras.id)
 more.setAttribute('aria-label','Więcej sterowania')
 const collapse=(closed:boolean)=>{
  extras.hidden=closed
  more.setAttribute('aria-expanded',String(!closed))
 }
 collapse(true)
 more.onclick=()=>collapse(!extras.hidden)
 const cancelButtons:Array<()=>void>=[]
 const key=(key:string,down:boolean)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:key}))
 for(const [code,label] of [['Escape','Ⅱ'],['KeyQ','Cele'],['KeyV','Kamera'],['KeyF','Światło'],['KeyM','♫'],['KeyE','Akcja'],['KeyX','Wyjdź z pokazu'],['KeyY','Sąsiad'],['Space','Skok'],['L','Strzał'],['R','Podaj'],['KeyR','Piłka'],['ControlLeft','Kucnij'],['ShiftLeft','Biegnij'],['Minus','−'],['Digit0','⟲'],['Equal','+'],['KeyC','Tył'],['KeyG','Z góry']]){
  const b=document.createElement('button');b.textContent=label;b.id='key'+code;b.hidden=code==='KeyX'||code==='KeyY'
  if(['KeyF','KeyM','KeyC'].includes(code))extras.append(b)
  else pad.querySelector(['Escape','KeyQ','KeyV'].includes(code)?'.topkeys':['Minus','Digit0','Equal','KeyG'].includes(code)?'.zoomKeys':'.actions')!.append(b)
  const names:Record<string,string>={Minus:'Oddal',Equal:'Przybliż',Digit0:'Wycentruj kamerę',Escape:'Pauza',KeyM:'Dźwięk',KeyC:'Przytrzymaj, aby spojrzeć do tyłu'}
  if(names[code])b.setAttribute('aria-label',names[code])
  let pressed=-1,lastX=0
  b.onpointerdown=e=>{e.preventDefault();e.stopPropagation()
   if(pressed!==-1)return
   pressed=e.pointerId;lastX=e.clientX;b.setPointerCapture(pressed)
   if(code.length===1)window.dispatchEvent(new MouseEvent('mousedown',{button:code==='L'?0:2}));else key(code,true)}
  if(code==='L')b.onpointermove=e=>{
   if(pressed!==e.pointerId)return
   look((e.clientX-lastX)*.76,0);lastX=e.clientX
  }
  const release=(e?:PointerEvent)=>{
   if(pressed===-1||e&&pressed!==e.pointerId)return
   const id=pressed
   pressed=-1
   if(!e&&b.hasPointerCapture(id))b.releasePointerCapture(id)
   if(code==='L'){
    window.dispatchEvent(e?.type==='pointerup'?new MouseEvent('mouseup',{button:0}):new Event('cancel-shot'))
   }else if(code!=='R')key(code,false)
  }
  cancelButtons.push(release)
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=release
  b.onclick=e=>{
   if(e.detail!==0)return
   if(code.length===1){
    const button=code==='L'?0:2
    window.dispatchEvent(new MouseEvent('mousedown',{button}))
    window.dispatchEvent(new MouseEvent('mouseup',{button}))
   }else{key(code,true);key(code,false)}
  }
 }
 const top=pad.querySelector('.topkeys')!
 top.append(more,extras)
 window.addEventListener('pointerdown',e=>{
  if(!extras.hidden&&e.target!==more&&!extras.contains(e.target as Node))collapse(true)
 },true)
 const fingers=new Map<number,{x:number,z:number,startX:number,startZ:number,dragging:boolean}>()
 const canvas=document.querySelector('canvas')!
 let pinchBase=0,pinchFrame:number|undefined
 function span(){
  const [a,b]=fingers.values()
  return Math.hypot(a.x-b.x,a.z-b.z)
 }
 function cancelPinch(){
  if(pinchFrame!==undefined)cancelAnimationFrame(pinchFrame)
  pinchFrame=undefined
 }
 function samplePinch(){
  pinchFrame=undefined
  const distance=span()
  // When fingertips overlap or cross, re-anchor before resuming the zoom.
  if(distance<18||pinchBase<18){pinchBase=distance;return}
  if(Math.abs(distance-pinchBase)<1)return
  zoom(Math.log(distance/pinchBase))
  pinchBase=distance
 }
 canvas.onpointerdown=e=>{
  if(e.pointerType==='mouse'||fingers.size>=2)return
  fingers.set(e.pointerId,{x:e.clientX,z:e.clientY,startX:e.clientX,startZ:e.clientY,dragging:false})
  if(fingers.size===2)pinchBase=span()
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  const last=fingers.get(e.pointerId)
  if(!last)return
  const dx=e.clientX-(last.dragging?last.x:last.startX)
  const dy=e.clientY-(last.dragging?last.z:last.startZ)
  last.x=e.clientX;last.z=e.clientY
  if(fingers.size===2){
   // Both fingers deliver separate events. Measure their final separation
   // once per frame so parallel swipes don't jitter at the zoom limits.
   if(pinchFrame===undefined)pinchFrame=requestAnimationFrame(samplePinch)
   return
  }
  if(!last.dragging){
   const distance=Math.hypot(dx,dy)
   if(distance<=tapSlop)return
   last.dragging=true
   const excess=1-tapSlop/distance
   look(dx*excess,dy*excess)
  }else look(dx,dy)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!fingers.has(e.pointerId))return
  if(pinchFrame!==undefined){
   cancelPinch()
   if(e.type==='pointerup')samplePinch()
  }
  fingers.delete(e.pointerId)
  for(const finger of fingers.values()){
   finger.startX=finger.x;finger.startZ=finger.z;finger.dragging=false
  }
 }
 function resetTouches(){
  collapse(true)
  cancelPinch()
  for(const cancel of cancelButtons)cancel()
  input.x=input.z=0;nub.style.transform=''
  if(owner>=0&&stick.hasPointerCapture(owner))stick.releasePointerCapture(owner)
  owner=-1
  for(const id of fingers.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  fingers.clear()
 }
 let width=innerWidth,height=innerHeight
 window.addEventListener('resize',()=>{
  if(width===innerWidth&&height===innerHeight)return
  width=innerWidth;height=innerHeight
  resetTouches()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)resetTouches()})
 layout()
 if(touch)document.body.classList.add('mobile')
 return input
}

export function mapView(hud:HTMLElement,routes:Routes){
 const map=document.createElement('canvas');map.width=map.height=320;map.id='map';hud.append(map)
 const c=map.getContext('2d')!
 const tag=document.createElement('div');tag.id='target';hud.append(tag)
 let until=0
 return (pos:Vector3,yaw:number,goal:[string,number,number],show:boolean,friends:ReadonlyMap<number,number[]>,self:number,space=0)=>{
  tag.hidden=map.hidden=!show
  if(!show||performance.now()<until)return
  until=performance.now()+66
  const [name,gx,gz]=goal
  const d=Math.hypot(gx-pos.x,gz-pos.z)
  const search=['Gorąco!','Ciepło…','Szukaj Darka'].includes(name)
  tag.textContent=search?name:name+' · '+Math.round(d)+' m'
  if(hud.classList.contains('withAtlas'))return
  c.fillStyle='#213e37';c.fillRect(0,0,320,320)
  c.save();c.translate(160,160)
  const scale=Math.min(5,134/Math.max(1,d))
  c.scale(scale,scale);c.translate(-pos.x,-pos.z)
  function rect(x:number,z:number,w:number,h:number,fill:string){
   c.fillStyle=fill;c.fillRect(x-w/2,z-h/2,w,h)
  }
  for(const z of [-115,-23,132])rect(0,z,310,7,'#496061')
  rect(56.5,64,197,7,'#496061')
  c.lineWidth=7;c.strokeStyle='#647675';c.beginPath()
  for(const [a,b,u,v] of streets){c.moveTo(a,b);c.lineTo(u,v)}
  c.stroke()
  for(const x of [-42,42,119])rect(x,0,7,310,'#496061')
  for(const x of [-82,0,82])for(const z of [-93,-43,84,115])if(x!==82||z!==84)rect(x,z,64,13,'#83908b')
  for(const x of [-135,-80,80,135])rect(x,21,13,64,'#83908b')
  rect(82,88,51,13,'#c07648')
  for(const x of [60,104])rect(x,95,11,20,'#c07648')
  rect(-100,46,13.8,8,'#da9365')
  rect(-100,50,2,1.4,'#ffe7b6')
  rect(-127,33,3,7,'#ffb770');rect(56,9,20,54,'#829b78');rect(27,46,10,8,'#d99c57')
  rect(0,-6.5,64,13,'#d4c7a6')
  for(const z of [3,56])rect(0,z,150,1.9,'#818979')
  for(const x of [-18,18])rect(x,30,1.9,54,'#818979')
  rect(0,30,22,34,'#548659');rect(0,30,22,.35,'#c7dec2')
  rect(-27,17,12,10,'#b45054');rect(26,20,6,13,'#bd9861')
  c.strokeStyle='#ffda79';c.lineWidth=3/scale;c.setLineDash([6/scale,5/scale])
  c.beginPath();c.moveTo(pos.x,pos.z)
  const lobby=pos.z<0&&Math.abs(pos.x)<4&&pos.z>-12
  if(lobby)c.lineTo(0,2)
  const path=routes.path(lobby?0:pos.x,lobby?2:pos.z,gx,gz)
  for(const [x,z] of path)c.lineTo(x!,z!)
  c.lineTo(gx,gz);c.stroke()
  c.fillStyle=search?'#ffbf4a60':'#ffbf4a';c.beginPath();c.arc(gx,gz,search?15:10/scale,0,7);c.fill()
  for(const [id,p] of friends){
   if(id===self||p[9]!==space)continue
   const x=p[0]-pos.x,z=p[2]-pos.z
   const shrink=Math.min(1,145/(scale*Math.hypot(x,z)))
   c.beginPath();c.arc(pos.x+x*shrink,pos.z+z*shrink,10/scale,0,Math.PI*2)
   c.fillStyle=peerBadge(id).color;c.fill()
   c.strokeStyle='#13292c';c.lineWidth=2/scale;c.setLineDash([]);c.stroke()
  }
  c.restore();c.save();c.translate(160,160);c.rotate(-yaw)
  c.beginPath();c.moveTo(0,-19);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath()
  c.fillStyle='white';c.strokeStyle='#123';c.lineWidth=4;c.stroke();c.fill();c.restore()
 }
}
