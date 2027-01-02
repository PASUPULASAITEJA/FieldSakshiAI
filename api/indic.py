import os
from pathlib import Path
import numpy as np
import json,unicodedata,itertools,sys

def features(samples):
    x=np.pad(samples,(256,256),mode='reflect')
    frames=np.lib.stride_tricks.sliding_window_view(x,512)[::160]
    power=abs(np.fft.rfft(frames*np.pad(np.hanning(401)[:-1],56)))**2
    hz=700*(np.geomspace(1,1+8000/700,82)-1)
    bins=np.linspace(0,8000,257)[:,None]
    slopes=(bins-hz[:-1])/np.diff(hz)
    weights=np.maximum(0,np.minimum(slopes[:,:-1],1-slopes[:,1:]))
    y=np.log(power@weights+1e-9)
    return ((y-y.mean(0))/(y.std(0,ddof=1)+1e-5)).T[None].astype('float32')

def decode(logits,mask,vocab):
    ids=logits[0][:,np.asarray(mask,dtype=bool)].argmax(-1)
    return ''.join(vocab[i] for i,_ in itertools.groupby(ids) if i!=256 and i<len(vocab)).replace(chr(9601),' ').strip()


class Indic:
    def __init__(self,root):
        self.root=root
        self.rnnt=None
        import onnxruntime as ort
        ort.disable_telemetry_events()
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=4
        self.models=[ort.InferenceSession(str(root/'onnx'/(n+'_quantized_int8.onnx')),opts,providers=['CPUExecutionProvider']) for n in ('encoder','ctc_decoder')]
        self.vocab,self.masks=[json.loads((root/'config'/(n+'.json')).read_text(encoding='utf8')) for n in ('vocab','language_masks')]

    def recognize(self,samples,lang):
        if len(samples)<1600 or np.max(abs(samples))<0.001:
            return ''
        if lang=='te' and len(samples)<=240000 and os.getenv("FIELDSAKSHI_TE_RNNT")=="1":
            if self.rnnt is None:
                self.rnnt=load_telugu(self,self.root)
            x=telugu_features(np.pad(samples,(3200,3200)))
            encoder=self.models[0]
            out=encoder.run(None,{a.name:v for a,v in zip(encoder.get_inputs(),[x,np.array([x.shape[-1]],dtype=np.int64)])})[0]
            return self.rnnt(out,lang)
        if lang=='hi' and os.getenv('FIELDSAKSHI_HI_TRIM')=='1':
            # Standardize edge silence only. Keep quiet audio within the utterance.
            active=np.flatnonzero(np.abs(samples)>0.001)
            if active.size and active[-1]-active[0]>=1600:
                samples=np.pad(samples[active[0]:active[-1]+1],1600)
        x=features(samples)
        length=np.array([x.shape[-1]],dtype=np.int64)
        for model in self.models:
            x=model.run(None,{arg.name:v for arg,v in zip(model.get_inputs(),[x,length])})[0]
        return decode(x,self.masks[lang],self.vocab[lang])

def telugu_features(samples):
    x=np.pad(np.r_[samples[0],samples[1:]-.97*samples[:-1]],256)
    frames=np.lib.stride_tricks.sliding_window_view(x,512)[::160]
    power=abs(np.fft.rfft(frames*np.pad(np.hanning(400),56)))**2
    m=np.linspace(0,45.24564047,82);hz=np.where(m<15,m*200/3,1000*np.exp((m-15)*np.log(6.4)/27))
    bins=np.linspace(0,8000,257)[:,None]
    slopes=(bins-hz[:-1])/np.diff(hz)
    weights=np.maximum(0,np.minimum(slopes[:,:-1],1-slopes[:,1:]))
    y=np.log(power@(weights*2/(hz[2:]-hz[:-2]))+2**-24)
    return ((y-y.mean(0))/(y.std(0,ddof=1)+1e-5)).T[None].astype('float32')


def load_telugu(self,root):
 import onnxruntime as ort
 def session(name):
  opts=ort.SessionOptions();opts.intra_op_num_threads=1
  model=ort.InferenceSession(str((root/'onnx')/(name+'_quantized_int8.onnx')),opts,providers=['CPUExecutionProvider'])
  def invoke(*args):return model.run(None,dict(zip([i.name for i in model.get_inputs()],args)))[0]
  return invoke
 enc,pred,pre,decoder,te=map(session,['joint_enc','joint_pred','joint_pre_net','rnnt_decoder','adapters/joint_post_net_te'])
 def recognize(out,lang):
  frames=enc(out.transpose(0,2,1))
  post=te
  from functools import lru_cache
  state=np.zeros((2,1,640),np.float32)
  @lru_cache(maxsize=64)
  def predict(seq):
   a=decoder(np.array([seq],np.int32),np.array([len(seq)],np.int32),state,state)
   return pred(a.transpose(0,2,1)[:,-1:])
  paths={(256,):0.}
  for t in range(frames.shape[1]):
   done={}
   for step in range(7):
    new={}
    for seq,v in paths.items():
     z=post(pre(frames[:,t:t+1]+predict(seq))).reshape(-1).astype(float)
     z-=np.logaddexp.reduce(z)
     done[seq]=np.logaddexp(done.get(seq,-np.inf),v+z[256])
     for k in np.argsort(z[:256])[-4:]:
      if v+z[k]>max(done.values())-8:new[seq+(int(k),)]=v+z[k]
    if not new or max(new.values())<max(done.values())-5:break
    paths=dict(sorted(new.items(),key=lambda x:-x[1])[:4])
   paths=dict(sorted(done.items(),key=lambda x:-x[1])[:4])
  return ''.join(self.vocab[lang][k] for k in next(iter(paths))[1:]).replace(chr(9601),' ').strip()
 return recognize
