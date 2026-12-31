type Pen=CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D
export type YardJob=256|512|'leaves'|'crown'
// Advance past the brush strokes and two noise samples per pixel without
// blocking layout on the worker. Composition of affine LCG steps modulo 2^32.
export function afterPaint(seed:number,size:YardJob){
  // Three draws per branchlet, seven per leaf (50 painted and 125
  // skipped), followed by two noise samples per pixel.
  let n:number
  if(size==='leaves')n=145*(3+175*7)+512*512*2
  else if(size==='crown')n=(2400+5000)*6+256*256*2
  else n=3500*4+(size===512?600*4:800*5)+size*size*2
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

function paintCrown(c:Pen,seed:number){
    const tau=Math.PI*2,s=256
    const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
    c.fillStyle='#43572f';c.fillRect(0,0,s,s)
    // Group the interior into shaded boughs and warm shoots. Broader
    // underpainting replaces the first 2400 overdrawn leaves. Advance the
    // same six samples per skipped leaf to keep the layout reproducible.
    for(let i=0;i<2400*6;i++)seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const shade=['#617943b6','#526f42ad','#273f32b6','#40583cac','#879858b1']
    const sun=['#9fac60ae','#80954eab','#395230be','#546a39b4','#b1bc6fa4']
    for(let i=0;i<5000;i++){
      const tone=Math.floor(rand()*5),x=rand()*s,y=rand()*s
      const phase=tau*(x*3+y*2)/s
      const exposed=Math.sin(phase)+.63*Math.cos(tau*(y*5-x)/s)>-.35
      c.fillStyle=(exposed?sun:shade)[tone]
      const scale=i<2300?1.44:1
      c.beginPath()
      c.ellipse(x,y,(rand()*5+2)*scale,(rand()*3+1)*scale,rand()*tau,0,tau)
      c.fill()
    }
    seed=addGrain(c,s,26,seed)
    // Break the solid silhouette into groups of leaves without extra triangles.
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<420;i++){
      const x=(i*67.32)%256,y=(i*119.75)%256
      c.beginPath();c.ellipse(x,y,3+i%8,2+i%4,i*2.39,0,tau);c.fill()
    }
    c.globalCompositeOperation='source-over'
    return seed
}

function paintLeaves(c:Pen,seed:number){
    const tau=Math.PI*2
    const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
    // Branchlets diverge from five curved leaders. Keep the original three
    // samples per cluster and seven per leaf to preserve the estate seed.
    const clusters=Array.from({length:145},(_,i)=>{
      const axis=(i%5)*tau/5-.94
      const t=rand(),side=(rand()-.5)*(1.36-.61*t),depth=rand()
      const arc=axis+.19*Math.sin(4*t+axis)
      // Leave space for the outer leaves and their mip levels at the edges.
      const r=38+149*t
      return {x:256+r*Math.cos(arc+side),y:256+r*Math.sin(arc+side),
        u:256+r*.63*Math.cos(arc),v:256+r*.63*Math.sin(arc),depth,arc,side,i,rim:t*t}
    }).sort((a,b)=>a.depth-b.depth)
    for(let i=0;i<5;i++){
      const a=i*tau/5-.94
      c.beginPath();c.moveTo(256,273)
      c.quadraticCurveTo(256+60*Math.cos(a+.3),256+60*Math.sin(a+.3),256+136*Math.cos(a),256+136*Math.sin(a))
      c.strokeStyle='#55442d';c.lineWidth=4;c.stroke()
    }
    // Compose the LCG once for skipped leaves. Keep the same seed for later
    // trees, shrubs and parked vehicles without 126875 discarded samples.
    let jumpA=1,jumpB=0
    for(let i=0;i<125*7;i++){
      jumpA=Math.imul(jumpA,1664525)
      jumpB=Math.imul(jumpB,1664525)+1013904223
    }
    // Quantise only the paint lookup. Reserve lighter, warmer tones for
    // exposed upper shoots and cooler, denser greens for lower clusters.
    const leafPaint:string[]=[]
    for(const {x,y,u,v,depth,arc,side,i,rim} of clusters){
      c.strokeStyle='#54472c';c.lineWidth=1.6;c.beginPath();c.moveTo(u,v)
      c.quadraticCurveTo((u+x)/2,(y+v)/2+7,x,y);c.stroke()
      const clusterRadius=24+10*Math.sin(i*17)
      for(let j=0;j<50;j++){
        const a=rand()*tau,r=rand()**.55*clusterRadius
        const sinA=Math.sin(a)
        const l=19+depth*16+rim*8+(256-y)*.036-10*sinA*r/36+rand()*14
        // Cooler leaves near the shaded stem, yellow-green at shoot tips.
        const hue=90+rand()*19-l*.3-9*rim+5*(.5-depth),length=rand()*5+5,width=rand()*2.2+2,tilt=rand()-.5
        const px=x+r*Math.cos(a),py=y+r*sinA,angle=arc+side+tilt*1.6+.47*sinA
        const ca=Math.cos(angle),sa=Math.sin(angle)
        const dx=length*ca,dy=length*sa,wx=2*width*sa,wy=2*width*ca
        const h=Math.round(hue/2)*2,light=Math.round(l/2)*2
        const key=h*64+(light>>1)
        c.fillStyle=leafPaint[key]??=('hsl('+h+','+(light>46?38:light<26?28:32)+'%,'+light+'%)')
        c.beginPath();c.moveTo(px-dx,py-dy)
        c.quadraticCurveTo(px-wx,py+wy,px+dx,py+dy)
        c.quadraticCurveTo(px+wx,py-wy,px-dx,py-dy);c.fill()
        // A folded blade catches light on its upper half. Keep the centre
        // crease aligned with the stem without touching the cutout boundary.
        if(length>7.5&&light>=32){
          const side=ca<0?1:-1
          c.fillStyle='#ffed9f32'
          c.beginPath();c.moveTo(px-.93*dx,py-.93*dy)
          c.quadraticCurveTo(px-side*wx*.9,py+side*wy*.9,px+.93*dx,py+.93*dy)
          c.fill()
        }
      }
      seed=(Math.imul(seed,jumpA)+jumpB)>>>0
    }
    return addGrain(c,512,19,seed)
}

export function paintYard(c:Pen,s:YardJob,seed:number){
  if(s==='leaves')return paintLeaves(c,seed)
  if(s==='crown')return paintCrown(c,seed)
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
