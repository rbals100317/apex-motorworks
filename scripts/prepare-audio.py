"""Prepare licensed field-recording excerpts. Input folder holds the originals
listed in public/audio/CREDITS.md. Requires numpy/scipy; never run at startup."""
from pathlib import Path
import sys, math, warnings
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
warnings.filterwarnings('ignore',category=wavfile.WavFileWarning)
source=Path(sys.argv[1]); out=Path('public/audio');out.mkdir(parents=True,exist_ok=True)
clips=[('touring-idle','0675.wav',2.2,1.4,True),('touring-load','0675.wav',20.0,.8,True),('boxer-idle','wrx.wav',3.5,1.4,True),('boxer-load','wrx.wav',10.3,.65,True),('sport-load','0600.wav',2.15,.60,True),('backfire','pop.wav',0,.50,False)]
for name,file,start,duration,loop in clips:
 sr,x=wavfile.read(source/file);scale=np.iinfo(x.dtype).max if x.dtype.kind in 'iu' else 1;x=x.astype(float)/scale
 if x.ndim>1:x=x.mean(axis=1)
 x=x[int(start*sr):int((start+duration)*sr)];x-=x.mean();x=sosfilt(butter(2,45,fs=sr,btype='highpass',output='sos'),x)
 g=math.gcd(sr,24000);x=resample_poly(x,24000//g,sr//g);sr=24000
 if loop:
  n=int(.045*sr);t=np.linspace(0,1,n);blend=x[-n:]*(1-t)+x[:n]*t;x=np.r_[x[n:-n],blend]
 else:
  n=int(.003*sr);x[:n]*=np.linspace(0,1,n);n=min(len(x)//4,int(.08*sr));x[-n:]*=np.linspace(1,0,n)
 x*=min(.78/max(abs(x)),.18/max(.001,np.sqrt(np.mean(x*x))))
 wavfile.write(out/(name+'.wav'),sr,(x*32767).astype(np.int16));print(name,len(x)/sr,'s',round(np.max(abs(x)),3),'peak')
