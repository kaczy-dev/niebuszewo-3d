function smoothstep(v:number,a:number,b:number){
 const t=Math.max(0,Math.min(1,(v-a)/(b-a)))
 return t*t*(3-2*t)
}
export function pitchPaint(ctx:CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D,lawn:boolean){
 const canvas=ctx.canvas
  let seed = 134
  const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296
  const density=canvas.width/24
  ctx.scale(density,density)
  ctx.translate(12,18)
  ctx.fillStyle = '#948851'
  ctx.fillRect(-12,-18,24,36)
  for (let i=0;i<5800;i++) {
    const x = random()*24-12, z = random()*36-18
    const wear = Math.abs(x) + Math.sin(z*1.8)*0.45
    const grass = wear > 8+random()*3 || (wear > 4+random()*6 && Math.abs(z)>12)
    ctx.fillStyle = grass ? (random()<.5?'#78803e55':'#8c904955') :
      (random()<.6?'#ccaa7744':'#ad865d44')
    ctx.beginPath()
    ctx.ellipse(x,z,.15+random()*1.25,.25+random()*1.6,random(),0,Math.PI*2)
    ctx.fill()
  }
  // Bare goal mouths and boot scuffs under the chalk. Independent seed so
  // the grit and the frayed pitch boundary do not change between versions.
  for(const z of [-16,0,16]){
    ctx.save()
    ctx.translate(0,z);ctx.scale(z?4:3,z?2.4:3)
    const worn=ctx.createRadialGradient(0,0,.03,0,0,1)
    worn.addColorStop(0,'#a97b4ab3');worn.addColorStop(1,'#c3966500')
    ctx.fillStyle=worn;ctx.fillRect(-1,-1,2,2)
    ctx.restore()
    for(let i=0;i<175;i++){
      const a=i*2.39996+z,r=Math.sqrt(i/175)
      const x=Math.cos(a)*r*3.1,y=z+Math.sin(a)*r*1.94
      ctx.fillStyle=i%3?'#6946234a':'#ead3a638'
      ctx.beginPath();ctx.ellipse(x,y,.035,.126,a*.17,0,Math.PI*2);ctx.fill()
    }
  }
  // Surviving tufts along the flanks, away from the packed running lanes.
  // Bake these into the same map, including the fallback canvas on mobile.
  for(const side of [-1,1]){
    const edge=ctx.createLinearGradient(6*side,0,12*side,0)
    edge.addColorStop(0,'#52652600')
    edge.addColorStop(.75,'#65722a4d')
    edge.addColorStop(1,'#47602670')
    ctx.fillStyle=edge
    ctx.fillRect(side*6,-18,side*6,36)
  }
  ctx.strokeStyle = '#fff7deee'
  ctx.lineWidth = .115
  ctx.strokeRect(-11,-17,22,34)
  const circle = (x:number,z:number,r:number,spot=false) => {
    ctx.beginPath()
    ctx.arc(x,z,r,0,Math.PI*2)
    if(spot)ctx.fill()
    else ctx.stroke()
  }
  ctx.fillStyle = '#fff7deee'
  ctx.fillRect(-11,-.0575,22,.115)
  circle(0,0,3.2)
  circle(0,0,.155,true)
  ctx.save()
  ctx.beginPath()
  ctx.rect(-11,-17,22,34)
  ctx.clip()
  for(const x of [-11,11])for(const z of [-17,17])circle(x,z,.68)
  ctx.restore()
  for (const side of [-1,1]) {
    ctx.strokeRect(-6,side*17,12,-side*5.5)
    ctx.strokeRect(-3.7,side*17,7.4,-side*2)
    circle(0,side*12.6,.135,true)
    ctx.save()
    ctx.beginPath()
    ctx.rect(-11,-11.5,22,23)
    ctx.clip()
    circle(0,side*12.6,2.4)
    ctx.restore()
    // Contact darkening under the uprights and the low side stays.
    for(const x of [-2.5,2.5]){
      const shade=ctx.createRadialGradient(x,side*17,.045,x,side*17,.32)
      shade.addColorStop(0,'#361e13ae')
      shade.addColorStop(1,'#45241400')
      ctx.fillStyle=shade
      ctx.fillRect(x-.33,side*17-.33,.66,.66)
      const rail=ctx.createLinearGradient(x-.13,0,x+.13,0)
      rail.addColorStop(0,'#3a271400')
      rail.addColorStop(.5,'#3a271484')
      rail.addColorStop(1,'#3a271400')
      ctx.fillStyle=rail
      ctx.fillRect(x-.13,side*17,.26,side)
    }
    ctx.fillStyle='#fff7deee'
  }
  const flecks=Math.round(110000*(density/48)**2)
  for (let i=0;i<flecks;i++) {
    ctx.fillStyle = random()<.5?'#62483040':'#f9d89545'
    ctx.fillRect(random()*24-12,random()*36-18,(.02+random()*.07)*48/density,.04*48/density)
  }
  const {width,height}=canvas
  const pixels=ctx.getImageData(0,0,width,height)
  const data=pixels.data
  for(let i=0;i<data.length;i+=4) {
    const grain = (random()-.5)*36
    data[i]! += grain
    data[i+1]! += grain
    data[i+2]! += grain
  }
  if(lawn){
    // Store coverage in the existing map. The outside metre is unmarked.
    // Keep a full-strength strip around all white lines.
    const band=Math.ceil(45*density/48)
    for(let y=0;y<height;y++){
      const vertical=Math.min(y,height-1-y)
      for(let x=0;x<width;x++){
        // Skip the opaque centre without changing the order of seeded samples.
        if(vertical>=band && x===band && width>2*band)x=width-band
        const edge=Math.min(x,vertical,width-1-x)*48/density
        const rough=5*Math.sin(.073*(x+y))+4*Math.sin(.17*(x-y))+14*(random()-.5)
        data[(y*width+x)*4+3]=255*smoothstep(edge+rough,3,33)
      }
    }
  }
  return pixels
}
