import * as T from 'three'
import {terrain,inside,nearest,lawn,type Row} from './cityGround'
import {cityMap} from './cityMap'
import {cityRadio} from './cityRadio'
import {vehicles} from './vehicles'
import {person,animatePeople} from './people'
import './city.css'
import {community} from './community'

document.title='Szczecin • Niebuszewo'
document.body.innerHTML=`
<canvas id="view"></canvas>
<section id="town">
<button id="find"><small>SZCZECIN　⌕</small><strong id="street">Wczytuję mapę…</strong></button>
<div id="mini"></div>
<div id="side"><button id="tune">Radio</button><button id="light">Dzień</button><button id="tasks">Osiedle</button></div>
<div id="joy"><i></i></div>
<div id="actions"><button id="cam">Widok</button><button id="car">Auto</button></div>
<button id="door" hidden></button><div id="hud"></div>
<a id="credit" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
</section>
<dialog id="search"><form method="dialog"><button aria-label="Zamknij">×</button></form>
<h2>Dokąd w Szczecinie?</h2>
<input type="search" placeholder="Wpisz ulicę i numer" aria-label="Adres">
<div id="places"></div><a id="today" target="_blank" rel="noopener">Zobacz to miejsce w Google Maps ↗</a>
<p>WASD · Shift — bieg · przeciągnij, by się rozejrzeć · M — mapa · F — auto · T — radio · V — kamera</p>
<p>Współczesny układ OSM. Wysokości części budynków są przybliżone. Wnętrza i boisko działają w strefie osiedlowej. Wybierz ↩ Miasto, aby wrócić.</p></dialog>`
const el=<E extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as E
const view=el<HTMLCanvasElement>('view'),street=el('street'),search=el<HTMLDialogElement>('search')
const renderer=new T.WebGLRenderer({canvas:view,antialias:true})
const camera=new T.PerspectiveCamera(68,1,.14,390)
const scene=new T.Scene(),sky=new T.Color(0xafcee0)
scene.background=sky;scene.fog=new T.Fog(sky,105,300)
const sun=new T.DirectionalLight(0xffedce,2.1),ambient=new T.HemisphereLight(0xe4f2ff,0xdac5ac,1.65)
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-48,top:48,near:1,far:220})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.055;sun.shadow.bias=-.0002
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
renderer.shadowMap.type=T.PCFShadowMap
scene.add(sun,sun.target,ambient)
const floor=new T.Mesh(new T.PlaneGeometry(1200,1200),lawn)
const uv=floor.geometry.attributes.uv
for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*240,-uv.getY(i)*240)
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(1750000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
}
resize();addEventListener('resize',resize)
const garage=new T.Scene(),fleet=vehicles(garage),hero=person(0x285995)
garage.children[1].visible=false;garage.visible=false;scene.add(garage,hero)
// The path terminates by the west wall. Model the entrance at that facade.
const entrance=new T.Group()
entrance.position.set(-6.14,0,-.15);entrance.rotation.y=-Math.PI/2+.02
scene.add(entrance)
function panel(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}))
 m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;entrance.add(m)
}
panel(0,1.3,0,2.4,2.6,.24,0x948e80)
panel(0,1.19,.13,1.8,2.38,.1,0x203535)
for(const x of [-.42,.42]){
 panel(x,1.52,.19,.74,1.35,.03,0x587072)
 panel(x*.32,1,.24,.055,.4,.09,0xbfb8a9)
}
panel(0,2.64,.73,3,.18,1.8,0xaca89e)
panel(0,.1,.56,2.8,.2,1.2,0x9a9589)
const plaque=document.createElement('canvas');plaque.width=256;plaque.height=192
const ink=plaque.getContext('2d')!
ink.fillStyle='#153969';ink.fillRect(0,0,256,192);ink.fillStyle='white';ink.textAlign='center'
ink.font='bold 128px Arial';ink.fillText('43',128,120)
ink.font='bold 34px Arial';ink.fillText('ŁUCZNICZA',128,168)
const signTexture=new T.CanvasTexture(plaque);signTexture.colorSpace=T.SRGBColorSpace
const sign=new T.Mesh(new T.PlaneGeometry(.86,.645),new T.MeshBasicMaterial({map:signTexture}))
sign.position.set(-1.75,2,.1);entrance.add(sign)
const pos=new T.Vector3(),move=new T.Vector3()
let yaw=0,pitch=.04,mode=0,night=false
let rows:Row[]=[],atlas:Row[]=[],buildings:Row[]=[],local:Row[]=[],roads:Row[]=[]
let district:T.Group|undefined,revision=0,loading=false,focus='',fx=0,fz=0,cx=0,cz=0
const keys=new Set<string>(),tiles=new Set<string>(),cache=new Map<string,Row[]>()
const map=cityMap(el('mini'),()=>atlas,(x,z)=>{void load(x,z,true)})
cityRadio(el('tune'),()=>street.textContent+' · '+(night?'Noc':'Dzień'))
const districtLife=community(scene,pos,()=>rows,()=>fleet.moving)
function toggleCar(){
 if(fleet.moving){garage.visible=false;fleet.mount(-1)}
 else{garage.visible=true;garage.children[0].rotation.y=yaw;fleet.mount(0)}
 el('car').textContent=fleet.moving?'Wysiądź':'Auto'
}
el('car').onclick=toggleCar
el('cam').onclick=()=>{mode=(mode+1)%3}
el('light').onclick=()=>{
 night=!night;sky.setHex(night?0x182338:0xafcee0);scene.fog!.color.copy(sky)
 sun.intensity=night?.14:2.1;ambient.intensity=night?.46:1.65
 el('light').textContent=night?'Noc':'Dzień'
}
async function data<T>(id:string):Promise<T>{
 const res=await fetch('/szczecin/'+id+'.json')
 if(!res.ok)throw Error(id)
 return res.json()
}
function blocked(x:number,z:number){
 return local.some(r=>inside(r[1],x,z))
}
function shortlist(){
 local=buildings.filter(r=>r[1].some(([x])=>x<=pos.x+12)&&r[1].some(([x])=>x>=pos.x-12)&&
  r[1].some(([,z])=>z<=pos.z+12)&&r[1].some(([,z])=>z>=pos.z-12))
}
let overview:Row[]=[]
async function load(x:number,z:number,jump=false,name=''){
 const ticket=++revision
 loading=true
 if(jump)street.textContent='Wczytuję…'
 try{
  const ids:string[]=[]
  for(let i=Math.floor((x-390)/640);i<=Math.floor((x+390)/640);i++)
   for(let j=Math.floor((z-390)/640);j<=Math.floor((z+390)/640);j++)
    if(tiles.has(i+'_'+j))ids.push(i+'_'+j)
  const parts=await Promise.all(ids.map(id=>cache.get(id)??data<Row[]>(id)))
  if(ticket!==revision)return
  const unique=new Map<string,Row>()
  for(const part of parts)for(const r of part){
   const pts=r[1]
   if(pts.every(([a])=>a<x-380)||pts.every(([a])=>a>x+380)||pts.every(([,b])=>b<z-380)||pts.every(([,b])=>b>z+380))continue
   unique.set(JSON.stringify(r),r)
  }
  if(!unique.size)throw Error('empty')
  const next=Array.from(unique.values()),group=await terrain(next,x,z)
  if(district){
   scene.remove(district)
   district.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose();if(m instanceof T.InstancedMesh)m.dispose()})
  }
  district=group;scene.add(group);cache.clear();ids.forEach((id,i)=>cache.set(id,parts[i]))
  cx=x;cz=z;rows=next;atlas=rows.concat(overview)
  buildings=rows.filter(r=>r[0]===1);roads=rows.filter(r=>r[0]===2||r[0]===3)
  if(jump){
   if(fleet.moving)toggleCar()
   fx=x;fz=z;focus=name
   pos.set(x,0,z);shortlist()
   if(name==='Łucznicza 43')pos.set(-11.1,0,.2)
   else if(blocked(x,z)||name){
    const {px,pz,dist}=nearest(roads,x,z)
    if(dist<150)pos.set(px,0,pz)
   }
   shortlist()
   if(blocked(pos.x,pos.z)){
    outer:for(let d=1;d<120;d++)for(let a=0;a<6.28;a+=.25){
     const u=x+d*Math.cos(a),v=z+d*Math.sin(a)
     if(!buildings.some(r=>inside(r[1],u,v))){pos.set(u,0,v);break outer}
    }
   }
   yaw=Math.hypot(pos.x-x,pos.z-z)>.5?Math.atan2(pos.x-x,pos.z-z):0
   if(name==='Łucznicza 43')yaw=-.12
   pitch=.015
  }
  floor.position.set(Math.round(x/5)*5,-.05,Math.round(z/5)*5)
  renderer.shadowMap.needsUpdate=true
  updateLocation()
 }catch(err){
  if(ticket===revision){street.textContent='Brak danych · wybierz adres';console.warn(err);cx=pos.x;cz=pos.z}
 }finally{if(ticket===revision)loading=false}
}
function updateLocation(){
 shortlist()
 street.dataset.pos=pos.x.toFixed(2)+','+pos.z.toFixed(2)
 street.textContent=focus&&Math.hypot(pos.x-fx,pos.z-fz)<45?focus:nearest(roads,pos.x,pos.z,true).label||'Szczecin'
 districtLife.locate()
}
const input=search.querySelector('input')!
let places:Record<string,[number,number]>={}
const fold=(s:string)=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
function results(){
 const q=fold(input.value)
 const options=q?Object.keys(places).filter(n=>fold(n).includes(q)).sort((a,b)=>a.length-b.length).slice(0,12):
 ['Łucznicza 43','Tarczowa','Sosnowa','Szkoła Podstawowa nr 35 imienia Jana Pawła II','Wały Chrobrego','Aleja Papieża Jana Pawła II','Jasne Błonia']
 const list=el('places');list.replaceChildren()
 for(const n of options)if(Object.hasOwn(places,n)){
  const b=document.createElement('button');b.textContent=n
  b.onclick=()=>{search.close();void load(...places[n],true,n)}
  list.append(b)
 }
 if(!list.children.length)list.textContent='Nie znaleziono adresu w danych OSM.'
}
input.oninput=results
el('find').onclick=()=>{
 el<HTMLAnchorElement>('today').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+(53.4520464-pos.z/111285)+','+(14.549502+pos.x/66420)
 input.value='';results();search.showModal()
}
data<{tiles:number[][],overview:Row[],places:typeof places}>('index').then(i=>{
 for(const t of i.tiles)tiles.add(t.join('_'))
 places=i.places;overview=i.overview;results();return load(0,0,true,'Łucznicza 43')
}).catch(()=>{street.textContent='Odśwież stronę';el('find').onclick=()=>location.reload()})
const joy=el('joy'),nub=joy.querySelector('i')!
let dx=0,dz=0,look=-1,stick=-1,lx=0,ly=0
function steer(e:PointerEvent){
 const r=joy.getBoundingClientRect()
 const x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
 const s=Math.max(36,Math.hypot(x,z));dx=x/s;dz=-z/s
 nub.style.transform='translate('+dx*33+'px,'+(-dz*33)+'px)'
}
joy.onpointerdown=e=>{stick=e.pointerId;joy.setPointerCapture(stick);steer(e)}
joy.onpointermove=e=>{if(stick===e.pointerId)steer(e)}
joy.onlostpointercapture=()=>{stick=-1;dx=dz=0;nub.style.transform=''}
view.onpointerdown=e=>{look=e.pointerId;view.setPointerCapture(look);lx=e.clientX;ly=e.clientY}
view.onpointermove=e=>{
 if(e.pointerId!==look)return
 yaw-=(e.clientX-lx)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-ly)*.005,-1.2,1.35)
 lx=e.clientX;ly=e.clientY
}
view.onlostpointercapture=()=>{look=-1}
addEventListener('keydown',e=>{
 if(districtLife.away||e.repeat||document.querySelector('dialog[open]'))return
 keys.add(e.code)
 if(e.code==='KeyM')map.toggle()
 if(e.code==='KeyF')toggleCar()
 if(e.code==='KeyV')el('cam').click()
 if(e.code==='KeyT')el('tune').click()
 if(e.code==='KeyE'&&!el('door').hidden)el('door').click()
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>keys.clear())
const key=(s:string)=>Number(keys.has(s))
let last=0,check=0
function frame(t:number){
 requestAnimationFrame(frame)
 const dt=Math.min(.075,(t-last)/1000);last=t
 if(!district||districtLife.away)return
 if(document.querySelector('dialog[open]')){keys.clear();if(map.open)map.update(pos.x,pos.z,yaw);return}
 const forward=dz+key('KeyW')-key('KeyS'),right=dx+key('KeyD')-key('KeyA')
 yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*2
 if(fleet.moving){
  const heading=fleet.drive(forward,right,dt,move,keys.has('Space'))
  if(look<0)yaw+=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*Math.min(1,dt*8)
 }else{
  move.set(right,0,-forward).clampLength(0,1).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
  move.multiplyScalar(dt*(keys.has('ShiftLeft')||Math.hypot(dx,dz)>.92?5.4:2.1))
 }
 const x=pos.x,z=pos.z
 const r=fleet.moving?1:.27
 if(move.x&&!blocked(x+move.x+Math.sign(move.x)*r,z))pos.x+=move.x
 if(move.z&&!blocked(pos.x,z+move.z+Math.sign(move.z)*r))pos.z+=move.z
 const speed=Math.hypot(pos.x-x,pos.z-z)/(dt||1)
 if(fleet.moving){fleet.contact(speed);fleet.sync(pos)}
 if(t>check&&!loading){updateLocation();check=t+230}
 if(!loading&&Math.max(Math.abs(pos.x-cx),Math.abs(pos.z-cz))>73)void load(pos.x,pos.z)
 if(renderer.shadowMap.needsUpdate||sun.target.position.distanceTo(pos)>22){
  sun.target.position.copy(pos);sun.position.set(pos.x+58,89,pos.z+39);renderer.shadowMap.needsUpdate=true
 }
 const overhead=mode===2,third=mode===1||fleet.moving
 const angle=overhead?-1.49:third?Math.min(-.2,pitch-.22):pitch
 camera.rotation.set(angle,yaw,0,'YXZ')
 camera.position.copy(pos);camera.position.y=third?1.32:1.67
 if(overhead)camera.position.y=82
 else if(third)for(let d=0;d<(fleet.moving?6:3.4);d+=.2){
  camera.translateZ(.2)
  if(blocked(camera.position.x,camera.position.z)){camera.translateZ(-.2);break}
 }
 hero.visible=!fleet.moving&&mode!==0&&camera.position.distanceTo(pos)>1.65
 if(hero.visible){
  hero.position.copy(pos);hero.rotation.y=speed>.05?Math.atan2(move.x,move.z):yaw+Math.PI
  hero.userData.speed=speed;animatePeople(dt,hero,false)
 }
 districtLife.update(dt)
 map.update(pos.x,pos.z,yaw)
 renderer.render(scene,camera)
}
requestAnimationFrame(frame)
