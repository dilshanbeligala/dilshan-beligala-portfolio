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
leather=material("Ink leather",(.016,.019,.026),.29,.12)
trim=material("Waxed seams",(.038,.041,.05),.36)
chrome=material("Brushed hardware",(.46,.51,.57),.24,.76)
blue=material("Ultramarine",(.012,.079,.52),.31,.14)
lens=material("Cobalt mirror",(.009,.026,.21),.13,.5)
pants=material("Black ripstop",(.022,.024,.029),.58)
def line(points,r,m,b):
    for a,c in zip(points,points[1:]):
        tube("Piping",a,c,r,r,m,b,8)
def panel(points,m,b):
    ob=mesh("Tailored panel",points,[tuple(range(len(points)))],m,b)
    m.use_backface_culling=False
    return ob
def patch(name,center,dim,m,b,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=2,location=center)
    o=bpy.context.object;o.name=name;o.scale=dim;o.rotation_euler.z=angle
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=o.modifiers.new("Rolled edge","BEVEL");bevel.width=min(dim)*.65;bevel.segments=3
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return bind(o,m,b)
# Open jacket panels follow an elliptical cross-section from placket to centre back.
levels=[(.873,.206,.136,.060),(.881,.212,.139,.059),(.91,.212,.139,.055),(.92,.223,.144,.054),(.946,.232,.15,.053),(.98,.227,.149,.051),(1.055,.211,.139,.046),(1.105,.215,.142,.042),(1.2,.232,.145,.039),(1.27,.245,.14,.041),(1.32,.249,.127,.05),(1.36,.223,.113,.067),(1.4,.14,.082,.078),(1.414,.084,.074,.062)]
rings("Cotton shirt",[(.87,.18,.123,-.002),(.93,.19,.126,0),(1.14,.19,.12,0),(1.29,.207,.118,0),(1.37,.141,.093,0),(1.4,.071,.07,0)],white,"Spine")
oval("Neck",(0,0,1.43),(.073,.068,.095),skin,"Head")
panel([(-.054,-.094,1.421),(0,-.126,1.29),(.054,-.094,1.421)],skin,"Spine")
line([(0,-.129,.85),(0,-.127,1.29)],.0035,white,"Spine")
for j in range(6):
    oval("Button",(.005,-.132,.906+j*.071),(.006,.004,.006),chrome,"Spine",seg=8,rings=5)
for s,sgn in [("L",1),("R",-1)]:
    verts=[];fs=[];n=33
    for j,(z,rx,ry,gap) in enumerate(levels):
        t0=math.asin(gap/rx)
        for i in range(n):
            t=t0+(pi-t0)*i/(n-1)
            f=.003*sin(8*t+z*11)+.002*sin(17*t+z*18)
            verts.append((sgn*(rx+f)*sin(t),-(ry+f)*cos(t),z+.006*sin(t*3+j*.44)))
            if j and i:
                k=len(verts)-1;faceidx=(k-n-1,k-n,k,k-1)
                fs.append(faceidx if sgn==1 else faceidx[::-1])
    mesh("Leather shell",verts,fs,leather,"Spine")
    edge=verts[::n]
    line(edge,.005,chrome,"Spine")
    line([(x+sgn*.009,y-.002,z) for x,y,z in edge],.003,trim,"Spine")
    for j in [2,9]:line(verts[j*n:j*n+14],.0028,trim,"Spine")
    collar=[(sgn*.063,-.076,1.45),(sgn*.152,-.098,1.365),(sgn*.079,-.141,1.335)]
    panel(collar,leather,"Spine");line(collar+collar[:1],.004,trim,"Spine")
    panel([(sgn*.057,-.08,1.429),(sgn*.068,-.139,1.324),(sgn*.015,-.132,1.304)],white,"Spine")
    line([(sgn*.185,-.097,1.075),(sgn*.128,-.132,.963)],.011,rib,"Spine")
    line([(sgn*.185,-.095,1.075),(sgn*.128,-.141,.963)],.003,trim,"Spine")
    panel([(sgn*.069,-.144,.914),(sgn*.174,-.122,.916),(sgn*.186,-.116,1.068),(sgn*.135,-.148,1.012),(sgn*.070,-.152,.96)],leather,"Spine")
    oval("Snap",(sgn*.075,-.138,.899),(.009,.006,.009),chrome,"Spine",seg=10,rings=6)
    a=(sgn*.205,0,1.34); elbow=(sgn*.30,0,1.09); wrist=(sgn*.33,-.015,.87)
    sleeve=[((sgn*x,y,z),radius,w) for x,y,z,radius,w in [
        (.162,0,1.348,.044,0),(.204,0,1.32,.083,0),(.231,0,1.289,.091,0),
        (.255,0,1.226,.086,0),(.272,0,1.17,.078,.04),(.28,0,1.148,.085,.12),
        (.288,0,1.13,.077,.22),(.295,0,1.113,.082,.34),(.3,0,1.09,.08,.5),
        (.305,-.003,1.064,.076,.72),(.309,-.005,1.041,.084,.9),(.315,-.008,1.012,.076,1),
        (.32,-.01,.965,.07,1),(.322,-.01,.948,.076,1),(.324,-.012,.931,.067,1),(.326,-.012,.92,.052,1)]]
    limb("Gathered sleeve",sleeve,leather,"UpperArm."+s,"Forearm."+s)
    tube("Knit cuff",(sgn*.326,-.012,.927),wrist,.055,.046,rib,"Forearm."+s)
    oval("Palm",(sgn*.334,-.021,.838),(.038,.027,.044),skin,"Hand."+s)
    for digit in range(4):
        oval("Finger",(sgn*(.308+.017*digit),-.026,.79+.006*abs(digit-1)),(.010,.016,.037-.003*abs(digit-1)),skin,"Hand."+s,rot=(-.13,0,0),seg=10,rings=6)
    oval("Thumb",(sgn*.302,-.043,.846),(.018,.020,.035),skin,"Hand."+s)
    trouser=[((sgn*x,0,z),radius,w) for x,z,radius,w in [
        (.098,.945,.106,0),(.101,.858,.109,0),(.11,.73,.106,0),(.115,.62,.101,0),
        (.118,.55,.094,.14),(.12,.51,.097,.43),(.12,.48,.091,.65),(.12,.447,.1,.89),
        (.12,.416,.092,1),(.12,.313,.087,1),(.12,.258,.096,1),(.12,.24,.084,1),
        (.12,.213,.101,1),(.12,.192,.095,1),(.12,.179,.079,1),(.12,.143,.078,1)]]
    limb("Cargo trousers",trouser,pants,"Thigh."+s,"Shin."+s)
    patch("Bellows pocket",(sgn*.20,-.045,.661),(.025,.069,.095),pants,"Thigh."+s,-sgn*.48)
    patch("Pocket flap",(sgn*.208,-.05,.742),(.028,.073,.025),trim,"Thigh."+s,-sgn*.48)
    foot="Foot."+s
    def shoe(name,layers,m):
        o=rings(name,layers,m,foot)
        for v in o.data.vertices:v.co.x+=sgn*.12
    shoe("Outsole",[(.004,.078,.153,-.065),(.015,.084,.157,-.065),(.024,.084,.157,-.065)],blue)
    shoe("Midsole",[(.02,.084,.157,-.065),(.044,.085,.157,-.065),(.05,.081,.154,-.065)],white)
    shoe("High top",[(.048,.081,.153,-.065),(.079,.08,.151,-.063),(.092,.078,.135,-.051),(.113,.073,.106,-.022),(.151,.07,.081,0),(.168,.068,.079,0)],blue)
    oval("Toe box",(sgn*.12,-.146,.082),(.064,.06,.017),white,foot)
    patch("Heel tab",(sgn*.12,.077,.127),(.03,.009,.032),white,foot)
    for k in range(4):
        y=-.137+k*.015;z=.1+.012*k
        line([(sgn*.12-.034,y,z),(sgn*.12,y-.006,z+.007),(sgn*.12+.034,y,z)],.004,white,foot)
    for sign in [-1,1]:
        line([(sgn*.12+sign*.077,-.085,.065),(sgn*.12+sign*.074,-.029,.095),(sgn*.12+sign*.066,.023,.093)],.008,white,foot)
oval("Seat",(0,.008,.892),(.194,.105,.092),pants,"Pelvis")
# Face shape and texture are based on the supplied frontal portrait. Side and back are stylized.
rings("Sculpted head",[(1.465,.030,.042,-.004),(1.49,.066,.073,-.003),(1.515,.087,.083,0),(1.55,.102,.091,0),(1.59,.109,.098,0),(1.63,.113,.101,0),(1.67,.111,.104,0),(1.72,.098,.102,.005),(1.76,.068,.074,.006),(1.78,.020,.030,.006)],face,"Head",40,True)
for s in [-1,1]:
    oval("Ear",(s*.111,.002,1.60),(.027,.025,.052),skin,"Head",rot=(0,s*.1,0))
    oval("Ear inset",(s*.124,-.019,1.60),(.010,.008,.027),skin,"Head")
oval("Hair base",(0,.018,1.738),(.121,.113,.081),hair,"Head",seg=24,rings=12)
oval("Occipital taper",(0,.067,1.666),(.108,.059,.128),hair,"Head",seg=24,rings=14)
for i in range(15):
    x=-.091+i*.013
    oval("Swept quiff "+str(i),(x,-.039+i*.004,1.768+.024*(1-abs(x-.018)/.12)+.004*sin(i*5)),(.024,.075,.043+.011*cos(i)),hair2 if i%3==0 else hair,"Head",rot=(.31+.18*sin(i),-.64+.37*sin(i),-.36+.27*cos(i)),seg=12,rings=8)
for s in [-1,1]:
    oval("Tapered sideburn",(s*.098,.037,1.682),(.021,.068,.060),hair,"Head",rot=(0,s*.16,0))
# Curved mirrored sports shield with a separate frame, edge glints and temples.
for side in [-1,1]:
    for frame in [True,False]:
        v=[];f=[]
        for i in range(13):
            u=i/12; x=.004+u*.118
            y=-.142+.067*u**2.4+(.004 if frame else 0)
            ext=.007 if frame else 0
            for z in [1.614+.023*(1-u)**6+.011*u**5-ext,1.666+.005*sin(pi*u)-.005*u**5+ext]:
                v.append((side*x,y,z+.005*u))
            if i:
                k=2*i;ids=(k-2,k,k+1,k-1);f.append(ids if side>0 else ids[::-1])
        mesh("Shield",v,f,blue if frame else lens,"Head")
    line([(side*.119,-.076,1.661),(side*.123,.012,1.647),(side*.114,.039,1.616)],.008,blue,"Head")
    line([(side*.015,-.152,1.661),(side*.054,-.144,1.666),(side*.078,-.13,1.667)],.002,seam,"Head")
patch("Bridge",(0,-.141,1.656),(.015,.006,.018),blue,"Head")
for ob in parts:
    if ob.vertex_groups.get("Head") and ob.name!="Neck":
        for v in ob.data.vertices:
            v.co.x*=1.20;v.co.y*=1.20;v.co.z=1.457+(v.co.z-1.457)*1.16
# Small swept locks at the hairline break up the continuous crown.
for i in range(22):
    t=i/21
    x=(t-.5)*.24
    z=1.801+.038*sin(t*pi)+.014*cos(i*4)
    oval("Hairline wave",(x,-.084+.033*abs(2*t-1),z),(.017,.048,.034+.012*sin(i*3)),hair2 if i%4==0 else hair,"Head",rot=(-.42+.26*cos(i),.68+.25*sin(i),.3),seg=10,rings=6)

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
        rest={"UpperArm.L":(.446,.02,0),"UpperArm.R":(.446,-.02,0),
              "Forearm.L":(-1.14,.74,0),"Forearm.R":(-1.14,-.74,0),
              "Head":(-.055,-.15,.045),"Thigh.L":(0,-.073,0),"Thigh.R":(0,.073,0),
              "Foot.L":(0,.073,.16),"Foot.R":(0,-.073,-.16)}
        angles=rot.get(p.name,rest.get(p.name,(0,0,0)))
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
clip("Idle",[(1,{},0),(38,{"Spine":(-.023,0,0),"Head":(-.04,-.13,.08)},0),
             (68,{"Spine":(-.006,0,.018),"Head":(-.03,-.075,-.045)},0),(97,{},0)])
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
