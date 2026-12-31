import * as T from 'three'

// Clipped privet borders. Leave the cross path, access to the door and
// the two planted tyres clear. Coordinates are in the estate frame.
export const borders=[
 [-1.76,4.95,-1.76,9.52],[1.76,4.95,1.76,9.52],
 [-1.76,9.52,-14.9,9.52],[1.76,9.52,8.35,9.52],
 [-1.76,4.95,-14.9,4.95],[1.76,4.95,8.35,4.95],
 [-14.9,4.95,-14.9,9.52],[8.35,4.95,8.35,9.52],
 [-7.8,5,-7.8,9.48]
] as const

export function privet(){
 let seed=43
 const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d')!
 c.fillStyle='#283c2b';c.fillRect(0,0,256,256)
 const palette=['#425440','#536853','#364b39','#75866a','#68795a','#84916a','#304e3e']
 for(let i=0;i<5300;i++){
  const x=random()*256,y=random()*256,a=random()*Math.PI
  c.fillStyle=palette[Math.floor(random()*palette.length)]!
  c.beginPath();c.ellipse(x,y,2+random()*4,1.7,a,0,Math.PI*2);c.fill()
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 const points:number[]=[],colors:number[]=[],uv:number[]=[],index:number[]=[]
 const profile=[[-.17,.01,.28],[-.256,.19,.68],[-.24,.39,.86],[-.16,.485,1],[0,.51,1.06],[.16,.485,1],[.24,.39,.86],[.256,.19,.68],[.17,.01,.28]] as const
 const size=profile.length
 for(const [x,z,bx,bz] of borders){
  const length=Math.hypot(bx-x,bz-z),dx=(bx-x)/length,dz=(bz-z)/length
  const n=Math.ceil(length/.156)
  for(let i=0;i<=n;i++){
   const u=length*i/n,bend=.024*Math.sin(2*u+x),growth=.95+.045*Math.sin(u*3+z)+random()*.06
   for(let j=0;j<size;j++){
    const [offset,height,light]=profile[j]!
    const d=offset+bend+.066*(random()-.5),f=light*(.8+random()*.26)
    const k=points.length/3
    points.push(x+dx*u-dz*d,height*growth+random()*.041,z+dz*u+dx*d)
    colors.push(f,f,f);uv.push(u*.78,j*.125)
    if(i&&j)index.push(k-size-1,k-size,k,k-size-1,k,k-1)
   }
  }
  for(const end of [0,n]){
   const k=points.length/3-(n-end+1)*size
   for(let j=1;j<size-1;j++)index.push(k,k+j,k+j+1)
  }
 }
 // Small shoots interrupt the clipped outline, sharing the hedge material.
 for(const [x,z,bx,bz] of borders){
  const n=Math.ceil(Math.hypot(bx-x,bz-z)*9)
  for(let i=0;i<n;i++){
   const k=points.length/3,t=random(),a=random()*Math.PI
   const u=x+(bx-x)*t+(random()-.5)*.37,v=z+(bz-z)*t+(random()-.5)*.37
   const dx=Math.cos(a)*.045,dz=Math.sin(a)*.045,h=.5+random()*.093
   points.push(u-dx,.39,v-dz,u+dx,.39,v+dz,u+dz,h,v-dx)
   colors.push(.5,.55,.49,.5,.55,.49,1,1.18,.92)
   uv.push(t,.4,t+.1,.4,t+.05,.53)
   index.push(k,k+1,k+2)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 const hedge=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.95}))
 hedge.receiveShadow=true
 return hedge
}
