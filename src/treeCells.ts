import type {Row} from './cityGround'

// Keep complete trees together. Each cell has its own bounds so Three can
// reject it independently for the camera and for the sun's shadow map.
export function treeCells(rows:Row[],cx:number,cz:number){
 if(rows.length<32)return [rows]
 const cells=new Map<number,Row[]>()
 for(const row of rows){
  const [x,z]=row[1][0]
  // The near ring is 210 m across on touch. Keep a cell around the player.
  const key=Math.round((x-cx)/70)+5*Math.round((z-cz)/70)
  let cell=cells.get(key)
  if(!cell)cells.set(key,cell=[])
  cell.push(row)
 }
 return [...cells.values()]
}
