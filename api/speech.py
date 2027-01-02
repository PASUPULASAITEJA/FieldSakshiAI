"""On-device speech transcription. Load the model only on the first request."""
import io
from api.field_text import draft, vocabulary
from threading import Lock
import os
from api.speech_paths import MODEL, activate
from fastapi import HTTPException


lock = Lock()


_loaded = {}
def engine(language="en"):
    try:
        activate()
        os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
        os.environ["HF_HUB_OFFLINE"] = "1"
        import onnxruntime
        onnxruntime.disable_telemetry_events()
        if language=="conformer":
            root=MODEL.parent/"indic-conformer"
            if root not in _loaded:
                _loaded.clear()
                try:
                    from api.indic import Indic
                    _loaded[root]=Indic(root)
                except MemoryError:
                    raise
                except Exception as exc:
                    raise HTTPException(503,"Indic speech unavailable. Check installation or type the observation.") from exc
            return _loaded[root]
        from faster_whisper import WhisperModel
        path = MODEL
        if language == "indic":
            upgraded = MODEL.parent / "large-v3-turbo"
            if not (upgraded / ".verified").is_file():
                raise HTTPException(503, "Install the multilingual model before dictating in Telugu or Hindi.")
            path = upgraded
        # transcribe holds lock. Evict before allocating the next model.
        if path in _loaded:
            return _loaded[path]
        _loaded.clear()
        _loaded[path] = WhisperModel(str(path), device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
        return _loaded[path]
    except (ImportError, OSError, RuntimeError, ValueError) as exc:
        raise HTTPException(503, "Whisper needs setup. Use typed observations for now.") from exc


PROMPTS = {"te": "ఇది తెలుగు భాషలో క్షేత్ర పరిశీలన నివేదిక.", "hi": "यह हिंदी में निरीक्षण की रिपोर्ट है।"}


def check_script(text, language):
    if language not in PROMPTS:
        return
    base = 0x0C00 if language == "te" else 0x0900
    letters = [ord(c) for c in text if c.isalpha()]
    words = text.split()
    repeated = any(a == b == c == d for a,b,c,d in zip(words,words[1:],words[2:],words[3:]))
    if repeated or text == PROMPTS[language] or (letters and sum(base <= n < base+128 for n in letters) < len(letters)*0.8):
        raise HTTPException(422, "Speech did not match the selected language. Discard and record again, or type the observation.")


def transcribe(audio, language="en"):
    if not lock.acquire(blocking=False):
        raise HTTPException(429, "A recording is processing. Retry shortly.")
    try:
        root=MODEL.parent/'indic-conformer'
        if language in ('te','hi') and (root/'onnx/ctc_decoder_quantized_int8.onnx').is_file():
            activate()
            recognizer=engine("conformer")
            import wave
            import numpy as np
            try:
                with wave.open(io.BytesIO(audio)) as w:
                    if (w.getframerate(),w.getnchannels(),w.getsampwidth())!=(16000,1,2) or w.getnframes()>960000:
                        raise ValueError()
                    samples=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(np.float32)/32768
            except (wave.Error,EOFError,ValueError) as exc:
                raise HTTPException(422,"Invalid WAV recording.") from exc
            text=recognizer.recognize(samples,language)
            if not text:
                raise HTTPException(422,"No clear speech detected. Try again closer to the microphone.")
            check_script(text,language)
            return draft(text, language)
        upgraded = (MODEL.parent / "large-v3-turbo" / ".verified").is_file()
        try:
            model = engine("indic" if language in ("te","hi") or upgraded else "en")
        except MemoryError:
            if language != "en" or not upgraded:
                raise
            _loaded.clear()
            model = None
        if model is None:
            model = engine("en")
        try:
            import av
            with av.open(io.BytesIO(audio),format="wav") as source:
                if not source.streams.audio:
                    raise ValueError()
                stream = source.streams.audio[0]
                if stream.rate != 16000 or stream.channels != 1:
                    raise ValueError()
            segments, _ = model.transcribe(io.BytesIO(audio), language=language, task="transcribe", beam_size=5, temperature=0.0,
                                            vad_filter=True, condition_on_previous_text=False,
                                            initial_prompt=None, **({"hotwords": vocabulary.get()} if language == "en" and vocabulary.get() else {}))
            text = " ".join(s.text.strip() for s in segments).strip()
        except (ValueError, RuntimeError, OSError, IndexError) as exc:
            raise HTTPException(422, "Audio could not be decoded. Record again.") from exc
        if not text:
            raise HTTPException(422, "No clear speech detected. Try again closer to the microphone.")
        check_script(text, language)
        return draft(text, language)
    except MemoryError as exc:
        _loaded.clear()
        raise HTTPException(503, "Insufficient memory for speech. Close unused apps and retry or type the observation.") from exc
    finally:
        lock.release()
