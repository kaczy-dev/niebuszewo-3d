import {expect,it} from 'vitest'
import type {Row} from './cityGround'
import {treeCells} from './treeCells'

it('partitions a translated OSM ring without losing trees on seams',()=>{
 const rows:Row[]=Array.from({length:45},(_,i)=>[6,[[300+[-95,-35,0,35,95][i%5],-400+((i%3)-1)*54]],0,String(i)])
 const cells=treeCells(rows,300,-400)
 expect(cells).toHaveLength(9)
 expect(cells.flat()).toHaveLength(rows.length)
 expect(new Set(cells.flat())).toEqual(new Set(rows))
 expect(treeCells(rows.slice(0,12),300,-400)).toHaveLength(1)
})
