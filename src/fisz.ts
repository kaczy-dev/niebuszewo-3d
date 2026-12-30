import * as T from 'three'
import {person} from './people'
import type {Solid} from './places'

// Local origin at the centre of the shop. Front door faces +Z.
export function fisz(scene:T.Scene,solid:Solid){
 const interior=new T.Group()
 interior.position.set(-100,0,46)
 scene.add(interior)
 const timber=0x87523b,steel=0x26262f,green=0x307264,cream=0xebe2c7,gold=0xf5b547
 const items:{matrix:T.Matrix4,tint:T.Color,lit:boolean}[]=[]
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,stop=false,lit=false){
  items.push({matrix:new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),tint:new T.Color(c),lit})
  if(stop)solid(x-100,y,z+46,w,h,d)
 }
 function label(text:string,x:number,y:number,z:number,w:number,h:number,bg:string,ink='#fff6d8',angle=0){
  const sheet=document.createElement('canvas')
  sheet.width=384;sheet.height=128
  const p=sheet.getContext('2d')!
  p.fillStyle=bg;p.fillRect(0,0,384,128)
  p.strokeStyle=p.fillStyle=ink;p.lineWidth=4;p.strokeRect(6,6,372,116)
  p.textAlign='center';p.font='bold 72px Arial';p.fillText(text,192,89,348)
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  plate.position.set(x,y,z);plate.rotation.y=angle;interior.add(plate)
 }
 // Checkerboard terrazzo, lamperia and fluorescent battens.
 box(0,.022,0,13.8,.044,8,0x524e4b)
 for(let row=0;row<16;row++)for(let col=0;col<28;col++){
  const color=row<9&&Math.abs(col-13.5)>4?((row+col)%2?0x50495e:0x393343):((row+col)%2?0xb7b5a1:0xd9d3be)
  box((col-13.5)*.49,.051,(row-7.5)*.5,.484,.015,.494,color)
 }
 box(0,1.8,-3.9,13.8,3.6,.2,cream,true)
 box(0,3.48,0,13.55,.09,7.8,0xb8b8b2)
 for(let i=-6;i<=6;i++)box(i,3.427,0,.022,.018,7.6,0x767975)
 for(const s of [-1,1]){
  box(s*6.8,1.8,0,.2,3.6,8,cream,true)
  box(s*6.68,.64,0,.03,1.26,7.6,green)
  box(s*6.66,1.28,0,.05,.05,7.6,steel)
  box(s*2,1.75,-1.62,.16,3.5,4.4,0xc9bca5,true)
  box(s*4.38,1.75,-3.769,4.57,3.43,.04,0x332d49)
  box(s*2.08,.67,-1.62,.038,1.31,4.38,steel)
  box(s*2.4,1.75,.5,.8,3.5,.16,green,true)
  box(s*5.96,1.75,.5,1.52,3.5,.16,green,true)
  box(s*4,2.93,.5,2.4,1.14,.16,green,true)
  const hue=s<0?0x43f0ec:0xff5384
  for(const x of [2.77,5.23])box(x*s,1.22,.6,.046,2.36,.044,hue,false,true)
  box(s*4,2.38,.6,2.52,.054,.044,hue,false,true)
  label(s<0?'SALA GIER':'AUTOMATY',s*4,2.81,.59,2.57,.48,s<0?'#154056':'#651c3d')
  for(const y of [.22,1.91,2.13])box(s*4.37,y,-3.731,4.56,.045,.032,hue,false,true)
  for(const x of [2.5,5.5]){
   box(s*x,3.37,2,.29,.14,1.57,steel)
   box(s*x,3.29,2,.22,.038,1.48,0xffefcf,false,true)
  }
  // Marquee, CRT, trim, coin slots, stick and buttons.
  const x=s*4
  box(x,1.07,-3,1.24,2.04,.98,steel,true)
  box(x,1.45,-2.486,1.09,.77,.08,0x091525)
  for(const d of [-1,1]){
   box(x+d*.596,1.11,-2.92,.092,2.12,1.09,s<0?0x12528a:0xaa2744)
   box(x+d*.596,1.11,-2.37,.054,2.06,.02,hue,false,true)
   box(x+d*.19,.68,-2.48,.2,.24,.085,0x73717a)
   box(x+d*.19,.71,-2.425,.105,.04,.034,gold,false,true)
  }
  box(x,.98,-2.4,1.18,.14,.45,steel,true)
  label(s<0?'NEON 96':'SIÓDEMKI',x,1.99,-2.49,1.05,.21,s<0?'#263874':'#a02c27')
  label(s<0?'START':'7 ★ 7',x,1.46,-2.43,.94,.46,s<0?'#06172e':'#331639',s<0?'#63fff9':'#ffce5f')
  for(let i=0;i<4;i++)box(x+.085+i*.119,1.07,-2.32,.081,.05,.086,[gold,0xfb3b6b,0x49ffce,0x28b2ff][i],false,true)
  box(x-.3,1.14,-2.34,.04,.21,.04,cream)
  box(x-.3,1.25,-2.34,.098,.098,.098,0xfb3151)
  for(let j=0;j<4;j++)box(x,.244+j*.054,-2.5,.57,.022,.064,0x0d1117)
 }
 // Back bar, counter, cash till and change tray.
 box(0,.5,-1.5,3.86,.94,.71,timber,true)
 box(0,1,-1.5,3.9,.09,.78,cream)
 for(let j=-13;j<=13;j++)box(j*.14,.5,-1.14,.022,.87,.024,0x673c32)
 label('IRENA',0,.66,-1.112,.94,.25,'#265b52')
 box(-1.16,1.17,-1.5,.54,.26,.44,0xd7d1b3)
 box(-1.16,1.37,-1.48,.47,.16,.34,steel)
 label('0,00 zł',-1.16,1.38,-1.3,.43,.128,'#122522','#7ef48c')
 box(.55,1.065,-1.33,.38,.032,.24,green)
 label('U FISZA',0,2.72,-3.774,2.95,.58,'#762821')
 for(let row=0;row<4;row++){
  const y=.5+row*.48
  box(0,y,-3.49,3.82,.05,.55,timber)
  for(let i=-10;i<=10;i++){
   const x=i*.176,c=[0x287356,0x5c3422,0x46745a,0xb46432][(i+12+row)%4]
   box(x,y+.165,-3.46,.125,.28,.13,c)
   box(x,y+.354,-3.46,.05,.109,.06,c)
   box(x,y+.153,-3.39,.12,.099,.016,(i+row)%3?cream:gold)
  }
 }
 label('WYJŚCIE',0,2.89,3.76,1.53,.39,'#185742','#ffffff',Math.PI)
 // The DJ's cassette beside the cash register.
 box(-.56,1.123,-1.315,.218,.14,.037,steel)
 box(-.56,1.147,-1.294,.188,.064,.007,cream)
 for(const x of [-.61,-.51])box(x,1.136,-1.289,.033,.033,.008,steel)
 box(-.56,1.079,-1.289,.157,.028,.009,0xc46134)
 const clerk=person(0xb25233)
 clerk.position.set(0,.061,-2.2);interior.add(clerk)
 const light=new T.PointLight(0xffe6c6,15,7)
 light.position.set(0,2.96,-.7);light.position.add(interior.position);scene.add(light)
 const geometry=new T.BoxGeometry()
 for(const lit of [false,true]){
  const batch=items.filter(v=>v.lit===lit)
  const material=lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.71,emissive:0x100c10})
  const mesh=new T.InstancedMesh(geometry,material,batch.length)
  batch.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,v.tint)})
  mesh.receiveShadow=!lit;interior.add(mesh)
 }
 let greeted=false,wave=0
 return (feet:T.Vector3,dt:number)=>{
  const x=feet.x+100,z=feet.z-43.8
  const distance=x*x+z*z
  interior.visible=distance<80*80
  clerk.visible=distance<22*22
  if(!clerk.visible){greeted=false;return}
  const sees=z>0&&z<6.4&&Math.abs(x)<2
  if(sees&&!greeted&&distance<20){wave=1.3;greeted=true}
  if(distance>55)greeted=false
  wave=Math.max(0,wave-dt)
  clerk.userData.wave=sees&&wave>0
  clerk.userData.lookYaw=sees?Math.atan2(x,z):0
 }
}
