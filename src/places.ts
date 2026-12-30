import * as T from 'three'
import {person} from './people'
export type Solid=(x:number,y:number,z:number,w:number,h:number,d:number)=>void
export function places(scene:T.Scene,solid:Solid){
 const boxes=new Map<number,T.Matrix4[]>()
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,stop=false)=>{
  if(!boxes.has(c))boxes.set(c,[])
  boxes.get(c)!.push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  if(stop)solid(x,y,z,w,h,d)
 }
 function sign(s:string,x:number,y:number,z:number,w:number,h:number,angle=Math.PI,fill='#143860'){
  const c=document.createElement('canvas');c.width=1024;c.height=192
  const p=c.getContext('2d')!;p.fillStyle=fill;p.fillRect(0,0,1024,192);p.strokeStyle='#fff3d4';p.lineWidth=7;p.strokeRect(8,8,1008,176)
  p.fillStyle='#fff3d4';p.font='bold 104px Arial';p.textAlign='center';p.fillText(s,512,132,960)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  m.position.set(x,y,z);m.rotation.y=angle;scene.add(m)
 }
 const teal=0x2d645e,cream=0xd9c699,iron=0x3e4543,rust=0xa25335
 // Five-storey panel house on Tarczowa. The gathering is fictional.
 box(-126.95,.28,33,3,.56,6.6,0x948878,true)
 box(-126.95,3.15,33,3,.18,6.6,cream)
 for(const s of [-1,1]){
  box(-126.95,1.05,33+3.2*s,3,.98,.12,teal)
  box(-125.55,1.78,33+3.2*s,.12,2.7,.12,iron)
 }
 for(let i=0;i<32;i++)box(-125.53,1.04,29.9+i*.2,.04,.94,.045,teal)
 box(-125.53,1.52,33,.095,.08,6.45,iron)
 for(let i=0;i<4;i++)box(-125.55,.79,30.6+i*1.6,.08,.42,1.52,i===1?rust:cream)
 box(-127.1,1.08,33,.78,.08,.8,0x693b2c);box(-127.1,.8,33,.12,.55,.12,iron)
 for(let i=0;i<4;i++){
  const z=32.69+i*.19
  box(-127,1.24,z,.095,.25,.1,0x26532c);box(-127,1.39,z,.045,.095,.045,0x184425)
  box(-126.94,1.23,z,.012,.09,.09,cream)
 }
 box(-126.96,.79,35.42,.51,.44,.74,rust)
 for(const z of [31.25,34.65]){
  const m=person(z<33?0x857842:0x9b4430)
  m.position.set(-127.22,.56,z);m.rotation.y=Math.PI/2+(z<33?-.65:.65);scene.add(m)
 }
 sign('ul. Tarczowa',-125.38,2.94,33,3.3,.52,Math.PI/2)
 sign('Tarczowa',-123.22,2.1,27,2.35,.49,Math.PI/2)
 box(-123.32,1,27,.08,2,.08,iron)
 box(-124,.023,24,2.5,.04,56,0x999788)
 for(let i=0;i<7;i++)box(-122+i,.022,30,.54,.015,2.6,0xebe2cb)
 // Classroom wings with repeated window bays, separate porch and fenced schoolyard.
 const wing=(x:number,z:number,w:number,d:number,floors:number)=>{
  const h=floors*3.35
  box(x,h/2,z,w,h,d,cream,true);box(x,h+.16,z,w+.6,.32,d+.6,iron)
  box(x,.43,z,w+.16,.86,d+.16,rust)
  for(const s of [-1,1])for(let f=0;f<floors;f++){
   const y=2+f*3.35,front=z+s*(d/2+.1)
   box(x,y-1.07,front,w,.21,.23,0xa59981)
   for(let i=0;i<Math.floor(w/3.2);i++){
    const u=x-w/2+1.85+3.2*i
    box(u,y,front,2.95,1.99,.16,0xfff1cc)
    for(let j=-1;j<2;j++)box(u+j*.93,y,front+s*.1,.85,1.81,.1,(i+j+f)%3?0x496371:0x78949a)
    box(u,y+.51,front+s*.18,2.86,.062,.07,0xf3edda)
   }
   for(let i=0;i<Math.floor(d/3.4);i++){
    box(x+s*(w/2+.04),y,z-d/2+2+i*3.4,.15,1.91,2.5,teal)
   }
  }
 }
 wing(82,88,51,13,3);wing(104,95,11,20,2);wing(60,95,11,20,2)
 box(82,1.8,79.8,11,3.6,3.4,rust,true)
 box(82,3.63,78,12,.23,4,0xe6d6ad)
 for(const x of [77,87])box(x,1.76,76.45,.21,3.54,.21,iron,true)
 for(let i=0;i<6;i++){
  const x=78.75+i*1.3
  box(x,1.4,78,1.27,2.8,.2,teal)
  box(x,1.72,77.86,1.06,1.78,.09,0x4c6a79)
  box(x+.41,1.26,77.75,.05,.38,.075,cream)
 }
 sign('SZKOŁA PODSTAWOWA NR 35',82,3.44,75.92,10,.88,Math.PI,'#922722')
 sign('Świętoborzyców 40',89,2.62,81.05,2.6,.52)
 box(82,.026,74,16,.05,12,0xb7b19d)
 for(const s of [-1,1]){
  const x=82+16*s
  for(let i=0;i<90;i++)box(x-12.5+i*.28,.84,72,.038,1.68,.04,teal)
  for(const y of [.23,1.42])box(x,y,72,25,.07,.07,teal)
  box(x,.47,72,25,.94,.1,teal,true)
  for(let i=0;i<6;i++)box(x-12.5+5*i,.93,72,.15,1.86,.15,iron)
 }
 for(let i=0;i<7;i++)box(82,.023,61+i,3,.01,.58,0xffebc6)
 box(87,2.9,76,.08,5.8,.08,iron);box(87.84,5.48,76,1.68,.55,.04,0xffffff);box(87.84,4.93,76,1.68,.55,.04,0xb51d33)
 const cube=new T.BoxGeometry()
 for(const [color,arr] of boxes){
  const m=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),arr.length)
  arr.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=true;scene.add(m)
 }
}
