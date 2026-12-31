import type {Stories} from './stories'

type Outcome=Stories['results'][number]
const news:Record<number,Record<Outcome,string>>={
 1:{
  help:'Nasz sąsiad puścił jubilatce życzenia u Fisza.',
  exploit:'Ten z osiedla za kasę puścił jubilatce chrapanie!',
  repair:'Sąsiad oddał DJ-owi pieniądze za ten numer z chrapaniem.'
 },
 2:{
  help:'Nasz sąsiad wywiódł chłopaków w pole. Baza Darka ocalała!',
  exploit:'Sąsiad sprzedał adres bazy Darka za trzy złote!',
  repair:'Darek dostał od sąsiada trzy złote i przeprosiny za wydanie bazy.'
 },
 3:{
  help:'Krysia chwali sąsiada. Przyniósł kredę i całą resztę.',
  exploit:'Sąsiad skasował Krysię za cło od kredy. Z ANKI!',
  repair:'Sąsiad zwrócił Krysi to swoje cło od kredy.'
 },
 4:{
  help:'Nasz sąsiad z Mirkiem łapali ziemniaki na boisku!',
  exploit:'Sąsiad sprzedał Mirkowi jego własne ziemniaki!',
  repair:'Sąsiad oddał Mirkowi kasę za ziemniaki.'
 },
 5:{
  help:'Sąsiad odtworzył metę u Oli. Zielony kapsel wygrał uczciwie.',
  exploit:'Sąsiad wziął w łapę na wyścigu kapsli u Oli!',
  repair:'Sąsiad oddał Oli trzy złote za ustawiony wyścig.'
 },
 6:{
  help:'Romek zgubił drobne przy trzepaku. Sąsiad oddał co do grosza.',
  exploit:'Sąsiad schował do kieszeni drobne z dywanu Romka.',
  repair:'Romek mówi, że sąsiad zwrócił mu pieniądze z dywanu.'
 },
 7:{
  help:'Sąsiad ostrzegł wszystkich przed ulewą. Wiesiek zdążył z praniem!',
  exploit:'Sąsiad przemilczał ulewę. Podobno płaciła mu pralnia!',
  repair:'Sąsiad oddał Wieśkowi kasę od pralni. Kalesony dalej mokre.'
 },
 8:{
  help:'Henio chwali sąsiada. Gwizdnął równo z końcem lekcji.',
  exploit:'Ósma B przekupiła sąsiada. Odgwizdał przerwę przed czasem!',
  repair:'Sąsiad przeprosił Henia i oddał kasę za wcześniejszy gwizdek.'
 }
}
const replies={
 help:['Może jednak za szybko go skreśliliśmy?','Patrz, a u nas już mówią, że nic nie robi!','Na niego zawsze można liczyć.'],
 exploit:['Przy nim lepiej pilnować kieszeni.','Czekaj, aż się dowiedzą na siódmym!','On? A przecież tylu ludziom pomógł!'],
 repair:['Dobrze, ale kluczy mu jeszcze nie zostawię.','No i dobrze. Przynajmniej umie przeprosić.','Wiadomo było, że to odkręci. Swój chłop!'],
 quiet:['Ja tam przy nim torbę trzymam blisko.','Podobno był przy trzepaku. A co?','Pewnie znowu komuś pomaga.']
} as const

export function rumour(stories:Stories,rep:number):[string,string]{
 const deed=stories.results[stories.last]
 const line=deed&&news[stories.last]?.[deed]
 const band=rep<=-3?0:rep>=3?2:1
 return [line||'Co tam słychać u naszego sąsiada?',replies[line?deed!:'quiet'][band]]
}
