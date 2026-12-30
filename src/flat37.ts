import * as T from 'three'
import {broadcast} from './television'
import type {Solid} from './places'

// West wing, ninth floor. World X/Z, local Y above the parquet.
export function flat37(scene:T.Scene,solid:Solid){
 const home=new T.Group(),base=9*2.88
 home.position.y=base;scene.add(home)
 const cream=0xf2e5c4,oak=0xa46334,dark=0x492c21,walnut=0x77412b,gold=0xd6ac60
 const teal=0x3e6b62,black=0x241e1b,rust=0xa34227
 let seed=437
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function texture(draw:(c:CanvasRenderingContext2D)=>void){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=512
  draw(sheet.getContext('2d')!)
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
 }
 const grain=texture(c=>{
  c.fillStyle='#fffbef';c.fillRect(0,0,512,512)
  for(let i=0;i<600;i++){
   c.strokeStyle='rgba(68,31,9,'+rand()*.22+')';c.lineWidth=rand()*4
   const x=rand()*512
   c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+28,110,x-25,360,x,512);c.stroke()
  }
 })
 const shapes=[new T.BoxGeometry(),new T.BoxGeometry(),new T.CylinderGeometry(.42,.5,1,16),new T.SphereGeometry(.5,12,8),new T.BoxGeometry()]
 const batches=shapes.map(()=>[] as {matrix:T.Matrix4,tint:T.Color}[])
 function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,stop=false,kind=0,tilt=0){
  const matrix=new T.Matrix4().makeRotationZ(tilt).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
  batches[kind].push({matrix,tint:new T.Color(tint)})
  if(stop)solid(x,y+base,z,w,h,d)
 }
 function panel(x:number,y:number,z:number,w:number,h:number,tex:T.Texture,angle=0,floor=false){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  mesh.position.set(x,y,z);mesh.rotation.set(floor?-Math.PI/2:0,angle,0);home.add(mesh)
  return mesh
 }
 box(-9.59,-.068,-4.95,12.22,.136,9.1,oak,true)
 box(-9.59,2.69,-4.95,12.22,.1,9.1,cream,true)
 for(const x of [-15.64,-3.54])box(x,1.32,-4.95,.12,2.64,9.1,cream,true)
 for(const z of [-9.44,-.46])box(-9.59,1.32,z,12.2,2.64,.12,cream,true)
 const parquet=texture(c=>{
  c.fillStyle='#532e19';c.fillRect(0,0,512,512)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   c.save();c.translate(i*128+64,j*128+64);c.rotate((i+j)%2*Math.PI/2)
   for(let b=0;b<4;b++){
    c.fillStyle=['#a66e42','#ab7148','#b87d50','#bd8458'][Math.floor(rand()*4)]
    c.fillRect(-64,b*32-64,127,31)
    for(let n=0;n<45;n++){c.fillStyle='#46291318';c.fillRect(rand()*105-64,b*32-64+rand()*30,rand()*65,.8)}
   }
   c.restore()
  }
 });parquet.repeat.set(5,4)
 panel(-9.59,.004,-4.95,12.1,9,parquet,0,true)
 // The skirting and crown trim hide the cut ends of the vertical boards.
 for(const z of [-.633,-3.09]){
  for(const [x,w] of (z> -1?[[-6.3,5.25]]:[[-8.03,1.77],[-4.8,2.32]])){
   box(x,.056,z,w,.113,.065,dark,false,1)
   box(x,2.58,z,w,.086,.073,oak,false,1)
  }
 }
 // Hall, timber lining, door surrounds and coat rack.
 box(-9,1.32,-6.12,.14,2.64,6.54,cream,true)
 box(-9,1.32,-.69,.14,2.64,.4,oak,true)
 box(-9,2.38,-1.87,.14,.52,1.96,walnut,true)
 for(const [x,w] of [[-8.03,1.84],[-4.8,2.43]]){
  box(x,1.32,-3.24,w,2.64,.13,walnut,true)
  for(let i=0;i<Math.floor(w/.108);i++)box(x-w/2+.055+i*.108,1.32,-3.155,.104,2.64,.048,i%3?oak:0xbc8147,false,1)
 }
 box(-6.54,2.38,-3.24,1.3,.52,.15,walnut,true)
 for(let i=0;i<50;i++)box(-8.88+i*.106,1.32,-.56,.102,2.64,.08,i%4?0xbb804c:oak,false,1)
 for(const z of [-.9,-2.83])box(-9,1.08,z,.23,2.16,.104,dark,false,1)
 for(const x of [-7.12,-6.02])box(x,1.08,-3.24,.104,2.16,.21,dark,false,1)
 box(-3.64,1.08,-1.85,.075,2.16,1.11,dark,false,1)
 box(-3.69,1.07,-1.85,.055,2.06,1.01,walnut,false,1)
 box(-3.77,1.04,-2.23,.15,.044,.16,gold)
 box(-5.3,1.75,-.65,2.52,.17,.1,walnut,false,1)
 for(let n=0;n<5;n++){
  const x=-4.32-n*.49
  box(x,1.78,-.77,.04,.14,.17,gold)
  if(n%2)box(x,1.3,-.81,.42,.89,.16,n===1?teal:rust)
 }
 box(-5.41,.25,-.82,2.34,.5,.49,walnut,true,1)
 box(-5.41,.54,-.82,2.42,.09,.52,0xa77b55)
 for(let n=0;n<6;n++)box(-5.72+n*.146,.1,-1.26,.124,.153,.29,n<2?black:n<4?dark:0x5c3622,false,3)
 const rug=texture(c=>{
  for(const [i,t] of ['#502426','#e6b36a','#872b26','#361e2a','#c28444','#792025'].entries()){
   const d=[0,5,9,19,45,51][i];c.fillStyle=t;c.fillRect(d,d,512-d*2,512-d*2)
  }
  for(let y=1;y<16;y++)for(let x=1;x<16;x++){
   c.save();c.translate(x*32,y*32);c.rotate(Math.PI/4)
   const size=(x+y)%2?8:14
   c.fillStyle='#f6cc83';c.fillRect(-size/2,-size/2,size,size)
   c.fillStyle='#341832';c.fillRect(-3,-3,6,6);c.restore()
  }
  c.translate(256,256);c.rotate(Math.PI/4)
  for(const [i,col] of ['#ebc57e','#571520','#cd8e4f','#243643','#f2ca89','#882c27'].entries()){
   const s=[178,168,143,124,80,54][i];c.fillStyle=col;c.fillRect(-s/2,-s/2,s,s)
  }
 })
 panel(-12.4,.016,-6.1,4.82,3.98,rug,0,true)
 panel(-6.56,.016,-2.05,4.25,1.03,rug,0,true)
 // Five wall-unit bays, books, stereo, glassware and brass pulls.
 box(-12.45,1.13,-9.12,5.91,2.26,.45,dark,true,1)
 for(let i=0;i<5;i++){
  const x=-14.81+i*1.18
  for(const y of [.05,.58,1.75,2.28])box(x,y,-8.87,1.18,.063,.52,oak,false,1)
  for(const s of [-1,1]){
   box(x+s*.571,1.15,-8.84,.045,2.27,.44,walnut,false,1)
   for(const y of [.32,2.01]){
    box(x+s*.278,y,-8.66,.541,.45,.085,i%2?0x834328:0x985732,false,1)
    box(x+s*.062,y,-8.599,.026,.097,.04,gold)
   }
  }
  if(i===2)continue
  for(let j=0;j<3;j++){
   const y=.62+j*.362
   box(x,y,-8.786,1.1,.035,.28,oak,false,1)
   if(i%2===0){
    for(let b=0;b<14;b++){
     const h=.19+.127*rand(),u=x-.477+b*.071
     box(u,y+h/2,-8.71,.067,h,.153,[teal,cream,rust,0x596573,walnut][Math.floor(rand()*5)])
     box(u,y+h*.78,-8.628,.061,.019,.012,gold)
    }
   }else for(let k=-2;k<=2;k++){
    const u=x+k*.192
    box(u,y+.105,-8.72,.035,.17,.035,gold,false,2)
    box(u,y+.199,-8.72,.124,.14,.124,j===1?0x77998e:cream,false,2)
    box(u,y+.029,-8.72,.097,.024,.097,cream,false,2)
   }
  }
 }
 box(-12.45,.935,-8.61,.948,.647,.49,black,true)
 box(-12.52,.93,-8.353,.716,.52,.033,0x333e42)
 for(let i=0;i<7;i++)box(-12.06,.754+i*.057,-8.347,.091,.026,.021,i===6?rust:0x7f796a)
 const testCard=texture(c=>{
  c.fillStyle='#363e40';c.fillRect(0,0,512,512)
  for(const [i,col] of ['#e7e5d1','#edc540','#65c7ca','#719938','#b94b83','#cb4132','#334596'].entries()){
   c.fillStyle=col;c.fillRect(i*74,0,74,346)
  }
  c.fillStyle='#191920';c.fillRect(75,193,362,99);c.fillStyle='#fff9de';c.font='bold 54px monospace';c.textAlign='center';c.fillText('SZCZECIN',256,262)
  for(let i=0;i<8;i++){c.fillStyle='hsl(0,0%,'+i*14+'%)';c.fillRect(64*i,346,64,78)}
  c.fillStyle='#d5d4cb';c.font='bold 42px monospace';c.fillText('PROGRAM  1',256,481)
  c.fillStyle='#0003';for(let i=0;i<512;i+=5)c.fillRect(0,i,512,2)
 })
 const screen=panel(-12.52,.93,-8.331,.686,.479,testCard)
 screen.name='telewizor37'
 let lastFrame=-1
 box(-12.45,1.281,-8.61,.86,.021,.474,cream)
 for(let j=0;j<19;j++)box(-12.85+j*.044,1.26,-8.365,.037,.052,.022,cream,false,3)
 box(-12.45,1.376,-8.68,.64,.142,.27,0x453731)
 for(const x of [-12.66,-12.24])box(x,1.38,-8.54,.106,.106,.012,black,false,3)
 box(-13,.27,-3.65,2.95,.49,.94,0x65412f,true)
 box(-13,.77,-3.23,2.96,.79,.24,teal,true)
 for(const s of [-1,1])box(-13+s*1.42,.5,-3.66,.19,.52,.93,dark)
 for(const x of [-13.9,-13,-12.1]){
  box(x,.49,-3.71,.88,.17,.749,0x5e8070)
  box(x,.844,-3.4,.88,.62,.22,0x567565)
  for(const y of [.74,.93])box(x,y,-3.517,.039,.039,.016,0x27463f,false,3)
 }
 box(-12.8,.51,-5.7,1.68,.085,.734,oak,true,1)
 for(const x of [-13.53,-12.07])for(const z of [-5.98,-5.42])box(x,.24,z,.07,.5,.07,dark)
 box(-12.8,.57,-5.7,.58,.024,.58,cream,false,2)
 for(let i=0;i<28;i++)box(-12.8+.276*Math.cos(i*.224),.57,-5.7+.276*Math.sin(i*.224),.07,.021,.07,cream,false,3)
 for(let i=0;i<6;i++)box(-12.8+.117*Math.cos(i*1.05),.64,-5.7+.117*Math.sin(i*1.05),.13,.14,.13,i%2?rust:0x819047,false,3)
 // Lace curtains, radiator and potted plants by the window.
 // Paired living-room panes with deep painted reveals.
 const view=texture(c=>{
  const sky=c.createLinearGradient(0,0,0,512)
  sky.addColorStop(0,'#86b7d0');sky.addColorStop(.58,'#e6ede7');sky.addColorStop(1,'#93a778')
  c.fillStyle=sky;c.fillRect(0,0,512,512)
  for(let n=0;n<7;n++){
   const x=n*81-28,y=290+Math.sin(n*2)*56
   c.fillStyle=n%2?'#c5bfab':'#bcc1b5';c.fillRect(x,y,74,236)
   c.fillStyle='#8c9899';c.fillRect(x,y,74,5)
   for(let j=0;j<9;j++)for(let k=0;k<5;k++)c.fillRect(x+5+k*14,y+12+j*23,8,11)
  }
  for(let i=0;i<80;i++){
   c.fillStyle=i%2?'#778e69':'#8ba07a'
   c.beginPath();c.arc(i*7,484+24*Math.sin(i),32+13*Math.cos(i*3),0,Math.PI*2);c.fill()
  }
  const mist=c.createLinearGradient(0,0,512,312)
  mist.addColorStop(0,'#fff7dd88');mist.addColorStop(.61,'#fffef441');mist.addColorStop(1,'#fffef4a0')
  c.fillStyle=mist;c.fillRect(0,0,512,512)
 })
 panel(-12.41,1.55,-.606,4.62,1.86,view,Math.PI)
 for(const y of [.66,2.44])box(-12.41,y,-.645,4.62,.08,.102,cream)
 for(const x of [-14.69,-10.13])box(x,1.55,-.64,.086,1.86,.096,cream)
 for(const x of [-13.48,-11.34]){
  box(x,1.46,-.718,.032,.17,.052,0xb6ab92)
  box(x,1.51,-.749,.116,.026,.027,cream)
 }
 box(-12.41,.84,-.687,4.61,.043,.15,0xcdbca7)
 for(const y of [.15,.51])box(-12.41,y,-.7,3.54,.052,.084,0x897357)
 box(-10.74,.51,-.77,.16,.075,.08,0x9c7d52)
 box(-10.68,.56,-.77,.085,.063,.085,cream,false,2)
 for(let i=-1;i<=1;i++)box(-12.41+i*1.18,1.55,-.64,.063,1.86,.074,cream)
 box(-12.41,.62,-.69,4.83,.083,.32,cream)
 for(let i=0;i<32;i++)box(-13.94+i*.099,.337,-.71,.078,.494,.165,cream)
 for(const s of [-1,1])for(let i=0;i<13;i++)box(-12.4+s*(1.55+i*.084),1.37,-.91+.056*(i%2),.093,2.35,.098,i%2?0xb58748:0xd9b177)
 for(const [x,z] of [[-9.64,-3.48],[-15,-7.45],[-7.88,-4.07]]){
  box(x,.342,z,.465,.68,.465,rust,true,2)
  for(let i=0;i<17;i++){
   const a=i*2.4
   box(x+.23*Math.cos(a),.97+.19*Math.sin(i),z+.23*Math.sin(a),.18,.71,.17,i%3?0x536e31:0x87964e,false,3,-Math.cos(a))
  }
 }
 // Enamel kitchen, stove, compact fridge and breakfast nook.
 box(-6.27,.44,-8.96,5.08,.88,.74,teal,true)
 box(-6.27,.92,-8.96,5.17,.08,.82,cream)
 for(let i=0;i<8;i++){
  const x=-8.47+i*.63
  for(const y of [.47,1.97]){
   box(x,y,-8.89,.608,.779,y>1?.83:.68,y>1?cream:0x769c8a,false,1)
   box(x,y+.242,y>1?-8.45:-8.524,.182,.039,.043,dark)
  }
 }
 const backsplash=texture(c=>{
  c.fillStyle='#9f9784';c.fillRect(0,0,512,512)
  for(let i=0;i<16;i++)for(let j=0;j<2;j++){
   const x=i*32,y=j*256
   c.fillStyle=(i+j)%7===0?'#adc2b1':'#e9dfc3';c.fillRect(x+1,y+5,31,248)
   c.fillStyle='#fff9';c.fillRect(x+2,y+7,29,6)
   c.fillStyle='#58432a33';c.fillRect(x+2,y+244,29,7)
  }
 })
 panel(-6.3,1.27,-9.36,5.22,.63,backsplash)
 for(const x of [-7.96,-7.58])for(const z of [-8.75,-9.12])box(x,.975,z,.317,.045,.317,black,false,2)
 box(-5,.972,-8.97,.94,.045,.526,0x6a766d)
 box(-5,1.142,-9.215,.034,.315,.034,cream)
 box(-5,1.3,-9.105,.035,.036,.23,cream)
 box(-4.14,.91,-7.22,.94,1.81,1.084,cream,true)
 box(-4.65,1.16,-7.22,.073,.047,.237,black)
 box(-4.63,1.42,-7.22,.049,.015,1.08,dark)
 box(-7.63,.756,-5.86,1.54,.09,1.04,0xc4523c,true)
 for(const x of [-8.26,-7])for(const z of [-6.25,-5.47])box(x,.36,z,.067,.72,.067,cream)
 for(const z of [-4.98,-6.76]){
  box(-7.63,.237,z,.5,.474,.49,oak,true)
  box(-7.63,.73,z+Math.sign(z+5.86)*.22,.49,.53,.051,walnut)
 }
 for(const [x,z] of [[-12.77,-5.82],[-6.3,-6.54],[-6.57,-1.86]]){
  box(x,2.48,z,.022,.34,.022,dark)
  box(x,2.286,z,.52,.19,.52,0xffdb9c,false,2)
  box(x,2.176,z,.473,.076,.473,0xffedb5,false,4)
 }
 // Framed lake landscape on the west wall.
 const lake=texture(c=>{
  const sky=c.createLinearGradient(0,0,0,512)
  for(const [i,col] of ['#637e93','#dfac70','#546e77','#263e39'].entries())sky.addColorStop(i/3,col)
  c.fillStyle=sky;c.fillRect(0,0,512,512)
  c.fillStyle='#ffdb89';c.beginPath();c.arc(327,141,48,0,Math.PI*2);c.fill()
  for(let i=0;i<512;i++){
   const h=65+Math.cos(i*.018)*31+Math.sin(i*.045)*9+rand()*18
   c.fillStyle='#374938';c.fillRect(i,242-h,1,h)
   c.fillStyle='#24342f55';c.fillRect(i,242,1,h*.7)
   c.fillStyle='#ffdf9855';c.fillRect(275+rand()*96,242+rand()*230,rand()*34,2)
  }
  for(const x of [30,74,128,467,505]){
   c.fillStyle='#142a24'
   const top=25+rand()*135
   for(let i=0;i<190;i++)c.fillRect(x-i*.22*rand(),top+i,4+i*.35,4)
   c.fillRect(x,top,7,355)
  }
  for(let i=0;i<9000;i++){c.fillStyle=rand()<.5?'#ffde9e15':'#30190018';c.fillRect(rand()*512,rand()*512,rand()*8,3)}
 })
 box(-15.53,1.58,-5.61,.086,1.07,1.85,dark)
 box(-15.48,1.58,-5.61,.028,.97,1.75,gold)
 panel(-15.46,1.58,-5.61,1.67,.9,lake,Math.PI/2)
 const shade=texture(c=>{
  const fade=c.createRadialGradient(256,256,0,256,256,255)
  fade.addColorStop(0,'#1c1006a0');fade.addColorStop(1,'#1c100600')
  c.fillStyle=fade;c.fillRect(0,0,512,512)
 })
 for(const [x,z,w,d] of [[-12.8,-5.7,2.77,1.55],[-13,-3.65,4.7,1.77],[-15,-7.45,.95,.89],[-12.4,-8.8,8,2],[-7.6,-5.86,2.8,3.8]]){
  const mat=panel(x,.022,z,w,d,shade,0,true).material
  mat.transparent=true;mat.depthWrite=false
 }
 for(const [i,items] of batches.entries()){
  const mat=i===4?new T.MeshBasicMaterial():new T.MeshStandardMaterial({map:i===1?grain:null,roughness:.72,emissive:0x201a14})
  const mesh=new T.InstancedMesh(shapes[i],mat,items.length)
  items.forEach(({matrix,tint},n)=>{mesh.setMatrixAt(n,matrix);mesh.setColorAt(n,tint)})
  home.add(mesh)
 }
 const light=new T.PointLight(0xffdbab,22,10)
 light.position.set(-12.2,2.08,-5.7);home.add(light)
 return (feet:T.Vector3,tuned:boolean,time:number)=>{
  home.visible=feet.y>base-.5&&feet.y<base+2.7&&feet.x< -3.4&&feet.x> -15.8&&feet.z> -9.6&&feet.z<0
  if(!home.visible)return
  if(tuned&&screen.visible&&Math.floor(time*8)!==lastFrame){
   lastFrame=Math.floor(time*8)
   broadcast(testCard.image.getContext('2d')!,time)
   testCard.needsUpdate=true
  }
  const east=T.MathUtils.smoothstep(feet.x,-10.65,-7.59)
  const hall=T.MathUtils.smoothstep(feet.z,-4.55,-1.85)
  light.position.x=T.MathUtils.lerp(-12.24,-6.34,east)
  light.position.z=T.MathUtils.lerp(-5.76,T.MathUtils.lerp(-6.5,-1.9,hall),east)
  light.intensity=T.MathUtils.lerp(24,13,east)
 }
}
