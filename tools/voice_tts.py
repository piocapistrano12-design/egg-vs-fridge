"""Offline voice tools: two speech models, a naturalness score, and a transcriber to check every word."""
import os,sys,re,json,functools,numpy as np,warnings;warnings.filterwarnings('ignore')
W=os.environ.get('VOICE_MODELS','models')+'/' # folder that holds the speech models, see README
sys.path.insert(0,W+'mos/SpeechMOS')
SR=24000
@functools.cache
def _kok():
    from kokoro_onnx import Kokoro
    return Kokoro(W+'kokoro-v1.0.onnx',W+'voices-v1.0.bin')
@functools.cache
def _g2p(british):
    from misaki import en,espeak
    return en.G2P(trf=False,british=british,fallback=espeak.EspeakFallback(british=british))
def kokoro(text,voice='bm_george',speed=1.0):
    k=_kok();b=(voice if isinstance(voice,str) else voice[0][0])[0]=='b'
    st=k.get_voice_style(voice) if isinstance(voice,str) else sum(w*k.get_voice_style(v) for v,w in voice)
    a,sr=k.create(_g2p(b)(text)[0],voice=st,speed=speed,is_phonemes=True,trim=False)
    return np.asarray(a,np.float32)
@functools.cache
def _pocket():
    import sherpa_onnx as so
    d=W+'sherpa-onnx-pocket-tts-2026-01-26/'
    c=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(pocket=so.OfflineTtsPocketModelConfig(lm_flow=d+'lm_flow.onnx',lm_main=d+'lm_main.onnx',encoder=d+'encoder.onnx',decoder=d+'decoder.onnx',text_conditioner=d+'text_conditioner.onnx',vocab_json=d+'vocab.json',token_scores_json=d+'token_scores.json'),num_threads=4,provider='cpu'))
    return so,so.OfflineTts(c)
def pocket(text,ref,seed=0,steps=5,temp=.7):
    so,t=_pocket();g=so.GenerationConfig();g.reference_audio=ref;g.reference_sample_rate=SR;g.num_steps=steps;g.extra={'seed':seed,'temperature':temp,'max_reference_audio_len':14}
    r=t.generate(text,g);return np.asarray(r.samples,np.float32)
@functools.cache
def _mos():
    import torch
    from speechmos.utmos22.strong.model import UTMOS22Strong
    m=UTMOS22Strong();m.load_state_dict(torch.load(W+'mos/utmos22.pt',map_location='cpu'));m.eval();return torch,m
def mos(a):
    t,m=_mos()
    with t.no_grad(): return float(m(t.from_numpy(np.asarray(a,np.float32)).unsqueeze(0),SR)[0])
@functools.cache
def _asr():
    import sherpa_onnx as so
    d=W+'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/'
    return so.OfflineRecognizer.from_transducer(encoder=d+'encoder.int8.onnx',decoder=d+'decoder.int8.onnx',joiner=d+'joiner.int8.onnx',tokens=d+'tokens.txt',num_threads=4,model_type='nemo_transducer')
def hear(a):
    r=_asr();s=r.create_stream();s.accept_waveform(SR,np.concatenate([np.zeros(4800,np.float32),a,np.zeros(7200,np.float32)]));r.decode_stream(s);return s.result.text.strip()
norm=lambda s:re.sub(r'[^a-z0-9 ]','',s.lower().replace('it is','its').replace("isn't",'isnt').replace('-',' ')).split()
def wer(ref,hyp):
    a,b=norm(ref),norm(hyp);d=np.arange(len(b)+1)
    for i,x in enumerate(a,1):
        p=d.copy();d[0]=i
        for j,z in enumerate(b,1): d[j]=min(p[j]+1,d[j-1]+1,p[j-1]+(x!=z))
    return d[-1]/max(1,len(a))
def lilt(a):
    """How much the pitch moves, in semitones: a monotone reads as a robot."""
    import librosa
    f=librosa.pyin(np.asarray(a),fmin=65,fmax=420,sr=SR,frame_length=1024)[0];f=f[~np.isnan(f)]
    return float(np.std(12*np.log2(f/np.median(f)))) if len(f)>5 else 0
