import {field,sylwek} from './pitchFrame'
import {toOSM} from './metropolis'
import {cityMap} from './cityMap'
import {cityRadio} from './cityRadio'
import type {Row} from './cityGround'
import './atlas.css'
import type {Meeting} from './room'
import type {PeerDot} from './peerMarkers'

const fold=(s:string)=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
export function atlas(hud:HTMLElement,rows:()=>Row[],jump:(x:number,z:number)=>void,pause:()=>void,resume:()=>void,reputation:()=>number){
 const panel=document.createElement('div')
 panel.id='atlas'
 panel.innerHTML=`<div id="mini" title="Mapa · N"></div><div class="atlasBar"><button id="find" title="Znajdź adres · J">Szukaj</button><button id="tune" title="Radio · T">Radio</button></div>`
 hud.append(panel)
 hud.classList.add('withAtlas')
 panel.onpointerdown=panel.onmousedown=e=>e.stopPropagation()
 const find=panel.querySelector<HTMLButtonElement>('#find')!,tune=panel.querySelector<HTMLButtonElement>('#tune')!
 const search=document.createElement('dialog')
 search.id='atlasSearch'
 search.setAttribute('aria-label','Szukaj adresu w Szczecinie')
 search.innerHTML=`<button aria-label="Zamknij" class="dismiss">×</button><h2>Szczecin</h2><input placeholder="Ulica, numer lub miejsce" aria-label="Adres" type="search" autofocus><div id="places"></div>`
 document.body.append(search)
 const input=search.querySelector('input')!,list=search.querySelector('#places')!
 let overview:Row[]=[],places:Record<string,[number,number]>={},names:string[]=[],keys:string[]=[]
 const map=cityMap(panel.querySelector('#mini')!,full=>full?overview.concat(rows()):rows(),jump)
 cityRadio(tune,()=>hud.querySelector('#place')?.textContent||'Szczecin',reputation)
 const dialogs=[search,document.querySelector<HTMLDialogElement>('.cityAtlas')!,document.querySelector<HTMLDialogElement>('#cityRadio')!]
 for(const d of dialogs){
  d.addEventListener('keydown',e=>e.stopPropagation())
  d.addEventListener('close',resume)
 }
 panel.addEventListener('click',e=>{
  if(e.target instanceof HTMLCanvasElement||e.target instanceof HTMLButtonElement)pause()
 },true)
 panel.addEventListener('keydown',e=>{if(e.target instanceof HTMLCanvasElement&&(e.key==='Enter'||e.key===' '))pause()},true)
 search.querySelector('button')!.onclick=()=>search.close()
 const suggestions=['Łucznicza 43','ANKA','Boisko 3×3','SP 35 · brama','Sylwek · Nowy Rok','Łucznicza 31','Łucznicza 33','Łucznicza 35','Łucznicza 37','Łucznicza 39','Łucznicza 41','Tarczowa','Sosnowa','Wały Chrobrego','Jasne Błonia','Aleja Papieża Jana Pawła II']
 suggestions.splice(1,0,'Pierzyna · 7 piętro','Dach 43 · impreza')
 function results(){
  if(!names.length)return
  const q=fold(input.value)
  let matches=suggestions
  if(q){
   matches=[]
   for(let i=0;i<keys.length&&matches.length<15;i++)if(keys[i].includes(q))matches.push(names[i])
  }
  list.replaceChildren()
  for(const name of matches){
   if(!Object.hasOwn(places,name))continue
   const b=document.createElement('button')
   b.textContent=name
   b.onclick=()=>{search.close();jump(...places[name])}
   list.append(b)
  }
  if(!list.children.length)list.textContent='Nie znaleziono adresu w danych OSM.'
 }
 list.textContent='Wczytywanie adresów…'
 fetch('/szczecin/index.json').then(r=>r.json()).then(data=>{
  overview=data.overview;places=data.places
  places['ANKA']=[...toOSM(22,15.5)]
  places['Pierzyna · 7 piętro']=[...toOSM(8,20)]
  places['Dach 43 · impreza']=[...toOSM(1,29)]
  places['Boisko 3×3']=[...toOSM(field.x,field.z)]
  places['SP 35 · brama']=[...toOSM(187.7,-331)]
  places['Sylwek · Nowy Rok']=[...toOSM(sylwek.x+1,sylwek.z)]
  names=Object.keys(places).sort((a,b)=>a.length-b.length)
  keys=names.map(fold);results()
  if(map.open)window.dispatchEvent(new Event('resize'))
 }).catch(()=>{list.textContent='Nie udało się pobrać adresów.'})
 input.oninput=results
 find.onclick=()=>{input.value='';results();search.showModal()}
 window.addEventListener('keydown',e=>{
  if(hud.hidden||panel.hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return
  if(e.code==='KeyN'){pause();map.toggle()}
  if(e.code==='KeyJ')find.click()
  if(e.code==='KeyT')tune.click()
 })
 return (x:number,z:number,yaw:number,visible:boolean,goal:readonly [number,number],peers?:PeerDot[],meeting?:Meeting)=>{
  if(panel.hidden===visible)panel.hidden=!visible
  if(visible)map.update(x,z,yaw,goal,peers,meeting)
 }
}
