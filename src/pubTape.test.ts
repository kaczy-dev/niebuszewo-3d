import {it,expect,vi} from 'vitest'
import {pubDesk} from './ankaQueue'

it('resumes the tape repair, permits retries and pays once even with overdue debt',()=>{
 let wallet:Parameters<typeof pubDesk>[0]={cash:0,rep:0,queue:0,loan:12,due:1,collection:0}
 let choices=new Map<string,()=>void>()
 const save=vi.fn()
 const noop=()=>{}
 const open=()=>pubDesk(wallet,(_,__,buttons)=>{choices=new Map(buttons)},save,noop,noop,noop,noop,noop)
 const pick=(label:string)=>choices.get(label)!()
 open()
 expect(choices.has('Siódemki')).toBe(false)
 pick('Zlecenie · Rita i Iza')
 pick('Pomogę')
 pick('Użyj widelca')
 expect(wallet.tapeRescue).toBe('rita')
 pick('Obróć szpulkę ołówkiem')
 wallet=JSON.parse(JSON.stringify(wallet))
 open()
 pick('Ratuj kasetę')
 pick('A, potem B')
 expect(wallet.cash).toBe(0)
 const finish=choices.get('B, potem A')!
 finish()
 finish()
 expect(wallet).toMatchObject({cash:3,rep:1,loan:12,tapeRescue:'paid'})
 expect(save).toHaveBeenCalledTimes(3)
 open()
 expect(choices.has('Ratuj kasetę')).toBe(false)
 expect(choices.has('Zlecenie · Rita i Iza')).toBe(false)
})
