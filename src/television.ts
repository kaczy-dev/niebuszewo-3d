// Original local football broadcast, shared by the tuning preview and CRT.
export function broadcast(c:CanvasRenderingContext2D,time:number,signal=1){
 const {width:w,height:h}=c.canvas
 c.save();c.scale(w/320,h/220)
 const rect=(x:number,y:number,a:number,b:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 rect(0,0,320,220,'#2f5945')
 for(let i=0;i<10;i++)rect(10+i*30,26,30,168,i%2?'#498150':'#518c57')
 c.strokeStyle='#dbebbe';c.lineWidth=1.5
 c.strokeRect(10,26,300,168);c.strokeRect(10,66,45,88);c.strokeRect(265,66,45,88)
 c.beginPath();c.arc(160,110,28,0,Math.PI*2);c.stroke()
 rect(159,26,2,168,'#dbebbe')
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const x=160+side*(i===0?135:25+i*14)+Math.sin(time+i)*17
   const y=110+Math.cos(i*3+time)*21+(i===0?0:(i-2.5)*30)
   rect(x-5,y,13,4,'#22453a');rect(x-4,y-11,9,10,side<0?'#ab2637':'#2356a2')
   rect(x-3,y-16,6,6,'#ffe0a2');rect(x-3,y-17,6,2,'#432a22')
  }
 }
 rect(157+96*Math.sin(time),107+31*Math.cos(time*2.7),6,6,'white')
 rect(0,0,320,21,'#152c47');rect(0,199,320,21,'#152c47')
 c.textAlign='left';c.font='bold 13px monospace';c.fillStyle='#ffde83'
 c.fillText('ŁUCZNICZA  1 : 0  TARCZOWA',9,15)
 c.fillText('TV 37',267,15);c.fillText('PUCHAR OSIEDLA    •    SZCZECIN 1996',12,214)
 for(let i=0;i<220;i+=2)rect(0,i,320,1,'#10132028')
 if(signal<1){
  const staticLevel=1-signal
  c.globalAlpha=staticLevel
  for(let i=0;i<220;i++){
   const offset=Math.sin(i*.05+time*5)*55*staticLevel
   rect(0,i,320,1,'#484846')
   for(let j=offset-60;j<320;j+=8){
    const value=Math.random()*255|0
    rect(j,i,8,1,'rgb('+value+','+value+','+value+')')
   }
  }
 }
 c.restore()
}
