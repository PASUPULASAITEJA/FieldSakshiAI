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
        import onnxruntime as ort
        ort.disable_telemetry_events()
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=4
        self.models=[ort.InferenceSession(str(root/'onnx'/(n+'_quantized_int8.onnx')),opts,providers=['CPUExecutionProvider']) for n in ('encoder','ctc_decoder')]
        self.vocab,self.masks=[json.loads((root/'config'/(n+'.json')).read_text(encoding='utf8')) for n in ('vocab','language_masks')]

    def recognize(self,samples,lang):
        if len(samples)<1600 or np.max(abs(samples))<0.001:
            return ''
        x=features(samples)
        length=np.array([x.shape[-1]],dtype=np.int64)
        for model in self.models:
            x=model.run(None,{arg.name:v for arg,v in zip(model.get_inputs(),[x,length])})[0]
        return decode(x,self.masks[lang],self.vocab[lang])
