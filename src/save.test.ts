import {afterEach,expect,it,vi} from 'vitest'
import {addCharacter,ensureWorld,mergeArchive,migrateLegacy,readValue,validArchive,writeValue} from './saveModel'

afterEach(()=>{vi.unstubAllGlobals();vi.resetModules()})
const legacy:Record<string,string>={
 osiedle96:JSON.stringify({cash:31,xp:[1,3,4],antenna:2,relations:{Janek:{helped:true}}}),
 outfit96:'2',mural96:'data:image/png;base64,QQ==',intro96:'yes'
}
const migrate=()=>migrateLegacy({getItem:key=>legacy[key]??null})

it('migrates the TV but does not award the later aerial quest',()=>{
 const a=migrate(),home=a.characters[0].homeId
 expect(validArchive(a)).toBe(true)
 expect(JSON.parse(readValue(a,home,'osiedle96')!)).toEqual(JSON.parse(legacy.osiedle96))
 expect(readValue(a,home,'mural96')).toBe(legacy.mural96)
 expect(readValue(a,home,'outfit96')).toBe('2')
 expect(JSON.parse(a.visits[0].values.osiedle96)).not.toHaveProperty('xp')
})
it('shares clothes and skills across worlds but isolates debts, murals and rewards',()=>{
 const a=migrate(),first=a.active,home=a.characters[0].homeId
 ensureWorld(a,'friend')
 expect(readValue(a,'friend','mural96')).toBeNull()
 expect(JSON.parse(readValue(a,'friend','osiedle96')!)).toEqual({xp:[1,3,4]})
 writeValue(a,'friend','osiedle96',JSON.stringify({cash:7,xp:[2,3,4],debt:true}))
 expect(JSON.parse(readValue(a,home,'osiedle96')!)).toMatchObject({cash:31,xp:[2,3,4]})
 writeValue(a,'friend','syncSocial96','events')
 addCharacter(a,'Second')
 expect(JSON.parse(readValue(a,'friend','osiedle96')!)).toEqual({xp:[0,0,0]})
 expect(readValue(a,'friend','syncSocial96')).toBe('events')
 expect(readValue(a,'friend','intro96')).toBe('yes')
 a.active=first
 expect(JSON.parse(readValue(a,'friend','osiedle96')!)).toMatchObject({cash:7,debt:true})
})
it('keeps both profiles on a cloud conflict, even if they started as the same character',()=>{
 const a=migrate(),other=migrate(),id=a.active
 const snapshot=JSON.stringify(other)
 expect(mergeArchive(a,snapshot)).toBe(1)
 expect(mergeArchive(a,snapshot)).toBe(0)
 expect(a.active).toBe(id)
 writeValue(other,other.worlds[0].id,'world96','{"weather":"snow"}')
 writeValue(other,other.worlds[0].id,'osiedle96','{"cash":14}')
 expect(mergeArchive(a,JSON.stringify(other))).toBe(1)
 expect(mergeArchive(a,JSON.stringify(other))).toBe(0)
 expect(a.worlds).toHaveLength(3)
 expect(a.characters).toHaveLength(3)
 expect(validArchive(a)).toBe(true)
 expect(()=>mergeArchive(a,'{"version":2}')).toThrow()
})
it('recovers the prior transaction without replacing the device profile on import',async()=>{
 const rows=new Map(Object.entries(legacy))
 vi.stubGlobal('localStorage',{getItem:(k:string)=>rows.get(k)??null,setItem:(k:string,v:string)=>rows.set(k,v),removeItem:(k:string)=>rows.delete(k)})
 vi.stubGlobal('indexedDB',undefined)
 const {initSave,gameStorage,saveGame}=await import('./save')
 await initSave()
 expect(saveGame.status).toBe('fallback')
 const id=saveGame.characterId
 gameStorage.setItem('osiedle96','{"cash":99}')
 expect(await saveGame.flush()).toBe(true)
 expect(await saveGame.recover()).toBe(true)
 expect(JSON.parse(gameStorage.getItem('osiedle96')!)).toHaveProperty('cash',31)
 const backup=saveGame.exportData()
 expect(JSON.parse(backup).device).toEqual({})
 expect(saveGame.importData(backup)).toBe(0)
 const second=saveGame.createCharacter('Drugi')
 expect(saveGame.characterId).toBe(second)
 expect(saveGame.selectCharacter(id)).toBe(true)
 expect(saveGame.characterId).toBe(id)
 expect(await saveGame.flush()).toBe(true)
})
