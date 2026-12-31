import * as T from 'three'
import {fisz} from './fisz'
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
 sign('Sosnowa',-123.22,2.1,27,2.35,.49,Math.PI/2)
 for(const [x,z] of [[-114.2,58.8],[-46.9,64.1]]){
  box(x,1.53,z,.092,3.06,.092,iron)
  box(x,2.86,z,2.5,.51,.08,iron)
  for(const s of [-1,1]){
   sign('Tarczowa',x,2.86,z+s*.05,2.48,.49,s>0?0:Math.PI)
   if(x< -100)sign('Sosnowa',x+s*.059,2.3,z,2.46,.49,s*Math.PI/2)
  }
  if(x< -100)box(x,2.3,z,.09,.51,2.5,iron)
 }
 for(let i=0;i<7;i++)box(-110,.033,60.4+i,3,.016,.51,0xece7cf)
 // Enamel fascia, worn plinth and bottle silhouettes behind the shopfront.
 const reflections=document.createElement('canvas')
 reflections.width=512;reflections.height=192
 const ctx=reflections.getContext('2d')!
 const horizon=ctx.createLinearGradient(0,0,0,192)
 horizon.addColorStop(0,'#c7e2ff99');horizon.addColorStop(.62,'#d7efff38');horizon.addColorStop(1,'#19263460')
 ctx.fillStyle=horizon;ctx.fillRect(0,0,512,192)
 for(let i=0;i<4;i++){
  const y=30+Math.sin(i*3.8)*25
  ctx.fillStyle='#19253259';ctx.fillRect(i*153,y,139,192)
  ctx.fillStyle='#d0ddee49'
  for(let j=0;j<4;j++)for(let n=0;n<7;n++)ctx.fillRect(i*153+8+j*32,y+9+n*20,17,11)
 }
 for(let x=0;x<512;x+=127){
  ctx.fillStyle='#efffff35';ctx.beginPath();ctx.moveTo(x+65,0);ctx.lineTo(x+94,0)
  ctx.lineTo(x+24,192);ctx.lineTo(x+8,192);ctx.fill()
 }
 const glass=new T.CanvasTexture(reflections);glass.colorSpace=T.SRGBColorSpace;glass.anisotropy=4
 const glazing=new T.MeshBasicMaterial({map:glass,transparent:true,depthWrite:false})
 const shopX=-100
 const shop=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,stop=false)=>
   box(shopX+x,y,50+z,w,h,d,c,stop)
 const updateShop=fisz(scene,solid)
 shop(0,3.04,-.11,13.8,1.04,.22,0xc3ac84,true)
 for(const s of [-1,1]){
  shop(3.95*s,1.26,-.1,5.9,2.52,.2,0xc3ac84,true)
  shop(3.95*s,.27,-.1,6,.54,.32,0x645c54)
 }
 shop(0,3.66,-3.65,14.4,.22,9.3,0x3d4746)
 shop(0,3.82,-3.65,14.5,.11,9.4,0x989385)
 shop(0,3.07,.15,13.7,.89,.26,0x702d28)
 sign('MONOPOLOWY',-103.8,3.07,50.29,5.75,.71,0,'#742722')
 sign('U FISZA',-97.4,3.07,50.29,6.52,.71,0,'#742722')
 sign('U FISZA',-106.92,2.58,46,5.7,1.03,-Math.PI/2,'#742722')
 for(const s of [-1,1]){
  const pane=new T.Mesh(new T.PlaneGeometry(5.15,1.88),glazing)
  pane.position.set(shopX+s*3.86,1.58,50.254);scene.add(pane)
  shop(s*3.86,1.57,.07,5.16,1.93,.11,0x243b3d)
  shop(s*3.86,.58,.21,5.34,.1,.46,0xded7c0)
  for(let n=0;n<3;n++){
   const y=.73+n*.56
   shop(s*3.86,y,.18,5.06,.047,.16,0x887354)
   for(let j=0;j<21;j++){
    const x=s*(1.55+j*.225),h=.178+((j*7+n)%4)*.03
    const glass=[0x304231,0x572d18,0x516654,0x886538][(j+n*3)%4]
    shop(x,y+h/2,.18,.124,h,.12,glass)
    shop(x,y+h+.053,.18,.059,.11,.06,glass)
    shop(x,y+.105,.247,.115,.091,.012,(j+n)%3?cream:rust)
   }
  }
  for(let j=0;j<=4;j++)shop(s*(1.27+j*1.29),1.58,.29,.074,2.02,.08,teal)
  shop(s*1.01,1.28,.14,.12,2.56,.22,teal)
  // Both doors open outwards along the entrance.
  shop(s*1.01,1.3,.73,.067,2.42,1.03,teal)
  shop(s*.97,1.5,.73,.025,1.74,.81,0x42565b)
  shop(s*.91,1.14,1.12,.061,.41,.057,0xcbb277)
  shop(s*6.7,1.77,.68,.096,3.54,.096,iron)
 }
 for(let i=0;i<34;i++){
  const x=-6.6+i*.4,c=i%2?0xa63324:0xe9d8b7
  shop(x,2.61,.64,.4,.072,.84,c)
  shop(x,2.526,1.05,.4,.15,.043,c)
 }
 for(const s of [-1,1]){
  shop(s*3.8,3.48,.57,2.8,.081,.21,iron)
  shop(s*3.8,3.425,.57,2.63,.045,.147,0xffefcf)
  for(let i=0;i<3;i++){
   shop(s*5.65,.18+.34*i,.65,.82,.32,.61,0x485c42)
   for(let j=-2;j<=2;j++)shop(s*5.65+j*.139,.21+.34*i,.965,.096,.112,.02,0x232e24)
   shop(s*5.65,.33+.34*i,.65,.87,.046,.64,0x637953)
  }
 }
 sign('OTWARTE',-98.975,1.72,51.26,.78,.28,0,'#1b493d')
 shop(0,.054,.78,2.86,.108,1.56,0xa9a292)
 box(-123.32,1,27,.08,2,.08,iron)
 box(-124,.023,24,2.5,.04,56,0x999788)
 for(let i=0;i<7;i++)box(-122+i,.022,30,.54,.015,2.6,0xebe2cb)
 // SP 35 gate, OSM node on the school's southwest boundary.
 sign('SZKOŁA PODSTAWOWA NR 35',187.7,2.95,-333.4,6,.64,0,'#922722')
 for(const x of [184.85,190.55])box(x,1.55,-333.4,.09,3.1,.09,iron,true)
 const cube=new T.BoxGeometry()
 for(const [color,arr] of boxes){
  const m=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),arr.length)
  arr.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=true;scene.add(m)
 }
 // ANKA. Keep the centre aisle clear for the cashier interaction. Build one
 // shopper per frame on approach and reuse their rigs for subsequent visits.
 const customers:T.Group[]=[]
 const line=[
  ['Zenek',0x916944,21.03,4.24],
  ['Halina',0x863353,23.09,4.95],
  ['Mietek',0x45875a,21.14,5.87]
 ] as const
 // A cash register, a roll of receipts and an open tab book on the counter.
 const till:[number,number,number,number,number,number,number][]=[
  [22.96,1.15,3.37,.52,.2,.39,iron],
  [22.96,1.31,3.49,.47,.16,.13,cream],
  [22.96,1.32,3.561,.32,.082,.016,teal],
  [22.82,1.4,3.43,.09,.13,.01,0xffedcc],
  [21.54,1.115,3.38,.49,.038,.31,rust],
  [21.54,1.14,3.38,.46,.016,.28,0xffedcc],
  [21.54,1.151,3.38,.012,.008,.28,0x92755e],
  [21.66,1.16,3.38,.02,.02,.21,teal]
 ]
 const register=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),till.length)
 till.forEach(([x,y,z,w,h,d,c],i)=>{
  register.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  register.setColorAt(i,new T.Color(c))
 })
 register.visible=false
 scene.add(register)
 let argument=0
 return (feet:T.Vector3,dt:number)=>{
  updateShop(feet,dt)
  const dx=feet.x-22
  const nearby=Math.abs(dx)<5&&feet.z>0&&feet.z<10.5&&Math.abs(feet.y)<2.7
  if(!nearby){
   if(register.visible){
    register.visible=false
    for(const customer of customers)customer.visible=false
   }
   return
  }
  register.visible=true
  if(customers.length<line.length){
   const [name,color,x,z]=line[customers.length]!
   const customer=person(color)
   customer.name=name
   customer.position.set(x,.05,z)
   customer.rotation.y=Math.atan2(22-x,2.4-z)
   customers.push(customer)
   scene.add(customer)
  }
  argument=(argument+dt)%9
  const speaker=Math.floor(argument/3)
  for(let i=0;i<customers.length;i++){
   const customer=customers[i]!,other=line[speaker]!
   customer.visible=true
   const speaking=i===speaker
   const pos=customer.position
   const aim=Math.atan2((speaking?22:other[2])-pos.x,(speaking?2.4:other[3])-pos.z)
   const turn=aim-customer.rotation.y
   const offset=Math.atan2(Math.sin(turn),Math.cos(turn))
   customer.rotation.y+=T.MathUtils.clamp(offset,-2.5*dt,2.5*dt)
   const pose=customer.userData
   pose.lookYaw=offset
   pose.teach=speaking&&i!==1
   pose.collect=speaking&&i===1
   pose.lookPitch=speaking?.07*Math.sin(argument*6):0
   pose.speed=Math.min(.65,Math.abs(offset)*.8)
  }
 }
}
