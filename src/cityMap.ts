import './cityMap.css'
import type {Meeting} from './room'
import {drawPeerDots,peerBadge,type PeerDot} from './peerMarkers'
import {toOSM} from './metropolis'

type Row=[number,number[][],number,string]
type Pixel={x:number,y:number}
const clamp=(zoom:number)=>Math.max(.006,Math.min(12,zoom))
const [pitchX,pitchZ]=toOSM(0,30)
const [acrossX,acrossZ]=toOSM(1,30)
const pitchAngle=Math.atan2(acrossZ-pitchZ,acrossX-pitchX)

export function cityMap(host:HTMLElement,getRows:(full:boolean)=>Row[],jump:(x:number,z:number)=>void){
 const mini=document.createElement('canvas')
 mini.className='cityMini'
 mini.setAttribute('role','button')
 mini.setAttribute('aria-label','Otwórz mapę miasta')
 mini.tabIndex=0
 host.append(mini)
 const dialog=document.createElement('dialog')
 dialog.className='cityAtlas'
 dialog.setAttribute('aria-label','Mapa Szczecina')
 dialog.innerHTML=`<canvas aria-label="Północ u góry. Wskaż punkt, by przenieść postać."></canvas>
 <nav><strong>SZCZECIN</strong><button class="cityWide">Całe miasto</button><button class="cityHere">Moja pozycja</button><button class="cityClose" aria-label="Zamknij mapę">×</button></nav>
 <div class="cityTools"><button aria-label="Przybliż">+</button><button aria-label="Oddal">−</button><button class="cityGoal" hidden aria-label="Pokaż pozycję i cel">Cel</button></div>
 <div class="cityHint">Przeciągnij mapę lub dotknij miejsca, aby się tam przenieść</div>
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>`
 document.body.append(dialog)
 const sheet=dialog.querySelector('canvas')!
 const goalButton=dialog.querySelector<HTMLButtonElement>('.cityGoal')!
 const hint=dialog.querySelector<HTMLElement>('.cityHint')!
 const defaultHint=hint.textContent
 let lastX=Infinity,lastZ=Infinity,lastYaw=Infinity,lastGoalX=Infinity,lastGoalZ=Infinity
 let target:readonly [number,number]|undefined
 let peers:PeerDot[]|undefined,meeting:Meeting|undefined,expiry=0
 let x=0,z=0,yaw=0,cx=0,cz=0,zoom=1,last=-Infinity,queued=false
 // Rows are immutable. Let the cached extent disappear with an unloaded tile.
 const boxes=new WeakMap<Row,number[]>()
 function bounds(row:Row){
  const cached=boxes.get(row)
  if(cached)return cached
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const p of row[1]){
   l=Math.min(l,p[0]);r=Math.max(r,p[0]);t=Math.min(t,p[1]);b=Math.max(b,p[1])
  }
  const box=[l,t,r,b]
  boxes.set(row,box)
  return box
 }
 const nearby=new WeakMap<Row[],{x:number,z:number,w:number,h:number,layers:Row[][]}>()
 function draw(full:boolean){
  const canvas=full?sheet:mini,w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dpr=Math.min(devicePixelRatio,2),width=Math.round(w*dpr),height=Math.round(h*dpr)
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const c=canvas.getContext('2d')!
  const scale=full?zoom:w/190,ox=w/2-(full?cx:x)*scale,oy=h/2-(full?cz:z)*scale
  c.setTransform(dpr,0,0,dpr,0,0)
  c.fillStyle='#efe6cf';c.fillRect(0,0,w,h)
  const rows=getRows(full)
  const hit=full?undefined:nearby.get(rows)
  // Keep a margin around the minimap so turns and short walks reuse the same layers.
  const reuse=hit&&hit.w===w&&hit.h===h&&Math.max(Math.abs(x-hit.x),Math.abs(z-hit.z))<=16
  const layers:Row[][]=reuse?hit.layers:Array.from({length:9},()=>[])
  const pad=30+(full?0:16*scale)
  const left=(-ox-pad)/scale,right=(w-ox+pad)/scale,top=(-oy-pad)/scale,bottom=(h-oy+pad)/scale
  if(!reuse)for(const row of rows){
   const [k,points]=row
   if(!layers[k]||!points.length||!full&&k>=7||scale<.2&&(k===3||k===6||k===7)||scale<.08&&k===1)continue
   const [minX,minZ,maxX,maxZ]=bounds(row)
   if(maxX>=left&&minX<=right&&maxZ>=top&&minZ<=bottom)layers[k].push(row)
  }
  if(!full&&!reuse)nearby.set(rows,{x,z,w,h,layers})
  c.lineCap=c.lineJoin='round'
  function path(points:number[][]){
   c.beginPath()
   for(const [u,v] of points)c.lineTo(ox+u*scale,oy+v*scale)
  }
  for(const k of [4,5,1]){
   c.fillStyle=k===4?'#afc995':k===5?'#77b6c0':'#b2987d'
   c.strokeStyle='#816c57';c.lineWidth=.7
   for(const [,pts] of layers[k]){
    path(pts);c.closePath();c.fill()
    if(k===1&&full&&scale>.5)c.stroke()
   }
  }
  c.fillStyle='#71986a'
  for(const [,points] of layers[6])for(const [u,v] of points){
   c.beginPath();c.arc(ox+u*scale,oy+v*scale,Math.max(1,scale*1.6),0,Math.PI*2);c.fill()
  }
  for(const pass of [3,0,2]){
   if(scale<.08){
    if(pass!==2)continue
    c.beginPath();c.lineWidth=1.2;c.strokeStyle='#bd9c66'
    for(const [,pts] of layers[2]){
     c.moveTo(ox+pts[0][0]*scale,oy+pts[0][1]*scale)
     for(const [u,v] of pts)c.lineTo(ox+u*scale,oy+v*scale)
    }
    c.stroke();continue
   }
   for(const [,pts,size] of layers[pass||2]){
    path(pts)
    c.lineWidth=Math.max(pass===3?1:1.55,scale*(size||4))+(pass===0?1.8:0)
    c.strokeStyle=pass===3?'#fff5dc':pass===0?'#bfb49b':size>=10?'#f7cf80':'#fffdf3'
    c.stroke()
   }
  }
  // The courtyard pitch is part of the playable scene, absent from OSM rows.
  if(scale>=.2&&pitchX+22>=left&&pitchX-22<=right&&pitchZ+22>=top&&pitchZ-22<=bottom){
   c.save()
   c.translate(ox+pitchX*scale,oy+pitchZ*scale)
   c.rotate(pitchAngle);c.scale(scale,scale)
   c.fillStyle='#508958';c.fillRect(-12,-18,24,36)
   c.strokeStyle='#fffbea';c.lineWidth=Math.max(.16,.85/scale)
   c.strokeRect(-11,-17,22,34)
   if(scale>=.45){
    c.beginPath();c.moveTo(-11,0);c.lineTo(11,0)
    c.moveTo(3.2,0);c.arc(0,0,3.2,0,Math.PI*2);c.stroke()
    if(scale>=1){
     c.strokeRect(-6,-17,12,5);c.strokeRect(-6,12,12,5)
    }
   }
   c.restore()
  }
  const px=ox+x*scale,py=oy+z*scale
  if(full){
   const used=[[px-18,py-18,px+18,py+18]]
   const seen=new Set<string>()
   c.textAlign='center';c.textBaseline='middle'
   for(const k of [8,2,7]){
    if(k===7&&scale<2||k===2&&scale<.11||k===8&&scale>1.5)continue
    c.font=k===8?'bold 15px Arial':k===7?'11px Arial':'bold 12px Arial'
    for(const [,pts,,label] of layers[k]){
     const name=k===7?label?.split(' ').pop():label
     if(!name||k!==7&&seen.has(name))continue
     const [a,b]=pts[Math.floor(pts.length/2)]
     const u=ox+a*scale,v=oy+b*scale,r=c.measureText(name).width/2+6
     if(u<r||u>w-r||v<72||v>h-35||used.some(([l,t,right,bottom])=>u+r>l&&u-r<right&&v+10>t&&v-10<bottom))continue
     used.push([u-r,v-10,u+r,v+10]);seen.add(name)
     c.strokeStyle='#fff7e2';c.lineWidth=3;c.strokeText(name,u,v)
     c.fillStyle='#203d40';c.fillText(name,u,v)
    }
   }
  }
  if(target){
   const dx=(target[0]-x)*scale,dz=(target[1]-z)*scale
   const k=full?1:Math.min(1,(w/2-9)/Math.max(1,Math.hypot(dx,dz)))
   c.save();c.translate(px+k*dx,py+k*dz)
   c.fillStyle='#ffae36';c.strokeStyle='#4b351c';c.lineWidth=2
   c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10);c.restore()
  }
  if(meeting&&meeting.until>performance.now()){
   const [mx,mz]=meeting.hall?[x,z]:toOSM(meeting.x,meeting.z)
   const dx=(mx-x)*scale,dz=(mz-z)*scale
   const k=full?1:Math.min(1,(w/2-14)/Math.max(1,Math.hypot(dx,dz)))
   const u=px+dx*k,v=py+dz*k
   const badge=peerBadge(meeting.id)
   const label=full?'Spotkanie · '+badge.number:badge.number
   c.save()
   c.font='bold '+(full?13:11)+'px Arial'
   c.textAlign='center';c.textBaseline='middle'
   const width=full?116:22,height=full?24:18
   // Keep the flag above or below the tip, leaving the location itself clear.
   const dir=v<height+14?1:-1
   // Nearby player dots are offset from the arrow. Lift the flag past them.
   const overlap=Math.max(0,(full?24:16)-Math.hypot(u-px,v-py))
   const ideal=v+dir*(height/2+(full?19:11)+overlap)
   const mid=full?ideal:Math.max(height/2+2,Math.min(h-height/2-2,ideal))
   c.strokeStyle='#13292c';c.lineWidth=2
   c.beginPath();c.moveTo(u,v);c.lineTo(u,mid);c.stroke()
   c.fillStyle=badge.color
   c.beginPath();c.roundRect(u-width/2,mid-height/2,width,height,4);c.fill();c.stroke()
   c.fillStyle='#13292c';c.fillText(label,u,mid+.5)
   c.restore()
  }
  if(peers)drawPeerDots(c,peers,px,py,scale,full?Infinity:w/2-9,full)
  c.save();c.translate(px,py);c.rotate(-yaw)
  c.fillStyle='#143d42';c.strokeStyle='#fff4d3';c.lineWidth=2
  c.beginPath();c.arc(0,0,full?14:9,0,Math.PI*2);c.fill();c.stroke()
  if(!full)c.scale(.65,.65)
  c.fillStyle='#ffc15b';c.beginPath();c.moveTo(0,-11);c.lineTo(8,8);c.lineTo(0,4);c.lineTo(-8,8);c.fill();c.restore()
  c.fillStyle='#17383b';c.textAlign='center';c.font='bold 12px Arial'
  c.fillText('N',full?23:10,full?88:13)
  if(full){
   const unit=10**Math.floor(Math.log10(95/scale))
   const meters=unit*([5,2,1].find(n=>n*unit*scale<=95)??1)
   c.fillRect(14,h-38,meters*scale,3);c.textAlign='left'
   c.fillText(meters>=1000?meters/1000+' km':meters+' m',14,h-49)
  }
 }
 function refresh(){
  if(queued)return
  queued=true
  requestAnimationFrame(()=>{queued=false;if(dialog.open)draw(true)})
 }
 function locate(){cx=x;cz=z;zoom=1.6;hint.textContent=defaultHint;refresh()}
 function toggle(){
  if(dialog.open){dialog.close();return}
  if(document.pointerLockElement)document.exitPointerLock()
  dialog.showModal();locate()
 }
 const pointers=new Map<number,Pixel>()
 let start:Pixel={x:0,y:0},drag=false
 function move(a:Pixel,b:Pixel,factor=1){
  const s=clamp(zoom*factor)
  cx+=(a.x-sheet.clientWidth/2)/zoom-(b.x-sheet.clientWidth/2)/s
  cz+=(a.y-sheet.clientHeight/2)/zoom-(b.y-sheet.clientHeight/2)/s
  zoom=s;refresh()
 }
 function local(e:MouseEvent){
  const r=sheet.getBoundingClientRect()
  return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 sheet.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return
  sheet.setPointerCapture(e.pointerId);start=local(e)
  drag=pointers.size>0;pointers.set(e.pointerId,start)
 }
 sheet.onpointermove=e=>{
  const a=pointers.get(e.pointerId)
  if(!a)return
  const b=local(e)
  if(!drag&&Math.hypot(b.x-start.x,b.y-start.y)<6)return
  drag=true
  pointers.set(e.pointerId,b)
  const other=[...pointers.values()].find(p=>p!==b)
  if(!other)return move(a,b)
  const distance=(p:Pixel)=>Math.max(2,Math.hypot(p.x-other.x,p.y-other.y))
  move(other,other,distance(b)/distance(a))
 }
 sheet.onpointercancel=sheet.onlostpointercapture=e=>{drag=true;pointers.delete(e.pointerId)}
 sheet.onpointerup=e=>{
  if(!pointers.delete(e.pointerId)||drag)return
  const p=local(e)
  const u=cx+(p.x-sheet.clientWidth/2)/zoom,v=cz+(p.y-sheet.clientHeight/2)/zoom
  dialog.close();jump(u,v)
 }
 sheet.onwheel=e=>{e.preventDefault();move(local(e),local(e),Math.exp(-e.deltaY*.002))}
 mini.onclick=toggle
 mini.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}
 dialog.onclose=()=>{pointers.clear();last=-Infinity}
 dialog.querySelector<HTMLButtonElement>('.cityClose')!.onclick=toggle
 dialog.querySelector<HTMLButtonElement>('.cityHere')!.onclick=locate
 dialog.querySelector<HTMLButtonElement>('.cityWide')!.onclick=()=>{
  hint.textContent=defaultHint
  let l=x,r=x,t=z,b=z
  for(const [k,pts] of getRows(true))if(k===2||k===8)for(const [u,v] of pts){
   l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)
  }
  cx=(l+r)/2;cz=(t+b)/2
  zoom=clamp(Math.min((sheet.clientWidth-48)/Math.max(1,r-l),(sheet.clientHeight-160)/Math.max(1,b-t)))
  refresh()
 }
 dialog.querySelectorAll<HTMLButtonElement>('.cityTools button:not(.cityGoal)').forEach((btn,i)=>{
  btn.onclick=()=>{zoom=clamp(zoom*(i?.55:1.82));refresh()}
 })
 goalButton.onclick=()=>{
  if(!target)return
  const dx=target[0]-x,dz=target[1]-z
  // Keep the two markers clear of the zoom controls, header and hint.
  const left=34,right=86,top=dialog.querySelector('nav')!.getBoundingClientRect().bottom+24
  const bottom=Math.max(68,sheet.clientHeight-hint.getBoundingClientRect().top+20)
  zoom=clamp(Math.min(6,(sheet.clientWidth-left-right)/Math.max(1,Math.abs(dx)),
   (sheet.clientHeight-top-bottom)/Math.max(1,Math.abs(dz))))
  cx=x+dx/2+(right-left)/(2*zoom)
  cz=z+dz/2+(bottom-top)/(2*zoom)
  const distance=Math.round(Math.hypot(dx,dz))
  hint.textContent='Do celu w linii prostej · '+(distance>=1000?(distance/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km':distance+' m')
  refresh()
 }
 window.addEventListener('resize',refresh)
 return {toggle,get open(){return dialog.open},update(u:number,v:number,angle:number,goal?:readonly [number,number],dots?:PeerDot[],point?:Meeting){
  if(!!peers!==!!dots)last=-Infinity
  if(meeting!==point){
   clearTimeout(expiry)
   meeting=point;last=-Infinity
   // The full map pauses the animation loop, so expiry also needs a timer.
   if(point)expiry=window.setTimeout(()=>{
    if(meeting!==point)return
    meeting=undefined;last=-Infinity
    if(dialog.open)refresh()
    else if(mini.clientWidth)draw(false)
   },Math.max(0,point.until-performance.now()))
  }
  peers=dots
  if(!!goal!==!!target)goalButton.hidden=!goal
  target=goal
  x=u;z=v;yaw=angle
  const now=performance.now()
  if(now-last<(dialog.open?300:115))return
  if(!peers?.some(p=>p.dirty)&&!dialog.open&&now-last<900&&Math.abs(lastYaw-yaw)<.015&&Math.abs(x-lastX)+Math.abs(z-lastZ)<.16&&
   lastGoalX===goal?.[0]&&lastGoalZ===goal?.[1])return
  lastX=x;lastZ=z;lastYaw=yaw;lastGoalX=goal?.[0]??Infinity;lastGoalZ=goal?.[1]??Infinity
  last=now
  if(dialog.open)refresh()
  else draw(false)
 }}
}
