import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {person} from './people'

export function basement(scene:T.Scene,world:R.World){
 const room=new T.Group(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8)
 const residents:T.Group[]=[]
 let elapsed=0
 const smoke:T.Mesh[]=[]
 const smokeMat=new T.MeshBasicMaterial({color:0xe9e5e3,transparent:true,opacity:.18,depthWrite:false})
 let pawn:T.Mesh,card:T.Mesh
 let ready=false
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,solid=false){
  const m=new T.Mesh(cube,new T.MeshLambertMaterial({color}))
  m.position.set(x,y,z);m.scale.set(w,h,d);room.add(m)
  if(solid)world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z))
  return m
 }
 const wood=0x613622,green=0x22624d

 function build(){
  ready=true;scene.add(room)
  box(0,-8.1,-22,14,.2,12,0x806758,true)
  box(0,-3.35,-22,14,.2,12,0xb5ab96,true)
  for(const s of [-1,1]){
   box(7*s,-6,-22,.2,4,12,0xd4caae,true)
   box(0,-6,-22+6*s,14,4,.2,0xd4caae,true)
   box(6.88*s,-7.3,-22,.06,1.4,12,green)
   box(0,-7.3,-22+5.88*s,14,1.4,.06,green)
   for(let i=0;i<3;i++)box(6.55*s-i*.22,-4.42,-22,.14,.14,12,0x94563e)
  }
  // A continuous collision surface prevents the capsule catching on adjacent risers.
  const tilt=-Math.atan2(1.8,3.4)
  world.createCollider(R.ColliderDesc.cuboid(1,.08,Math.hypot(1.8,3.4)/2)
   .setTranslation(0,-7.10,-17.86)
   .setRotation({x:Math.sin(tilt/2),y:0,z:0,w:Math.cos(tilt/2)}))
  for(let i=0;i<10;i++){
   const h=.18*(10-i),z=-16.33-i*.34
   box(0,-8+h/2,z,2,h,.345,0x948978)
   box(0,-7.995+h,z-.14,1.98,.012,.04,0xe3c68d)
   for(const side of [-1,1])if(i%3===0)box(side,-7.55+h,z,.06,.9,.06,0x384843,true)
  }
  for(const x of [-1,1])box(x,-6.11,-17.86,.075,.08,3.8,wood).rotation.x=-.487
  const label=document.createElement('canvas');label.width=512;label.height=128
  const pen=label.getContext('2d')!
  pen.fillStyle='#153b35';pen.fillRect(0,0,512,128);pen.font='bold 62px Arial';pen.fillStyle='#ffe2a0'
  pen.fillText('↑  PARTER  43',32,87)
  const sign=new T.Mesh(new T.PlaneGeometry(1.95,.49),new T.MeshBasicMaterial({map:new T.CanvasTexture(label)}))
  sign.position.set(0,-4.7,-16.13);sign.rotation.y=Math.PI;room.add(sign)
  for(const [x,title] of [[-4.6,'KARTY  /  ELA'],[0,'BILARD  /  IZA'],[4.6,'SZACHY  /  HANKA']] as const){
   const board=label.cloneNode() as HTMLCanvasElement
   const ctx=board.getContext('2d')!
   ctx.fillStyle='#153b35';ctx.fillRect(0,0,512,128)
   ctx.strokeStyle='#e2b974';ctx.lineWidth=5;ctx.strokeRect(7,7,498,114)
   ctx.fillStyle='#ffe2a0';ctx.textAlign='center';ctx.font='bold 54px Arial'
   ctx.fillText(title,256,84,460)
   const plate=new T.Mesh(new T.PlaneGeometry(1.75,.438),new T.MeshBasicMaterial({map:new T.CanvasTexture(board)}))
   plate.position.set(x,-5.24,-20.97);room.add(plate)
   for(const dx of [-.68,.68])box(x+dx,-4.41,-20.97,.018,1.23,.018,wood)
  }
  for(const x of [-1.4,1.4]){
   box(x,-7.3,-17.2,.52,1.4,1.7,wood,true)
   for(let j=0;j<5;j++)box(x,-6.58,-17.8+j*.29,.49,.055,.23,0xa47c51)
  }
  for(let i=0;i<17;i++){
   const lamp=box(i*.75-6,-5.22+.24*Math.cos(i*.79),-27.72,.14,.16,.14,[0xff7432,0x58aaff,0xff5682][i%3])
   lamp.material.emissive.copy(lamp.material.color)
  }
  for(const x of [-4,0,4]){
   const light=new T.PointLight(x===0?0xffebb2:x<0?0xff9970:0xa5bcff,12,8)
   light.position.set(x,-5.45,-22);room.add(light)
   box(x,-4.82,-22,.035,1.64,.035,wood)
   box(x,-5.55,-22,1.15,.22,.52,green)
  }
  for(const x of [-4.6,4.6]){
   for(const z of [-20,-24]){
    box(x,-7.78,z,2.85,.44,.84,0x893e36,true)
    box(x,-7.45,z+Math.sign(z+22)*.39,2.85,1,.18,0x702d2b,true)
    for(const dx of [-.94,0,.94])box(x+dx,-7.55,z,.91,.1,.76,0xb75c43)
   }
   box(x,-7.29,-22,2.1,.12,1.45,wood,true)
   box(x,-7.68,-22,.42,.64,.48,wood,true)
  }
  for(let i=0;i<5;i++){
   const m=person([0xb25233,0x794ab2,0xa24242,0xa34b89,0xb72d4b][i],2)
   m.position.set([-5.14,-4.06,-4.6,4.6,4.6][i],-8,i===2||i===4?-24:-20)
   m.rotation.y=m.position.z===-24?0:Math.PI
   m.userData.pose='sit';m.userData.smoker=true
   const cig=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xffe6bd}))
   cig.scale.set(.012,.012,.11);cig.position.set(-.017,-.341,.069)
   m.getObjectByName('leftHand')!.add(cig)
   scene.add(m);residents.push(m)
   const puff=new T.Mesh(sphere,smokeMat)
   cig.add(puff);smoke.push(puff)
  }
  for(let i=0;i<9;i++){
   const x=-5.15+(i%3)*.51,z=-22.42+Math.floor(i/3)*.4
   box(x,-7.22,z,.16,.014,.25,0xfff0cc).rotation.y=i*.31
   box(x,-7.205,z,.05,.01,.05,i%2?0xa71a13:0x151515)
  }
  card=box(-4.65,-7.19,-22,.15,.012,.22,0xa82122)
  pawn=box(4.54,-7.15,-22,.072,.135,.072,0x211810)
  for(let i=0;i<64;i++){
   const x=4.18+i%8*.12,z=-22.42+Math.floor(i/8)*.12
   box(x,-7.215,z,.12,.02,.12,(i+Math.floor(i/8))%2?wood:0xf7cd89)
   if(i<16||i>=48)box(x,-7.15,z,.065,i<8||i>=56?.18:.105,.065,i<16?0x201c1a:0xfff1cc)
  }
  box(0,-7.57,-22.6,1.65,.86,3.15,wood,true)
  box(0,-7.13,-22.6,1.49,.045,2.98,0x0d815b)
  for(const x of [-.69,.69])for(const z of [-24,-22.6,-21.2])box(x,-7.1,z,.12,.02,.12,0x121414)
  for(let i=0;i<7;i++){
   const b=new T.Mesh(sphere,new T.MeshLambertMaterial({color:[0xfffafa,0xffaf14,0xdb2523,0x252ccd,0x111111,0xa34998,0x49b8cd][i]}))
   b.scale.setScalar(.05);room.add(b);b.position.set(i?((i-1)%3-1)*.12:0,-7.05,i?-23.1-Math.floor((i-1)/3)*.13:-21.6)
  }
  box(0,-7.46,-27.38,2.5,1,1,wood,true)
  for(const x of [-.75,.75]){
   box(x,-6.59,-27.35,.62,.8,.54,0x262525)
   box(x,-6.59,-27.06,.42,.42,.06,0x101010)
  }
 }
 const point=new T.Vector3()
 function update(active:boolean,dt:number){
  if(!active&&!ready)return
  if(!ready)build()
  room.visible=active
  for(const m of residents)m.visible=active
  if(!active)return
  elapsed+=dt
  const turn=Math.cos(elapsed*1.1)
  card.position.z=-22+.46*turn
  card.rotation.y=turn
  pawn.position.z=-22+.17*Math.tanh(6*turn)
  pawn.position.y=-7.15+.09*Math.exp(-32*turn*turn)
  smoke.forEach((p,i)=>{
   const u=(elapsed*.56+i*.37)%1
   const hand=p.parent!
   point.set(0,0,.5)
   hand.localToWorld(point)
   point.y+=.46*u;point.x+=Math.sin(i+elapsed*3)*u*.06
   p.position.copy(hand.worldToLocal(point))
   const r=.045*Math.sin(u*Math.PI)
   p.scale.set(r/.012,r/.012,r/.11)
   residents[i].userData.lookYaw=.24*Math.sin(elapsed+i)
  })
 }
 return {update}
}
