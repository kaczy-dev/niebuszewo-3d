import * as T from 'three'
import type {Solid} from './places'

export type Goal=[string,number,number]
export function street(scene:T.Scene,solid:Solid){
 const cube=new T.BoxGeometry()
 const groups=new Map<number,T.Matrix4[]>()
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,stop=false){
  if(!groups.has(color))groups.set(color,[])
  groups.get(color)!.push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  if(stop)solid(x,y,z,w,h,d)
 }
 function sign(text:string,x:number,y:number,z:number,w:number,h:number,a=0){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192
  const p=canvas.getContext('2d')!
  p.fillStyle='#153857';p.fillRect(0,0,512,192);p.strokeStyle=p.fillStyle='#fff4d7';p.lineWidth=7;p.strokeRect(9,9,494,174)
  p.font='bold 114px Arial';p.textAlign='center';p.fillText(text,256,134,454)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  m.position.set(x,y,z);m.rotation.y=a;scene.add(m)
  return {canvas,map,p}
 }
 const doors:Goal[]=[]
 function entrance(name:string,x:number,z:number,side=false){
  doors.push([name,x+(side?1.5:0),z+(side?0:1.5)])
  const put=(u:number,y:number,v:number,w:number,h:number,d:number,c:number)=>box(x+(side?v:u),y,z+(side?-u:v),side?d:w,h,side?w:d,c)
  put(0,1.15,0,2.1,2.3,.16,0x29433e)
  put(0,2.47,.56,3.3,.18,1.8,0xafa694)
  for(const s of [-1,1]){
   put(s*.48,1.42,.09,.83,1.42,.04,0x52646b)
   put(s*.48,1.04,.12,.87,.07,.045,0xe3daca)
  }
  put(.13,1.08,.16,.05,.41,.06,0xffbc5b)
  sign(name,x+(side?.19:0),2.13,z+(side?0:.19),1.52,.34,side?Math.PI/2:0)
 }
 for(const [i,x] of [-25.6,-12.8,12.8].entries())entrance('Łucznicza '+(37+2*i),x,.29)
 let n=13
 for(const x of [-82,0,82])for(const u of [-24,-8,8,24]){entrance('Łucznicza '+n,x+u,-36.32);n+=2}
 let id=1
 for(const x of [-82,0,82])for(const z of [-93,84,115]){
  if(x===82&&z===84)continue
  for(const u of [-24,-8,8,24])entrance('Osiedle '+id++,(z===115?Math.sign(x)*85:x)+u,z+6.68)
 }
 for(const x of [-135,-80,80,135])for(const u of [-24,-8,8,24])entrance('Osiedle '+id++,x+6.68,21-u,true)
 // Corner shop with a recessed open doorway and a counter.
 const cream=0xf0dbaf,red=0x962c27
 box(27,1.7,50,10,3.4,.22,cream,true)
 box(27,3.45,46,10.6,.25,8.7,red,true)
 box(27,.024,46,10,.05,8,0xa08c75)
 for(const s of [-1,1]){
  box(27+s*5,1.7,46,.2,3.4,8,cream,true)
  box(27+s*3,1.7,42,4,3.4,.21,cream,true)
  box(27+s*3,1.65,41.86,3.55,1.84,.12,0x445861)
  for(let i=0;i<5;i++){
   box(27+s*4.43,.44+i*.43,46,.85,.065,6,0x855536)
   for(let j=0;j<20;j++)box(27+s*4.36,.63+i*.43,43.2+.29*j,.26,.29,.2,[red,0x478056,0xe49e42,0x4277ae][(j+i)%4]!)
  }
 }
 box(27,.51,47,5,1,.65,0x4e8884,true)
 box(27,1.05,47,5.2,.09,.8,cream)
 box(28.6,1.27,47,.57,.37,.45,0x353639)
 sign('SPOŻYWCZY',27,3.06,41.68,5.8,.85,Math.PI)
 sign('6 – 22',25.7,1.65,41.72,.54,.33,Math.PI)
 const mural=sign('MIEJSCE NA GRAFFITI',-9,1.47,.38,4,1.5)
 try{
  const data=localStorage.getItem('mural96')
  if(data){const img=new Image();img.onload=()=>{mural.p.drawImage(img,0,0);mural.map.needsUpdate=true};img.src=data}
 }catch{}
 for(const [color,arr] of groups){
  const m=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color}),arr.length)
  arr.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=true;scene.add(m)
 }
 return {doors,mural}
}
