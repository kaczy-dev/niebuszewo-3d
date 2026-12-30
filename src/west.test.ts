import {expect,it} from 'vitest'
import {sosnowa,streetName,tarczowa} from './west'

it('labels the western navigation targets and keeps the central courtyard clear',()=>{
 expect(streetName(-119,45)).toBe('SOSNOWA')
 expect(streetName(-82,64)).toBe('TARCZOWA')
 expect(streetName(-124,33)).toBe('TARCZOWA')
 expect(streetName(0,0)).toBe('')
 expect(streetName(-100,8)).toBe('')
})

it('joins Tarczowa to the main axis of Sosnowa',()=>{
 const [x,z]=tarczowa[0]!
 expect(sosnowa.some(([, ,u,v])=>u===x&&v===z)).toBe(true)
 expect(sosnowa.some(([u,v])=>u===x&&v===z)).toBe(true)
})
