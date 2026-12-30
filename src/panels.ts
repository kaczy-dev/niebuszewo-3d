import * as T from 'three'

// One mesh per elevation. Assign a tile per concrete panel so the curtains,
// lit windows and stained surfaces stay aligned without a four-storey repeat.
export function elevation(x:number,z:number,sign:number,floors:number){
 const pos:number[]=[],uv:number[]=[],colors:number[]=[],index:number[]=[]
 let seed=(x*5689+z*104729+sign*3391)>>>0
 const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const coating=new T.Color([0xe5e5dd,0xe8e3d7,0xf2e5d7,0xdbe0de][Math.abs(x*3+z)%4])
 const strip=new T.Color([0xb6b8ad,0xb7bfb4,0xcbb7a6][Math.abs(x-z)%3])
 for(let row=0;row<floors;row++)for(let col=0;col<20;col++){
  const n=pos.length/3,cell=Math.floor(random()*16)
  const concrete=col%5===2?strip:coating
  const shade=.91+random()*.12
  for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
   const y=(row+v)*2.85
   pos.push((col+u-10)*3.2,y-floors*2.85/2,0)
   uv.push((cell%4+u)*.25,(Math.floor(cell/4)+v)*.25)
   // Recessed balcony bays sit on the back elevation, centred at
   // ±8 and ±24 metres. Darken the sheltered side of each panel joint.
   const horizontal=(col+u-10)*3.2
   const bay=sign<0&&Math.abs(Math.abs(horizontal%16)-8)<2
   const sheltered=bay?(v===1?.63:.79):1
   const splash=y===0?.37:row===0?.83:1
   const light=shade*sheltered*splash*(row+v===floors?.8:1)
   colors.push(concrete.r*light,concrete.g*light,concrete.b*light)
  }
  index.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(index);geometry.computeVertexNormals()
 return geometry
}
