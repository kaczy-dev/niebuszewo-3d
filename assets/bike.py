"""Polish utility bicycle, dimensions in metres. Execute with Blender 4.3 or bpy."""
import bpy
from math import sin, cos, pi, tau
from mathutils import Vector
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
materials=[]
def material(name,rgb,metal,rough):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    materials.append(m)
    return len(materials)-1
red=material('Wiśniowa emalia',(.54,.022,.015),.3,.28)
chrome=material('Chrom',(.61,.65,.66),.75,.28)
rubber=material('Guma',(.016,.017,.016),0,.87)
black=material('Stal',(.055,.058,.056),.57,.48)
cream=material('Kość słoniowa',(.92,.74,.43),.1,.46)
leather=material('Skóra',(.075,.032,.014),.02,.58)
amber=material('Odblaski',(.98,.26,.012),.22,.19)

V,F,M=[],[],[]
def loft(rows,m,closed=False):
    n=len(rows[0])
    start=len(V)
    for row in rows:V.extend(row)
    for j in range(len(rows) if closed else len(rows)-1):
        a,b=start+j*n,start+((j+1)%len(rows))*n
        for i in range(n):
            k=(i+1)%n
            F.append((a+i,a+k,b+k,b+i));M.append(m)
    if not closed:
        F.extend([tuple(reversed(range(start,start+n))),tuple(range(len(V)-n,len(V)))])
        M.extend([m,m])

def tube(a,b,r,m,n=10):
    t=(Vector(b)-Vector(a)).normalized()
    u=t.orthogonal().normalized()
    v=t.cross(u)
    ring=[(u*cos(i*tau/n)+v*sin(i*tau/n))*r for i in range(n)]
    loft([[Vector(p)+q for q in ring] for p in (a,b)],m)

def run(points,r,m,n=10):
    for a,b in zip(points,points[1:]): tube(a,b,r,m,n)

def hoop(x,z,y,R,r,m,a=0,b=tau,w=None,N=56,n=8):
    rows=[]
    for j in range(N+(b-a<tau)):
        t=a+(b-a)*j/N
        row=[]
        for i in range(n):
            s=i*tau/n
            d=R+r*cos(s)
            row.append((x+d*cos(t),y+(w or r)*sin(s),z+d*sin(t)))
        rows.append(row)
    loft(rows,m,b-a>=tau)

# Roadster wheels with crossed spokes, chrome mudguards and sidewall stripe.
for side in [-1,1]:
    x=side*.535
    hoop(x,.35,0,.327,.023,rubber,n=12)
    hoop(x,.35,0,.302,.008,chrome,w=.016)
    tube((x,-.078,.35),(x,.078,.35),.017,chrome,16)
    for d in [-1,1]:
        hoop(x,.35,.020*d,.318,.0025,cream,n=5)
        for i in range(16):
            a=tau*(i+d*.24)/16
            b=a+(-1)**i*.62
            tube((x+.017*cos(b),.036*d,.35+.017*sin(b)),
                 (x+.298*cos(a),.007*d,.35+.298*sin(a)),.00145,chrome,5)
        tube((x,-.055*d,.35),(x+.359*side,-.036*d,.395),.003,chrome,6)
    hoop(x,.35,0,.37,.006,chrome,.11 if side<0 else .7,
         pi-.7 if side<0 else pi-.11,.034,30)
    tube((x-.04,.012,.135),(x+.04,.012,.135),.012,amber)
    tube((x+.04,0,.565),(x-.04,0,.565),.012,amber)
# Lugged diamond frame, fork, rear triangle.
hub=(-.097,0,.305)
seat=(-.235,0,.797)
head=(.40,0,.819)
neck=(.439,0,.68)
tube(hub,seat,.017,red)
tube(seat,head,.015,red)
tube(hub,neck,.019,red)
tube(head,neck,.022,red)
for d in [-1,1]:
    rear=(-.535,.047*d,.35)
    tube(rear,seat,.009,red)
    tube(rear,(-.097,.037*d,.305),.011,red)
    run([(.535,.049*d,.35),(.49,.049*d,.427),(.44,.037*d,.65),neck],.012,red)
for x in [-.19,-.17,.304,.325]:
    z=.797+(x+.235)*.022/.635
    tube((x,0,z),(x+.009,0,z+.00031),.0157,cream)
for t in [.14,.18,.76]:
    p=Vector(hub).lerp(Vector(neck),t)
    tube(p,p+Vector((.015,0,.0105)),.0197,cream)
# Contoured saddle, spring loops, seat pin.
tube(seat,(-.261,0,.9),.012,chrome)
for d in [-1,1]:
    hoop(-.316,.885,.054*d,.024,.004,black,N=16)
    tube((-.326,d*.05,.867),(-.157,0,.895),.005,chrome)
loft([[(x,y*cos(i*tau/16),z+h*sin(i*tau/16)) for i in range(16)]
      for x,y,z,h in [(-.388,.052,.937,.017),(-.362,.086,.937,.032),
      (-.30,.084,.93,.033),(-.21,.035,.92,.026),(-.134,.026,.92,.019),(-.117,.012,.92,.014)]],leather)
# Rear carrier, spring clamp and reflector.
for d in [-1,1]:
    run([(-.535,d*.06,.35),(-.738,d*.067,.764),(-.337,d*.067,.764),(-.256,0,.737)],.006,black)
    tube((-.535,d*.06,.35),(-.43,d*.067,.764),.005,black)
    tube((-.65,d*.033,.782),(-.388,d*.033,.782),.005,chrome)
for x in [-.738,-.635,-.504,-.395]:
    tube((x,-.067,.764),(x,.067,.764),.006,black)
tube((-.759,0,.753),(-.734,0,.753),.031,red)
# Chain ring, chain stays, cranks and pedals.
tube((-.097,-.086,.305),(-.097,.086,.305),.03,chrome)
hoop(-.097,.305,-.071,.093,.009,chrome)
hoop(-.535,.35,-.069,.043,.005,black,N=28)
for i in range(5):
    t=tau*i/5
    tube((-.097,-.071,.305),(-.097+.09*cos(t),-.071,.305+.09*sin(t)),.006,chrome)
for d in [-1,1]:
    tube((-.535,-.071,.35+.045*d),(-.097,-.071,.305+.098*d),.005,black,6)
    point=(-.097+.125*d,.09*d,.305+.111*d)
    tube((-.097,.09*d,.305),point,.011,chrome)
    tube(point,(point[0],.18*d,point[2]),.027,rubber,6)
    tube((point[0]+.024,.10*d,point[2]),(point[0]+.024,.17*d,point[2]),.007,amber)
# Handlebars, brake levers and cables, bell and headlamp.
run([head,(.366,0,.981),(.426,0,1.012)],.014,chrome)
for d in [-1,1]:
    run([(.426,0,1.012),(.429,d*.123,1.013),(.385,d*.188,1.077),(.269,d*.27,1.092)],.012,chrome)
    tube((.344,d*.216,1.082),(.248,d*.284,1.095),.019,rubber)
    tube((.355,d*.207,1.08),(.30,d*.297,1.045),.006,chrome)
    run([(.355,d*.207,1.08),(.492,d*.17,1.005),(.529,d*.095,.899),(.471,d*.04,.69)],.003,rubber,6)
tube((.40,.162,1.046),(.40,.162,1.091),.031,chrome,16)
tube((.43,0,.775),(.53,0,.795),.045,black,16)
tube((.53,0,.795),(.548,0,.799),.044,cream,16)
tube((-.26,-.04,.32),(-.345,-.211,.022),.009,chrome)
tube((-.339,-.202,.037),(-.35,-.22,.012),.014,rubber)

# Lean towards the kickstand and rest both tires on the pavement.
from mathutils import Matrix
lean=Matrix.Rotation(.059,3,'X')
V=[lean@Vector(v) for v in V]
bottom=min(p.z for p in V)
for p in V:p.z-=bottom
mesh=bpy.data.meshes.new('Rower miejski')
mesh.from_pydata(V,[],F)
for m in materials:mesh.materials.append(m)
for poly,idx in zip(mesh.polygons,M):
    poly.material_index=idx
    poly.use_smooth=len(poly.vertices)==4
mesh.update()
obj=bpy.data.objects.new('Rower • 1993',mesh)
bpy.context.scene.collection.objects.link(obj)
out=Path(__file__).resolve().parents[1]/'public'/'bike.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True)
print(out, out.stat().st_size, obj.dimensions[:])
