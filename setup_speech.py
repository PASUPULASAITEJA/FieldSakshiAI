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
