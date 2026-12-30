import type {Routes} from './routes'
import type {Vector3} from 'three'
export const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
export function controls(hud:HTMLElement,look:(dx:number,dy:number)=>void){
 const pad=document.createElement('div')
 pad.id='touch';hud.append(pad)
 pad.innerHTML='<div id="stick"><i></i></div><div class="topkeys"></div><div class="actions"></div>'
 const input={x:0,z:0}
 const stick=pad.querySelector('#stick') as HTMLElement
 const nub=stick.firstChild as HTMLElement
 const move=(e:PointerEvent)=>{
  const rect=stick.getBoundingClientRect()
  let x=e.clientX-rect.left-rect.width/2,z=e.clientY-rect.top-rect.height/2
  const r=Math.max(rect.width*.36,Math.hypot(x,z));x/=r;z/=r
  input.x=x;input.z=z;nub.style.transform='translate('+x*34+'px,'+z*34+'px)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)}
 stick.onlostpointercapture=()=>{input.x=input.z=0;nub.style.transform=''}
 const key=(key:string,down:boolean)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:key}))
 for(const [code,label] of [['Escape','Ⅱ'],['KeyQ','Cele'],['KeyV','Kamera'],['KeyF','Światło'],['KeyM','♫'],['KeyE','Akcja'],['Space','Skok'],['L','Strzał'],['R','Podaj'],['KeyR','Piłka'],['ControlLeft','Kucnij']]){
  const b=document.createElement('button');b.textContent=label;b.id='key'+code
  pad.querySelector(['Escape','KeyQ','KeyV','KeyF','KeyM'].includes(code)?'.topkeys':'.actions')!.append(b)
  b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId)
   if(code.length===1)window.dispatchEvent(new MouseEvent('mousedown',{button:code==='L'?0:2}));else key(code,true)}
  b.onlostpointercapture=()=>{if(code==='L')window.dispatchEvent(new MouseEvent('mouseup',{button:0}));else key(code,false)}
 }
 let id=-1,x=0,y=0
 const canvas=document.querySelector('canvas')!
 canvas.onpointerdown=e=>{if(e.pointerType==='mouse')return;id=e.pointerId;x=e.clientX;y=e.clientY;canvas.setPointerCapture(id)}
 canvas.onpointermove=e=>{if(id===e.pointerId){look(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY}}
 canvas.onlostpointercapture=()=>{id=-1}
 if(touch)document.body.classList.add('mobile')
 return input
}

export function mapView(hud:HTMLElement,routes:Routes){
 const map=document.createElement('canvas');map.width=map.height=320;map.id='map';hud.append(map)
 const c=map.getContext('2d')!
 const tag=document.createElement('div');tag.id='target';hud.append(tag)
 let until=0
 return (pos:Vector3,yaw:number,goal:[string,number,number],show:boolean)=>{
  tag.hidden=map.hidden=!show
  if(!show||performance.now()<until)return
  until=performance.now()+66
  const [name,gx,gz]=goal
  const d=Math.hypot(gx-pos.x,gz-pos.z)
  const search=['Gorąco!','Ciepło…','Szukaj Darka'].includes(name)
  tag.textContent=search?name:name+' · '+Math.round(d)+' m'
  c.fillStyle='#213e37';c.fillRect(0,0,320,320)
  c.save();c.translate(160,160)
  const scale=Math.min(5,134/Math.max(1,d))
  c.scale(scale,scale);c.translate(-pos.x,-pos.z)
  function rect(x:number,z:number,w:number,h:number,fill:string){
   c.fillStyle=fill;c.fillRect(x-w/2,z-h/2,w,h)
  }
  for(const z of [-115,-23,64,132])rect(0,z,310,7,'#496061')
  for(const x of [-119,-42,42,119])rect(x,0,7,310,'#496061')
  for(const x of [-82,0,82])for(const z of [-93,-43,84,115])if(x!==82||z!==84)rect(x,z,64,13,'#83908b')
  for(const x of [-135,-80,80,135])rect(x,21,13,64,'#83908b')
  rect(82,88,51,13,'#c07648')
  for(const x of [60,104])rect(x,95,11,20,'#c07648')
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
  c.restore();c.save();c.translate(160,160);c.rotate(-yaw)
  c.beginPath();c.moveTo(0,-19);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath()
  c.fillStyle='white';c.strokeStyle='#123';c.lineWidth=4;c.stroke();c.fill();c.restore()
 }
}
