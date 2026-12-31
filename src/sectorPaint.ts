type Sheet=HTMLCanvasElement|OffscreenCanvas
export function paintSector(make:(size:number)=>Sheet){
  let seed=11996
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function sheet(size:number,draw:(c:CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D)=>void){
    const canvas=make(size)
    const c=canvas.getContext("2d",{willReadFrequently:true})!
    draw(c)
    const image=c.getImageData(0,0,size,size),p=image.data
    for(let i=0;i<p.length;i+=4){
      const noise=(random()+random()-1)*21
      p[i]+=noise;p[i+1]+=noise;p[i+2]+=noise
    }
    return image
  }
  const facade=sheet(1024,c=>{
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      c.save();c.translate(col*256,row*256)
      c.beginPath();c.rect(0,0,256,256);c.clip()
      c.fillStyle=['#e3dfd4','#d9d4c8','#e5e0d3','#e6e2d9'][Math.floor(random()*4)]
      c.fillRect(0,0,256,256)
      c.fillStyle='#594d4037';c.fillRect(0,0,2,256);c.fillRect(0,0,256,3)
      c.fillStyle='#fff9eb89';c.fillRect(2,3,254,1.5)
      for(let i=0;i<60;i++){
        c.fillStyle='#5448390b';c.fillRect(random()*250,0,1+random()*5,random()*200)
      }
      const balcony=col===1
      // Discolouration from patched render, leaky joints and sill brackets.
      for(let j=0;j<68;j++){
        const x=random()*256,y=random()*256,r=4+random()**3*38
        const patch=c.createRadialGradient(x,y,0,x,y,r)
        patch.addColorStop(0,j%3?'#3c2a1516':'#fff4d334')
        patch.addColorStop(1,'#65594000')
        c.fillStyle=patch;c.fillRect(x-r,y-r,2*r,2*r)
      }
      for(const edge of [45,208])for(let i=0;i<11;i++){
        const trail=c.createLinearGradient(0,193,0,200+random()*54)
        trail.addColorStop(0,'#46281244');trail.addColorStop(1,'#40392700')
        c.fillStyle=trail;c.fillRect(edge+random()*18-9,193,random()*2+1,60)
      }
      const lintel=c.createLinearGradient(0,0,0,96)
      lintel.addColorStop(0,balcony?'#302413a9':'#49362321');lintel.addColorStop(1,'#44291700')
      c.fillStyle=lintel;c.fillRect(0,0,256,96)
      const fall=c.createLinearGradient(0,185,0,256)
      fall.addColorStop(0,'#34221383');fall.addColorStop(.19,'#523c272b');fall.addColorStop(1,'#49352800')
      c.fillStyle=fall;c.fillRect(44,185,170,71)
      // Recessed reveals, with a brighter return on the exposed side.
      c.fillStyle='#574f48';c.fillRect(44,42,168,146)
      c.fillStyle='#a8a398';c.beginPath()
      c.moveTo(212,42);c.lineTo(205,51);c.lineTo(205,184);c.lineTo(212,187);c.fill()
      c.fillStyle='#302c2996';c.fillRect(47,45,158,9)
      // Mirror the opening sash on selected panels, keeping the balcony axis.
      c.save()
      if((row*3+col)%5<2){c.translate(256,0);c.scale(-1,1)}
      const frame=random()<.15?'#927358':'#eee9df'
      c.fillStyle=frame;c.fillRect(51,50,154,137)
      for(const [x,w] of [[58,44],[108,92]]){
        const sky=c.createLinearGradient(0,56,0,181)
        sky.addColorStop(0,'#8fa6b6');sky.addColorStop(.61,'#526169');sky.addColorStop(.62,'#38423f');sky.addColorStop(1,'#2c3030')
        c.fillStyle=sky;c.fillRect(x,56,w,125)
        c.fillStyle='#18252c69'
        for(let i=0;i<w-8;i+=8)c.fillRect(x+i,124+7*Math.sin(i*.11+row),8,48)
        c.fillStyle='#f6ead239'
        for(let i=0;i<w-6;i+=9)for(let y=137;y<176;y+=10)c.fillRect(x+i,y,4,5)
        const curtain=random()
        if(curtain<.65){
          const end=curtain<.32?178:100
          for(let j=0;j<w;j+=3){
            c.fillStyle='rgba(242,233,212,'+(.34+.16*Math.cos(j*.55)+random()*.15)+')'
            c.fillRect(x+j,56,Math.min(3,w-j),end-56)
          }
        }
        // Houseplants behind the glass on selected deep windowsills.
        // Derive positions from the panel, preserving the seeded window mix.
        if(w===92&&!balcony&&(row*7+col)%3===0){
          const pot=x+22+row*14
          c.fillStyle='#192725c9'
          for(let n=-2;n<=2;n++){
            c.beginPath();c.ellipse(pot+n*4,158+1.6*n*n,3,10-n*n,-n*.51,0,Math.PI*2);c.fill()
          }
          c.fillStyle='#875c48';c.fillRect(pot-7,169,14,12)
          c.fillStyle='#bf8363';c.fillRect(pot-9,167,18,3)
          c.fillStyle='#f9e3ca52';c.fillRect(pot-6,171,2,8)
        }
        const reveal=c.createLinearGradient(0,56,0,85)
        reveal.addColorStop(0,'#10171eba');reveal.addColorStop(1,'#141e2400')
        c.fillStyle=reveal;c.fillRect(x,56,w,29)
        c.fillStyle='#141e2455';c.fillRect(x,56,4,125)
        c.fillStyle='#faf9ee77';c.fillRect(x-3,55,1,125)
        if(col===3&&row!==1){
          c.fillStyle='#d2c9b9';c.fillRect(x,56,w,45+row*12)
          c.fillStyle='#34271977'
          for(let y=60;y<101+row*12;y+=5)c.fillRect(x,y,w,1.3)
        }
        c.strokeStyle='#282c2e9c';c.lineWidth=1.5;c.strokeRect(x,56,w,125)
        if(w===44&&balcony){
          // A glazed door behind the railing instead of a second sill.
          c.fillStyle=frame;c.fillRect(x-5,144,w+10,31)
          c.fillStyle='#353f3f';c.fillRect(x,151,w,24)
          c.fillStyle='#392d27';c.fillRect(x+w+1,129,3,13)
          c.fillStyle='#d7c6a9';c.fillRect(x+w-6,130,10,3)
        }else if(w===44){
          const crossbar=row%2?97:90
          c.fillStyle='#24201d88';c.fillRect(x,crossbar+3,w,3)
          c.fillStyle=frame;c.fillRect(x,crossbar,w,4)
          c.fillStyle='#fff9e898';c.fillRect(x,crossbar,w,1)
        }
      }
      c.restore()
      c.fillStyle='#605c52';c.fillRect(43,187,172,6)
      c.fillStyle='#f8f2e1';c.fillRect(43,184,172,5)
      if(balcony){
        const recess=c.createLinearGradient(0,112,0,176)
        recess.addColorStop(0,'#211d1900');recess.addColorStop(1,'#211d196e')
        c.fillStyle=recess;c.fillRect(14,112,228,64)
        c.fillStyle='#373e3b';c.fillRect(14,150,228,5)
        c.fillStyle='#b8b4a2';c.fillRect(14,150,228,1)
        for(let i=15;i<246;i+=32)c.fillRect(i,153,3,88)
        c.fillStyle=['#a4a773','#a9afa4','#9b9e72','#979e91'][row];c.fillRect(14,174,228,69)
        for(let i=15;i<240;i+=6){
          c.fillStyle='#2928273a';c.fillRect(i,174,1.7,69)
          c.fillStyle='#fff7dd3c';c.fillRect(i+2,174,1,69)
        }
        const patina=c.createLinearGradient(0,174,0,240)
        patina.addColorStop(0,'#322b2455');patina.addColorStop(.21,'#fff6dc12')
        patina.addColorStop(.8,'#312a2108');patina.addColorStop(1,'#412c1e49')
        c.fillStyle=patina;c.fillRect(14,174,228,66)
        c.fillStyle='#575b51';c.fillRect(14,172,228,3)
        for(const post of [18,127,235])c.fillRect(post,151,3,89)
        for(const post of [18,127,235]){
          c.fillStyle='#35292084';c.fillRect(post+1,182,2,2);c.fillRect(post+1,230,2,2)
          c.fillStyle='#88432168';c.fillRect(post+2,232,1.6,8)
        }
        c.fillStyle='#cecabd';c.fillRect(9,240,238,11)
        c.fillStyle='#514c46';c.fillRect(9,251,238,5)
        // Runoff from the steel anchors stains the exposed concrete lip.
        // The sheltered edge gets only a faint wash, varying by floor.
        for(const x of [20,129,237]){
          const wet=(x+row)%3
          const runoff=c.createLinearGradient(0,240,0,251)
          runoff.addColorStop(0,wet?'#773815a8':'#5b513b54')
          runoff.addColorStop(1,'#75442100')
          c.fillStyle=runoff;c.fillRect(x-6,240,13,11)
          if(wet){
            c.fillStyle='#8c4d215e';c.fillRect(x,240,2,6+wet*2)
            c.fillStyle='#ffeed16b';c.fillRect(x-2,241,1,4+wet)
          }
        }
        // A striped towel folded over the bare railing. Bake its shadow and
        // creases into this panel without advancing the layout generator.
        if(row===1){
          c.fillStyle='#211a1559';c.fillRect(51,155,66,74)
          c.fillStyle='#c7bca4';c.fillRect(46,149,66,76)
          c.fillStyle='#506b79'
          for(const y of [156,160,209,215])c.fillRect(46,y,66,3)
          const folds=c.createLinearGradient(46,0,112,0)
          for(const x of [0,.28,.59,.78,1]){
            folds.addColorStop(x,'#28212573')
            if(x<1)folds.addColorStop(x+.08,'#fff3d852')
          }
          c.fillStyle=folds;c.fillRect(46,149,66,76)
          c.fillStyle='#fff9e99c';c.fillRect(46,149,66,2)
          c.fillStyle='#e3dac4';c.fillRect(46,222,66,1)
        }
        if(row!==1){
          c.fillStyle='#844632';c.fillRect(24,151,84,17)
          for(let j=0;j<80;j++){
            c.fillStyle=j%4?'#485a34':row===3?'#f0d7b6':'#b33143'
            c.beginPath();c.arc(28+random()*75,140+random()*13,random()*4+2,0,Math.PI*2);c.fill()
          }
        }
      }
      c.restore()
    }
  })
  const roof=sheet(256,c=>{
    c.fillStyle='#e2e0d9';c.fillRect(0,0,256,256)
    for(let i=0;i<256;i+=32){
      // Stagger the end laps and fade the strips independently.
      c.fillStyle=random()<.5?'#52463812':'#fffdf422';c.fillRect(i,0,32,256)
      const joint=14+Math.floor(random()*211)
      c.fillStyle='#43372d31';c.fillRect(i,joint,32,2)
      c.fillStyle='#fff9eb59';c.fillRect(i,joint+2,32,1)
      c.fillStyle='#423b3445';c.fillRect(i,0,2,256)
      c.fillStyle='#fffffc84';c.fillRect(i+2,0,1,256)
      for(let j=0;j<16;j++){
        c.fillStyle='#51473b12'
        c.fillRect(i+random()*3,random()*218,1+random()*4,5+random()*33)
      }
    }
    for(let i=0;i<54;i++){
      const x=24+random()*208,y=24+random()*208
      const weather=c.createRadialGradient(x,y,0,x,y,8+random()*16)
      weather.addColorStop(0,'#53452d21');weather.addColorStop(1,'#53452d00')
      c.fillStyle=weather;c.fillRect(x-24,y-24,48,48)
    }
  })
function canopyTexture(cutout:boolean){
 const pen=make(256).getContext("2d",{willReadFrequently:true})!
 let seed=43
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 if(!cutout){
  // Open pockets in the backing before drawing the fine foliage, leaving
  // individual leaves across the gaps. The far material ignores this alpha.
  pen.fillStyle='#686d63';pen.fillRect(0,0,256,256)
  pen.globalCompositeOperation='destination-out'
  pen.globalAlpha=.76
  for(let i=0;i<470;i++){
   const x=(i*97.81)%256,y=(i*43.91+i*i*.137)%256
   pen.beginPath();pen.ellipse(x,y,5+i%8,2+i%4,i*2.4,0,Math.PI*2);pen.fill()
  }
  pen.globalCompositeOperation='source-over';pen.globalAlpha=1
 }
 for(let i=0;i<96;i++){
  // Keep the entire leaflet (19 px spread + 6 px radius) clear of the
  // borders, including the first few mip levels used by distant trees.
  const angle=i*2.39996,r=Math.sqrt(random())*(78+14*Math.cos(angle*5))
  const u=cutout?128+Math.cos(angle)*r:random()*256
  const v=cutout?128+Math.sin(angle)*r:random()*256
  if(cutout){
   pen.strokeStyle='#594d2b';pen.lineWidth=1.1;pen.beginPath()
   pen.moveTo(128+Math.cos(angle)*r*.55,128+Math.sin(angle)*r*.55);pen.lineTo(u,v);pen.stroke()
  }
  for(let j=0;j<52;j++){
   const t=random()*6.283,d=Math.sqrt(random())*19,x=u+Math.cos(t)*d,y=v+Math.sin(t)*d
   const l=Math.round(101+random()*76+i*.5-d*.75+(cutout?(256-v)*.12+r*.22:0))
   pen.fillStyle='rgb('+l+','+(l+5)+','+(l-13)+')'
   pen.beginPath();pen.ellipse(x,y,3+random()*3,1+random()*1.7,t+random(),0,Math.PI*2);pen.fill()
  }
 }
 return pen.getImageData(0,0,256,256)
}
 return [facade,roof,canopyTexture(true),canopyTexture(false)]
}
