"""Prepare local-meter circuit data. Geographic outlines + 90 m terrain DEM.
The resulting geometry is NOT laser-scanned; width/banking/kerbs are modelled.
"""
import json, math, urllib.request, urllib.parse
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parent.parent
R=6378137.0

def read_coords(key):
 if key!='nordschleife':return json.loads((ROOT/f'src/data/{key}.json').read_text())['features'][0]['geometry']['coordinates'][:-1]
 raw=json.loads((ROOT/'src/data/nordschleife-osm.json').read_text());rel=raw['elements'][0]
 segs=[[[p['lon'],p['lat']] for p in m['geometry']] for m in rel['members'] if m['type']=='way' and 'geometry' in m]
 loop=segs.pop(0)
 while segs:
  for i,g in enumerate(segs):
   if g[0]==loop[-1]:loop+=g[1:];break
   if g[-1]==loop[-1]:loop+=g[-2::-1];break
  else:raise ValueError('OSM ways do not form a continuous route')
  segs.pop(i)
 assert loop[0]==loop[-1]
 loop=loop[:-1]
 # T13 vicinity, snapped to the mapped centreline (start placement is approximate).
 idx=min(range(len(loop)),key=lambda i:(loop[i][0]-6.9474)**2+(loop[i][1]-50.3382)**2)
 return loop[idx:]+loop[:idx]

def fetch_dem(batch):
 query=urllib.parse.urlencode({'latitude':','.join(str(round(p[1],6)) for p in batch),'longitude':','.join(str(round(p[0],6)) for p in batch)})
 with urllib.request.urlopen('https://api.open-meteo.com/v1/elevation?'+query,timeout=35) as response:
  d=json.load(response)
 assert len(d['elevation'])==len(batch)
 return d['elevation']

out={}
for key,official in [('yas',5281),('monza',5793),('nordschleife',20832)]:
 coords=read_coords(key);origin=coords[0];lat0=sum(p[1] for p in coords)/len(coords)*math.pi/180
 xy=[[(p[0]-origin[0])*math.pi/180*R*math.cos(lat0),-(p[1]-origin[1])*math.pi/180*R] for p in coords];xy.append(xy[0]);coords=coords+[coords[0]]
 lengths=[0]
 for a,b in zip(xy,xy[1:]):lengths.append(lengths[-1]+math.dist(a,b))
 # Elevations sampled at ~35 m, then gently filtered to avoid DEM staircase artefacts.
 count=math.ceil(lengths[-1]/35);samples=[];geo=[];idx=0
 for i in range(count):
  d=lengths[-1]*i/count
  while idx+1<len(lengths)-1 and lengths[idx+1]<d:idx+=1
  t=(d-lengths[idx])/(lengths[idx+1]-lengths[idx]);samples.append([xy[idx][j]*(1-t)+xy[idx+1][j]*t for j in range(2)]);geo.append([coords[idx][j]*(1-t)+coords[idx+1][j]*t for j in range(2)])
 cache=ROOT/f'src/data/{key}-elevation.json'
 if cache.exists():elev=json.loads(cache.read_text())['elevation']
 else:
  batches=[geo[i:i+80] for i in range(0,len(geo),80)]
  with ThreadPoolExecutor(max_workers=1) as pool:parts=list(pool.map(fetch_dem,batches))
  elev=[x for p in parts for x in p];cache.write_text(json.dumps({'source':'Copernicus GLO-90 via Open-Meteo','resolution_m':90,'coordinates':geo,'elevation':elev},separators=(',',':')))
 assert len(elev)==count
 weights=[1,2,3,4,3,2,1];smooth=[sum(elev[(i+j-3)%count]*w for j,w in enumerate(weights))/16 for i in range(count)]
 # Keep original horizontal nodes; interpolate the terrain samples onto them.
 pts=[]
 for (x,z),d in zip(xy[:-1],lengths[:-1]):
  k=d/lengths[-1]*count;i=int(k)%count;t=k-int(k);y=smooth[i]*(1-t)+smooth[(i+1)%count]*t-smooth[0];pts.append([x,y,z])
 sourceLength=sum(math.dist(a,b) for a,b in zip(pts,pts[1:]+pts[:1]));factor=official/sourceLength
 pts=[[round(x*factor,4),round(y,3),round(z*factor,4)] for x,y,z in pts]
 out[key]={'officialLength':official,'sourceLength':round(sourceLength,3),'horizontalScale':round(factor,7),'origin':origin,'elevationDatum':round(smooth[0],2),'elevationResolution':90,'elevationRange':[round(min(elev),1),round(max(elev),1)],'license': 'ODbL-1.0' if key=='nordschleife' else 'MIT', 'attribution': '© OpenStreetMap contributors' if key=='nordschleife' else 'Tomislav Bacinger', 'elevationSource': 'Open-Meteo / Copernicus DEM 2021 GLO-90', 'elevationLicense': 'CC-BY-4.0', 'processedDate':'2026-11-30', 'points':pts}
 print(key, 'nodes',len(pts),'raw3D',round(sourceLength,1),'target',official,'scale',round(factor,5),'DEM',min(elev),max(elev),flush=True)
(ROOT/'src/data/circuits.json').write_text(json.dumps(out,separators=(',',':')))

(ROOT/'public/track-data.json').write_text(json.dumps(out,separators=(',',':')))
