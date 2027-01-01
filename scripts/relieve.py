"""El relieve de los mapas de viaje: assets/mapas/relieve-<mapa>-v1.webp.

    node scripts/viajes-mapa.mjs | python3 scripts/relieve.py <carpeta> [mapa ...]

Hace falta solo si cambia el marco de un mapa (sus rutas, el alto o el margen en
scripts/viajes/mapas.mjs) o si se suma uno. Las alturas son SRTM de la NASA, de
dominio publico, servidas por AWS Terrain Tiles; se bajan una vez a <carpeta>,
que va fuera del repo (unos 800 MB). Necesita numpy y Pillow. Despues:
node scripts/imagenes.mjs, node scripts/versiones.mjs y la huella en biblioteca.json.
"""
import gzip,json,os,sys,urllib.request
import numpy as np
from PIL import Image
if len(sys.argv)<2: sys.exit(__doc__)
CARPETA=sys.argv[1]; DESTINO=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','mapas')

def alturas():
    """De 21 a 27 S y de 69 a 64 O, a 3 segundos de arco (unos 90 m); filas de norte a sur."""
    M=np.zeros((6*1200,5*1200),np.float32)
    for i,lat in enumerate(range(22,28)):
        for j,lon in enumerate(range(69,64,-1)):
            n=f'S{lat}W{lon:03d}.hgt'; f=os.path.join(CARPETA,n)
            if not os.path.exists(f):
                with urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/skadi/S{lat}/{n}.gz',timeout=180) as q: datos=gzip.decompress(q.read())
                with open(f,'wb') as s: s.write(datos)
            a=np.fromfile(f,'>i2').reshape(3601,3601)[:3600,:3600].astype(np.float32); a[a<-100]=np.nan
            M[i*1200:(i+1)*1200,j*1200:(j+1)*1200]=np.nan_to_num(np.nanmean(a.reshape(1200,3,1200,3),axis=(1,3)))
    return M
M=alturas()

def muestra(lon,lat):
    x=np.clip((lon+69)*1200-.5,0,M.shape[1]-2); y=np.clip((-21-lat)*1200-.5,0,M.shape[0]-2)
    i=y.astype(int);j=x.astype(int);a=y-i;b=x-j
    return M[i,j]*(1-a)*(1-b)+M[i+1,j]*a*(1-b)+M[i,j+1]*(1-a)*b+M[i+1,j+1]*a*b
def suave(z,r):
    k=np.exp(-np.arange(-3*r,3*r+1)**2/(2*r*r)); k/=k.sum(); p=len(k)//2
    z=np.apply_along_axis(lambda v:np.convolve(np.pad(v,p,'edge'),k,'valid'),0,z)
    return np.apply_along_axis(lambda v:np.convolve(np.pad(v,p,'edge'),k,'valid'),1,z)
# altura -> color: valle verde grisáceo, media arena, alta tostado claro, cumbres casi blanco
H=[700,1300,2000,2800,3600,4400,5200,6200]
C=np.array([[224,232,214],[230,234,217],[240,236,220],[243,232,213],[240,225,205],[238,226,213],[246,241,235],[255,255,255]],float)
marcos=json.load(sys.stdin)
for c,m in marcos.items():
    if len(sys.argv)>2 and c not in sys.argv[2:]: continue
    W,Hh=m['ancho']*2,m['alto']*2
    lon=m['oeste']+(np.arange(W)+.5)/W*(m['este']-m['oeste']); lat=m['norte']+(np.arange(Hh)+.5)/Hh*(m['sur']-m['norte'])
    X,Y=np.meshgrid(lon,lat); z=suave(muestra(X,Y),1.6)
    dx=(m['este']-m['oeste'])/W*101400; dy=(m['norte']-m['sur'])/Hh*111200
    gy,gx=np.gradient(z,dy,dx); ex=3.2
    nx,ny,nz=-gx*ex,gy*ex,np.ones_like(z); n=np.sqrt(nx*nx+ny*ny+1)
    def luz(az,al):
        a,e=np.radians(az),np.radians(al); return np.clip((nx*np.sin(a)*np.cos(e)+ny*np.cos(a)*np.cos(e)+np.sin(e))/n,0,1)
    s=.7*luz(315,42)+.3*luz(260,50); s=(s-np.sin(np.radians(42))*.7-np.sin(np.radians(50))*.3)
    col=np.stack([np.interp(z,H,C[:,i]) for i in range(3)],-1)
    sombra=np.array([120,98,92.]); k=np.clip(-s*1.05,0,.62)[...,None]; l=np.clip(s*.9,0,.5)[...,None]
    o=col*(1-k)+sombra*k; o=o*(1-l)+255*l
    Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(os.path.join(DESTINO,f'relieve-{c}-v1.webp'),quality=72,method=6)
    print(c,W,Hh,round(z.min()),round(z.max()))
