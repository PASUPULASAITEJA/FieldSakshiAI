"""On-device speech transcription. Load the model only on the first request."""
import io
from threading import Lock
from functools import lru_cache
from api.speech_paths import MODEL, activate
from fastapi import HTTPException


lock = Lock()


@lru_cache(maxsize=1)
def engine():
    try:
        activate()
        from faster_whisper import WhisperModel
        return WhisperModel(str(MODEL), device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
    except (ImportError, OSError, RuntimeError, ValueError) as exc:
        raise HTTPException(503, "Whisper needs setup. Use typed observations for now.") from exc


def transcribe(audio):
    if not lock.acquire(blocking=False):
        raise HTTPException(429, "A recording is processing. Retry shortly.")
    try:
        model = engine()
        try:
            import av
            with av.open(io.BytesIO(audio),format="wav") as source:
                if not source.streams.audio:
                    raise ValueError()
                stream = source.streams.audio[0]
                if stream.rate != 16000 or stream.channels != 1:
                    raise ValueError()
            segments, _ = model.transcribe(io.BytesIO(audio), language="en", beam_size=3,
                                            vad_filter=True, condition_on_previous_text=False)
            text = " ".join(s.text.strip() for s in segments).strip()
        except (ValueError, RuntimeError, OSError, IndexError) as exc:
            raise HTTPException(422, "Audio could not be decoded. Record again.") from exc
        if not text:
            raise HTTPException(422, "No clear speech detected. Try again closer to the microphone.")
        return {"text": text}
    finally:
        lock.release()
