import * as T from 'three'

// Cross sections from waistband to neck. UV seam runs down the back.
const sections=[
 [-.035,.188,.132],[-.008,.193,.137],[.012,.192,.137],[.027,.201,.147],
 [.056,.198,.145],[.095,.191,.14],[.122,.194,.143],[.15,.187,.134],
 [.194,.19,.136],[.24,.202,.143],[.29,.214,.15],[.34,.227,.157],
 [.38,.243,.152],[.405,.246,.143],[.424,.22,.129],[.449,.15,.105],[.464,.093,.083]
]
export function jacketMesh(){
 const shape=new T.LatheGeometry(sections.map(([y,w])=>new T.Vector2(w,y)),36,Math.PI)
 const pos=shape.getAttribute('position'),uv=shape.getAttribute('uv')
 for(let i=0;i<pos.count;i++){
  const [y,w,d]=sections[i%sections.length]
  const angle=(uv.getX(i)-.5)*Math.PI*2
  const fold=.004*Math.sin(13*angle+12*y)*Math.sin(7*y)
  const ripples=.004*Math.cos(4*angle+35*y)*Math.max(0,1-y*5)
  pos.setXYZ(i,pos.getX(i),y+ripples,pos.getZ(i)*(d+fold)/w)
  uv.setY(i,(y+.035)/.499)
 }
 shape.computeVertexNormals()
 return shape
}

const fabrics=new Map<string,T.MeshStandardMaterial>()
// Every colour shares the same weave. Compute its folds once per page.
let weave:Float32Array|undefined
function clothGrain(){
 if(weave)return weave
 weave=new Float32Array(512*256)
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){
  const seam=Math.sin(x*Math.PI/128)
  const fold=seam*seam*(.5+.5*Math.cos(y*.028))*
    (10*Math.sin(x*.17+y*.041)+6*Math.sin(x*.31-y*.095))
  weave[y*512+x]=5*Math.sin(x*5.13+y*4.28)+fold
 }
 return weave
}

export function fabric(color:number,style:string){
 const key=style+color
 const cached=fabrics.get(key)
 if(cached)return cached
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=256
 const c=canvas.getContext('2d',{willReadFrequently:true})!
 const hex=(value:number)=>'#'+value.toString(16).padStart(6,'0')
 c.fillStyle=hex(color);c.fillRect(0,0,512,256)
 const line=(points:number[][],color:string,width:number,dash=false)=>{
  c.beginPath()
  points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash?[2,2]:[]);c.stroke()
 }
 const denim=style==='denim',track=style==='track'
 const stitching=denim?'#edc789':'#ffffff77'
 if(style==='plaid'){
  for(let n=0;n<512;n+=32){
   c.fillStyle='#18202a77';c.fillRect(n,0,10,256);c.fillRect(0,n,512,10)
   c.fillStyle='#f0d7b079';c.fillRect(n+15,0,2,256);c.fillRect(0,n+15,512,2)
  }
 }else if(style==='knit'){
  for(let n=0;n<512;n+=12){
   const y=86+n%24*.32
   line([[n-6,y-5],[n,y],[n+6,y-5]],'#fbe5c1',4)
  }
  for(const y of [62,70,102,110])line([[0,y],[512,y]],'#eed7aa',3)
 }
 if(style==='sailor'){
  c.fillStyle='#efe8d6'
  for(let y=42;y<224;y+=24)c.fillRect(0,y,512,10)
 }
 if(track||denim){
  for(const x of [0,256,512]){
   const chevron=[[x-88,40],[x,86],[x+88,40]]
   line(chevron,'#101d2a88',26)
   line(chevron,track?'#edab44':'#718da6',20)
   line(chevron,stitching,1.8,true)
  }
 }
 for(const s of [-1,1]){
  const x=256+s*45
  if(denim){
   const outline=[[x-22,97],[x+22,97],[x+21,134],[x,142],[x-21,134],[x-22,97]]
   c.fillStyle='#34516d'
   line(outline,'#213d55',4);c.fill()
   line(outline,stitching,1,true)
   line([[x-22,105],[x,112],[x+22,105]],'#988671',2)
   c.fillStyle='#dec698';c.beginPath();c.arc(x,106,3,0,7);c.fill()
  }
  const pocket=[[x+s*18,164],[x-s*12,217]]
  line(pocket,'#14212c',8);line(pocket,stitching,1,true)
  line([[256+s*119,52],[256+s*128,234]],'#12131a66',4)
  line([[256+s*116,52],[256+s*125,234]],stitching,1,true)
 }
 c.fillStyle='#111b2cbb';c.fillRect(0,232,512,24)
 for(let x=0;x<512;x+=3){c.fillStyle='#ffffff24';c.fillRect(x,233,1,23)}
 line([[256,0],[256,256]],'#17212b',8)
 line([[256,0],[256,256]],'#c5bdb1',2,true)
 const shade=c.createLinearGradient(0,0,0,256)
 shade.addColorStop(0,'#0006');shade.addColorStop(.21,'#ffffff08')
 shade.addColorStop(.66,'#0002');shade.addColorStop(1,'#0004')
 c.fillStyle=shade;c.fillRect(0,0,512,256)
 const grainMap=clothGrain()
 const image=c.getImageData(0,0,512,256)
 for(let i=0;i<image.data.length;i+=4){
  const x=(i/4)%512,y=Math.floor(i/2048)
  const thread=denim?(x+y*2)%5===0:((x^y)&1)===1
  const grain=(thread?8:-4)+grainMap[i/4]
  for(let j=0;j<3;j++)image.data[i+j]+=grain
 }
 c.putImageData(image,0,0)
 // White texel for unpatterned trim in the same mesh.
 c.fillStyle='#fff';c.fillRect(0,0,16,16)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:track?.49:denim?.92:.78,vertexColors:true})
 fabrics.set(key,mat)
 return mat
}
