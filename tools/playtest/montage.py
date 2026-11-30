import sys
from PIL import Image
out=sys.argv[1]; crop=None
args=sys.argv[2:]
if args[0].startswith('crop='):
    crop=[float(x) for x in args[0][5:].split(',')]; args=args[1:]
ims=[Image.open(a).convert('RGB') for a in args]
if crop:
    ims=[im.crop((int(crop[0]*im.width),int(crop[1]*im.height),int(crop[2]*im.width),int(crop[3]*im.height))) for im in ims]
h=max(im.height for im in ims); w=sum(im.width for im in ims)+4*(len(ims)-1)
m=Image.new('RGB',(w,h),(20,20,20)); x=0
for im in ims:
    m.paste(im,(x,0)); x+=im.width+4
m.save(out)
