# une los fotogramas (recorte) con la imagen fija y crea los dos bucles
import glob,subprocess
from PIL import Image,ImageFilter
hi=Image.open('salida/hero_hi.png').convert('RGB'); W,H=1280,800
base=hi.resize((W,H),Image.LANCZOS)
F=sorted(glob.glob('salida/anim/*.png')); box=(int(.40*W)+2,int(.10*H)+2,int(.92*W)-2,H)
m=Image.new('L',(W,H),0); m.paste(255,(box[0]+14,box[1]+14,box[2]-14,H)); m=m.filter(ImageFilter.GaussianBlur(6))
seq=list(range(len(F)))+list(range(len(F)-2,0,-1)); print(len(F),len(seq))
fr=[Image.composite(Image.open(f).convert('RGB'),base,m).tobytes() for f in F]
o='../public/3d/'
x=int(W*.415); 
for name,vf,crf in(('portada-ancha','scale=1600:1000:flags=lanczos',20),('portada-movil',f'crop=640:800:{x}:0',20)):
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-vf',vf,'-an','-c:v','libx264','-preset','slow','-crf',str(crf),'-pix_fmt','yuv420p','-movflags','+faststart',o+name+'.mp4'],stdin=subprocess.PIPE)
    for i in seq: p.stdin.write(fr[i])
    p.stdin.close(); p.wait()

from PIL import Image
import os,sys
o='../public/3d/'
def g(n): 
    return Image.open('salida/%s_hi.png'%n).convert('RGB')
h=g('hero');w,H=h.size; x=int(w*.415)
h.save(o+'portada-ancha.webp',quality=86,method=6)
c=h.crop((x,0,x+int(H*.8),H)); c.save(o+'portada-movil.webp',quality=84,method=6)
for n in('monedas','precio','animados','codigo','edicion','webs','metricas'): g(n).save(o+n+'.webp',quality=84,method=6)
for f in sorted(os.listdir(o)): print(f,os.path.getsize(o+f)//1000,'KB')
