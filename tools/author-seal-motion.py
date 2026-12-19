"""blender -b assets/hero-sunburst.blend -P tools/author-seal-motion.py
Build the editable action reel and sample Blender's curves for the web runtime.
The source .blend is never overwritten. One marker per spell, in frames at 48 fps.
"""
import bpy, json, math
from pathlib import Path
from mathutils import Euler
base = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
rig = bpy.data.objects['Armature']
rig.animation_data_clear()
scene.render.fps = 48
scene.timeline_markers.clear()
# Pitch, outward sweep and elbow bend, in radians. The right side is mirrored.
arm = dict(rest=(.06,.15,.18), seal=(-.56,-.18,1.45), pull=(-.22,.4,1.55),
    push=(-1.44,.03,.17), cross=(-1.05,-.47,.74), fan=(-.79,1.19,.32),
    lift=(-2.25,.31,.36), sky=(-2.86,.12,.16), drop=(-.34,.14,.19),
    reach=(-1.83,.07,.25), guard=(-.47,.13,1.13), draw=(.82,.29,.57),
    point=(-1.3,-.09,.14), wide=(-1.36,.84,.28), arc=(-1.88,.63,.78),
    crown=(-1.61,-.15,1.26), scoop=(-.59,.46,.71), fist=(-1.03,.04,1.62))
# Each row: duration, preparation, release and follow-through.
# Body channels are forward inclination, axial rotation and lowering of hips.
poses = {
 'seal':'seal seal .04 0 .04', 'open':'fan fan -.1 0 .05','push':'push push .19 0 .12',
 'cup':'scoop scoop .15 0 .18','rise':'lift lift -.15 0 .02','high':'sky sky -.14 0 0',
 'left':'wide cross .04 -.42 .11','right':'cross wide .04 .42 .11','cross':'cross cross .12 0 .16',
 'draw':'guard draw .03 -.48 .14','aim':'pull point .16 .4 .09','flare':'arc lift -.11 -.24 .05',
 'raise':'fan sky -.12 -.32 .03','cut':'draw push .24 .47 .13','strike':'cross drop .51 .31 .39',
 'slam':'drop drop .81 0 .56','kneel':'guard drop .64 .23 .52','orbit':'lift wide -.07 .34 .11',
 'shield':'push guard .04 -.26 .09','collect':'seal fist -.08 -.16 .03','bow':'fist fist .24 0 .22',
 'cast':'drop reach .02 .38 .08','split':'point fan .08 -.35 .16','ward':'guard guard .02 0 .1',
 'sweep':'wide point .16 .27 .09','crown':'crown crown -.16 0 .03','bind':'point point .21 0 .16',
 'clasp':'guard fist .12 .25 .13','pour':'pull scoop .18 -.34 .19','veil':'fan guard .04 -.21 .12',
 'aimUp':'pull lift -.1 .15 .02','break':'draw draw .33 0 .28','spin':'arc cross -.05 -.5 .06'
}
clips = """
volley 26 cup open orbit
dragon 32 left orbit aim
meteor 39 collect raise strike
ignite 22 cross flare open
firewall 27 pour rise shield
prison 30 pour draw cast
boat 33 bow slam rise
tsunami 39 cup open push
waterbubbles 22 guardL sweep shield
waterwall 27 cup shield wideL
lance 20 draw aim cut
bird 24 cup high slam
thunder 36 collect raise aim
discharge 22 clasp split break
stormfield 29 bow open left
windslash 24 cross right cut
tornado 27 left flare raise
aircombo 21 draw cut left
windwall 26 right orbit veil
windspirit 37 cup orbit open
earthspikes 25 draw strike aim
earthcraterspikes 29 bow slam split
earthquake 31 high slam kneel
earthwall 30 slam cup rise
earthgravity 39 bow collect high
lightray 22 clasp aim shield
rainbowray 26 collect bind push
lightdome 34 cross crown rise
lightmirror 27 left shield flare
jacob 40 open high bind
shadowclone 28 seal kneel right
shadowcommand 21 veil aim split
shadowbind 30 cross bind clasp
domain 38 kneel veil open
shadowdive 23 clasp break kneel
flowerpoison 27 pour sweep open
vinebind 28 cup cross bind
bamboostab 24 bow cut split
walnutarmor 29 open cross ward
woodseed 38 kneel slam rise
snowball 31 pour crown push
icebind 25 spin shield clasp
icefog 30 cross open veil
blizzard 32 spin orbit high
snowstorm 39 pour collect open
"""
poses.update(guardL='guard scoop .08 -.1 .04',wideL='wide lift -.02 -.2 .08')
def channels(key):
    a,b,*body=poses[key].split()
    return [*arm[a],*arm[b],*map(float,body)]
start=1
controller=bpy.data.objects.new('Seal choreography', None)
scene.collection.objects.link(controller)
indices=[]
for line in clips.strip().splitlines():
    style,frames,anticipate,release,follow=line.split()
    frames=int(frames)
    keys=[(0,'seal'),(.265,anticipate),(.54,release),(.715,follow),(1,'seal')]
    scene.timeline_markers.new(style, frame=start)
    indices.append((style,start,frames))
    for t,key in keys:
        f=start+round(t*frames)
        values=channels(key)
        controller['motion']=values
        controller.keyframe_insert(data_path='["motion"]',frame=f)
        for i,side in enumerate(('L','R')):
            sign=1 if not i else -1
            pitch,sweep,bend=values[i*3:i*3+3]
            for part,angles in [('UpperArm',(pitch,0,sign*(sweep-1.55))),('LowerArm',(0,-sign*bend,0))]:
                bone=rig.pose.bones['J_Bip_'+side+'_'+part]
                bone.rotation_mode='QUATERNION'
                bone.rotation_quaternion=Euler(angles,'ZYX').to_quaternion()
                bone.keyframe_insert(data_path='rotation_quaternion',frame=f)
        chest=rig.pose.bones['J_Bip_C_Chest']
        chest.rotation_mode='QUATERNION'
        chest.rotation_quaternion=Euler((values[6],values[7],0)).to_quaternion()
        chest.keyframe_insert(data_path='rotation_quaternion',frame=f)
    start+=frames+5
assert len(indices)==45
scene.frame_start=1
scene.frame_end=start
action=controller.animation_data.action
curves=sorted(action.layers[0].strips[0].channelbag(controller.animation_data.action_slot).fcurves,key=lambda c:c.array_index)
assert len(curves)==9
data={name:[frames,[[round(c.evaluate(start+frames*i/16),4) for c in curves] for i in range(17)]] for name,start,frames in indices}
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(base/'assets'/'seal-choreography.blend'),copy=True,compress=True)
(base/'src'/'seal-motion.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
print('Baked',len(data),'clips')
