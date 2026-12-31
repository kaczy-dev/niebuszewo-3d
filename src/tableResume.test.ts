import {it,expect} from 'vitest'
import {Match,shoot} from './tableRules'
import {encodeTable,decodeTable} from './tableResume'

const clock={elapsed:435,angle:1.04,power:76}
it('restores a black rematch with enough chess history to detect the third repetition',()=>{
 const g=new Match('Szachy')
 const cycle=['g1f3','g8f6','f3g1','f6g8']
 for(const uci of cycle)expect(g.play(g.turn,{uci})).toBe(true)
 const restored=decodeTable(encodeTable(g,1,clock))!
 expect(restored.side).toBe(1)
 expect(restored.game.view(1)).toEqual(g.view(1))
 for(const uci of cycle)expect(restored.game.play(restored.game.turn,{uci})).toBe(true)
 expect(restored.game.result).toBe('Remis')
})
it('restores the deck, both hands, pile and pending NPC turn',()=>{
 const g=new Match('Karty')
 expect(g.play(0,g.bot())).toBe(true)
 const resumed=decodeTable(encodeTable(g,0,clock))!
 expect(resumed.game.deck).toEqual(g.deck)
 expect(resumed.game.pile).toEqual(g.pile)
 expect(resumed.game.hands).toEqual(g.hands)
 expect(resumed.game.turn).toBe(1)
 expect(resumed.game.play(1,resumed.game.bot())).toBe(true)
 expect(resumed.game.version).toBe(2)
})
it('resumes billiards on the same animation frame without applying the strike twice',()=>{
 const g=new Match('Bilard')
 g.play(0,{angle:.02,power:.96})
 const resumed=decodeTable(encodeTable(g,0,clock))!
 expect(resumed.game.view(0)).toEqual(g.view(0))
 expect(resumed.clock).toEqual(clock)
 const shot=resumed.game.shot!
 const i=Math.floor(clock.elapsed/16)
 expect(shoot(shot.start,shot.angle,shot.power).frames[i]).toEqual(shoot(g.shot!.start,.02,.96).frames[i])
})
it('ignores malformed saves without constructing an invalid game',()=>{
 for(const raw of [null,'','{',JSON.stringify({format:99})])expect(decodeTable(raw)).toBeUndefined()
 const g=new Match('Karty')
 g.hands[0].push(g.deck[0])
 expect(decodeTable(encodeTable(g,0,clock))).toBeUndefined()
})
