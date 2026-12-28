"""On-device speech transcription. Load the model only on the first request."""
import io
from threading import Lock
from functools import lru_cache
from api.speech_paths import MODEL, activate
from fastapi import HTTPException


lock = Lock()


@lru_cache(maxsize=1)
def engine(language="en"):
    try:
        activate()
        from faster_whisper import WhisperModel
        path = MODEL
        if language == "indic":
            upgraded = MODEL.parent / "large-v3-turbo"
            if (upgraded / ".verified").is_file():
                path = upgraded
        return WhisperModel(str(path), device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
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
    if repeated or text == PROMPTS[language] or (letters and sum(base <= n < base+128 for n in letters) < len(letters)/2):
        raise HTTPException(422, "Speech did not match the selected language. Discard and record again, or type the observation.")


def transcribe(audio, language="en"):
    if not lock.acquire(blocking=False):
        raise HTTPException(429, "A recording is processing. Retry shortly.")
    try:
        model = engine("indic" if language in ("te", "hi") else "en")
        try:
            import av
            with av.open(io.BytesIO(audio),format="wav") as source:
                if not source.streams.audio:
                    raise ValueError()
                stream = source.streams.audio[0]
                if stream.rate != 16000 or stream.channels != 1:
                    raise ValueError()
            segments, _ = model.transcribe(io.BytesIO(audio), language=language, task="transcribe", beam_size=3,
                                            vad_filter=True, condition_on_previous_text=False,
                                            initial_prompt=PROMPTS.get(language), repetition_penalty=1.08)
            text = " ".join(s.text.strip() for s in segments).strip()
        except (ValueError, RuntimeError, OSError, IndexError) as exc:
            raise HTTPException(422, "Audio could not be decoded. Record again.") from exc
        if not text:
            raise HTTPException(422, "No clear speech detected. Try again closer to the microphone.")
        check_script(text, language)
        return {"text": text}
    finally:
        lock.release()
