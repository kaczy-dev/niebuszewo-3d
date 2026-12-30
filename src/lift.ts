import * as T from 'three'
import {sound} from './sound'
import './lift.css'
import {shaft} from './shaft'

export function liftFloor(x:number,y:number,z:number){
 const n=Math.round(y/2.88)
 return n>=0&&n<=11&&Math.abs(n*2.88-y)<.26&&z< -1.08&&Math.hypot(x-2.49,z+3.23)<1.86?n:-1
}

export function lift(pause:()=>void,resume:()=>void,arrive:(level:number)=>void,travel:(height:number)=>void){
 const panel=document.createElement('dialog')
 panel.id='lift';panel.setAttribute('aria-label','Winda w klatce 43')
 panel.innerHTML='<header>DŹWIG OSOBOWY</header><div class="rideMode"><button aria-pressed="true">W kabinie</button><button aria-pressed="false">Na dachu windy</button></div><output aria-live="polite"></output><div class="floors"></div><footer>UDŹWIG 320 KG · 4 OSOBY</footer><button class="leave">Wróć na piętro</button>'
 document.body.append(panel)
 // The touch that summoned the dialog may end over a newly visible button.
 let pressed:EventTarget|null=null
 panel.addEventListener('pointerdown',e=>pressed=e.target,true)
 panel.addEventListener('pointercancel',()=>pressed=null,true)
 panel.addEventListener('click',e=>{
  if(e.detail&&e.target!==pressed){e.preventDefault();e.stopImmediatePropagation()}
  pressed=null
 },true)
 const indicator=panel.querySelector('output')!,keys=panel.querySelector('.floors')!,leave=panel.querySelector<HTMLButtonElement>('.leave')!
 const studio=new T.Scene(),lens=new T.PerspectiveCamera(67,1,.04,8)
 const cabin=new T.Group()
 studio.add(cabin)
 let top=false,well:ReturnType<typeof shaft>|undefined
 const modes=panel.querySelectorAll<HTMLButtonElement>('.rideMode button')
 function mode(above:boolean){
  top=above
  cabin.visible=!top
  if(top&&!well)well=shaft(studio)
  if(well)well.shell.visible=well.car.visible=top
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(top))))
  last='';show(from)
 }
 modes.forEach((b,i)=>b.onclick=()=>{if(to<0)mode(i===1)})
 const cube=new T.BoxGeometry()
 function part(x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
  const mesh=new T.Mesh(cube,new T.MeshStandardMaterial({color:tint,roughness:.65}))
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);cabin.add(mesh)
  return mesh
 }
 const light=new T.PointLight(0xffe6bc,4.6,4)
 light.position.set(0,2.05,.11);studio.add(light,new T.HemisphereLight(0xfaf2d7,0xa99276,1))
 part(0,0,0,2,.06,2.6,0x49443c);part(0,2.37,0,2,.06,2.6,0xe6dbb7)
 part(0,1.2,-1.14,2,2.4,.09,0x37423b)
 const door:T.Mesh[]=[]
 for(const s of [-1,1]){
  for(let i=0;i<16;i++)part(.85*s,1.2,-1.06+i*.14,.12,2.4,.136,[0x976138,0xa36b42,0x885735,0xb47c50][i%4])
  part(.735*s,.9,0,.065,.073,2.15,0xc3bdb3)
  part(.69*s,1.12,-1.02,.29,2.23,.08,0x779081)
  const slab=part(s*.27,1.12,-1,.53,2.22,.087,0x637b71)
  door.push(slab)
  const trim=part(0,0,0,.21,.76,.045,0x303936)
  const glass=part(0,0,0,.153,.69,.031,0x919582)
  for(const [j,obj] of [trim,glass].entries()){
   slab.add(obj);obj.position.set(0,.15,.57+j*.4)
   obj.scale.divide(slab.scale)
  }
  for(let i=0;i<8;i++){
   const rib=part(0,0,0,.006,.68,.01,0x5c7069)
   slab.add(rib);rib.position.set((i-3.5)*.034,.15,1.18);rib.scale.divide(slab.scale)
  }
 }
 const plate=part(0,2.13,-.91,.54,.205,.048,0x181816)
 const sheet=document.createElement('canvas');sheet.width=384;sheet.height=128
 const ctx=sheet.getContext('2d')!,map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace
 const display=new T.Mesh(new T.PlaneGeometry(.5,.17),new T.MeshBasicMaterial({map}))
 display.position.copy(plate.position);display.position.z+=.028;cabin.add(display)
 let from=0,to=-1,time=0,duration=0,last=''
 const number=(n:number)=>n===12?'Dach':n?String(n):'P'
 function show(n:number){
  const text=(to<0?'':to>from?'▲  ':'▼  ')+number(n)
  if(text===last)return
  last=text;ctx.fillStyle='#160f08';ctx.fillRect(0,0,384,128)
  ctx.font='bold 110px monospace';ctx.fillStyle='#ffa243';ctx.textAlign='center';ctx.fillText(text,192,103)
  map.needsUpdate=true
  indicator.textContent=to<0?'Wybierz piętro · '+number(n):(top?'Dach windy · ':'')+text+' / '+number(to)
 }
 function exit(done=false){
  if(!panel.open)return
  const destination=to
  panel.close();panel.classList.remove('travelling')
  to=-1;resume()
  if(done){arrive(destination);sound('arrival',true)}
 }
 function select(n:number){
  if(to>=0||n===from)return
  to=n;time=0;duration=.98+Math.abs(from-to)*.42
  panel.classList.add('travelling')
  show(from);sound('lift',true)
 }
 for(const n of [12,9,10,11,6,7,8,3,4,5,0,1,2]){
  const b=document.createElement('button');b.textContent=number(n)
  b.setAttribute('aria-label',n===12?'Dach · impreza':n?'Piętro '+n:'Parter')
  b.dataset.level=String(n);b.onclick=()=>select(n);keys.append(b)
 }
 leave.onclick=()=>exit()
 panel.oncancel=e=>{e.preventDefault();if(to<0)exit()}
 function open(level:number){
  if(panel.open||level<0)return
  pressed=null;pause();from=level;time=0;mode(false)
  keys.querySelectorAll('button').forEach(b=>b.disabled=Number(b.dataset.level)===from)
  panel.showModal()
 }
 function update(dt:number){
  let level=from
  if(to>=0){
   time+=dt
   const progress=T.MathUtils.smoothstep(time,.35,duration-.35)
   level=T.MathUtils.lerp(from,to,progress)
   travel(level*2.88)
   show(Math.round(level))
   if(time>=duration){exit(true);return}
  }
  lens.aspect=innerWidth/innerHeight
  lens.fov=lens.aspect<.75?82:65;lens.updateProjectionMatrix()
  if(top&&well){
   const h=level*2.88+2.32
   well.shell.position.y=-h
   const sway=to<0?0:Math.sin(time*13)*.009
   lens.position.set(sway,1.48,.93)
   lens.rotation.x=-.44+sway
   light.position.set(.13,1.76,.36)
   return
  }
  light.position.set(0,2.05,.11)
  lens.position.set(0,1.53+.007*Math.sin(time*16),.78);lens.rotation.x=-.13
  const opening=to<0?1:1-T.MathUtils.smoothstep(Math.min(time,duration-time),0,.38)
  door.forEach((m,i)=>m.position.x=(i?1:-1)*(.27+.5*opening))
 }
 return {studio,lens,open,update,get active(){return panel.open},get moving(){return to>=0}}
}
