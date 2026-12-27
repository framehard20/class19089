"""Une los fotogramas con el fondo fijo y crea los bucles (.mp4) en public/3d. Uso: vids.py NOMBRE..."""
import glob,os,subprocess,sys
from PIL import Image,ImageFilter
from inicio import BORDE,INICIO
O='../public/3d/'
for n in sys.argv[1:]:
    base=Image.open('salida/fondo_%s.png'%n).convert('RGB'); W,H=base.size
    F=sorted(glob.glob('salida/anim_%s/*.png'%n)); x0,x1,y0,y1=BORDE.get(n,(0,1,.24,.96))
    m=Image.new('L',(W,H),0); g=lambda v,e,s:0 if v==0 else e if v==1 else round(v*e)+s*12
    m.paste(255,(g(x0,W,1),H-(H if y1==1 else round(y1*H)-12),g(x1,W,-1),H-(0 if y0==0 else round(y0*H)+12))); m=m.filter(ImageFilter.GaussianBlur(5))
    if x1==1: m.paste(m.crop((W-20,0,W-19,H)).resize((20,H)),(W-20,0))
    if x0==0: m.paste(m.crop((19,0,20,H)).resize((20,H)),(0,0))
    k=INICIO.get(n); seq=[(i+k)%len(F) for i in range(len(F))] if k is not None else list(range(len(F)))+list(range(len(F)-2,0,-1))
    fr=[Image.composite(Image.open(f).convert('RGB'),base,m).tobytes() for f in F]
    # Fuera los fotogramas repetidos: en bucle parecen una parada
    seq=[a for a,b in zip(seq,seq[1:]+seq[:1]) if fr[a]!=fr[b]]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%(W,H),'-r','20','-i','-',*(['-vf','crop=832:468:0:0'] if n=='monedas' else []),'-an','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',O+n+'.mp4'],stdin=subprocess.PIPE)
    for i in seq: p.stdin.write(fr[i])
    p.stdin.close(); p.wait()
    # Sin cartel aparte, la imagen fija es el primer fotograma
    cartel='salida/cartel_%s.png'%n
    c=Image.open(cartel).convert('RGB') if os.path.exists(cartel) else Image.frombytes('RGB',(W,H),fr[seq[0]])
    if n=='monedas': c=c.crop((0,0,c.width,round(c.height*.9)))
    c.save(O+n+'.webp',quality=90,method=6); print(n,len(seq)/20,'s')
