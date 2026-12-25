import json, io, zipfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import welch, correlate
root=Path('engine-audio-diagnostics')
bands=[25,60,160,400,1200,3500,10000]
def measure(rate,x):
    if np.issubdtype(x.dtype,np.integer): x=x.astype(float)/max(abs(np.iinfo(x.dtype).min),np.iinfo(x.dtype).max)
    x=np.asarray(x,dtype=float)
    if x.ndim>1: x=x.mean(axis=1)
    peak=float(np.max(np.abs(x))); rms=float(np.sqrt(np.mean(x*x)))
    y=x-x.mean()
    f,p=welch(y,rate,nperseg=min(len(y),16384))
    total=max(float(p.sum()),1e-30)
    ac=correlate(y,y,mode='full',method='fft')[len(y)-1:]
    return dict(rate=rate,rms=rms,peak=peak,crest_db=20*np.log10(max(peak,1e-15)/max(rms,1e-15)),over_full_scale=int(np.sum(np.abs(x)>=1)),band_pct={f'{a}-{b}':float(100*p[(f>=a)&(f<b)].sum()/total) for a,b in zip(bands,bands[1:])},dc=float(x.mean()),idle_period_correlation=float(ac[round(rate*30/813)]/max(ac[0],1e-30)))
report={}
for file in sorted(root.glob('*.wav')):
    report[file.stem]=measure(*wavfile.read(file))
archive=Path('audio-import/good Car Sounds.zip')
if archive.exists():
    with zipfile.ZipFile(archive) as z:
        name=next((n for n in z.namelist() if n.endswith('4cyl/bank_086/sound_002.wav')),None)
        if name: report['reference-I4-idle']=measure(*wavfile.read(io.BytesIO(z.read(name))))
(root/'metrics.json').write_text(json.dumps(report,indent=2))
for k,v in report.items():
    if k.endswith('-mix') or k.startswith('reference') or k.startswith('813-'): print(k,json.dumps(v))
