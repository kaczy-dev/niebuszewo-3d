import * as T from 'three'

// One atlas and a single indexed mesh for the cast-iron covers and curb inlets.
export function streetIronwork(scene:T.Scene,roads:number[][]){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=256
 const c=canvas.getContext('2d')!
 c.translate(128,128)
 for(const [r,tone] of [[121,'#302d29'],[115,'#836c53'],[111,'#231f1c'],[103,'#565451'],[98,'#353432']] as const){
  c.fillStyle=tone;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()
 }
 c.save();c.rotate(Math.PI/4)
 for(let x=-90;x<=90;x+=15)for(let y=-90;y<=90;y+=15){
  if(x*x+y*y>87*87)continue
  c.fillStyle='#22201d';c.fillRect(x-4,y-3,10,10)
  c.fillStyle='#736e64';c.fillRect(x-5,y-5,10,9)
 }
 c.restore()
 for(const x of [-77,77]){
  c.fillStyle='#191715';c.fillRect(x-7,-11,14,22)
 }
 c.translate(256,0)
 c.fillStyle='#272422';c.fillRect(-122,-122,244,244)
 c.fillStyle='#695b49';c.fillRect(-116,-116,232,232)
 c.fillStyle='#1c1c19';c.fillRect(-104,-104,208,208)
 for(let i=-96;i<=96;i+=24){
  c.fillStyle='#514d44';c.fillRect(i-6,-105,13,210)
  c.fillStyle='#918573';c.fillRect(i-6,-105,3,210)
 }
 c.fillStyle='#60594f';c.fillRect(-106,-6,212,12)
 const pixels=c.getImageData(0,0,512,256)
 let seed=421
 for(let i=0;i<pixels.data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const grain=(seed/4294967296-.5)*36
  for(let j=0;j<3;j++)pixels.data[i+j]+=grain
 }
 c.putImageData(pixels,0,0)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const positions:number[]=[],uv:number[]=[],indices:number[]=[]
 function strip(x:number,z:number,u:number,v:number,y:number){
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  function cover(t:number,side:number){
   const start=positions.length/3,half=side?.29:.405
   for(const a of [-1,1])for(const b of [-1,1]){
    const across=side*3.12+b*half,along=t+a*half
    positions.push(x+dx*along+dz*across,y+.004,z+dz*along-dx*across)
    uv.push((side?.75:.25)+b*.247,.5+a*.494)
   }
   indices.push(start,start+2,start+1,start+1,start+2,start+3)
  }
  for(let t=9;t<length-4;t+=23){
   cover(t,0)
   cover(t+2,1);cover(t-3,-1)
  }
 }
 for(const x of [-42,42,119])strip(x,-148,x,148,.008)
 roads.forEach(([x,z,u,v],i)=>strip(x,z,u,v,.016+i*.0008))
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,alphaTest:.42,roughness:.71,metalness:.18,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 mesh.receiveShadow=true
 scene.add(mesh)
}
