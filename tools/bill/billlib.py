import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd
import os
REF=os.environ.get('DIPPA_REF','/tmp/dippa-ref')
T=np.array(Image.open(REF+'/turn-v1.png').convert('RGB')); S=np.array(Image.open(REF+'/speech-v1.png').convert('RGB'))
def bill_mask(c):
    hsv=cv2.cvtColor(c,cv2.COLOR_RGB2HSV).astype(int); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    org=(h<=20)&(s>140)&(v>120); line=(h<=22)&(s>90)&(v<150)
    m=nd.binary_closing(org|line,iterations=2); m=nd.binary_fill_holes(m)
    m&=~((h>=21)&(h<=40)&(s>50)&(v>170)); m=nd.binary_opening(m,iterations=2)
    lab,n=nd.label(m); m=lab==(np.argmax(nd.sum(m,lab,range(1,n+1)))+1)
    return nd.binary_fill_holes(m)
