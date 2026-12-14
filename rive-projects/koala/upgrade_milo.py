"""Apply once to koala v4.11 scene.rml. Preserve existing IDs and mesh data."""
from pathlib import Path
from copy import deepcopy
import xml.etree.ElementTree as ET
import re
path=Path(__file__).with_name('scene.rml')
s=path.read_text()
assert 'name="hold_feather"' not in s
s=re.sub(r'<Fill name="StudioBg">.*?</Fill>', '',s,flags=re.S)
# Use one Solo selection for the entire grip, so no opacity is blended.
a=s.index('            <!-- Prop-Inside-Grip')
b=s.index('            <Solo',a)
grip=s[a:b].replace(' opacity="0"','').replace('x="22" y="-22"', 'x="32" y="-31"')
s=s[:a]+s[b:]
s=s.replace('                <Image x="10" y="0" rotation="0.61"  scaleX="0.44"  scaleY="0.44" assetId="0:133" name="HandR_Grip" id="0:293"/>',
'''                <Node name="FeatherGrip" id="0:900">
'''+grip+'''                    <Image x="10" y="0" rotation="0.61" scaleX="0.44" scaleY="0.44" assetId="0:133" name="HandR_Grip" id="0:293"/>
                </Node>''')
s=re.sub(r' *<KeyedObject objectId="0:29[67]">.*?</KeyedObject>\n','',s,flags=re.S)
root=ET.fromstring(s)
def xml(e):return ET.tostring(e,encoding='unicode')
def find(tag,name):return root.find('.//'+tag+'[@name="'+name+'"]')
def track(anim,obj,key,frames):
    k=anim.find('KeyedObject[@objectId="0:%d"]'%obj)
    if k is None:k=ET.SubElement(anim,'KeyedObject',objectId='0:'+str(obj))
    p=k.find('KeyedProperty[@propertyKey="%d"]'%key)
    if p is None:p=ET.SubElement(k,'KeyedProperty',propertyKey=str(key))
    p[:]=[]
    for f,v in frames:
        if key==296:
            ET.SubElement(p,'KeyFrameId',value='0:'+str(v),frame=str(f))
        else:
            d=ET.SubElement(p,'KeyFrameDouble',value=str(v),frame=str(f),interpolationType='cubic')
            ET.SubElement(d,'CubicEaseInterpolator',x1='0.42',y1='0',x2='0.58',y2='1')
def append(anim,layer,value,aid,duration):
    global s
    anim.attrib.update(id='0:'+str(aid),loopValue='oneShot',duration=str(duration))
    l=find('StateMachineLayer',layer)
    tr=deepcopy(l.find('AnyState/StateTransition'))
    tr.set('stateToId','0:'+str(aid+100))
    tr.find('.//TransitionValueNumberComparator').set('value',str(value))
    st=ET.Element('AnimationState',x=str(180*(value+1)),y='0',animationId='0:'+str(aid),id=tr.get('stateToId'))
    def insert(token,txt):
        global s
        i=s.index(token,s.index('name="'+layer+'"'))
        s=s[:i]+txt+'\n                '+s[i:]
    insert('</AnyState>',xml(tr))
    insert('</StateMachineLayer>',xml(st))
    i=s.index('</Artboard>')
    ET.indent(anim,space='    ',level=2)
    s=s[:i]+'    '+xml(anim)+'\n    '+s[i:]
# Pelvis, torso/head angles, far/near hand targets and Solo values.
idle=(360,513,0,0,450,514,266,514,290,270)
contact=(350,542,.15,.10,506,534,242,520,900,270)
hold=(362,513,.02,-.04,512,388,332,452,900,272)
def pose(name,frames):
    anim=deepcopy(find('LinearAnimation','reach_grab'))
    anim.set('name',name)
    for i,(o,p) in enumerate([(230,90),(230,91),(231,15),(232,15),(223,13),(223,14),(222,13),(222,14),(289,296),(269,296)]):
        track(anim,o,p,[(t,v[i]) for t,v in frames])
    return anim
reach=pose('reach_grab',[(0,idle),(27,contact[:8]+(290,270)),(28,contact),(48,(357,519,.06,0,520,441,315,459,900,272)),(62,hold)])
reach.attrib.update(loopValue='oneShot',duration='62')
ET.indent(reach,space='    ',level=2)
s=re.sub(r'<LinearAnimation [^>]*name="reach_grab".*?</LinearAnimation>',xml(reach),s,flags=re.S)
actions=[
 ('hold_feather',[(0,hold)]),
 ('release_feather',[(0,hold),(23,contact),(24,contact[:8]+(290,270)),(52,idle)]),
 ('point',[(0,idle),(20,(360,513,.02,-.06,526,409,266,514,292,270))]),
 ('crouch',[(0,idle),(28,(350,542,.15,.10,473,532,253,529,290,270))]),
 ('hug',[(0,idle),(16,(365,516,.04,.02,535,420,291,420,294,274)),(40,(370,522,.08,.10,483,409,361,441,294,274))])]
for v,(name,frames) in enumerate(actions,4):
    append(pose(name,frames),'LocomotionLayer',v,910+v,max(1,frames[-1][0]))
blink=ET.Element('LinearAnimation',name='slow_blink')
track(blink,360,296,[(0,361),(4,364),(10,362),(20,364),(26,361)])
append(blink,'EmotionEyesLayer',4,920,28)
yawn=ET.Element('LinearAnimation',name='yawn')
track(yawn,370,296,[(0,371),(8,373),(20,372),(54,373),(68,371)])
append(yawn,'MouthLayer',6,921,72)
new=ET.fromstring(s)
def ids(r):return [e.get('id') for e in r.iter() if 'id' in e.attrib]
assert len(ids(new))==len(set(ids(new))) and set(ids(root))<=set(ids(new))
assert len(new.findall('.//LinearAnimation'))==24
path.write_text(s)
