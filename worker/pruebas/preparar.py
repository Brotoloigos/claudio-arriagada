# Paso único: separa el JavaScript público, agrega estilos nuevos y crea los íconos del editor.
from PIL import Image, ImageDraw, ImageFont
import glob
R='D:/Proyectos/claudio-arriagada-web/'
h=open(R+'index.html',encoding='utf8').read(); i=h.rindex('<script>')+9; js=h[i:h.rindex('</script>')]
a="    e.preventDefault(); t.textContent=a.dataset.video;\n    var i=document.createElement('iframe'); i.src=s; i.title=a.dataset.video; i.allow='autoplay; fullscreen'; i.allowFullscreen=true;"
assert js.count(a)==1
js=js.replace(a,"""    e.preventDefault(); t.textContent=a.dataset.video;
    var propio=/^\\/media\\//.test(s),i=document.createElement(propio?'video':'iframe'); i.src=s;
    if(propio){i.controls=true;i.autoplay=true;i.playsInline=true;}else{i.title=a.dataset.video;i.allow='autoplay; fullscreen';i.allowFullscreen=true;}""")
b="    return null;\n  }"; assert js.count(b)==1
js=js.replace(b,"    m=u.match(/\\/media\\/[^/]+\\.(?:mp4|webm)$/); if(m) return m[0];\n    return null;\n  }")
open(R+'assets/pagina-publica.js','w',encoding='utf8',newline='\n').write(js.strip()+'\n')
c=open(R+'assets/nueva.css',encoding='utf8').read()
if '.cf{' not in c:
    c+='''/* contenido que sube Claudio desde el editor */
.cha li.cf{display:grid;grid-template-columns:104px minmax(0,1fr);gap:18px;align-items:center}
.cha li.cf>img{width:104px;height:84px;object-fit:cover}
.cha li div>*{display:block}
.vf video{width:100%;height:100%;display:block;background:#000}
.serv>img{min-height:100%}
@media(max-width:900px){.cha li.cf{grid-template-columns:84px minmax(0,1fr);gap:14px}.cha li.cf>img{width:84px;height:84px}.serv>img{min-height:0}}
'''
    open(R+'assets/nueva.css','w',encoding='utf8',newline='\n').write(c)
for n in (180,512):
    im=Image.new('RGB',(n,n),'#14532D'); d=ImageDraw.Draw(im); f=ImageFont.truetype('georgiab.ttf',int(n*.5)); d.text((n/2,n*.49),'CA',font=f,fill='#CFE5A6',anchor='mm')
    im.save(f'{R}worker/editor/icono-{n}.png')
k=R+'worker/construir.mjs'; t=open(k,encoding='utf8').read()
if "Freire'" not in t:
    t=t.replace("  d.temporadas = y('temporadas');","  d.charlas.find(c => c.foto?.includes('charla-freire')).foto = ''; // ya es la foto grande de la sección\n  d.temporadas = y('temporadas');")
    open(k,'w',encoding='utf8',newline='\n').write(t)
print('ok')
