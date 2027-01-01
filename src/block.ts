import {MeshStandardNodeMaterial} from 'three/webgpu'
import {materialColor,mix,positionWorld,reflectVector,texture,uniform,vec2} from 'three/tsl'
import * as THREE from 'three'

type Solid = (x:number,y:number,z:number,w:number,h:number,d:number,tilt?:number)=>void

export function block(scene:THREE.Scene,solid:Solid):{door:THREE.Group,floorHeight:number,upperFloors:THREE.Group,updateFacade:(eye:THREE.Vector3,view?:THREE.Frustum)=>void}{
  const floorHeight=2.88, H=floorHeight*12
  const interiorScale=matchMedia('(pointer:coarse)').matches?.75:1
  let seed=4317
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function canvasMap(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    paint(c.getContext('2d',{willReadFrequently:true})!)
    const tex=new THREE.CanvasTexture(c)
    tex.colorSpace=THREE.SRGBColorSpace
    tex.anisotropy=4
    return tex
  }
  // Aggregate, pinholes and vertical rain trails.
  function finish(type:'stone'|'render'|'paint'){
    const map=canvasMap(512,512,c=>{
      const pixels=c.createImageData(512,512)
      const rgba=pixels.data,contrast=type==='paint'?19:56
      for(let i=0;i<rgba.length;i+=4){
        const noise=rand()
        rgba[i]=rgba[i+1]=rgba[i+2]=255-noise*noise*noise*contrast
        rgba[i+3]=255
      }
      c.putImageData(pixels,0,0)
      for(let i=0;i<(type==='stone'?18000:2300);i++){
        const x=rand()*512,y=rand()*512
        c.fillStyle=rand()<.5?'#231d18':'#685b4b'
        c.globalAlpha=rand()*(type==='stone'?.65:.18)
        c.fillRect(x,y,rand()*3+1,rand()*3+1)
      }
      if(type==='render')for(let i=0;i<130;i++){
        c.globalAlpha=rand()*.07
        const x=rand()*512,y=rand()*512
        for(const offset of [0,-512]){
          const grad=c.createLinearGradient(x,y+offset,x,y+offset+180)
          grad.addColorStop(0,'#49352800');grad.addColorStop(.2,'#493528');grad.addColorStop(1,'#49352800')
          c.fillStyle=grad;c.fillRect(x,y+offset,rand()*9,180)
        }
      }
    })
    map.wrapS=map.wrapT=THREE.RepeatWrapping
    return new THREE.MeshStandardMaterial({map,roughness:type==='paint'?.55:.93})
  }
  const render=finish('render'),stone=finish('stone'),paint=finish('paint')
  // The concrete relief follows the same pores and streaks as its albedo.
  function relief(material:THREE.MeshStandardMaterial,amount:number,folds?:Int16Array){
    const sheet=material.map!.image as HTMLCanvasElement
    const {width:w,height:h}=sheet
    const pixel=sheet.getContext('2d',{willReadFrequently:true})!.getImageData(0,0,w,h).data
    const normals=new Uint8Array(w*h*4)
    // Sample the red channel with wrapping at each edge. Byte deltas
    // never exceed 255, so a plain squared length cannot overflow.
    const stride=w*4
    for(let y=0;y<h;y++){
      const row=y*stride,prev=y?row-stride:normals.length-stride,next=y+1<h?row+stride:0
      for(let x=0;x<stride;x+=4){
        const i=row+x
        const dx=pixel[x?i-4:row+stride-4]-pixel[x+4<stride?i+4:row]+(folds?folds[x>>2]:0)
        // Canvas rows increase downwards, but the tangent-space V axis
        // points up after flipY. A pore must catch light on its lower rim.
        const dy=pixel[next+x]-pixel[prev+x]
        const k=127/Math.sqrt(dx*dx+dy*dy+135*135)
        normals[i]=128+dx*k;normals[i+1]=128+dy*k;normals[i+2]=128+135*k;normals[i+3]=255
      }
    }
    const normal=new THREE.DataTexture(normals,w,h)
    normal.flipY=true;normal.generateMipmaps=true
    normal.minFilter=THREE.LinearMipmapLinearFilter;normal.magFilter=THREE.LinearFilter
    normal.wrapS=normal.wrapT=THREE.RepeatWrapping;normal.needsUpdate=true
    material.normalMap=normal
    material.normalScale.set(amount,amount)
  }
  relief(render,.57)
  relief(stone,.43)
  // Bake contact shading into the surface textures so the WebGL and GPU
  // backends share the same finish without any full-screen post-processing.
  function shaded(base:THREE.MeshStandardMaterial,cols:number,rows:number,strength:number,joints=false){
    const w=cols*256,h=rows*256
    // Keep the grout and edge shadows in design coordinates. A smaller
    // landing tile also reduces the normal map scan on touch devices.
    const map=canvasMap(w*interiorScale,h*interiorScale,c=>{
      c.scale(interiorScale,interiorScale)
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        c.drawImage(base.map!.image as HTMLCanvasElement,i*256,j*256,256,256)
      }
      if(joints){
        c.fillStyle='#594d403c'
        for(let i=1;i<8;i++)c.fillRect(i*w/8,0,1.5,h)
        for(let j=1;j<4;j++)c.fillRect(0,j*h/4,w,1.5)
      }
      for(const [x,y,dx,dy] of [[0,0,52,0],[w,0,-52,0],[0,0,0,45],[0,h,0,-45]]){
        const grad=c.createLinearGradient(x,y,x+dx,y+dy)
        grad.addColorStop(0,'rgba(24,18,14,'+strength+')')
        grad.addColorStop(.28,'rgba(24,18,14,'+strength*.42+')')
        grad.addColorStop(1,'rgba(24,18,14,0)')
        c.fillStyle=grad;c.fillRect(x,y,dx||w,dy||h)
      }
    })
    return new THREE.MeshStandardMaterial({map,roughness:base.roughness})
  }
  const landing=shaded(stone,4,2,.56,true)
  const tread=shaded(stone,2,1,.26)
  const wall=shaded(paint,2,2,.31)
  relief(landing,.38);relief(tread,.36)
  // Texture work uses its own seed: repainting the block must never shuffle balconies.
  let grainSeed=43096
  const grain=()=>((grainSeed=Math.imul(grainSeed,1664525)+1013904223>>>0)/4294967296)
  let ageSeed=8754
  const age=()=>((ageSeed=Math.imul(ageSeed,1664525)+1013904223>>>0)/4294967296)
  // Bake mineral bloom and dirty runoff at different scales. No per-frame
  // noise sampling, extra material layers or geometry on the façade.
  const pits=new Float32Array(2200*2)
  function weathering(c:CanvasRenderingContext2D){
    c.save()
    c.scale(c.canvas.width/512,c.canvas.height/512)
    for(let i=0;i<220;i++){
      const x=age()*512,y=age()*512,r=3+age()**3*77
      const patch=c.createRadialGradient(x,y,0,x,y,r)
      patch.addColorStop(0,i%3?'#3e32251b':'#fff4d531')
      patch.addColorStop(1,'#99836d00')
      c.fillStyle=patch;c.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let i=0;i<44;i++){
      const x=age()*512,length=28+age()**3*290
      const drip=c.createLinearGradient(0,0,0,length)
      drip.addColorStop(0,i%4?'#463a3059':'#7a3a1a55')
      drip.addColorStop(1,'#5d482b00')
      c.fillStyle=drip;c.fillRect(x,0,1+age()*6,length)
    }
    // Two passes keep the light rim below its pit without switching
    // canvas paint for each speck of the aggregate.
    c.fillStyle='#5042304d'
    for(let i=0;i<pits.length;i+=2){
      pits[i]=age()*512;pits[i+1]=age()*512
      c.fillRect(pits[i],pits[i+1],1.35,1.7)
    }
    c.fillStyle='#fff9eb62'
    for(let i=0;i<pits.length;i+=2)c.fillRect(pits[i],pits[i+1]+1.6,1.35,1)
    c.restore()
  }
  // Window reveals, sill runoff and shading under balcony slabs in panel UVs.
  const slabW=3.17,slabH=2.85,windowY=1.61,windowH=1.49
  const cheekCentre=1.515,cheekWidth=.12,cheekInside=cheekCentre-cheekWidth/2
  const openingWidth=(balcony:boolean)=>balcony?2.54:1.88
  const casingW=.22,casingH=.21,sillExtra=.28,sillDrop=.068,sillH=.068
  const panelV=(height:number)=>512*((floorHeight+slabH)/2-height)/slabH
  const panels=[false,true].map(recessed=>{
    const surface=render.clone()
    surface.map=canvasMap(512,512,c=>{
      c.drawImage(render.map!.image as HTMLCanvasElement,0,0)
      weathering(c)
      // A broken seal, then a bevel catching light along each slab edge.
      for(const x of [0,512]){
        const direction=x? -1:1
        const grout=c.createLinearGradient(x,0,x+direction*15,0)
        grout.addColorStop(0,'#1c1813b3');grout.addColorStop(.21,'#40393166')
        grout.addColorStop(.33,'#fff8e83b');grout.addColorStop(1,'#eee8df00')
        c.fillStyle=grout;c.fillRect(x,0,direction*15,512)
        for(let i=0;i<58;i++){
          c.fillStyle='#322e241f'
          c.fillRect(x,grain()*512,direction*(2+grain()*8),2+grain()*9)
        }
      }
      // Worn compound at the horizontal seams. Isolate the pattern from
      // the seeds driving window contents, balcony furniture and plants.
      let seamSeed=recessed?613:431
      const chip=()=>((seamSeed=Math.imul(seamSeed,1664525)+1013904223>>>0)/4294967296)
      for(const y of [0,512]){
        const inward=y?-1:1
        // Water gathers below the horizontal seal. Keep a soft contact
        // shadow under the joint so the panels still read at smaller mips.
        if(!y){
          const dripEdge=c.createLinearGradient(0,0,0,14)
          dripEdge.addColorStop(0,'#2c221a70')
          dripEdge.addColorStop(.32,'#46342935')
          dripEdge.addColorStop(1,'#563e2a00')
          c.fillStyle=dripEdge;c.fillRect(0,0,512,14)
        }
        c.fillStyle='#50463464';c.fillRect(0,y,512,inward*2)
        c.fillStyle='#fff9e579';c.fillRect(0,y+inward*2,512,inward)
        for(let i=0;i<32;i++){
          const x=chip()*512,span=4+chip()*17
          for(let offset=0;offset<span;offset+=2){
            const depth=inward*(2+chip()*4*Math.sin(Math.PI*offset/span))
            c.fillStyle='#5e554823';c.fillRect(x+offset,y,2,depth)
            c.fillStyle='#fffae650';c.fillRect(x+offset,y+depth,2,inward)
          }
        }
      }
      const width=openingWidth(recessed)
      const left=256*(1-(width+casingW)/slabW)
      const top=panelV(windowY+(windowH+casingH)/2)
      const span=(windowH+casingH)*512/slabH
      // Fine bevel and uneven filler around the jambs. Keep these in the
      // diffuse atlas so even distant windows get a readable recess.
      for(const side of [-1,1]){
        const x=side<0?left:512-left
        const reveal=c.createLinearGradient(x,0,x+side*13,0)
        reveal.addColorStop(0,'#2d261d91')
        reveal.addColorStop(.33,'#56463848')
        reveal.addColorStop(.46,'#fff8df55')
        reveal.addColorStop(1,'#fff8df00')
        c.fillStyle=reveal;c.fillRect(x,top,side*13,span)
        c.fillStyle='#64564229'
        for(let i=0;i<16;i++)c.fillRect(x,top+(i*83%(span-14)),side*(2+i%5),3+i%11)
      }
      c.shadowColor='#23170ddd';c.shadowBlur=22;c.shadowOffsetY=9
      c.fillStyle='#645e54';c.fillRect(left,top,512-left*2,span)
      c.shadowColor='transparent'
      // The sill overhangs the opening by 14 cm per side. Put the weather
      // marks directly beneath its drip edges in the 3.17 m panel.
      const sillEdge=256*(1-(width+sillExtra)/slabW)
      const sillBase=panelV(windowY-windowH/2-sillDrop-sillH/2)
      // Narrow contact at the metal flashing, softer shadow below its lip.
      // Let the rusty water streaks escape beneath both ends.
      const lip=c.createLinearGradient(0,sillBase,0,sillBase+33)
      lip.addColorStop(0,'#2b211b90');lip.addColorStop(.31,'#382e2459')
      lip.addColorStop(1,'#392c1c00')
      c.fillStyle=lip;c.fillRect(sillEdge,sillBase,512-2*sillEdge,33)
      // Short hairline cracks at the loaded corners of the window opening.
      // Draw the shallow relief into the existing map, with no extra mesh.
      for(const side of [-1,1]){
        let x=side<0?sillEdge:512-sillEdge,y=sillBase
        const crack=new Path2D();crack.moveTo(x,y)
        const length=side<0?9:5
        for(let i=0;i<length;i++){
          x+=side*(chip()*5-1.6);y+=chip()*5+1
          crack.lineTo(x,y)
        }
        c.lineWidth=1.5;c.strokeStyle='#362c2050';c.stroke(crack)
        c.save();c.translate(1,1)
        c.lineWidth=.85;c.strokeStyle='#fff7de50';c.stroke(crack)
        c.restore()
      }
      for(const edge of [sillEdge,512-sillEdge])for(let n=0;n<12;n++){
        const x=edge+(chip()-.5)*18
        const runoff=c.createLinearGradient(x,sillBase,x,sillBase+36+83*chip()**2)
        runoff.addColorStop(0,'#49352121');runoff.addColorStop(1,'#49352100')
        c.fillStyle=runoff;c.fillRect(x,sillBase,1+chip()*4,135)
      }
      // Mineral salts gather at the lower end of panel joints. Broken
      // edges expose pale aggregate below a slightly darker damp band.
      for(const side of [-1,1]){
        const left=side<0?0:512
        const reach=recessed?42:68
        const halo=c.createRadialGradient(left,512,0,left,512,reach)
        halo.addColorStop(0,'#49392848');halo.addColorStop(.52,'#806d531f')
        halo.addColorStop(1,'#b5a99000')
        c.fillStyle=halo;c.fillRect(left,512,-side*reach,-reach)
        for(let i=0;i<32;i++){
          const dx=chip()*reach*.85
          const y=504-(reach-dx)*(.3+.23*chip())
          const x=left-side*(dx+3)
          c.fillStyle='#efe5cd5b';c.fillRect(x,y,2+chip()*5,1.2+chip()*2)
        }
      }
      const shade=c.createLinearGradient(0,0,0,512)
      shade.addColorStop(0,recessed?'#241813bc':'#271d1959')
      shade.addColorStop(recessed?.65:.11,'#211b1800')
      shade.addColorStop(.85,'#211b1800');shade.addColorStop(1,'#251d1638')
      c.fillStyle=shade;c.fillRect(0,0,512,512)
      if(recessed){
        // The loggia walls meet the rear panel 1.455 m from its centre.
        // Anchor the ambient occlusion at that join, not at the panel seam.
        const inset=(slabW/2-cheekInside)*512/slabW
        for(const sign of [-1,1]){
          const x=sign>0?inset:512-inset
          const corner=c.createLinearGradient(x,0,x+sign*64,0)
          corner.addColorStop(0,'#2a2119a8');corner.addColorStop(.12,'#30282058')
          corner.addColorStop(.55,'#42362a14');corner.addColorStop(1,'#42362a00')
          c.fillStyle=corner;c.fillRect(x,0,sign*64,512)
        }
      }
    })
    return surface
  })
  const apronWidth=2.94,postOffset=1.4,fadedPaint=new THREE.Color(0xece1b1)
  const parapet=render.clone()
  // Painted sheet steel on the olive balcony fronts. The coating is
  // dielectric and reflects a broader highlight where the sheet folds.
  parapet.roughness=.69
  const ribPitch=8
  const folds=new Int16Array(512)
  for(let x=0;x<folds.length;x++){
    // The trough is centred between texels 0 and 1 of every rib.
    folds[x]=Math.round(-118*Math.sin((x-.5)*Math.PI*2/ribPitch))
  }
  parapet.map=canvasMap(512,128,c=>{
    c.drawImage(render.map!.image as HTMLCanvasElement,0,0,512,128)
    weathering(c)
    for(let i=0;i<512;i+=ribPitch){
      c.fillStyle='#443f3521';c.fillRect(i,0,2,128)
      c.fillStyle='#fff9e92a';c.fillRect(i+3,0,3,128)
    }
    const edge=c.createLinearGradient(0,0,0,128)
    edge.addColorStop(0,'#30241d7d');edge.addColorStop(.15,'#2c262100')
    edge.addColorStop(.8,'#2c262100');edge.addColorStop(1,'#322b2094')
    c.fillStyle=edge;c.fillRect(0,0,512,128)
    // Occlusion where the projecting loggia dividers meet the corrugated sheet.
    for(const x of [0,512]){
      const span=x?-62:62
      const side=c.createLinearGradient(x,0,x+span,0)
      side.addColorStop(0,'#2d281ba6')
      side.addColorStop(.24,'#39342346')
      side.addColorStop(1,'#473f3000')
      c.fillStyle=side;c.fillRect(x,0,span,128)
    }
    // Four sheets. The lap joint follows the trough rather than drifting
    // across the ribs. Leave both outer edges tucked behind the jambs.
    for(let x=0;x<=512;x+=16*ribPitch){
      c.fillStyle='#29211969';c.fillRect(x,0,2,128)
      c.fillStyle='#fff5cf70';c.fillRect(x+2,0,1,128)
      for(let i=0;i<17;i++){
        c.fillStyle='#7b381416'
        c.fillRect(x-9+grain()*22,0,grain()*3,grain()*80)
      }
    }
    // Water sits on the folded bottom edge. Flaking enamel reveals a
    // warmer primer in the low parts of the corrugation.
    c.fillStyle='#fff5d950';c.fillRect(0,122,512,1)
    c.fillStyle='#32271c85';c.fillRect(0,123,512,2)
    for(let x=0;x<512;x+=ribPitch){
      const rib=x/ribPitch,depth=1+(rib*37%13)**2*.052
      c.fillStyle='#89421d65';c.fillRect(x,123-depth,2,depth)
      if(rib%5===1){
        c.fillStyle='#50342380';c.fillRect(x-1,120,5,3)
        c.fillStyle='#f8eabd88';c.fillRect(x,119,3,1)
      }
    }
    // Bake contact shadows at the three posts and rust below fixing plates.
    for(const k of [-1,0,1]){
      const x=256+k*postOffset/apronWidth*512
      const contact=c.createLinearGradient(x-13,0,x+13,0)
      contact.addColorStop(0,'#2e241900');contact.addColorStop(.5,'#2e241981')
      contact.addColorStop(1,'#2e241900')
      c.fillStyle=contact;c.fillRect(x-13,0,26,128)
      for(const y of [12,114]){
        c.fillStyle='#534d3e';c.fillRect(x-9,y-2,18,5)
        c.fillStyle='#ded9bf';c.fillRect(x-9,y-2,18,1)
        for(const a of [-1,1]){
          const u=x+a*6
          const rust=c.createLinearGradient(0,y+2,0,y+27+8*a+11*k)
          rust.addColorStop(0,'#8e411770');rust.addColorStop(1,'#8e411700')
          c.fillStyle=rust;c.fillRect(u-1.5,y+2,3,48)
          c.fillStyle='#c8c3ad';c.fillRect(u-1,y-1,2,2)
        }
      }
    }
  })
  relief(parapet,.42,folds)
  // One shared panorama, projected onto a virtual plane across the courtyard.
  // Shifting the eye moves the reflection independently of curtains and blinds.
  const skyline=canvasMap(1024*interiorScale,512*interiorScale,c=>{
    c.scale(interiorScale,interiorScale)
    const sky=c.createLinearGradient(0,0,0,512)
    sky.addColorStop(0,'#8eb9e1');sky.addColorStop(.72,'#ebf3f5')
    sky.addColorStop(.73,'#96a07f');sky.addColorStop(1,'#536254')
    c.fillStyle=sky;c.fillRect(0,0,1024,512)
    for(let i=0;i<3;i++){
      const left=i*364-18,top=136+i*37
      c.fillStyle='#656a66';c.fillRect(left,top,270,378-top)
      // The first gable crosses the panorama seam. Repeat its sliver on
      // the opposite edge so the reflection slides continuously as we turn.
      if(left<0)c.fillRect(1024+left,top,-left,378-top)
      c.fillRect(left+37,top-12,31,13)
      c.fillStyle='#878c87';c.fillRect(left+22,top+3,248,375-top)
      // Parapet cap, shaded lift overrun and rooftop TV aerial.
      c.fillStyle='#525958';c.fillRect(left,top,270,3)
      if(left<0)c.fillRect(1024+left,top,-left,3)
      c.fillRect(left+37,top-12,6,12)
      const mast=left+90+i*46
      c.fillRect(mast,top-32,2,32)
      c.fillRect(mast-9,top-28,20,2);c.fillRect(mast-6,top-23,14,2)
      // Match the projected panel rhythm (3.2 m bays, 2.88 m floors).
      // Preserve the single grain sample per window for the seeded skyline.
      for(let j=top+11;j<370;j+=22){
        c.fillStyle='#41484459';c.fillRect(left+22,j-6,248,1)
        for(let k=left+30;k<left+260;k+=24){
          const light=grain(),bay=(k-left-30)/24
          const balcony=(bay+i)%4===1
          if(balcony){
            c.fillStyle='#383d3a';c.fillRect(k-4,j-4,22,20)
            c.fillStyle='#535751';c.fillRect(k-3,j-1,20,16)
          }
          c.fillStyle=light<.4?'#5c6872':'#39454d'
          c.fillRect(k,j,14,12)
          c.fillStyle=light<.22?'#a6a599':'#7e837e'
          c.fillRect(k+5,j,1,12)
          if(balcony){
            c.fillStyle='#626650';c.fillRect(k-4,j+8,22,7)
            c.fillStyle='#b7b6a7';c.fillRect(k-4,j+8,22,1)
            c.fillStyle='#3c413b';c.fillRect(k-4,j+15,22,2)
          }else{
            c.fillStyle='#babcb6';c.fillRect(k-1,j+12,16,1)
          }
        }
      }
    }
    for(let n=0;n<41;n++){
      const x=grain()*1024,top=245+grain()*96
      c.fillStyle='#404941';c.fillRect(x,top,3,378-top)
      if(x>1021)c.fillRect(x-1024,top,3,378-top)
      // Paint each crown in two passes instead of filling 90 individual
      // discs. Group sunlit sprays toward the upper left of the crown.
      const shade=new Path2D(),tips=new Path2D()
      for(let j=0;j<90;j++){
        const a=grain()*Math.PI*2,r=grain()*41
        const dx=Math.cos(a)*r,dy=Math.sin(a)*r*1.38
        const path=grain()<.34-dy*.006-dx*.003?tips:shade
        const radius=3+grain()*8,u=x+dx,v=top+dy
        path.moveTo(u+radius,v);path.arc(u,v,radius,0,Math.PI*2)
        if(u<radius||u+radius>1024){
          const wrap=u<radius?u+1024:u-1024
          path.moveTo(wrap+radius,v);path.arc(wrap,v,radius,0,Math.PI*2)
        }
      }
      c.fillStyle='#35493f';c.fill(shade)
      c.fillStyle='#52634d';c.fill(tips)
    }
  })
  skyline.wrapS=THREE.RepeatWrapping
  const ray=reflectVector,cosine=ray.z.abs().max(.18)
  const projected=positionWorld.add(ray.mul(cosine.reciprocal().mul(48)))
  const reflected=texture(skyline,vec2(projected.x.div(144).add(.5),projected.y.div(72).add(.27)))
  // Keep the grazing reflection but dim the shared daytime panorama at dusk.
  const reflectionStrength=uniform(1)
  const sheen=cosine.oneMinus().pow(3).mul(.76).add(.22).mul(reflectionStrength)
  const windows=[0,1,2,3].map(variant=>{
    const map=canvasMap(256*interiorScale,192*interiorScale,c=>{
      c.scale(interiorScale,interiorScale)
      const room=c.createLinearGradient(0,0,0,192)
      room.addColorStop(0,'#25282b');room.addColorStop(.65,'#536065');room.addColorStop(1,'#202727')
      c.fillStyle=room;c.fillRect(0,0,256,192)
      // The unlit room still has a ceiling pendant and a doorway behind
      // the reflected skyline. Reuse its pane instead of modelling furniture.
      if(variant===0){
        c.fillStyle='#1923278c';c.fillRect(148,68,72,124)
        c.fillStyle='#151a1d9e';c.fillRect(154,74,60,118)
        // A little light from the corridor beneath the closed door.
        const spill=c.createLinearGradient(0,161,0,191)
        spill.addColorStop(0,'#ffd99800');spill.addColorStop(1,'#ffcb7438')
        c.fillStyle=spill;c.fillRect(154,161,60,30)
        c.fillStyle='#ffda9480';c.fillRect(154,189,60,2)
        c.fillStyle='#9b896d';c.fillRect(158,127,11,2)
        c.fillStyle='#a8a29944';c.fillRect(147,67,2,125);c.fillRect(147,67,74,2)
        c.fillStyle='#1f2326';c.fillRect(86,0,1.8,53)
        c.beginPath();c.moveTo(55,69);c.lineTo(72,49);c.lineTo(101,49);c.lineTo(119,69)
        c.closePath();c.fill()
        c.fillStyle='#8c806a';c.beginPath();c.ellipse(87,69,32,2.4,0,0,Math.PI*2);c.fill()
      }
      // Warm lining and a pot behind the glass on selected sills.
      if(variant===1||variant===3){
        // The falloff is also visible in the emissive map after dark.
        const lampX=variant===1?162:83
        const lining=c.createRadialGradient(lampX,37,8,lampX,37,179)
        lining.addColorStop(0,'#e2d4b8');lining.addColorStop(.52,'#b1a286')
        lining.addColorStop(1,'#655747')
        c.fillStyle=lining;c.fillRect(0,0,256,192)
        // A light landscape print and a darker wall unit behind the lace.
        if(variant===1){
          c.fillStyle='#71573d';c.fillRect(98,58,87,56)
          c.fillStyle='#e7daba';c.fillRect(101,61,81,50)
          c.fillStyle='#9aa8a6';c.fillRect(105,65,73,42)
          c.fillStyle='#566453';c.beginPath();c.moveTo(105,83)
          c.quadraticCurveTo(121,98,143,84);c.lineTo(178,79)
          c.lineTo(178,107);c.lineTo(105,107);c.fill()
        }else{
          c.fillStyle='#705238';c.fillRect(33,50,97,142)
          c.fillStyle='#453931';c.fillRect(39,56,85,77)
          for(const y of [81,107,133]){
            for(let i=0;i<8;i++){
              const h=12+((i*17+y)%11)
              c.fillStyle=['#7b5541','#816a50','#584a40','#665f4e'][(i+y)%4]
              c.fillRect(41+i*7,y-h,6,h)
            }
            c.fillStyle='#957151';c.fillRect(39,y,85,3)
          }
        }
        const x=variant===1?73:153
        c.fillStyle='#332923';c.fillRect(x-16,162,32,30)
        for(let n=0;n<14;n++){
          c.fillStyle='#29352a';c.beginPath()
          c.ellipse(x+(grain()-.5)*43,136+grain()*22,5,21,grain()*2-1,0,Math.PI*2);c.fill()
        }
      }
      if(variant===2){
        // A deep CRT cabinet behind the blind, with a curved glass highlight.
        c.fillStyle='#372f28';c.fillRect(64,115,106,65)
        c.fillStyle='#191f20';c.fillRect(69,118,85,58)
        const crt=c.createRadialGradient(99,138,3,111,148,48)
        crt.addColorStop(0,'#839aa1');crt.addColorStop(1,'#344348')
        c.fillStyle=crt;c.beginPath();c.roundRect(72,121,79,52,10);c.fill()
        c.fillStyle='#b35f3a';c.fillRect(160,166,3,2)
        c.fillStyle='#211c17'
        for(let i=0;i<6;i++)c.fillRect(157,133+i*3,10,1)
        c.fillRect(49,180,136,12)
        // A partly lowered blind. Keep slat shading and cords in the pane map.
        for(let y=0;y<125;y+=6){
          c.fillStyle='#f9efd6b5';c.fillRect(0,y,256,4)
          c.fillStyle='#fff9eede';c.fillRect(0,y,256,1)
          c.fillStyle='#211c185c';c.fillRect(0,y+4,256,1)
        }
        c.fillStyle='#a39f8e';c.fillRect(0,125,256,4)
        c.fillStyle='#ede8d1b3'
        for(const x of [19,144,184,239])c.fillRect(x,0,1.5,125)
        c.fillRect(232,125,1,37);c.fillRect(231,161,3,7)
      }else if(variant!==0){
        // Tie back just one pair of drapes. Folds follow the pinched fabric.
        for(const right of [false,true]){
          const width=variant===1?(right?70:61):(right?68:47)
          const cloth=c.createLinearGradient(0,0,width,0)
          // Four samples around each fold are enough at mobile texture size.
          // Alternate reflected light with cooler self-shadow in the pleats.
          const steps=Math.ceil(width/2)
          for(let n=0;n<=steps;n++){
            const x=width*n/steps
            const fold=Math.sin(.49*x+.7*Math.sin(.21*x))
            cloth.addColorStop(n/steps,fold<-.55?'#71686058':fold>.65?'#fff5dcdf':fold>0?'#f6ead7ad':'#d7c8b47d')
          }
          c.save()
          c.fillStyle=cloth
          const sign=right?-1:1,origin=right?256:0
          c.translate(origin,0)
          c.scale(sign,1)
          if(variant===1){
            // Four physical pixels per strip in the full-size pane.
            // Avoid pushing a canvas state per scanline. At 75% resolution
            // each strip remains pixel-aligned, without translucent seams.
            for(let y=0;y<188;y+=4){
              const pinch=Math.sin((y+2)/188*Math.PI)**2*.54
              c.setTransform(interiorScale*sign*(1-pinch),0,0,interiorScale,origin*interiorScale,0)
              c.fillRect(0,y,width,4)
            }
            c.setTransform(interiorScale*sign,0,0,interiorScale,origin*interiorScale,0)
            c.fillStyle='#8c6543';c.fillRect(0,92,width*.48,5)
            c.fillStyle='#debe82';c.fillRect(0,93,width*.48,1)
          }else c.fillRect(0,0,width,188)
          c.restore()
        }
      }
      if(variant===3){
        c.fillStyle='#fcf1da79'
        for(let x=0;x<256;x+=3)c.fillRect(x,0,1,173+6*Math.cos(x*.17))
        for(let y=3;y<172;y+=5)c.fillRect(0,y,256,1)
      }
      // Inset reveals catch light along the left edge and lower sill.
      // Keep them in the existing pane map, behind the glass reflection.
      for(const right of [false,true]){
        const x=right?256:0,dx=right?-11:13
        c.fillStyle=right?'#161c2080':'#efe7d853'
        c.beginPath();c.moveTo(x,0);c.lineTo(x+dx,12)
        c.lineTo(x+dx,181);c.lineTo(x,192);c.closePath();c.fill()
      }
      c.fillStyle='#efe4d361'
      c.beginPath();c.moveTo(13,181);c.lineTo(245,181)
      c.lineTo(256,192);c.lineTo(0,192);c.closePath();c.fill()
      c.fillStyle='#201f2070';c.fillRect(13,179,232,2)
      const shade=c.createLinearGradient(0,0,0,28)
      shade.addColorStop(0,'#131d28b8');shade.addColorStop(1,'#131d2800')
      c.fillStyle=shade;c.fillRect(0,0,256,28)
      const jamb=c.createLinearGradient(0,0,256,0)
      jamb.addColorStop(0,'#151616a6');jamb.addColorStop(.065,'#15161600')
      jamb.addColorStop(.935,'#15161600');jamb.addColorStop(1,'#151616a6')
      c.fillStyle=jamb;c.fillRect(0,0,256,192)
      const ledge=c.createLinearGradient(0,168,0,192)
      ledge.addColorStop(0,'#1e272700');ledge.addColorStop(1,'#121b1ca6')
      c.fillStyle=ledge;c.fillRect(0,168,256,24)
      c.strokeStyle='#282d30ba';c.lineWidth=5;c.strokeRect(0,0,256,192)
    })
    const pane=new MeshStandardNodeMaterial({map,roughness:.29,metalness:.06,emissive:0x101719})
    pane.colorNode=mix(materialColor,reflected,sheen)
    return pane
  })
  // Window variants share geometry and retain the curtain pattern at night.
  windows.forEach((m,i)=>{
    if(i===0||i===2){
      m.userData.day=0x101719
      m.userData.evening=0x040608
      return
    }
    m.emissiveMap=m.map
    m.userData.evening=i===1?0xf9b36b:0xe9cea5
    m.userData.day=0x101719
  })
  const frosted=new THREE.MeshBasicMaterial({map:canvasMap(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#fff');g.addColorStop(.52,'#eff5ee');g.addColorStop(1,'#858d78')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    c.fillStyle='#ffffff2a'
    for(let i=0;i<256;i+=4)c.fillRect(i,0,1,256)
  })})
  // The exterior stairwell panes have ribbed safety glass. Silhouettes
  // behind it stay fixed while sky reflections move with the viewer.
  const safetyGlass=canvasMap(256,256,c=>{
    const fill=c.createLinearGradient(0,0,0,256)
    fill.addColorStop(0,'#556261');fill.addColorStop(.31,'#afc1be')
    fill.addColorStop(.65,'#8e9c92');fill.addColorStop(1,'#475353')
    c.fillStyle=fill;c.fillRect(0,0,256,256)
    c.save();c.filter='blur(6px)'
    c.fillStyle='#2e3c4399'
    c.beginPath();c.moveTo(-20,110);c.lineTo(276,224)
    c.lineTo(276,255);c.lineTo(-20,138);c.fill()
    c.fillRect(-8,150,272,8)
    for(let x=6;x<256;x+=27)c.fillRect(x,151,7,112)
    c.fillStyle='#ede9c1bb';c.fillRect(79,24,84,10);c.restore()
    for(let x=0;x<256;x+=4){
      c.fillStyle='#12211b43';c.fillRect(x,0,1,256)
      c.fillStyle='#ecfff63b';c.fillRect(x+1,0,1,256)
    }
    for(let i=0;i<2500;i++){
      c.fillStyle=i%2?'#20312b28':'#fcfff429'
      c.fillRect(age()*256,age()*256,1,age()*3)
    }
    c.strokeStyle='#28292161';c.lineWidth=7;c.strokeRect(0,0,256,256)
  })
  const stairFront=new MeshStandardNodeMaterial({map:safetyGlass,roughness:.48,
    emissiveMap:safetyGlass,emissive:0x171f20})
  stairFront.colorNode=mix(materialColor,reflected,sheen.mul(.63))
  stairFront.userData.day=0x171f20
  stairFront.userData.evening=0xffdfb1
  const metal=new THREE.MeshStandardMaterial({roughness:.48,metalness:.22})
  const glass=new THREE.MeshStandardMaterial({roughness:.19,metalness:.28,emissive:0x101619})
  const glow=new THREE.MeshBasicMaterial()
  const cube=new THREE.BoxGeometry(),tintScratch=new THREE.Color()
  const batches=new Map<THREE.Material,{matrices:number[],colors:number[]}>()
  const upperFloors=new THREE.Group()
  let parent:THREE.Object3D=scene
  const front=new THREE.Group(),back=new THREE.Group()
  scene.add(front,back)
  function batch(detail?:THREE.Group){
    for(const [mat,items] of batches){
      const mesh=new THREE.InstancedMesh(cube,mat,items.colors.length/3)
      mesh.instanceMatrix.array.set(items.matrices)
      mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(items.colors),3)
      mesh.receiveShadow=true
      mesh.castShadow=mat===parapet||panels.some(p=>p===mat)||mat===render||mat===stone||mat===landing||mat===tread
      if(detail&&!mesh.castShadow)detail.add(mesh)
      else parent.add(mesh)
    }
    batches.clear()
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,col:THREE.ColorRepresentation,mat:THREE.Material=metal,collision=false,tilt=0){
    let items=batches.get(mat)
    if(!items){items={matrices:[],colors:[]};batches.set(mat,items)}
    // Column-major rotation X times scale, written without per-box objects.
    const c=tilt?Math.cos(tilt):1,s=tilt?Math.sin(tilt):0
    items.matrices.push(w,0,0,0, 0,c*h,s*h,0, 0,-s*d,c*d,0, x,y,z,1)
    const rgb=tintScratch.set(col)
    items.colors.push(rgb.r,rgb.g,rgb.b)
    if(collision)solid(x,y,z,w,h,d)
  }
  function plaque(x:number,y:number,z:number,w:number,h:number,lines:string[],bg:string,fg:string,angle=0){
    const size=Math.max(64,Math.round(384*h/w))
    const map=canvasMap(384,size,c=>{
      c.fillStyle=bg;c.fillRect(0,0,384,size)
      c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(7,7,370,size-14)
      c.textBaseline='middle';c.textAlign='center';c.fillStyle=fg
      lines.forEach((s,i)=>{
        const lh=(size-18)/lines.length
        c.font='bold '+Math.round(lh*.88)+'px Arial'
        c.fillText(s,192,10+lh*(i+.54),348)
      })
    })
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}))
    plane.rotation.y=angle;plane.position.set(x,y,z);parent.add(plane)
  }
  const blooms:THREE.Matrix4[]=[]
  const hues:THREE.Color[]=[]
  function petal(x:number,y:number,z:number,r:number,h:number,tint:number){
    blooms.push(new THREE.Matrix4().makeScale(r,h,r).setPosition(x,y,z))
    hues.push(new THREE.Color(tint))
  }
  const dark=0x343936,chrome=0x9b9b8c,ivory=0xe1dcc8,green=0x33564b
  // Łucznicza 43, September 2011 reference: lime render, salmon core and olive balconies.
  const panel=[0xeae6c5,0xeae9cb,0xe5e2c1,0xedeaca,0xe7e5c7]
  const peach=0xd99b7f,lemon=0xd6da96
  function elevationColor(x:number,f:number){
    const offset=Math.abs(x)>19?1:0
    if(f>=11-offset)return peach
    if(f<3+offset||x>14&&x<25||x< -24)return lemon
    return panel[Math.abs(Math.round(x/3.2))%panel.length]
  }
  const panes=[0x627780,0x40525b,0x37484e,0x7d8988,0x4a585b,0x586365]
  const skyTint=new THREE.Color(0xd5e1e4)
  // Derive sash orientation and plaster wear without consuming the layout seed.
  function flatStyle(x:number,y:number,z:number){
    return Math.floor(Math.abs(Math.sin(x*12.9898+y*78.233+z)*43758.5453))
  }
  const pick=(a:number[])=>a[Math.floor(rand()*a.length)]
  // OSM 56447482: four stair bays ~5.2 m wide, projecting ~2.5 m.
  // The northern stair bays are generated on the adjoining OSM wing.
  const bays=[-21.75,0]
  const depth=2.48
  const channel=shaded(render,2,2,.34)
  const bandContext=(channel.map!.image as HTMLCanvasElement).getContext('2d',{willReadFrequently:true})!
  weathering(bandContext)
  const recess=bandContext.createLinearGradient(0,0,0,512)
  recess.addColorStop(0,'#26190771');recess.addColorStop(.15,'#2d240800')
  recess.addColorStop(.88,'#2f261600');recess.addColorStop(1,'#352f235d')
  bandContext.fillStyle=recess;bandContext.fillRect(0,0,512,512)
  relief(channel,.52)
  for(const [index,x] of bays.entries()){
    const band=[0xd89a85,0xdd9c89][index]
    const base=2.61
    box(x,(H+base)/2,depth/2,5.16,H-base,depth,0x857c6e,render)
    box(x,base+.08,depth/2,5.32,.16,depth+.19,0x72685b,stone)
    box(x,H+.13,depth/2,5.41,.28,depth+.32,0xc0b29d,render)
    box(x,H+.26,depth/2,5.52,.07,depth+.4,dark)
    for(const a of [-1,1]){
      box(x+a*2.52,1.305,1.12,.15,2.61,2.14,0xaeb780,render)
      box(x+a*2.52,.18,1.12,.16,.36,2.16,dark,stone)
      // Cap the plinth and reveal the edge of the projecting concrete bay
      // when the entrance is approached along the pavement.
      box(x+a*2.52,.376,1.12,.183,.032,2.19,0x70695e)
      box(x+a*2.52,2.553,1.12,.206,.114,2.235,0x807667,stone)
      box(x+a*2.52,1.437,2.201,.113,2.091,.022,0xc0c98e,render)
      box(x+a*2.42,H/2+1.4,depth+.09,.23,H-2.8,.21,ivory,render)
    }
    for(let f=1;f<12;f++){
      const y=f*floorHeight
      box(x,y+1.43,depth+.03,4.78,2.84,.08,0xd09280,channel)
      for(const a of [-1,1]){
        const tint=new THREE.Color(band).multiplyScalar(.79+.23*age())
        box(x+a*1.73,y+1.43,depth+.12,1.13,2.85,.19,tint.getHex(),channel)
        box(x+a*2.59,y+1.43,1.31,.06,2.85,2.37,f>=10?peach:lemon,render)
      }
      windowUnit(x+.39,y+1.5,depth+.1,1,1.42,1.92,true)
      box(x,y+.22,depth+.16,2.28,.39,.11,band,channel)
      box(x,y+.024,depth+.19,4.9,.05,.11,0xc68b79)
    }
    // Lift motor rooms and terrestrial TV aerials.
    box(x,H+1.37,-4,4.24,2.15,4.8,peach,render,true)
    box(x,H+2.53,-4,4.52,.17,5.08,dark)
    for(let n=0;n<6;n++)box(x+1.31,H+1.16+n*.101,-1.56,1.12,.055,.12,dark)
    box(x+1.3,H+3.82,-3,.061,3.2,.061,dark)
    box(x+1.3,H+5.25,-3,2.55,.041,.045,chrome)
    for(let n=-4;n<=4;n++)box(x+1.3+n*.29,H+5.25,-3,.032,.04,.84+n*.075,chrome)
  }
  const dado=0x789688, stripe=0x37534a, plaster=0xe5dcc4
  // The projecting bay only covers the central 5.16 m of the 6.8 m
  // stairwell. Keep its exposed shoulders and downpipes with the shell,
  // even when an entire group of interior landings is culled.
  for(let f=0;f<12;f++){
    const y=f*floorHeight
    for(const a of [-1,1]){
      box(a*2.15,y+1.44,-.1,2.5,2.88,.24,plaster,render,true)
      box(a*2.15,y+1.44,.024,2.46,2.84,.11,0xafa18b,render)
      box(a*3.21,y+1.44,.162,.116,2.88,.12,0x787970)
      box(a*3.21,y+.52,.16,.15,.082,.16,dark)
    }
  }
  batch()
  // The concrete shell is recessed enough to show individual panel joints.
  for(const s of [-1,1]){
    if(s>0)box(s*17.69,H/2,-6.5,28.62,H,12.76,0x696861,render,true)
    else{
      // Leave the actual ninth-floor volume for flat 37.
      const y=9*floorHeight
      const base=7*floorHeight
      box(-17.69,base/2,-6.5,28.62,base,12.76,0x696861,render,true)
      box(-17.69,8.5*floorHeight,-6.5,28.62,floorHeight,12.76,0x696861,render,true)
      box(-23.9,base+1.44,-6.5,16.2,2.88,12.76,0x696861,render,true)
      box(-9.59,base+1.44,-11.24,12.42,2.88,3.28,0x696861,render,true)
      box(-17.69,11*floorHeight,-6.5,28.62,2*floorHeight,12.76,0x696861,render,true)
      box(-23.9,y+1.44,-6.5,16.2,2.88,12.76,0x696861,render,true)
      box(-9.59,y+1.44,-11.24,12.42,2.88,3.28,0x696861,render,true)
    }
    box(s*17.69,H/2,-.12,28.62,H,.24,0x696861,render,true)
    box(s*31.5,H/2,-6.5,1,H,13,0x777366,render,true)
    // Butt the panels together. Subpixel slits used to expose the dark
    // concrete shell intermittently when looking up from the pavement.
    for(let i=0;i<4;i++)for(let f=0;f<12;f++){
      const tint=new THREE.Color(f>=10?peach:f<4?lemon:i===1?0xeedda9:pick(panel))
      const damp=f===0?.85:f===1?.95:f===11?.94:1
      tint.multiplyScalar(damp*(.98+.02*Math.sin(i*31+f*7+s)))
      box(s*32,(f+.5)*floorHeight,-1.625-3.25*i,.08,floorHeight,3.25,tint,render)
    }
    // Continuous, low-contrast mastic in the existing plaster batch.
    for(let i=1;i<4;i++)
      box(s*32.04,H/2,-3.25*i,.016,H,.084,0xbfae8a,render)
    for(let f=1;f<12;f++)
      box(s*32.045,f*floorHeight,-6.5,.022,.073,13,f>10?0xb58a6d:0xb8a885,render)
    box(s*32.04,.21,-6.5,.038,.42,13,0xa25b42,render)
  }
  for(const side of [-1,1]){
    plaque(side*32.06,26,-6.5,6.1,3.55,['ŁUCZNICZA','37 – 43'],'#234566','#f5eedb',side*Math.PI/2)
  }
  box(0,H/2,-10.9,6.8,H,4.2,0x635e58,render,true)
  box(0,H+.12,-6.5,64.45,.24,13.45,0x787970,render,true)
  box(0,H+.26,-6.5,64.55,.07,13.55,dark,metal,true)
  for(let i=-3;i<=3;i++)box(i*8,H+.65,-8,2.6,.9,1.3,0x959385,render,true)
  const roofY=H+.295
  // Continuous guard around both projecting stair bays. Use a single collider
  // per rail run so a jump cannot pass between posts or over a low handrail.
  function rail(x:number,z:number,dx:number,dz:number){
    const w=Math.abs(dx)+.08,d=Math.abs(dz)+.08
    solid(x+dx/2,roofY+1.45,z+dz/2,w,2.9,d)
    for(const level of [.19,.66,1.15])
      box(x+dx/2,roofY+level,z+dz/2,w,level===.19?.32:.061,d,level===1.15?0x9d7060:0x626664)
    const count=Math.ceil(Math.hypot(dx,dz)/2.1)
    for(let i=0;i<count;i++)box(x+dx*i/count,roofY+.565,z+dz*i/count,.084,1.13,.084,0x626664)
  }
  rail(32.1,.1,0,-13.2);rail(32.1,-13.1,-64.2,0);rail(-32.1,-13.1,0,13.2)
  let start=-32.1
  for(const x of bays){
    solid(x,roofY-.075,1.49,5.5,.15,2.47)
    rail(start,.1,x-2.68-start,0)
    rail(x-2.68,.1,0,2.52);rail(x-2.68,2.62,5.36,0);rail(x+2.68,2.62,0,-2.52)
    start=x+2.68
  }
  rail(start,.1,32.1-start,0)
  box(0,roofY+1.045,-1.566,1.31,2.09,.08,dark)
  box(0,roofY+1.016,-1.51,1.19,2.032,.04,0x426357)
  box(.44,roofY+.96,-1.444,.21,.045,.112,chrome)
  plaque(0,roofY+1.59,-1.482,.96,.315,['WYJŚCIE'],'#146445','#fffada')
  batch()
  const roofDetails=new THREE.Group()
  roofDetails.userData.warmup=true
  scene.add(roofDetails)
  parent=roofDetails
  box(8.5,roofY+.011,-3.8,7.08,.022,4.48,0x302a31)
  const tiles=[0xa97150,0x92573e,0xc0865d,0xb67e55]
  for(let i=0;i<10;i++)for(let j=0;j<6;j++)
    box(5.35+i*.7,roofY+.025,-6+(j+.5)*4.4/6,.692,.008,.725,tiles[(i*i+3*j+i*j)%4])
  for(const side of [-1,1]){
    const end=-3.8+side*2.22
    box(8.5,roofY+.03,end,7.04,.022,.038,0xffb95d,glow)

    const x=8.5+side*3.78
    for(const z of [-6.32,-1.28])box(x,roofY+2.01,z,.086,4.02,.086,dark,metal,true)
    for(let j=0;j<12;j++){
      const z=-6.32+(j+.5)*.42
      const y=roofY+3.21+.116*(z+3.8)**2
      const incline=.232*(z+3.8)
      box(x,y,z,.025,.025,.42*Math.hypot(1,incline)+.01,0x332a22,metal,false,-Math.atan(incline))
      box(x,y-.07,z,.043,.14,.043,dark)
      box(x,y-.19,z,.119,.135,.119,[0xffd692,0xffb55b,0xffedc1][j%3],glow)
    }
  }
  solid(13.275,roofY+.68,-3.8,1.75,1.36,4)
  box(13,roofY+.48,-3.8,.74,.96,2.52,0x262932)
  box(13,roofY+1,-3.8,.84,.08,2.6,chrome)
  for(const s of [-1,1]){
    const z=-3.8+s*1.61
    box(13,roofY+.72,z,.78,1.44,.68,0x1b1d22)
    for(const h of [.38,1.04]){
      box(12.59,roofY+h,z,.05,.52,.52,0x454451)
      box(12.55,roofY+h,z,.04,.39,.39,0x12141a)
    }
    box(13,roofY+1.09,-3.8+s*.59,.54,.11,.68,dark)
    for(let i=0;i<8;i++)box(12.61,roofY+.32+i*.06,-3.8+s*.55,.05,.03,1-i*.09,i<5?0x45ffb3:0xff8855,glow)
  }
  batch()
  parent=scene
  function pierzynaWindow(x:number,y:number,frame:number){
    const sill=y-.779
    // Exposed jambs and dark recess instead of the usual reflective pane.
    box(x,y,.111,1.87,1.47,.062,0x211c1a)
    for(const a of [-1,1]){
      box(x+a*.952,y,.168,.064,1.58,.15,frame)
      box(x,y+a*.757,.168,1.84,.064,.15,frame)
    }
    box(x,y-.813,.204,2.16,.068,.37,chrome)
    // Open wooden sash hinged on the right, with a clear sightline to the DJ.
    box(x+.917,y,.577,.05,1.45,.052,frame)
    for(const a of [-1,1]){
      box(x+.917,y+a*.701,.397,.05,.048,.36,frame)
      box(x+.5+a*.307,sill+.233,.262,.222,.466,.244,0x392c25)
    }
    box(x+.5,sill+.184,.262,.372,.368,.244,0x333439)
    // The paint and the face of the stereo share one cutout atlas and draw.
    const map=canvasMap(512,448,c=>{
      c.save();c.translate(256,77);c.rotate(-.048)
      c.font='italic 900 106px Arial';c.textAlign='center';c.textBaseline='middle'
      c.lineJoin='round';c.lineWidth=15;c.strokeStyle='#24182c'
      c.strokeText('Pierzyna',0,0,456)
      c.lineWidth=6;c.strokeStyle='#ffc052';c.strokeText('Pierzyna',0,0,456)
      c.fillStyle='#ffecac';c.fillText('Pierzyna',0,0,456)
      c.restore()
      for(const mid of [68,444]){
        c.fillStyle='#16171a';c.fillRect(mid-62,168,124,272)
        for(const [cy,r] of [[230,36],[354,57]]){
          const cone=c.createRadialGradient(mid,cy,0,mid,cy,r)
          cone.addColorStop(0,'#939792');cone.addColorStop(.29,'#171719')
          cone.addColorStop(.78,'#696967');cone.addColorStop(.9,'#171719');cone.addColorStop(1,'#bdb4a0')
          c.fillStyle=cone;c.beginPath();c.arc(mid,cy,r,0,Math.PI*2);c.fill()
        }
      }
      c.fillStyle='#171715';c.fillRect(144,235,224,200)
      c.fillStyle='#87dfb2'
      for(let i=0;i<16;i++)c.fillRect(158+i*9,281,6,-(9+20*Math.sin(i*1.6)**2))
      c.fillStyle='#bbb7ac';c.beginPath();c.arc(330,266,21,0,Math.PI*2);c.fill()
      for(const k of [154,260]){
        c.fillStyle='#686866';c.fillRect(k,303,95,85)
        c.fillStyle='#202326';c.fillRect(k+8,319,79,31)
        c.fillStyle='#c6c3b5'
        for(let i=0;i<5;i++)c.fillRect(k+i*19,400,16,19)
      }
    })
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute([
      -1.15,-.65,.081,1.15,-.65,.081,1.15,-.09,.081,-1.15,-.09,.081,
      .082,0,.387,.918,0,.387,.918,.466,.387,.082,.466,.387
    ],3))
    const split=1-160/448
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,split,1,split,1,1,0,1,0,0,1,0,1,split,0,split],2))
    geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
    const detail=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,alphaTest:.4}))
    detail.position.set(x,sill,0);front.add(detail)
  }
  const flashing=[0x88867c,0xa9aba2,0x948e80,0x9b9b8c]
  function windowUnit(x:number,y:number,z:number,s:number,w:number,h:number,stair=false,open=false){
    const style=flatStyle(x,y,z)
    const frame=rand()<.18?0x857056:(!stair&&(style&32)?0xd0c7ae:ivory)
    const pane=stair?(s>0?new THREE.Color(0xe4ebe2).multiplyScalar(.67+.33*age()):0x95afb2):
      new THREE.Color(pick(panes)).lerp(skyTint,.51+.02*((style>>6)&15))
    if(open){
      // Preserve the bead placement seed used by subsequent windows.
      if(rand()<.55)rand()
      pierzynaWindow(x,y,frame)
      return
    }
    box(x,y,z,w+casingW,h+casingH,.13,0x504d45,render)
    box(x,y,z+s*.068,w+.09,h+.09,.07,frame)
    const glazing=stair?(s>0?stairFront:frosted):windows[style%4]
    box(x,y,z+s*.106,w-.04,h-.04,.022,pane,glazing)
    if(stair&&s===1){
      // Two horizontal lights separated by a rendered spandrel.
      box(x,y,z+.145,w+.22,.45,.095,0xd19380,channel)
      for(const dy of [-.26,.26])box(x,y+dy,z+.134,w+.09,.07,.092,frame)
      box(x,y-.19,z+.195,w+.26,.045,.089,chrome)
      box(x,y-h/2-sillDrop,z+.13,w+sillExtra,sillH,.37,chrome)
      return
    }
    const side=!stair&&(style&4)?-1:1
    // Replacement sashes vary by flat. Keep the meeting rail flush with
    // both the mullion and the jamb using the original two frame instances.
    const split=stair ? .14 : [.095,.14,.14,.18][(style>>10)&3]
    const transom=stair ? .22 : [.16,.22,.26,.2][(style>>12)&3]
    const mullion=!stair&&(style&16) ? .079 : .066
    box(x+side*w*split,y,z+s*.133,mullion,h,.063,frame)
    box(x+side*w*(.5+split)*.5,y+h*transom,z+s*.133,w*(.5-split),.048,.045,frame)
    // Galvanised sills fall towards the courtyard. Keep the folded lip
    // attached to the outer edge even on the opposite side of the block.
    const fall=stair?0:.065
    box(x,y-h/2-sillDrop,z+s*.13,w+sillExtra,sillH,.37,stair?chrome:flashing[(style>>15)&3],metal,false,s*fall)
    if(y<9&&!stair){
      box(x,y-h/2-sillDrop-.047-.175*Math.sin(fall),z+s*.305,w+sillExtra,.045,.02,0x645f57)
      for(const side of [-1,1])box(x+side*(w*.5-.024),y,z+s*.121,.028,h,.025,frame)
    }
    if(!stair&&rand()<.55){
      const a=rand()>.5?1:-1
      // Thin glazing bead at the sash edge, rather than an opaque strip over the view.
      box(x+a*w*.474,y,z+s*.123,.014,h-.06,.012,0x443b32)
    }
  }
  // Separate roof and shell from facade trim so they always cast shadows.
  batch()
  const wash=new THREE.PlaneGeometry(1,1,16,5)
  const vertex=wash.attributes.position
  for(let i=0;i<vertex.count;i++){
    const u=vertex.getX(i),drop=.5-vertex.getY(i)
    vertex.setY(i,vertex.getY(i)-.045*Math.cos(Math.PI*u)**2+drop*.018*Math.sin(13*u))
    vertex.setZ(i,(.018+.016*drop)*Math.cos(28*u)+drop*.036*Math.sin(9*u))
  }
  wash.computeVertexNormals()
  const weave=canvasMap(128,128,c=>{
    c.fillStyle='#efece6';c.fillRect(0,0,128,128)
    for(let i=0;i<128;i+=2){
      c.fillStyle='#48362214';c.fillRect(i,0,1,128);c.fillRect(0,i,128,1)
    }
    for(const y of [6,109,115]){
      c.fillStyle='#836b59';c.fillRect(0,y,128,2)
      c.fillStyle='#fff';c.fillRect(0,y+2,128,2)
    }
  })
  const towels=new THREE.InstancedMesh(wash,new THREE.MeshLambertMaterial({map:weave,side:THREE.DoubleSide}),128)
  towels.count=0;towels.receiveShadow=true;front.add(towels)
  // Two rows on a single cloth mesh, tied to the seventh-floor rail at no. 43.
  const bannerMap=canvasMap(1024*interiorScale,512*interiorScale,c=>{
    c.scale(interiorScale,interiorScale)
    c.fillStyle='#ffefc3';c.fillRect(0,0,1024,512)
    c.strokeStyle='#932118';c.lineWidth=12;c.strokeRect(21,21,982,470)
    c.fillStyle='#171d28';c.textAlign='center'
    c.font='900 148px Arial';c.fillText('TU MIESZKA',512,158,917)
    c.font='900 130px Arial';c.fillText('SZEF OSIEDLA',512,292,925)
    c.fillStyle='#a5130e';c.font='900 192px Arial';c.fillText('- FISZU',512,463,905)
    // Stitched hems and soft folds painted into the existing cloth atlas.
    c.strokeStyle='#7b58368c';c.lineWidth=2;c.setLineDash([6,5]);c.strokeRect(8,8,1008,496)
    c.setLineDash([])
    const folds=c.createLinearGradient(0,0,1024,24)
    for(let i=0;i<=40;i++){
      const light=Math.sin(i*1.7)+.4*Math.cos(i*3)
      folds.addColorStop(i/40,light<0?'rgba(75,47,19,'+(-light*.125)+')':'rgba(255,249,221,'+(light*.11)+')')
    }
    c.fillStyle=folds;c.fillRect(0,0,1024,512)
    for(const x of [44,980])for(const y of [44,468]){
      c.fillStyle='#766855';c.beginPath();c.arc(x,y,13,0,Math.PI*2);c.fill()
      c.fillStyle='#2d2119';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill()
    }
    for(let i=0;i<1024;i+=4){c.fillStyle='#563d2310';c.fillRect(i,0,1,512)}
  })
  const bannerCloth=new THREE.PlaneGeometry(3.08,1.48,30,6)
  const clothPos=bannerCloth.attributes.position
  for(let i=0;i<clothPos.count;i++){
    const u=clothPos.getX(i),v=clothPos.getY(i),slack=1-(u/1.54)**2
    clothPos.setY(i,v-.065*slack)
    clothPos.setZ(i,.043*slack+.021*Math.sin(u*13+v*.5))
  }
  bannerCloth.computeVertexNormals()
  const banner=new THREE.Mesh(bannerCloth,new THREE.MeshLambertMaterial({map:bannerMap}))
  banner.name='TU MIESZKA SZEF OSIEDLA - FISZU'
  banner.receiveShadow=true
  front.add(banner)
  // Painted address and entrance numeral share one transparent stencil.
  const lettering=canvasMap(1024,256,c=>{
    c.fillStyle='#302b27';c.textAlign='center';c.textBaseline='middle'
    c.font='900 179px Arial';c.fillText('43',128,133,236)
    c.font='bold 92px Arial';c.fillText('Łucznicza 37-43',640,134,746)
  })
  const stencil=new THREE.BufferGeometry()
  stencil.setAttribute('position',new THREE.Float32BufferAttribute([
    -1.93,3.98,2.72,-.99,3.98,2.72,-.99,4.92,2.72,-1.93,4.92,2.72,
    8.06,5.68,.126,11.58,5.68,.126,11.58,6.85,.126,8.06,6.85,.126
  ],3))
  stencil.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,.25,0,.25,1,0,1,.25,0,1,0,1,1,.25,1],2))
  stencil.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  front.add(new THREE.Mesh(stencil,new THREE.MeshStandardMaterial({map:lettering,alphaTest:.42,roughness:.97})))
  // Rounded lighting on small balcony blooms. A single shared eight-face
  // mesh on touch devices avoids swapping geometry in the middle of a pinch.
  const flowerShape=interiorScale<1?new THREE.OctahedronGeometry(1.13,0):new THREE.IcosahedronGeometry(1,0)
  const petals=flowerShape.attributes.position
  const petalTone=new THREE.BufferAttribute(new Float32Array(petals.count*3),3)
  for(let i=0;i<petals.count;i++){
    const y=petals.getY(i)
    const light=.94+.21*y
    petalTone.setXYZ(i,light+.045*y,light,light-.065*y)
    flowerShape.attributes.normal.setXYZ(i,petals.getX(i),y,petals.getZ(i))
  }
  flowerShape.setAttribute('color',petalTone)
  const flowerMat=new THREE.MeshLambertMaterial({vertexColors:true})
  for(const s of [1,-1]){
    const detail=s===1?front:back
    const z=s===1?0:-13
    for(let f=0;f<12;f++){
      const y=f*floorHeight
      for(let i=0;i<18;i++){
        const x=(i-8.5)*3.2+(i<9?-3.2:3.2)
        if(s===1&&bays.some(b=>Math.abs(x-b)<2.6))continue
        const balcony=(i%5===2||i===8||i===9)&&f>0
        // Slightly uneven weathering without breaking the vertical colour bands.
        const plaster=new THREE.Color(balcony?0xcbbd91:elevationColor(x,f))
        const finishSeed=flatStyle(x,y,z)
        const damp=f<2 ? .04*(2-f) : 0
        plaster.multiplyScalar(.94+.006*(finishSeed%16)-damp)
        // Patches of old, more porous render pick up dust near the base.
        if((finishSeed&112)===32){
          plaster.r*=.976
          plaster.g*=.946
          plaster.b*=.905
        }
        box(x,y+floorHeight/2,z,slabW,slabH,.115,plaster,panels[+balcony])
        windowUnit(x,y+windowY,z+s*.074,s,openingWidth(balcony),windowH,false,s===1&&i===10&&f===7)
        if(balcony){
          const fiszu=s===1&&f===7&&i===9
          if(fiszu){
            banner.position.set(x,y+.54,z+1.714)
            // The four eyelets sit 44 texels in from the cloth edges.
            // Loop the top cords over the handrail and hook the hem under the slab.
            for(const a of [-1,1]){
              const u=x+a*1.408
              box(u,y+1.24,z+1.764,.026,.214,.026,0x594734)
              box(u,y+1.343,z+1.622,.026,.026,.31,0x594734)
              box(u,y+1.26,z+1.48,.026,.171,.026,0x594734)
              for(const h of [1.143,-.083]){
                box(u,y+h,z+1.71,.033,.031,.13,0x594734)
                box(u,y+h,z+1.77,.057,.048,.045,0x92704a)
              }
              box(u,y-.083,z+1.57,.026,.026,.21,0x594734)
              box(u,y-.035,z+1.478,.026,.109,.026,0x594734)
            }
          }
          box(x,y+.1,z+s*.79,3.15,.2,1.64,0x99978c,render)
          // Recessed loggias have pale slab edges, a chartreuse apron and a
          // slim open band between the apron and the galvanised handrail.
          // Sun fading differs per flat without changing the layout seed.
          const fade=((i*19+f*f*7+i*f+3*s)%17)/68
          const shield=new THREE.Color((i+f*7)%11===0?0xe9e5d4:i%2?0x99a54c:0xa8b25e)
          box(x,y+.606,z+s*1.52,apronWidth,.76,.082,shield.lerp(fadedPaint,fade),parapet)
          // Uneven concrete repairs, metal flashing and drainage below each
          // balcony. Keep the existing instance batches and the layout seed.
          const lip=new THREE.Color(ivory).multiplyScalar(.79+.018*(finishSeed%12))
          box(x,y+.106,z+s*1.618,3.16,.174,.046,lip,render)
          box(x,y+.2,z+s*1.63,3.16,.022,.073,0x868379)
          if(s===1&&f<=8&&!fiszu){
            const outlet=x+(i%2?1.24:-1.24)
            box(outlet,y+.17,z+1.697,.105,.065,.18,0x857a66)
            box(outlet,y+.17,z+1.79,.084,.044,.008,0x35312c)
            box(outlet,y+.081,z+1.644,.087,.113,.008,0x998267,stone)
          }
          box(x,y+.996,z+s*1.52,2.98,.034,.105,0x99978c)
          // A few owners have fitted sliding panes within the balcony reveal.
          if((i*3+f*5)%13===2){
            box(x,y+1.94,z+s*1.43,2.93,1.63,.036,0x80999e,windows[(i+f)%4])
            for(const a of [-1.42,-.49,.49,1.42])box(x+a,y+1.95,z+s*1.467,.047,1.72,.05,ivory)
            box(x,y+1.11,z+s*1.46,2.97,.057,.06,ivory)
          }
          if(f===11)box(x,H+.06,z+s*.79,3.17,.16,1.64,peach,render)
          for(const a of [-1,1]){
            const cheek=f>=10?peach:f<4?lemon:0xeee2ba
            box(x+a*cheekCentre,y+1.54,z+s*.81,cheekWidth,2.68,1.5,cheek,render)
            box(x+a*cheekCentre,y+1.54,z+s*1.577,.124,2.68,.04,cheek)
          }
          box(x,y+1.27,z+s*1.52,3.06,.055,.065,dark)
          for(const k of [-1,0,1])box(x+k*postOffset,y+.74,z+s*1.58,.032,1.09,.04,0x85836e)
          if(s===1&&f<=5&&(i+f*3)%4===0){
            for(const a of [-1,1])box(x+a*1.43,y+2.32,1.16,.025,.78,.026,dark)
            box(x,y+1.94,1.16,2.88,.012,.012,dark)
            for(let k=0;k<3;k++){
              const u=x-.87+.83*k, h=.58+.09*((k+f)%4)
              const cloth=[0xe7dcbf,0x53789a,0xb14640,0x97aaa3][(k+i+f)%4]
              towels.setMatrixAt(towels.count,new THREE.Matrix4().makeScale(.69,h,1).setPosition(u,y+1.94-h/2,1.16))
              towels.setColorAt(towels.count++,new THREE.Color(cloth))
              for(const a of [-1,1])box(u+.29*a,y+1.95,1.19,.031,.102,.033,0xb98251)
            }
          }
          if(rand()<.24&&!fiszu){
            box(x-.66,y+1.24,z+s*1.65,1.13,.21,.23,0x945139)
            box(x-.66,y+1.335,z+s*1.65,1.19,.048,.274,0xb16b4b)
            for(let k=0;k<8;k++){
              const u=x-1.11+k*.13,v=y+1.39+rand()*.105
              const green=pick([0x384831,0x57623a,0x74904c])
              petal(u,v-.07,z+s*1.65,.122,.111,green)
              if(f>5)continue
              for(let j=0;j<7;j++){
                const a=j*2.4+k
                petal(u+.105*Math.cos(a),v-.055+.078*Math.sin(a),z+s*(1.71+.068*Math.sin(j)),.053,.032,green)
                if(j<4)petal(u+.046*Math.cos(a),v+.064+.026*Math.sin(a),z+s*(1.69+.044*Math.sin(j)),.04,.037,(i+f)%2?0xf44555:0xff9baf)
              }
            }
          }
        }
      }
      if(s===-1)for(const a of [-1,1]){
        box(a*1.6,y+1.44,z,3.17,2.85,.11,pick(panel),render)
        windowUnit(a*1.6,y+1.61,z-.074,s,1.88,1.49)
      }
      for(const a of [-1,1])box(a*17.65,y+(f ? .09:.21),z+s*.075,28.74,f ? .18:.42,.06,f?elevationColor(a*17.65,f):0xa25b42,render)
    }
    batch(detail)
    const flowers=new THREE.InstancedMesh(flowerShape,flowerMat,blooms.length)
    blooms.forEach((m,i)=>{flowers.setMatrixAt(i,m);flowers.setColorAt(i,hues[i])})
    flowers.receiveShadow=true
    detail.add(flowers)
    blooms.length=hues.length=0
  }
  const stairGroups:THREE.Group[]=[]
  // From within the footprint's width, the solid shell hides the opposite
  // elevation. Keep both at corners, above the roof and inside the building.
  // Long facades have bounding spheres that overlap the whole courtyard.
  // Limit only the non-casting detail groups. Keep slabs and walls for shadows.
  const extent=new THREE.Vector3(34,H+2,3)
  const frontBox=new THREE.Box3(new THREE.Vector3(-34,-2,-2),extent)
  const backBox=new THREE.Box3(new THREE.Vector3(-34,-2,-16),new THREE.Vector3(34,H+2,-11))
  function updateFacade(eye:THREE.Vector3,view?:THREE.Frustum){
    // world.ts switches stairwell lighting at the same time as the street lamps.
    reflectionStrength.value=stairFront.emissive.r<.5 ? 1 : (stairFront.emissiveIntensity>1 ? .16 : .53)
    roofDetails.visible=eye.y>roofY-1
    const sheltered=Math.abs(eye.x)<31&&eye.y>=0&&eye.y<H-.2
    const inFlat=eye.x< -3.4&&eye.x> -16&&eye.y>8.8*floorHeight&&eye.y<10.2*floorHeight
    const inCore=(Math.abs(eye.x)<3.5||inFlat)&&eye.z<.5&&eye.z> -9.8
    for(let i=0;i<stairGroups.length;i++){
      const delta=eye.y-(i*3+1.5)*floorHeight
      stairGroups[i].visible=inCore?Math.abs(delta)<floorHeight*2.85:i===0&&eye.z> -4&&Math.abs(eye.x)<35
    }
    back.visible=(!sheltered||eye.z<.3)&&(!view||view.intersectsBox(backBox))
    front.visible=(!sheltered||eye.z> -13.3)&&(!view||view.intersectsBox(frontBox))
  }
  function lamp(y:number,z:number){
    box(0,y-.045,z,1.08,.09,.28,dark)
    box(0,y-.106,z,.98,.088,.22,0xffefbf,glow)
    for(const a of [-1,1])box(a*.46,y-.11,z,.025,.096,.23,chrome)
  }
  // One enamel atlas for all landings. Keep one mesh per three floors
  // so the existing stair visibility test still removes distant floors.
  const plates=document.createElement('canvas')
  plates.width=2048*interiorScale;plates.height=1024*interiorScale
  const pen=plates.getContext('2d',{willReadFrequently:true})!
  pen.scale(interiorScale,interiorScale)
  const enamel=new THREE.CanvasTexture(plates)
  enamel.colorSpace=THREE.SRGBColorSpace;enamel.anisotropy=2
  const signMaterial=new THREE.MeshBasicMaterial({map:enamel})
  const plateCells=new Map<string,number>()
  const signs=new Map<THREE.Object3D,{p:number[],uv:number[],indices:number[]}>()
  function enamelPlate(x:number,y:number,z:number,w:number,h:number,lines:string[],bg:string,fg:string,angle=0){
    const key=[bg,fg,...lines].join('|')
    const cell=plateCells.get(key)??plateCells.size
    const u=(cell%8)*256,v=Math.floor(cell/8)*128
    const width=Math.min(240,Math.round(112*w/h)),height=Math.min(112,Math.round(240*h/w))
    if(!plateCells.has(key)){
      plateCells.set(key,cell)
      pen.save();pen.translate(u+8,v+8)
      pen.fillStyle=bg;pen.fillRect(-8,-8,256,128)
      const sheen=pen.createLinearGradient(0,0,0,height)
      sheen.addColorStop(0,'#ffffff3b');sheen.addColorStop(.38,'#ffffff02');sheen.addColorStop(1,'#00000035')
      pen.fillStyle=sheen;pen.fillRect(0,0,width,height)
      pen.strokeStyle=fg;pen.lineWidth=1.6;pen.strokeRect(4,4,width-8,height-8)
      for(const pin of [10,width-10]){
        pen.fillStyle='#171916';pen.beginPath();pen.arc(pin,height/2,2.4,0,Math.PI*2);pen.fill()
        pen.fillStyle='#ddd7b8';pen.fillRect(pin-1.6,height/2-1.6,3,1)
      }
      pen.textBaseline='middle';pen.textAlign='center';pen.fillStyle=fg
      const lh=(height-10)/lines.length
      pen.font='bold '+Math.round(lh*.88)+'px Arial'
      lines.forEach((s,i)=>pen.fillText(s,width/2,5+lh*(i+.54),width-30))
      pen.restore()
    }
    let buf=signs.get(parent)
    if(!buf){buf={p:[],uv:[],indices:[]};signs.set(parent,buf)}
    const i=buf.p.length/3,dx=Math.cos(angle)*w/2,dz=-Math.sin(angle)*w/2
    for(const row of [0,1])for(const side of [-1,1]){
      buf.p.push(x+side*dx,y+(.5-row)*h,z+side*dz)
      buf.uv.push((u+8+(side>0?width:0))/2048,1-(v+8+row*height)/1024)
    }
    buf.indices.push(i,i+2,i+1,i+2,i+3,i+1)
  }
  function flat(x:number,y:number,z:number,n:number){
    const a=Math.sign(x), col=pick([0x86593e,0x603e2e,0x7d5037,0x69523c])
    box(x,y+1.05,z,.14,2.1,1.1,0x362a23,paint)
    box(x-.04*a,y+1.02,z,.09,2.04,.94,col,paint)
    for(const i of [-1,1])box(x-.09*a,y+1.02,z+i*.38,.015,1.88,.022,0x493326)
    for(const i of [.13,.86,1.94])box(x-.09*a,y+i,z,.015,.022,.78,0x493326)
    box(x-.1*a,y+.99,z-.34,.038,.2,.05,chrome)
    box(x-.14*a,y+1.04,z-.29,.06,.025,.14,chrome)
    box(x-.1*a,y+1.49,z,.02,.034,.034,dark)
    // Woven doormats and worn brass threshold strips.
    box(x-.42*a,y+.013,z,.54,.022,.84,[0x735139,0x495346,0x834c38][n%3],paint)
    box(x-.13*a,y+.02,z,.054,.03,.98,0xb29b70)
    for(const edge of [-1,1])box(x-.42*a,y+.026,z+edge*.35,.51,.006,.02,0xc3a475)
    box(x-.09*a,y+1.34,z-.64,.046,.09,.06,ivory)
    enamelPlate(x-.102*a,y+1.73,z,.188,.104,[String(n)],'#2e312d','#f3d9a1',-a*Math.PI/2)
  }
  for(let f=0;f<12;f++){
    if(f%3===0){
      const floors=new THREE.Group()
      ;(f===0?scene:upperFloors).add(floors)
      stairGroups.push(floors);parent=floors
    }
    const y=f*floorHeight
    box(0,y-.09,-1.7,6.8,.18,3.4,0xbfb8a7,landing,true)
    lamp(y+2.7,-1.9)
    for(const a of [-1,1]){
      // Front returns, buttresses beside stairs and gloss-painted skirting.
      box(a*2.59,y+1.44,-4.84,1.62,2.88,2.88,plaster,render,true)
      box(a*2.59,y+.64,-3.39,1.62,1.28,.026,dado,paint)
      box(a*2.59,y+1.28,-3.38,1.62,.043,.03,stripe)
      box(a*2.59,y+.055,-3.37,1.62,.11,.05,dark)
      box(a*3.35,y+1.44,-1.7,.1,2.88,3.4,plaster,render)
      box(a*3.29,y+.64,-1.7,.025,1.28,3.4,dado,paint)
      box(a*3.28,y+1.28,-1.7,.025,.045,3.4,stripe)
      box(a*3.27,y+.054,-1.7,.04,.108,3.4,dark)
      flat(a*3.23,y,-1.85,f*4+(a===1?2:1))
      box(a*1.77,y+1.44,-4.84,.025,2.88,2.88,dado,wall)
      box(a*2.15,y+.655,-.23,2.5,1.31,.03,dado,wall)
      box(a*2.15,y+.055,-.26,2.5,.11,.04,dark)
      box(a*2.15,y+1.32,-.24,2.5,.04,.03,stripe)
    }
    if(f){
      box(0,y+1.44,-.11,1.8,2.88,.24,ivory,render,true)
      // Exterior glazing is on the projecting bay.
      windowUnit(0,y+1.58,-.26,-1,1.61,1.88,true)
      box(0,y+.275,-.23,1.8,.55,.03,dado,wall)
      box(0,y+.055,-.26,1.8,.11,.04,dark)
      // Cast iron radiator beneath the stair window with exposed feed pipes.
      for(const t of [.18,.43])box(.04,y+t,-.347,1.62,.043,.045,0xaaa590)
      for(let i=-8;i<=8;i++)box(i*.076,y+.31,-.365,.058,.334,.14,0xbfb9a4,paint)
      box(.81,y+1.44,-.344,.035,2.88,.035,ivory)
      box(.728,y+.43,-.35,.065,.066,.065,0x785734)
    }
    // Lift on the main landings, with ribbed glass and enamel number plates.
    const liftX=2.49
    box(liftX,y+1.11,-3.346,1.22,2.22,.094,0x293535)
    box(liftX,y+1.095,-3.273,1.075,2.13,.061,0x416258,paint)
    box(liftX,y+1.055,-3.234,.024,2.095,.019,0x182925)
    for(const side of [-1,1]){
      const x=liftX+side*.263
      box(x,y+1.484,-3.225,.184,.67,.031,0x1d2827)
      box(x,y+1.484,-3.205,.132,.608,.016,0x94a5a0,frosted)
      box(x,y+.158,-3.228,.471,.231,.031,0x99978c,stone)
      for(let j=0;j<4;j++)box(x,y+.428+.044*j,-3.224,.27,.021,.022,dark)
    }
    box(1.807,y+1.235,-3.288,.123,.285,.134,chrome)
    box(1.807,y+1.228,-3.209,.077,.077,.036,0xffb655,glow)
    box(liftX,y+.021,-3.169,1.24,.04,.32,chrome)
    enamelPlate(liftX,y+2.406,-3.329,.96,.29,['WINDA   •   '+(f||'P')],'#243e39','#fff3d4')
    if(f)enamelPlate(-2.44,y+1.69,-3.32,.46,.49,[f?String(f):'P'],'#2d4d47','#fff2c8')
    if(!f){
      const sheet=document.createElement('canvas')
      sheet.width=768;sheet.height=640
      const ink=sheet.getContext('2d')!
      ;['Łysy z 9','Fiszu Szatan','Benio z 1 tu był','Zete','Kaczy','Ems'].forEach((tag,i)=>{
        ink.save();ink.translate([28,260,32,390,45,470][i],[124,206,337,403,547,569][i])
        ink.rotate([-.14,.052,-.08,.12,-.2,-.12][i])
        ink.font='italic 900 '+[99,83,84,108,116,94][i]+'px cursive'
        ink.fillStyle=['#132234','#862c29','#181619'][i%3]
        ink.fillText(tag,0,0,i===2?670:i===1?476:i===5?255:340)
        ink.fillRect(7,12,Math.min(257,tag.length*42),5)
        for(let j=0;j<4;j++)ink.fillRect(18+j*34,13,2,7+14*Math.sin(i+j)**2)
        ink.restore()
      })
      const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace
      const tags=new THREE.Mesh(new THREE.PlaneGeometry(1.46,1.18),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
      tags.position.set(-2.56,.69,-3.334);scene.add(tags)
      for(let j=0;j<16;j++){
        const x=(j%2?1:-1)*(.97+Math.abs(Math.sin(j*3.1))*1.6),z=-.47-(j*1.173)%2.52
        box(x,.025,z,.065,.016,.018,ivory)
        box(x+.041,.025,z,.022,.017,.018,0xbc7d36)
      }
      for(const x of [-2.84,1.34,2.38]){
        const glass=x<0?0x21482e:0x5c311c
        box(x,.074,-.74,.117,.117,.254,glass)
        box(x,.074,-.57,.061,.061,.104,glass)
        box(x,.074,-.74,.12,.12,.12,0xe3c68a)
      }
    }
    if(!f){
      box(-3.104,1.04,-1.85,.048,2.06,1.04,0x32534b,paint)
      enamelPlate(-3.07,1.56,-1.85,.91,.39,['↓ PIWNICA','BILARD  •  KLUB'],'#173630','#ffd383',Math.PI/2)
      box(-3.01,.92,-2.16,.11,.08,.19,0xe6be78)
    }
    if(!f)enamelPlate(-2.44,y+2.12,-3.32,1.48,.57,['↓ PIWNICA    •    BILARD','7  DOMÓWKA    /    9  TV'],'#27443e','#ffe6ab')
    if(f===7)enamelPlate(-2.44,y+1.15,-3.32,1.18,.31,['← DOMÓWKA  29'],'#743353','#ffe5be')
    if(f===9)enamelPlate(-2.44,y+1.15,-3.32,1.08,.291,['←  MIESZKANIE 37'],'#864032','#fff2dc')
    if(f===11)enamelPlate(-2.44,y+1.15,-3.32,1.08,.291,['POCZTA    45–46'],'#864032','#fff2dc')
    if(f===11) {
      box(-.91,y+.51,-3.4,1.82,1.02,.06,green,metal,true)
      break
    }
    const mid=y+1.44
    box(0,mid-.09,-7.54,6.8,.18,2.52,0xbfb8a7,landing,true)
    lamp(mid+2.7,-7.43)
    box(0,mid+1.44,-8.75,6.8,2.88,.1,plaster,render)
    box(0,mid+.64,-8.69,6.8,1.28,.04,dado,paint)
    box(0,mid+1.28,-8.67,6.8,.045,.04,stripe)
    box(0,mid+.052,-8.65,6.8,.104,.05,dark)
    for(const a of [-1,1]){
      box(a*3.35,mid+1.44,-7.54,.1,2.88,2.52,plaster,render)
      box(a*3.29,mid+.64,-7.54,.03,1.28,2.52,dado,paint)
      flat(a*3.23,mid,-7.52,f*4+(a===1?4:3))
      box(a*2.59,mid+.64,-6.29,1.62,1.28,.03,dado,paint)
      box(a*2.59,mid+1.28,-6.3,1.62,.045,.03,stripe)
      box(a*2.03,mid+1.44,-8.57,.072,2.88,.072,ivory)
      box(a*2.03,mid+.47,-8.57,.102,.06,.102,dark)
      const base=a<0?y:mid
      // One continuous collision plane per flight. Its top rises 1.44 m over
      // 2.88 m, matching the eight visible steps without catching the capsule.
      const tilt=-a*Math.atan(.5)
      solid(a*.92,base+.72-.09*Math.cos(tilt),-4.84-.09*Math.sin(tilt),
        1.72,.18,Math.hypot(2.88,1.44),tilt)
      for(let i=0;i<8;i++){
        const z=-4.84+a*(i-3.5)*.36,top=base+(i+1)*.18
        box(a*.92,top-.155,z,1.72,.31,.36,0xb3ada0,tread)
        box(a*.92,top-.018,z-a*.171,1.72,.036,.034,0xe2d6be,stone)
        box(a*.92,top-.059,z-a*.181,1.72,.038,.008,0x655f53)
        box(a*.115,top+.447,z,.036,.94,.037,green)
        box(a*.115,top+.23,z,.047,.042,.41,green,metal,false,-a*Math.atan(.5))
      }
      box(a*.92,base+.605,-4.84,1.72,.14,3.21,plaster,render,false,-a*Math.atan(.5))
      box(a*.115,base+1.73,-4.84,.081,.072,3.25,0x522d22,paint,false,-a*Math.atan(.5))
    }
    solid(0,y+1.44,-4.84,.27,2.88,2.88)
    box(0,mid+1.08,-8.575,1.17,2.16,.19,dark)
    box(0,mid+1.03,-8.46,.92,2.06,.07,0x747f7c,paint)
    box(0,mid+1.46,-8.415,.25,.49,.032,dark)
    box(0,mid+1.46,-8.39,.186,.43,.026,0x435559,glass)
    box(.32,mid+1.04,-8.375,.049,.46,.085,chrome)
    box(.78,mid+1.25,-8.63,.105,.23,.087,chrome)
    box(.78,mid+1.25,-8.58,.058,.058,.026,0x882919)
    enamelPlate(-.99,mid+1.58,-8.652,.53,.27,['POMIESZCZ.','TECHNICZNE'],'#f1e8c9','#272e2f')
    if(f%3===2)batch()
  }
  batch()
  for(const [group,buf] of signs){
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(buf.p,3))
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(buf.uv,2))
    geo.setIndex(buf.indices)
    group.add(new THREE.Mesh(geo,signMaterial))
  }
  scene.add(upperFloors)
  parent=scene
  // The terrain extends beneath the whole building at y=0.
  box(0,.01,-1.7,6.79,.02,3.4,0xbfb8a7,landing)
  // Ribbed rubber mat and a worn aluminium threshold in the entry reveal.
  box(0,.026,-.622,1.71,.012,.88,0x353330)
  for(let i=-9;i<=9;i++)box(0,.035,-.622+i*.043,1.67,.008,.021,0x524f45)
  box(0,.025,-.105,1.78,.018,.112,chrome)
  for(const z of [-.134,-.109,-.084])box(0,.035,z,1.74,.005,.006,dark)
  box(0,-.015,-6.1,6.79,.08,5.4,0x6a645c,landing)
  box(.92,.65,-3.44,1.72,1.3,.1,dado,wall,true)
  box(.92,1.316,-3.44,1.74,.052,.152,0x55534b,stone)
  box(.05,.65,-3.445,.13,1.3,.104,green)
  box(.93,.65,-3.375,1.17,.92,.035,0x3c4740)
  for(const s of [-1,1]){
    box(.93+s*.282,.65,-3.35,.551,.875,.033,0x7d877f,wall)
    box(.93+s*.08,.65,-3.32,.025,.11,.034,dark)
    for(let j=0;j<5;j++)box(.93+s*.282,.98-j*.034,-3.329,.38,.012,.014,dark)
  }
  plaque(.65,.62,-3.328,.25,.115,['GAZ'],'#dfbc61','#201e18')
  box(0,H-.09,-1.7,6.8,.18,3.4,plaster,render)
  batch()
  // Exterior boot scraper, set just above the paving. Use the existing
  // metal batch and leave the walking surface and door sweep unchanged.
  box(0,.028,.79,1.08,.014,.58,0x282521)
  for(const a of [-1,1]){
    box(.53*a,.039,.79,.023,.02,.59,0x645849)
    box(0,.039,.79+.285*a,1.04,.02,.02,0x645849)
  }
  for(let i=-10;i<=10;i++)box(i*.05,.039,.79,.013,.012,.55,i%3?0x777368:0x62584e)
  for(let i=-3;i<=3;i++)box(0,.045,.79+i*.078,1.04,.008,.012,0x827c6f)
  // Painted vestibule, cantilevered concrete canopy and post boxes.
  box(0,2.64,-.1,1.8,.48,.24,0x897f70,render,true)
  // The stair bay already fills the space above 2.61 m. Extend the
  // canopy out past that overhang so the flashing and braces are visible.
  box(0,2.572,1.53,4.36,.076,2.98,0xaba493,render)
  solid(0,2.572,1.53,4.36,.076,2.98)
  box(0,2.629,2.828,4.45,.04,.48,0x535754)
  box(0,2.572,3.051,4.45,.084,.034,0x6a6c64)
  box(0,2.523,2.978,4.32,.022,.03,0x49493e)
  lamp(2.534,.89)
  for(const a of [-1,1]){
    box(a*1.65,1.31,.154,1.49,2.62,.142,0xaeb886,channel)
    box(a*.947,1.2,.09,.093,2.4,.34,green)
    box(a*2.06,2.295,.905,.089,.092,1.45,green,metal,false,-.35)
    box(a*2.06,2.052,.247,.155,.253,.044,green)
    for(const y of [1.968,2.136])box(a*2.06,y,.277,.034,.034,.022,chrome)
    box(a*1.65,.175,.237,1.49,.35,.05,0x554f48,stone)
  }
  box(0,2.44,.09,1.99,.081,.34,green)
  // Solid enamel sign backs close the gap behind the address plates.
  box(1.51,1.85,.229,.926,.646,.016,0x14273b)
  box(-1.64,1.77,.229,.816,.326,.014,0x233a31)
  plaque(1.51,1.85,.238,.92,.64,['Łucznicza','43'],'#173d68','#faf4dc')
  plaque(-1.64,1.77,.237,.81,.32,['KLATKA  I','m. 1 – 46'],'#374b43','#efe8d4')
  box(1.31,1.19,.286,.33,.52,.11,dark)
  box(1.31,1.19,.347,.302,.493,.026,chrome)
  for(let i=0;i<5;i++)box(1.31,1.388-i*.014,.362,.18,.006,.006,dark)
  for(let i=0;i<12;i++)box(1.31+(i%3-1)*.067,1.215-Math.floor(i/3)*.06,.371,.048,.04,.021,dark)
  plaque(1.31,1.28,.364,.208,.057,['43'],'#381c18','#ff8550')
  for(let a of [-1,1]){
    box(a*1.99,1.227,-.336,1.92,1.3,.194,dark,metal,true)
    for(let i=0;i<24;i++){
      const x=a*1.99+(i%6-2.5)*.313,y=.765+Math.floor(i/6)*.31
      box(x,y,-.44,.301,.303,.043,pick([0x80918b,0x868e8b,0x9c9b8c]),paint)
      box(x,y+.082,-.466,.228,.029,.012,dark)
      box(x-.056,y-.032,-.468,.106,.039,.011,ivory)
      box(x+.094,y-.056,-.471,.027,.027,.022,dark)
    }
  }
  box(-2.51,1.57,-3.34,1.03,1.25,.092,0x633f25)
  box(-2.51,1.57,-3.284,.94,1.15,.027,0xb99464)
  plaque(-2.51,2,-3.262,.84,.136,['OGŁOSZENIA'],'#e7d9bb','#292821')
  plaque(-2.7,1.59,-3.262,.42,.49,['UWAGA!','Przerwa','w dostawie','ciepłej wody','8.00 – 14.00'],'#efead4','#40312a')
  plaque(-2.25,1.49,-3.262,.34,.43,['Cisza','nocna','22 – 6'],'#e7dbbd','#3e3542')
  batch()
  const door=new THREE.Group()
  door.position.set(-.9,0,.026)
  scene.add(door)
  const steel=new THREE.MeshStandardMaterial({color:0x729e87,roughness:.58})
  const wireMap=canvasMap(256,256,c=>{
    c.fillStyle='#cee1d6a0';c.fillRect(0,0,256,256)
    c.strokeStyle='#25312bd9';c.lineWidth=.85
    c.beginPath()
    for(let i=-256;i<=512;i+=12){
      c.moveTo(i,0);c.lineTo(i+256,256)
      c.moveTo(i,0);c.lineTo(i-256,256)
    }
    c.stroke()
    c.strokeStyle='#394943da';c.lineWidth=7;c.strokeRect(0,0,256,256)
  })
  const wired=new THREE.MeshStandardMaterial({map:wireMap,color:0x92aba1,transparent:true,opacity:.63,depthWrite:false})
  const handle=new THREE.MeshStandardMaterial({color:chrome,metalness:.4})
  const leaves=new Map<THREE.Material,THREE.Matrix4[]>()
  function leaf(x:number,y:number,z:number,w:number,h:number,d:number,m=steel){
    if(!leaves.has(m))leaves.set(m,[])
    leaves.get(m)!.push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
  }
  leaf(.9,1.70,0,1.67,1.24,.022,wired)
  leaf(.9,.53,0,1.79,1.04,.067)
  // Pressed sheet-metal door panel and the lock escutcheon move with the leaf.
  for(const a of [-1,1]){
    for(const x of [.15,1.65])leaf(x,.672,a*.04,.025,.66,.019)
    for(const y of [.344,1])leaf(.9,y,a*.04,1.48,.022,.019)
    leaf(1.6,.742,a*.055,.078,.115,.024,handle)
  }
  for(const y of [.22,1.125,2.19])leaf(.01,y,.063,.056,.147,.053,handle)
  for(const a of [-1,1]){
    leaf(.9,.162,a*.038,1.65,.23,.012,handle)
    leaf(1.6,1.116,a*.054,.118,.614,.031)
    for(const x of [.126,1.674])for(const y of [.082,.244])leaf(x,y,a*.047,.016,.016,.007)
  }
  for(const x of [.046,.9,1.749])leaf(x,1.44,0,.088,1.89,.089)
  for(const y of [.51,1.055,1.99,2.347])leaf(.9,y,0,1.79,.084,.085)
  for(const a of [-1,1]){
    leaf(1.6,1.12,a*.139,.041,.5,.044,handle)
    for(const y of [.892,1.347])leaf(1.6,y,a*.078,.04,.041,.132,handle)
  }
  for(const [material,parts] of leaves){
    const mesh=new THREE.InstancedMesh(cube,material,parts.length)
    parts.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.castShadow=material!==wired;mesh.receiveShadow=true;door.add(mesh)
  }
  return {door,floorHeight,upperFloors,updateFacade}
}
