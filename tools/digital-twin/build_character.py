"""Original stylized miniature from the owner's existing portrait.
Run with Blender 4.3: blender -b -t 4 --python tools/digital-twin/build_character.py.
The script creates the model independently of the existing hologram.
"""
import bpy, math, os, sys
from mathutils import Vector, Quaternion
from math import sin, cos, pi, exp
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/models/dilshan-character.glb"
PORTRAIT = Path(os.environ.get("TWIN_PORTRAIT", ROOT / "public/images/dilshan-portrait.jpg"))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def material(name, color, rough=.65, metal=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF"); p.inputs["Base Color"].default_value=(*color,1); p.inputs["Roughness"].default_value=rough; p.inputs["Metallic"].default_value=metal
    return m
navy=material("Midnight technical fabric",(.018,.034,.065))
seam=material("Cyan stitching",(.018,.43,.59),.45)
rib=material("Ribbed cuffs and hem",(.012,.021,.036))
pants=material("Charcoal twill",(.046,.052,.065))
skin=material("Warm complexion",(.46,.23,.135))
hair=material("Dark swept hair",(.013,.009,.008),.83)
hair2=material("Hair highlights",(.027,.020,.017),.78)
white=material("Ivory sneaker",(.78,.82,.84),.66)
sole=material("Rubber outsoles",(.13,.16,.20))
watch=material("Graphite watch",(.035,.046,.065),.35,.6)
glass=material("Watch display",(.02,.27,.36),.25,.3)
face=material("Portrait referenced facial surface",(.46,.23,.135),.83)
# Bake a feathered facial texture from the existing portrait, with neutral skin outside the face.
# Blender image pixels are addressed bottom-up; source coordinates below are top-down.
src=bpy.data.images.load(str(PORTRAIT)); sw,sh=src.size; pixels=list(src.pixels)
def sample(x,y):
    i=(max(0,min(sh-1,round((399-y)*sh/400)))*sw+max(0,min(sw-1,round(x*sw/400))))*4
    return pixels[i:i+3]
N=192; tex=bpy.data.images.new("Face reference texture",width=N,height=N,alpha=False)
base=sample(173,139); out=[]
for j in range(N):
    y=201-j/(N-1)*131
    for i in range(N):
        x=140+i/(N-1)*120
        # Feather boundary inside skin, excluding hair and background.
        width=44 if y<150 else max(16,44-(y-150)*.68)
        edge=min((width-abs(x-201))/9,(y-77)/9,(194-y)/9)
        a=max(0,min(1,edge)); a=a*a*(3-2*a)
        col=sample(x,y)
        out.extend([base[k]*(1-a)+col[k]*a for k in range(3)]+[1])
tex.pixels.foreach_set(out); tex.pack()
nodes=face.node_tree.nodes; tn=nodes.new("ShaderNodeTexImage"); tn.image=tex; face.node_tree.links.new(tn.outputs["Color"],nodes.get("Principled BSDF").inputs["Base Color"])
# Skeleton: natural standing rest pose, arms slightly out to avoid intersecting hoodie.
arm=bpy.data.armatures.new("Dilshan skeleton"); rig=bpy.data.objects.new("Dilshan character rig",arm); bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; rig.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
bones={}
def bone(name,head,tail,parent=None):
    b=arm.edit_bones.new(name); b.head=head; b.tail=tail
    if parent: b.parent=bones[parent]
    bones[name]=b
bone("Root",(0,0,0),(0,0,.1)); bone("Pelvis",(0,0,.86),(0,0,1.04),"Root")
bone("Spine",(0,0,1.04),(0,0,1.37),"Pelvis"); bone("Head",(0,0,1.39),(0,0,1.76),"Spine")
for s,sgn in [("L",1),("R",-1)]:
    bone("UpperArm."+s,(sgn*.205,0,1.34),(sgn*.30,0,1.09),"Spine")
    bone("Forearm."+s,(sgn*.30,0,1.09),(sgn*.33,-.015,.87),"UpperArm."+s)
    bone("Hand."+s,(sgn*.33,-.015,.87),(sgn*.335,-.02,.77),"Forearm."+s)
    bone("Thigh."+s,(sgn*.105,0,.91),(sgn*.12,0,.50),"Pelvis")
    bone("Shin."+s,(sgn*.12,0,.50),(sgn*.12,0,.13),"Thigh."+s)
    bone("Foot."+s,(sgn*.12,0,.13),(sgn*.12,-.13,.065),"Shin."+s)
bpy.ops.object.mode_set(mode="OBJECT")
parts=[]
def bind(obj,mat,bone_name):
    obj.data.materials.append(mat); obj.parent=rig
    vg=obj.vertex_groups.new(name=bone_name); vg.add(list(range(len(obj.data.vertices))),1,"REPLACE")
    mod=obj.modifiers.new("Skeletal deformation","ARMATURE"); mod.object=rig
    for p in obj.data.polygons: p.use_smooth=True
    parts.append(obj); return obj
def mesh(name,verts,faces,mat,b):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return bind(ob,mat,b)
def oval(name,center,scale,mat,b,rot=None,seg=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=center)
    o=bpy.context.object; o.name=name; o.scale=scale
    if rot: o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return bind(o,mat,b)
def tube(name,a,b,r1,r2,mat,bn,steps=12):
    a,b=Vector(a),Vector(b); d=b-a; u=d.normalized().cross(Vector((0,1,0))).normalized(); v=d.normalized().cross(u)
    verts=[tuple(p+r*(cos(i*2*pi/steps)*u+sin(i*2*pi/steps)*v)) for p,r in [(a,r1),(b,r2)] for i in range(steps)]
    faces=[tuple(range(steps-1,-1,-1)),tuple(range(steps,2*steps))]+[(i,(i+1)%steps,(i+1)%steps+steps,i+steps) for i in range(steps)]
    return mesh(name,verts,faces,mat,bn)
def limb(name, levels, mat, upper, lower, n=20):
    # Continuous sleeve/trouser geometry, with smoothly blended joint rings.
    vs=[]; fs=[]
    for i,(center,r,weight) in enumerate(levels):
        center=Vector(center)
        a=Vector(levels[max(0,i-1)][0]); b=Vector(levels[min(len(levels)-1,i+1)][0])
        d=(b-a).normalized(); u=d.cross(Vector((0,1,0))).normalized(); v=d.cross(u)
        vs.extend([tuple(center+r*(cos(k*2*pi/n)*u+sin(k*2*pi/n)*v)) for k in range(n)])
    fs.append(tuple(range(n-1,-1,-1)))
    for j in range(len(levels)-1):
        fs.extend([(j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k) for k in range(n)])
    fs.append(tuple(range((len(levels)-1)*n,len(levels)*n)))
    ob=mesh(name,vs,fs,mat,upper)
    g=ob.vertex_groups[upper]; l=ob.vertex_groups.new(name=lower)
    for i,(_,_,w) in enumerate(levels):
        ids=list(range(i*n,(i+1)*n)); g.add(ids,1-w,"REPLACE"); l.add(ids,w,"REPLACE")
    return ob
def rings(name,levels,mat,b,n=24,face_head=False):
    verts=[]
    for z,rx,ry,cy in levels:
        for i in range(n):
            t=2*pi*i/n; x=rx*sin(t); y=cy-ry*cos(t)
            if face_head:
                front=max(0,cos(t))**8
                y-=front*(.033*exp(-((z-1.597)/.045)**2)*exp(-(x/.034)**2)+.012*exp(-((z-1.545)/.020)**2)*exp(-(x/.048)**2))
            verts.append((x,y,z))
    fs=[tuple(range(n-1,-1,-1))]
    for j in range(len(levels)-1):
        fs.extend([(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)])
    fs.append(tuple(range((len(levels)-1)*n,len(levels)*n)))
    ob=mesh(name,verts,fs,mat,b)
    if face_head:
        uv=ob.data.uv_layers.new()
        for poly in ob.data.polygons:
            for li in poly.loop_indices:
                idx=ob.data.loops[li].vertex_index; x,y,z=verts[idx]; t=(idx%n)*2*pi/n
                u=(x/.115*50+61)/120
                # Wrap to the feathered neutral edges at the temples/back.
                if cos(t)<.28: u=0.015 if x<0 else .985
                uv.data[li].uv=(max(.01,min(.99,u)),max(.01,min(.99,(z-1.442)/.353)))
    return ob
# Hoodie tailored silhouette with hem, real sleeve volumes, collar and front pocket.
rings("Hoodie torso",[(.89,.203,.121,0),(.93,.197,.120,0),(.95,.188,.111,0),(1.04,.164,.10,0),(1.18,.185,.105,0),(1.30,.213,.106,0),(1.37,.208,.088,0),(1.405,.064,.058,0)],navy,"Spine")
rings("Ribbed hem",[(.868,.208,.118,0),(.88,.21,.12,0),(.935,.201,.115,0)],rib,"Pelvis")
oval("Folded hood",(0,.063,1.371),(.112,.086,.103),navy,"Spine")
oval("Neck",(0,0,1.421),(.062,.055,.083),skin,"Head")
oval("Kangaroo pocket",(0,-.100,1.038),(.125,.019,.063),rib,"Spine")
for s,sgn in [("L",1),("R",-1)]:
    a=(sgn*.205,0,1.34); elbow=(sgn*.30,0,1.09); wrist=(sgn*.33,-.015,.87)
    limb("Continuous tailored sleeve "+s, [((sgn*.149,0,1.346),.044,0),((sgn*.185,0,1.347),.064,0),(a,.073,0),((sgn*.23,0,1.29),.078,0),((sgn*.283,0,1.14),.066,.1),(elbow,.062,.5),((sgn*.309,-.005,1.04),.061,.9),((sgn*.326,-.012,.92),.049,1),(wrist,.046,1)],navy,"UpperArm."+s,"Forearm."+s)
    tube("Cuff "+s,(sgn*.326,-.012,.91),wrist,.051,.045,rib,"Forearm."+s)
    oval("Hand "+s,(sgn*.334,-.021,.838),(.038,.027,.044),skin,"Hand."+s)
    for digit in range(4):
        oval("Finger",(sgn*(.308+.017*digit),-.026,.79+.006*abs(digit-1)),(.010,.016,.037-.003*abs(digit-1)),skin,"Hand."+s,rot=(-.13,0,0),seg=10,rings=6)
    oval("Thumb "+s,(sgn*.302,-.043,.846),(.018,.020,.035),skin,"Hand."+s)
    tube("Drawstring "+s,(sgn*.045,-.097,1.355),(sgn*.052,-.119,1.22),.007,.007,seam,"Spine",8)
    tube("Pocket trim "+s,(sgn*.10,-.112,1.08),(sgn*.125,-.112,1.028),.005,.005,seam,"Spine",8)
    hip=(sgn*.105,0,.91); knee=(sgn*.12,0,.50); ankle=(sgn*.12,0,.13)
    limb("Continuous tapered trousers "+s,[((sgn*.09,0,.965),.092,0),(hip,.097,0),((sgn*.11,0,.77),.090,0),((sgn*.118,0,.56),.075,.12),(knee,.073,.5),((sgn*.12,0,.44),.070,.9),((sgn*.12,0,.23),.058,1),(ankle,.052,1)],pants,"Thigh."+s,"Shin."+s)
    oval("Sneaker "+s,(sgn*.12,-.060,.081),(.078,.145,.069),white,"Foot."+s)
    oval("Sole "+s,(sgn*.12,-.067,.031),(.081,.148,.025),sole,"Foot."+s)
    for k in range(3): tube("Lace "+s,(sgn*.12-.035,-.09-k*.018,.124),(sgn*.12+.035,-.09-k*.018,.124),.004,.004,sole,"Foot."+s,6)
oval("Trouser seat",(0,.008,.945),(.178,.097,.081),pants,"Pelvis")
oval("Watch band",(.331,-.015,.892),(.053,.048,.019),watch,"Forearm.L")
oval("Watch screen",(.331,-.061,.892),(.033,.012,.027),glass,"Forearm.L")
# Face shape and texture are based on the supplied frontal portrait. Side and back are stylized.
rings("Sculpted head",[(1.465,.030,.042,-.004),(1.49,.066,.073,-.003),(1.515,.087,.083,0),(1.55,.102,.091,0),(1.59,.109,.098,0),(1.63,.113,.101,0),(1.67,.111,.104,0),(1.72,.098,.102,.005),(1.76,.068,.074,.006),(1.78,.020,.030,.006)],face,"Head",40,True)
for s in [-1,1]:
    oval("Ear",(s*.111,.002,1.60),(.027,.025,.052),skin,"Head",rot=(0,s*.1,0))
    oval("Ear inset",(s*.124,-.019,1.60),(.010,.008,.027),skin,"Head")
oval("Hair base",(0,.018,1.738),(.121,.113,.081),hair,"Head",seg=24,rings=12)
oval("Occipital taper",(0,.067,1.666),(.108,.059,.128),hair,"Head",seg=24,rings=14)
for i in range(15):
    x=-.091+i*.013
    oval("Swept quiff "+str(i),(x,-.039+i*.004,1.768+.024*(1-abs(x-.018)/.12)+.004*sin(i*5)),(.022,.079,.037+.006*cos(i)),hair2 if i%3==0 else hair,"Head",rot=(.29,-.64+.13*sin(i),-.36),seg=12,rings=8)
for s in [-1,1]:
    oval("Tapered sideburn",(s*.098,.037,1.682),(.021,.068,.060),hair,"Head",rot=(0,s*.16,0))
# Merge mesh pieces by material into one skinned object to keep draw calls low.
bpy.ops.object.select_all(action="DESELECT")
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join(); model=bpy.context.object; model.name="Dilshan • skinned miniature"
# Keyframe clips as independent NLA tracks. Rotations are specified in model axes, converted into local joint space.
rig.animation_data_create()
for p in rig.pose.bones: p.rotation_mode="QUATERNION"
def pose(frame,rot=None,bob=0):
    rot=rot or {}
    for p in rig.pose.bones:
        axis=p.bone.matrix_local.to_quaternion()
        angles=rot.get(p.name,(0,0,0))
        q=Quaternion((1,0,0),angles[0])@Quaternion((0,1,0),angles[1])@Quaternion((0,0,1),angles[2])
        p.rotation_quaternion=axis.inverted()@q@axis
        p.location=axis.inverted()@Vector((0,0,bob if p.name=="Root" else 0))
        p.keyframe_insert("rotation_quaternion",frame=frame,group=p.name); p.keyframe_insert("location",frame=frame,group=p.name)
def clip(name,frames):
    act=bpy.data.actions.new(name); rig.animation_data.action=act
    for frame,rot,bob in frames: pose(frame,rot,bob)
    rig.animation_data.action=None
    track=rig.animation_data.nla_tracks.new(); track.name=name; track.strips.new(name,1,act); track.mute=True
def walk(frame):
    # Local forward is -Y. A planted foot travels backward by the root
    # displacement. Solve hip and knee angles for each ankle in the sagittal plane.
    t=frame/24
    bob=-.014-.046*cos(2*pi*t)**2
    rot={"Spine":(.045,.022*sin(2*pi*t),-.067*cos(2*pi*t)),
         "Head":(-.034,-.016*sin(2*pi*t),.051*cos(2*pi*t))}
    for side,offset in [("L",0),("R",.5)]:
        phase=(t+offset)%1
        swing=max(0,2*phase-1)
        # Cubic swing with matching velocity at toe-off and heel strike.
        y=1.12*(phase-.25-swing*swing*(3-2*swing))
        z=.78+bob-.105*sin(pi*swing)**2
        knee=math.acos(max(-1,min(1,(z*z+y*y-.41**2-.37**2)/(2*.41*.37))))
        hip=math.atan2(y,z)-math.atan2(.37*sin(knee),.41+.37*cos(knee))
        rot["Thigh."+side]=(hip,0,0)
        rot["Shin."+side]=(knee,0,0)
        rot["Foot."+side]=(-hip-knee+.18*sin(2*pi*swing),0,0)
        rot["UpperArm."+side]=(.28*cos(2*pi*phase-.16),0,0)
        rot["Forearm."+side]=(-.19+.09*cos(2*pi*phase-.53),0,0)
    return frame+1,rot,bob
clip("Idle",[(1,{},0),(38,{"Spine":(-.023,0,0),"Head":(.016,0,.06)},0),
             (68,{"Spine":(-.006,0,.018),"Head":(.024,0,-.035)},0),(97,{},0)])
clip("Walk",[walk(i) for i in range(25)])
def gesture(name,base,mid=None):
    clip(name,[(1,{},0),(12,base,0),(24,mid or base,.004),(36,base,0),(48,{},0)])
gesture("Wave",{"UpperArm.R":(-.20,1.13,0),"Forearm.R":(-.45,1.18,0),"Head":(0,0,-.08)},{"UpperArm.R":(-.20,1.13,0),"Forearm.R":(-.2,1.4,.25),"Head":(0,0,-.05)})
gesture("Point",{"UpperArm.L":(-.55,-.84,0),"Forearm.L":(-.55,.1,0),"Head":(0,0,.25)})
gesture("Think",{"UpperArm.R":(-.52,.49,0),"Forearm.R":(-1.72,0,0),"Head":(.10,0,-.13)})
gesture("Type",{"UpperArm.L":(-.45,.12,0),"UpperArm.R":(-.45,-.12,0),"Forearm.L":(-1,0,0),"Forearm.R":(-1,0,0),"Head":(.18,0,0)},{"UpperArm.L":(-.45,.12,0),"UpperArm.R":(-.45,-.12,0),"Forearm.L":(-1.1,0,0),"Forearm.R":(-.85,0,0),"Head":(.18,0,0)})
gesture("Read",{"UpperArm.L":(-.42,.12,0),"UpperArm.R":(-.42,-.12,0),"Forearm.L":(-1.2,0,0),"Forearm.R":(-1.2,0,0),"Head":(.20,0,0)})
# Export all NLA tracks and no unrelated scene objects.
for track in rig.animation_data.nla_tracks: track.mute=False
bpy.ops.object.select_all(action="DESELECT"); rig.select_set(True); model.select_set(True)
OUT.parent.mkdir(parents=True,exist_ok=True)
bpy.context.scene.render.fps=24
bpy.ops.export_scene.gltf(filepath=str(OUT),export_format="GLB",use_selection=True,export_animations=True,export_animation_mode="NLA_TRACKS",export_skins=True)
for track in rig.animation_data.nla_tracks: track.mute=True
for p in rig.pose.bones: p.rotation_quaternion=Quaternion(); p.location=(0,0,0)
bpy.context.view_layer.update()
# Optional local render for review, not shipped as a character substitute.
if os.environ.get("TWIN_RENDER"):
    scene=bpy.context.scene
    scene.render.engine="CYCLES"; scene.cycles.samples=48; scene.cycles.use_denoising=False; scene.render.resolution_x=540; scene.render.resolution_y=720; scene.render.resolution_percentage=100
    scene.world.color=(.20,.20,.20)
    def aim(obj,point): obj.rotation_euler=(Vector(point)-obj.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add(location=(.38,-4.8,1.24)); cam=bpy.context.object; aim(cam,(0,0,.92)); cam.data.type="ORTHO"; cam.data.ortho_scale=2.12; scene.camera=cam
    for loc,power,size in [((2,-4,4),350,3),((-3,-2,2),170,3),((1,3,3),280,2)]:
        bpy.ops.object.light_add(type="AREA",location=loc); l=bpy.context.object; l.data.energy=power; l.data.shape="DISK"; l.data.size=size; aim(l,(0,0,1))
    scene.render.filepath=os.environ["TWIN_RENDER"]; bpy.ops.render.render(write_still=True)
