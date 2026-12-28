"""Keep the speech runtime and download scratch space off the Windows system drive."""
import os
from pathlib import Path
import sys

ROOT = Path(os.environ.get("FIELDSAKSHI_SPEECH_DIR", "D:/Field Sakshi/speech" if os.name == "nt" else str(Path.home()/".fieldsakshi/speech")))
DEPS = ROOT / ("py%d%d" % sys.version_info[:2])
MODEL = ROOT / "base"


def activate():
    if DEPS.is_dir() and str(DEPS) not in sys.path:
        sys.path.insert(0, str(DEPS))
