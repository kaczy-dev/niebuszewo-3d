import * as T from 'three'
import {person} from './people'

export const pubGuests=[['Gienek',-28.3,13.1],['Rita',-25.4,15.25],['Iza',-22.9,15.25]] as const

export const locals=[
 ['Pan Fisz',-30,19,0x345869,'Fisz'],
 ['DJ Kaseta',-24,20.6,0xa34b89,'Taniec'],
 ['Darek',-6,3.8,0xf29436,'Chowany'],
 ['Pani Krysia',18.9,12,0xa24242,'Klasy'],
 ['Mirek',-18.9,29,0x45875a,'Papier, kamień, nożyce'],
 ['Ola',25,20,0x794ab2,'Refleks'],
 ['Pan Romek',6,3.9,0x797c83,'Zagadka'],
 ['Wiesiek',-126.25,33,0x346080,'Balkon na Tarczowej'],
 ['Pan Henio',187.7,-332.3,0x696b79,'SP 35'],
 ['Pani Basia',22,2.4,0xb25233,'ANKA']
] as const
export const spots=[[-17,46],[20,35],[27,31],[-30,24],[13,53],[28,15]] as const
export function pub(scene:T.Scene,solid:(x:number,y:number,z:number,w:number,h:number,d:number)=>void){
 const club=new T.Group();scene.add(club)
 const cube=new T.BoxGeometry()
 const batches=new Map<number,T.Matrix4[]>()
 function box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,wall=false){
  const m=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)
  if(!batches.has(col))batches.set(col,[])
  batches.get(col)!.push(m)
  if(wall)solid(x,y,z,w,h,d)
 }
 function sign(title:string,x:number,y:number,z:number,width:number,h:number,rot=0,bg='#132434',fg='#ffd983'){
  const c=document.createElement('canvas');c.width=768;c.height=192
  const p=c.getContext('2d')!;p.fillStyle=bg;p.fillRect(0,0,768,192);p.strokeStyle=fg;p.lineWidth=7;p.strokeRect(10,10,748,172)
  p.fillStyle=fg;p.textAlign='center';p.font='bold 110px Arial';p.fillText(title,384,132,700)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(width,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  m.position.set(x,y,z);m.rotation.y=rot;club.add(m)
  return m
 }
 const wood=0x613828,cream=0xc9986c,metal=0x26202b
 box(-27,.036,17,12,.074,10,wood)
 for(let i=0;i<32;i++)box(-27,.081,12.16+i*.31,11.9,.016,.3,[0x744639,0x653630,0x804d3d][i%3])
 box(-27,1.8,22,12,3.6,.24,wood,true)
 box(-27,3.66,17,12.7,.32,10.8,metal,true)
 for(const s of [-1,1]){
  box(-27+s*6,1.8,17,.24,3.6,10,cream,true)
  box(-27+s*3.55,1.8,12,4.9,3.6,.22,cream,true)
  box(-27+s*3.55,1.68,11.85,3.9,1.68,.1,metal)
  for(let i=0;i<4;i++)box(-27+s*3.55-1.42+i*.95,1.7,11.78,.88,1.48,.06,0x445661)
  for(let i=0;i<6;i++)box(-27+s*3.55,.09+i*.15,11.83,4.88,.135,.12,wood)
  box(-27+s*1.14,1.37,11.83,.14,2.74,.18,0x316a59)
  box(-27+s*5.82,.57,17,.14,1.1,10,wood)
 }
 // Courtyard side of the pavilion. Bake plaster, runoff and the faded
 // painted advert into one opaque surface, shared by both quality modes.
 {
  const c=document.createElement('canvas');c.width=1024;c.height=384
  const g=c.getContext('2d')!
  let seed=4396
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const wash=g.createLinearGradient(0,0,0,384)
  wash.addColorStop(0,'#705843');wash.addColorStop(.23,'#d7b888')
  wash.addColorStop(.82,'#ceb18a');wash.addColorStop(1,'#826952')
  g.fillStyle=wash;g.fillRect(0,0,1024,384)
  g.fillStyle='#755046';g.fillRect(0,325,1024,59)
  for(let i=0;i<270;i++){
   const x=random()*1024,h=25+random()*175
   const streak=g.createLinearGradient(0,0,0,h)
   streak.addColorStop(0,'#47331f22');streak.addColorStop(1,'#47331f00')
   g.fillStyle=streak;g.fillRect(x,0,1+random()*9,h)
  }
  g.save();g.translate(505,198);g.rotate(-.045)
  g.font='italic 900 106px Georgia';g.textAlign='center'
  g.fillStyle='#f0daae';g.fillText('uFISZA',4,4,375)
  g.fillStyle='#853e32';g.fillText('uFISZA',0,0,375)
  g.font='bold 22px Arial';g.fillStyle='#42483c';g.fillText('BILARD   •   DYSKOTEKA',0,41)
  g.restore()
  // Static reflections, clipped to the two recessed openings.
  for(const center of [186,838]){
   g.save();g.beginPath();g.rect(center-102,89,204,120);g.clip()
   const sky=g.createLinearGradient(0,89,0,209)
   sky.addColorStop(0,'#91a7ab');sky.addColorStop(1,'#334244')
   g.fillStyle=sky;g.fillRect(center-102,89,204,120)
   g.translate(center,123);g.transform(1,center===186?.11:-.09,0,1,0,0)
   g.fillStyle='#63655d';g.fillRect(-110,0,220,110)
   for(let j=0;j<4;j++){
    g.fillStyle='#838079';g.fillRect(-110,j*24,220,2)
    for(let k=-4;k<=4;k++){
     g.fillStyle=(j+k)%3?'#3b4548':'#505351'
     g.fillRect(k*28-7,j*24+5,15,14)
    }
   }
   for(let k=0;k<65;k++){
    g.fillStyle='#182a2399';g.beginPath()
    g.arc(random()*210-105,80-random()*35,random()*14,0,Math.PI*2);g.fill()
   }
   g.restore()
  }
  const pixels=g.getImageData(0,0,1024,384)
  for(let i=0;i<pixels.data.length;i+=4){
   const grain=(random()-.5)*36+(random()<.014?42:0)
   for(let j=0;j<3;j++)pixels.data[i+j]+=grain
  }
  g.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const side=new T.Mesh(new T.PlaneGeometry(10,3.5),new T.MeshStandardMaterial({map,roughness:1}))
  side.position.set(-20.87,1.75,17);side.rotation.y=Math.PI/2;side.receiveShadow=true;club.add(side)
  box(-20.84,.56,17,.09,.07,10,wood)
  for(const z of [12.26,21.74]){
   box(-20.77,1.78,z,.11,3.5,.11,metal)
   for(const y of [.34,1.8,3.24])box(-20.79,y,z,.2,.06,.15,wood)
  }
  for(const z of [13.82,20.18]){
   for(const a of [-1,1]){
    box(-20.835,2.14,z+a, .1,1.25,.1,wood)
    box(-20.835,2.14,z+a*.325,.1,1.25,.055,wood)
    box(-20.835,2.14+a*.59,z,.1,.08,2.08,wood)
   }
   for(let k=-1;k<=1;k++){

    box(-20.737,2.37,z+k*.65,.03,.046,.61,wood)
   }
   box(-20.74,1.5,z,.28,.08,2.21,metal)
   box(-20.74,2.8,z,.28,.08,2.21,wood)
  }
 }
 box(-27,3.08,12,2.3,.86,.3,cream,true)
 box(-27,2.76,11.36,5,.12,1.75,0x94332b)
 sign('PUB   •   uFISZA',-27,3.34,11.68,6,.94,Math.PI)
 sign('TĘDY DO PUBU  →',-24,2.75,6.12,2.1,.56,Math.PI)
 sign('←  PUB uFISZA',-24,2.75,6.18,2.1,.56)
 box(-24,1.37,6.15,.08,2.74,.055,metal)

 box(-30,.58,20.3,4,1,.7,wood,true);box(-30,1.14,20.3,4.25,.13,.86,0xb48149)
 for(let j=0;j<3;j++){
  box(-30,1.12+j*.52,21.64,4,.06,.36,metal)
  for(let i=0;i<12;i++){
   const x=-31.7+i*.305,y=1.27+j*.52
   box(x,y,21.62,.135,.27,.12,[0x216244,0xb6732a,0x963c28][(i+j)%3])
   box(x,y+.17,21.62,.059,.11,.08,0x443621);box(x,y,21.54,.12,.1,.02,0xf7de8c)
  }
 }
 sign('ZIMNE   0,0%',-30,2.98,21.6,3,.6,Math.PI)
 sign('DISCO  96',-24,2.65,21.72,3.8,.92,Math.PI,'#341936','#ff99cb')
 box(-24,.61,20,3.4,1,.7,metal,true)
 for(const x of [-25.9,-22.1]){
  box(x,1,20,.62,1.8,.7,metal,true)
  for(const y of [.64,1.42]){
   const cone=new T.Mesh(new T.CylinderGeometry(.235,.24,.07,20),new T.MeshStandardMaterial({color:0x575560}))
   cone.rotation.x=Math.PI/2;cone.position.set(x,y,19.61);club.add(cone)
  }
 }
 for(const x of [-31.6,-29.4]){
  box(x,.49,14.7,.16,.9,.16,metal);box(x,.96,14.7,1.18,.09,1.18,wood,true)
  for(const z of [13.66,15.74])box(x,.36,z,.54,.56,.54,0x893033,true)
  box(x,1.15,14.7,.16,.29,.16,0xe9a526)
 }
 const tiles=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),36)
 for(let i=0;i<36;i++)tiles.setMatrixAt(i,new T.Matrix4().makeScale(.72,.02,.72).setPosition(-26+i%6*.75,.11,14.6+Math.floor(i/6)*.75))
 club.add(tiles)
 // Keep light count stable across culling boundaries to avoid recompiling shaders.
 const disco=new T.PointLight(0xff3ea8,9,6);disco.position.set(-24,2.6,17);scene.add(disco)
 const warm=new T.PointLight(0xffa43f,13,7);warm.position.set(-30,2.8,18);scene.add(warm)
 const ball=new T.Mesh(new T.IcosahedronGeometry(.36,1),new T.MeshStandardMaterial({color:0xd9e9ff,flatShading:true,emissive:0x605875}))
 ball.position.set(-24,2.94,16.9);club.add(ball)
 for(const [color,arr] of batches){
  const m=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),arr.length)
  arr.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=true;club.add(m)
 }
 const crowd=locals.map(([,x,z,color])=>{const p=person(color);p.position.set(x,x<-120?.56:x<-20?.1:.016,z);scene.add(p);return p})
 const labels=locals.map(([name],i)=>sign(name,crowd[i].position.x,i===7?2.67:2.12,crowd[i].position.z,1.52,.38))
 const dancers=[person(0x487990),person(0xb72d4b)]
 dancers.forEach(p=>{p.userData.dance=true;club.add(p)})
 const guests:T.Group[]=[],names:T.Mesh[]=[]
 const outfits=[0x346080,0x794ab2,0x863353] as const
 const color=new T.Color()
 return (feet:T.Vector3,t:number,hidden:number,yaw:number,dt:number,guard:ReturnType<typeof import('./guardPatrol').guardPatrol>['state'])=>{
  const atDoor=Math.abs(feet.x+27)<6.1&&feet.z>8&&feet.z<22&&Math.abs(feet.y)<3
  const guardVisible=Math.hypot(feet.x-guard.x,feet.z-guard.z)<38
  if((atDoor||!guests.length&&guardVisible)&&guests.length<pubGuests.length){
   const i=guests.length,[name,x,z]=pubGuests[i]!
   const p=person(outfits[i]!)
   p.position.set(x,i?.12:.074,z)
   p.rotation.y=i?Math.PI:2.45
   p.userData.dance=i>0
   p.name=name
   guests.push(p)
   scene.add(p)
   names.push(sign(name,x,2.16,z,1.12,.32,0,'#2d1939','#ffe7bd'))
  }
  guests.forEach((p,i)=>{
   const title=names[i]!
   if(!i){p.position.set(guard.x,guard.z>=12&&guard.x< -21&&guard.x> -33 ? .1 : .02,guard.z);title.position.set(guard.x,2.16,guard.z);if(title.parent===club)scene.add(title)}
   p.visible=i?atDoor:guardVisible
   title.visible=p.visible&&p.position.distanceToSquared(feet)<5.5**2
   if(!p.visible)return
   title.rotation.y=yaw
   if(i){
    const beat=t*3.1+i*2.2
    p.rotation.y=Math.PI+(i===1?-.7:.7)+.46*Math.sin(beat*.5)
    p.userData.lookYaw=.23*Math.cos(beat)
    p.userData.speed=1.5
   }else{
    const dx=feet.x-p.position.x,dz=feet.z-p.position.z
    const close=dx*dx+dz*dz<3.2**2
    p.userData.speed=guard.speed
    const aim=close&&!guard.speed?Math.atan2(dx,dz):guard.facing
    const turn=aim-p.rotation.y
    const off=Math.atan2(Math.sin(turn),Math.cos(turn))
    p.rotation.y+=T.MathUtils.clamp(off,-dt*2.4,dt*2.4)
    p.userData.lookYaw=off
    p.userData.collect=close&&!guard.speed
   }
  })
  const near=feet.distanceToSquared(ball.position)<70*70
  club.visible=near||feet.distanceToSquared(ball.position)<130*130
  if(near){
   ball.rotation.y=t;disco.color.setHSL((t*.14)%1,.76,.58)
   for(let i=0;i<36;i++)tiles.setColorAt(i,color.setHSL((i*.18+t*.18)%1,.7,.25+.13*Math.cos(i+t*4)))
   tiles.instanceColor!.needsUpdate=true
   dancers.forEach((p,i)=>{p.position.set(-25.5+i*2.9,.13+.04*Math.sin(t*6+i),17.6);p.rotation.y=Math.sin(t*2+i)+i*3;p.userData.speed=1.5})
  }
  crowd.forEach((p,i)=>{
   if(i===2){const [x,z]=hidden<0?[locals[i][1],locals[i][2]]:spots[hidden];p.position.set(x,.02,z)}
   const d=p.position.distanceTo(feet)
   p.visible=d<54
   const aim=Math.atan2(feet.x-p.position.x,feet.z-p.position.z)
   const error=Math.atan2(Math.sin(aim-p.rotation.y),Math.cos(aim-p.rotation.y))
   if(d<9&&d>.45){
    const step=T.MathUtils.clamp(error*(1-Math.exp(-4.2*dt)),-2.8*dt,2.8*dt)
    p.rotation.y+=step
   }
   const glance=d<7&&d>.45?T.MathUtils.clamp(error,-.54,.54):0
   p.userData.lookYaw=T.MathUtils.damp(p.userData.lookYaw??0,glance,13,dt)
   const m=labels[i];m.position.x=p.position.x;m.position.z=p.position.z;m.visible=d<(hidden>=0&&i===2?3:9);m.rotation.y=yaw
   m.scale.setScalar(T.MathUtils.clamp(d*.21,.29,1))
  })
 }
}
