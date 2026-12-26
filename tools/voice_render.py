"""Records every narrator line: python voice_render.py <shard> <shards>. Several takes each, keep the most natural one whose words are all heard right."""
import json,sys,subprocess,re,os,numpy as np,soundfile as sf
from voice_tts import *
V=[["bm_fable",.6],["am_fenrir",.4]];L=json.load(open('voice_lines.json'));i,n=int(sys.argv[1]),int(sys.argv[2]);os.makedirs('out',exist_ok=True);os.makedirs('wav',exist_ok=True)
def trim(a,g=.012):
    e=np.where(np.abs(a)>g*np.abs(a).max())[0];return a[max(0,e[0]-480):e[-1]+1900]
def split(t,s,gap):
    ps=re.findall(r'[^.?!]+[.?!]+',t);out=[]
    for j,p in enumerate(ps):
        out+=[trim(kokoro(p.strip(),V,s))]+([np.zeros(int(SR*gap),np.float32)] if j<len(ps)-1 else [])
    return np.concatenate(out)
for k,t in ([(k,L[k]) for k in sys.argv[3:]] or list(L.items())[i::n]):
    many=len(re.findall(r'[.?!]',t))>1;T=[]
    for s in(.92,1.0):
        T.append(('whole',s,trim(kokoro(t,V,s))))
        if many:T.append(('paused',s,split(t,s,.34)))
    R=[]
    for nm,s,a in T:
        w=wer(t,hear(a));m=mos(a);R.append((m-6*w+(.12 if nm=='paused' else 0),m,w,nm,s,a))
    b=max(R,key=lambda r:r[0]);a=b[5]
    a=a/np.sqrt(np.mean(a[np.abs(a)>.01]**2))*.13;a=np.tanh(a*1.1)/1.1  # same loudness for every line
    a[:120]*=np.linspace(0,1,120);a[-900:]*=np.linspace(1,0,900);sf.write(f'wav/{k}.wav',a,SR)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'wav/{k}.wav','-c:a','libmp3lame','-b:a','56k','-ac','1',f'out/{k}.mp3'],check=True)
    print(f'{k:11s} {b[1]:.2f} wer {b[2]:.2f} {b[3]} {b[4]} {len(a)/SR:.1f}s'+(f'  HEARD: {hear(b[5])}' if b[2] else ''),flush=True)
