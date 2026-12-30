"""Compile BBBike Szczecin GeoJSON (OSM, ODbL) to local metric tiles."""
import json,lzma,sys,math,collections,pathlib
out=pathlib.Path('public/szczecin')
out.mkdir(exist_ok=True)
tiles=collections.defaultdict(list)
overview=[];counts=collections.Counter();names={}
def xy(p):
 return [round((p[0]-14.549502)*66420,1),round((53.4520464-p[1])*111285,1)]
def save(name,data):
 (out/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),'utf8')
def emit(k,pts,w=0,name='',major=False):
 if not pts:return
 pts=list(map(xy,pts))
 if len(pts)>1 and pts[0]==pts[-1] and k in [1,4,5]:pts.pop()
 if len(pts)<(3 if k in [1,4,5] else 2 if k in [2,3] else 1):return
 xx,zz=zip(*pts)
 a,b,c,d=min(xx),max(xx),min(zz),max(zz)
 if b< -8800 or a>17700 or d< -13000 or c>13000:return
 row=[k,pts,w,name]
 if major:overview.append(row)
 if k==8:return
 if k==7:names[name]=pts[0]
 if k==2 and name:names.setdefault(name,pts[len(pts)//2])
 counts[k]+=1
 for x in range(math.floor(a/640),math.floor(b/640)+1):
  for z in range(math.floor(c/640),math.floor(d/640)+1):
   tiles[x,z].append(row)
with lzma.open(sys.argv[1]) as f:
 next(f)
 for line in f:
  if not line.startswith(b'{'):continue
  o=json.loads(line.rstrip(b',\r\n'));p=o['properties'];g=o['geometry'];coords=g['coordinates'];name=p.get('name','')
  if g['type']=='Point':
   if p.get('place') in ('suburb','neighbourhood','quarter','city') and name:emit(8,[coords],0,name,True)
   if p.get('natural')=='tree':emit(6,[coords])
   if 'addr:street' in p and 'addr:housenumber' in p and p.get('addr:city','Szczecin')=='Szczecin':
    emit(7,[coords],0,p['addr:street']+' '+p['addr:housenumber'])
  if g['type']=='LineString' and 'highway' in p:
   h=p['highway']
   if h in ('construction','proposed','platform','corridor') or p.get('tunnel')=='yes':continue
   path=h in ('steps','cycleway','footway','pedestrian','path','bridleway')
   width={'motorway':10,'primary':9,'secondary':8,'tertiary':7,'service':3.7,'living_street':4,'steps':1.7,'path':1.3}.get(h,2 if path else 5.6)
   try:width=max(1,min(20,float(p.get('width',width))))
   except ValueError:pass
   emit(3 if path else 2,coords,width,name,not path and h in ('primary','secondary','tertiary','motorway','trunk'))
  if g['type']!='MultiPolygon':continue
  for polygon in coords:
   pts=polygon[0]
   if 'building' in p and p['building']!='no':
    t=p['building'];height={'apartments':15,'garage':3,'garages':3,'shed':3,'house':7,'school':11,'commercial':9,'retail':5}.get(t,8)
    try:height=float(p.get('height',float(p.get('building:levels',height/3))*3))
    except ValueError:pass
    emit(1,pts,round(max(2,min(190,height)),1),p.get('roof:shape',''))
   elif p.get('natural')=='water' or p.get('waterway')=='riverbank':
    if len(pts)<3500:emit(5,pts,0,name)
   elif p.get('landuse') in ('forest','grass','meadow','recreation_ground','village_green') or p.get('natural') in ('wood','grassland','scrub') or p.get('leisure') in ('park','pitch','garden'):
    emit(4,pts,0,name)
   if name and (p.get('amenity') in ('school','university','theatre','hospital') or p.get('tourism')=='museum'):
    emit(7,[pts[0]],0,name)
for (x,z),rows in tiles.items():save(str(x)+'_'+str(z),rows)
save('index',{'tiles':list(tiles),'overview':overview,'places':names})
print(counts,len(tiles),len(names),len(overview))
for s in ('Łucznicza 43','Tarczowa','Sosnowa','Wały Chrobrego','Muzeum Narodowe w Szczecinie','Szkoła Podstawowa nr 35 imienia Jana Pawła II'):print(s,names.get(s))
