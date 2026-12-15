"""Native Rive clips of the original painted three-quarter drawings, with a common bridge."""
import hashlib
import math
import subprocess
import xml.etree.ElementTree as ET

# Paths are in the untouched 1448 x 1086 texture. No texture deformation.
CLOSED=[(32,250),(33,244),(36,239),(40,237),(46,235),(58,235),(69,233),(80,229),(90,222),(98,216),(103,214),(108,215),(114,218),(119,223),(129,237),(136,244),(147,251),(151,256),(152,262),(149,268),(141,275),(132,280),(120,284),(105,286),(93,286),(78,285),(64,282),(50,276),(39,268),(34,259)]
PART=[(395,250),(396,244),(400,239),(405,236),(415,235),(426,234),(439,230),(451,224),(461,216),(467,214),(475,216),(482,222),(493,238),(501,246),(510,252),(513,258),(513,264),(508,271),(498,281),(486,289),(470,294),(454,296),(440,295),(427,292),(420,288),(417,282),(418,277),(422,271),(412,269),(403,265),(397,259)]
OPEN=[(760,248),(762,241),(766,237),(772,235),(790,234),(801,231),(814,225),(825,216),(830,214),(836,215),(842,219),(848,226),(858,240),(875,252),(880,258),(881,264),(875,284),(867,304),(859,317),(847,328),(835,334),(822,335),(813,333),(806,328),(802,321),(801,310),(803,290),(802,281),(798,269),(784,266),(770,262),(763,258),(760,253)]
ROUND=[(1121,248),(1123,241),(1128,236),(1133,235),(1148,234),(1161,231),(1172,225),(1184,216),(1190,214),(1196,215),(1204,221),(1216,238),(1230,249),(1237,256),(1239,264),(1233,283),(1226,299),(1217,310),(1207,317),(1197,321),(1183,321),(1173,318),(1165,312),(1160,304),(1159,296),(1161,278),(1159,269),(1144,266),(1133,263),(1125,258)]
DRAWINGS=[(104,CLOSED),(467,PART),(831,OPEN),(1190,ROUND)]
# Seven legacy input slots, four available drawings. The last three are preview fallbacks.
POSES=[1,0,2,3,1,0,3]

def install(rig,bridge=-38,top=-31,scale=.78,angle=-15):
    art=subprocess.check_output(['git','show','7825d0e5fe8d97b157e38cc6a960905578e13306:reference-sheets/dippa/speech-v1.png'])
    assert hashlib.sha256(art).hexdigest()=='7a55f5539a9c6b4e22f375775b9f20660ad7061369927db60b9294d67993147a'
    (rig.path/'assets/speech-v1.png').write_bytes(art)
    rig.tree.insert(0,ET.Element('ImageAsset',file='assets/speech-v1.png',name='DippaSpeech',id='0:98000'))
    for k,idx in enumerate(POSES):
        origin,points=DRAWINGS[idx]
        node=rig.get(341+k)
        label=node.get('name')
        node.clear()
        node.tag='Node'
        node.attrib.update(id='0:'+str(341+k),name=label,x=str(bridge),y=str(top),rotation=str(math.radians(angle)),scaleX=str(scale),scaleY=str(scale))
        maskid='0:'+str(98001+k)
        mask=ET.SubElement(node,'Shape',id=maskid,name=label+'Outline')
        path=ET.SubElement(mask,'PointsPath',isClosed='true')
        for x,y in points:
            ET.SubElement(path,'StraightVertex',x=str(x-origin),y=str(y-214))
        group=ET.SubElement(node,'Node',name=label+'Paint')
        ET.SubElement(group,'ClippingShape',sourceId=maskid)
        ET.SubElement(group,'Image',x=str(724-origin),y=str(543-214),assetId='0:98000')
