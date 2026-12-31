type Pen=CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D
export type YardSize=256|512
// Advance past the brush strokes and two noise samples per pixel without
// blocking layout on the worker. Composition of affine LCG steps modulo 2^32.
export function afterPaint(seed:number,size:YardSize){
  let n=3500*4+(size===512?600*4:800*5)+size*size*2
  let a=1664525,b=1013904223
  for(;n;n>>>=1){
    if(n&1)seed=(Math.imul(seed,a)+b)>>>0
    b=(Math.imul(a,b)+b)>>>0
    a=Math.imul(a,a)
  }
  return seed
}
export function addGrain(c:Pen,s:number,amount:number,seed:number){
  const img=c.getImageData(0,0,s,s),data=img.data
  // Keep the generator local for the full scan. Advance twice even on
  // cutout pixels so subsequent trees retain their original coordinates.
  let state=seed
  const scale=amount/4294967296
  for(let i=0;i<data.length;i+=4){
    const a=(Math.imul(state,1664525)+1013904223)>>>0
    state=(Math.imul(a,1664525)+1013904223)>>>0
    if(!data[i+3])continue
    const f=(a+state-4294967296)*scale
    data[i]+=f;data[i+1]+=f;data[i+2]+=f
  }
  c.putImageData(img,0,0)
  return state
}

export function paintYard(c:Pen,s:YardSize,seed:number){
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pick=(a:string[])=>a[Math.floor(rand()*a.length)]
  function mottled(c:Pen,s:number,color:string){
    c.fillStyle=color;c.fillRect(0,0,s,s)
    for(let i=0;i<3500;i++){
      const r=rand()**3*60+2
      const x=rand()*s,y=rand()*s
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,rand()<.52?'#35271216':'#ffffef17');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
    }
  }
  if(s===512){
    mottled(c,s,'#ede7da')
    for(let i=0;i<600;i++){
      c.fillStyle='#44331d0d';c.fillRect(rand()*s,rand()*s,rand()*11,rand()*180)
    }
    seed=addGrain(c,s,34,seed)
  }else{
      mottled(c,s,'#d7b677')
      for(let i=0;i<800;i++){
        c.fillStyle=pick(['#60381c68','#80573661','#fff5c3a9'])
        c.fillRect(rand()*s,rand()*s,rand()*3,rand()*2)
      }
      seed=addGrain(c,s,43,seed)
  }
  return seed
}
