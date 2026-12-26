# blender -b <film.blend> -P tools/export_film.py -- <out.glb> <out.json>   (never saves the .blend)
import bpy,sys,json
from mathutils import Vector,Quaternion
glb,out=sys.argv[sys.argv.index('--')+1:][:2]
s=bpy.context.scene;N=s.frame_end
skip={'Studio sweep','Backdrop'}
def hud(o):
    while o:
        if o.name.startswith('Detection graphics'):return True
        o=o.parent
    return False
objs=[o for o in s.objects if o.type in('MESH','CURVE','FONT','EMPTY') and o.name not in skip and not hud(o)]
meta={}
for i,o in enumerate(objs):
    meta[o]=dict(id='n%d'%i,name=o.name,group=o.parent.name if o.parent else '')
def V(p):return[round(p.x,3),round(p.z,3),round(-p.y,3)]
def Q(q):return[round(q.x,5),round(q.z,5),round(-q.y,5),round(q.w,5)]
cam=[];tr={o:[] for o in objs};vis={o:[] for o in objs}
for f in range(1,N+1):
    s.frame_set(f)
    for o in objs:vis[o].append(0 if o.hide_render else 1)
for o in s.objects:
    ad=o.animation_data
    if ad and ad.action:
        for layer in ad.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in [c for c in bag.fcurves if c.data_path.startswith('hide_')]:bag.fcurves.remove(fc)
    o.hide_viewport=False;o.hide_render=False;o.hide_set(False)
R=Quaternion((1,0,0),-1.5707963267948966)
for f in range(1,N+1):
    s.frame_set(f)
    c=s.camera;mw=c.matrix_world;q=R@mw.to_quaternion()
    cam.append(V(mw.translation)+[round(x,5) for x in(q.x,q.y,q.z,q.w)]+[round(c.data.dof.focus_distance,2)])
    for o in objs:
        l,r,sc=o.matrix_local.decompose()
        tr[o].append(V(l)+Q(r)+[round(sc.x,4),round(sc.z,4),round(sc.y,4)])
anim={'frames':N,'fps':s.render.fps,'lens':c.data.lens,'cam':cam,'markers':[[m.frame,m.name] for m in sorted(s.timeline_markers,key=lambda m:m.frame)],'move':{},'vis':{},'nodes':{}}
for o in objs:
    d=meta[o];anim['nodes'][d['id']]=[d['name'],d['group']]
    if any(t!=tr[o][0] for t in tr[o]):anim['move'][d['id']]=tr[o]
    v=vis[o]
    if 0 in v:anim['vis'][d['id']]=[[1,v[0]]]+[[i+1,v[i]] for i in range(1,N) if v[i]!=v[i-1]]
s.frame_set(1)
def bb(*names):
    pts=[o.matrix_world@Vector(c) for o in s.objects if o.name in names for c in o.bound_box]
    return[round(max(p[i] for p in pts)-min(p[i] for p in pts),1) for i in range(3)]
anim['size']={'case':bb('Printed tray | OpenSeat','Printed lid | OpenSeat')}
# unanimate, rename to stable ids, then export everything including hidden parts
for o in s.objects:o.animation_data_clear()
for o in objs:o.hide_viewport=False;o.hide_render=False;o.hide_set(False);o.name=meta[o]['id']
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=glb,export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_yup=True,export_texcoords=False,export_cameras=False,export_lights=False)
json.dump(anim,open(out,'w'),separators=(',',':'))
print('DONE',len(objs),'moving',len(anim['move']),'vis',len(anim['vis']),'size',anim['size'],anim['markers'])
