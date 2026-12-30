// A slightly off-centre thumb landing should not make a stationary player
// walk. Fade out this offset outside the thumb pad for a direct edge press.
export function stickOrigin(origin:{x:number,z:number},dx:number,dz:number,radius:number){
 const distance=Math.hypot(dx,dz)/radius
 const follow=Math.max(0,Math.min(1,(.54-distance)/.27))
 origin.x=dx*follow;origin.z=dz*follow
}

// Damp small cross-axis errors during a straight run, leaving diagonals
// and low-speed precision movement untouched. Preserve radial speed.
export function readStick(input:{x:number,z:number},dx:number,dz:number,radius:number){
 const length=Math.hypot(dx,dz)
 const radial=Math.min(1,Math.max(0,(length/radius-.12)/.88))
 if(!radial){input.x=input.z=0;return}
 const strength=radial*(.69+.31*radial)
 const assist=Math.max(0,(radial-.5)*2)
 const minor=Math.min(Math.abs(dx),Math.abs(dz))/length
 const trim=1-assist*Math.max(0,Math.min(1,(.2-minor)/.14))
 if(Math.abs(dx)<Math.abs(dz))dx*=trim
 else dz*=trim
 const factor=strength/Math.hypot(dx,dz)
 input.x=dx*factor;input.z=dz*factor
}
