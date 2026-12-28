"""Install and verify local speech support without changing global packages."""
import os
import shutil
import subprocess
import sys
from pathlib import Path
from api.speech_paths import ROOT, MODEL, DEPS, activate


def main():
    if not ROOT.is_absolute() or not Path(ROOT.anchor).is_dir():
        raise SystemExit("Set FIELDSAKSHI_SPEECH_DIR to an available absolute folder.")
    if shutil.disk_usage(ROOT.anchor).free < 2 * 1024**3:
        raise SystemExit(f"Please allow 2 GB of working space on {ROOT.anchor}")
    tmp = ROOT / "tmp"
    tmp.mkdir(parents=True, exist_ok=True)
    for key in ("TMP", "TEMP", "TMPDIR"):
        os.environ[key] = str(tmp)
    os.environ.update(HF_HOME=str(ROOT/"hf"), HF_HUB_CACHE=str(ROOT/"hf/hub"),
                      HF_XET_CACHE=str(ROOT/"hf/xet"), PIP_NO_CACHE_DIR="1",
                      PYTHONDONTWRITEBYTECODE="1", PIP_DISABLE_PIP_VERSION_CHECK="1")
    if "--indic" in sys.argv:
        activate()
        from faster_whisper import WhisperModel
        from faster_whisper.utils import download_model
        path = ROOT / "large-v3-turbo"
        if not (path / ".verified").exists():
            download_model("large-v3-turbo", output_dir=str(path))
        model = WhisperModel(str(path), device="cpu", compute_type="int8", local_files_only=True)
        if not {"te", "hi"}.issubset(model.supported_languages):
            raise RuntimeError("Missing Telugu or Hindi support")
        (path / ".verified").touch()
        print("Multilingual model ready")
        return
    print("Installing speech components in", ROOT, flush=True)
    req = Path(__file__).resolve().parent / "api/requirements-speech.txt"
    subprocess.run([sys.executable, "-B", "-s", "-m", "pip", "install", "--no-cache-dir",
                    "--no-compile", "--target", str(DEPS), "--upgrade", "-r", str(req)], check=True)
    activate()
    from faster_whisper.utils import download_model
    from faster_whisper import WhisperModel
    download_model("base", output_dir=str(MODEL))
    WhisperModel(str(MODEL), device="cpu", compute_type="int8", local_files_only=True)
    print("Whisper base ready")


if __name__ == "__main__":
    main()
