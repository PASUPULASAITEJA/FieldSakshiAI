"""Local-only Ollama lifecycle for the interactive launcher."""
import os
import shutil
import subprocess
import time
import httpx

PORT = int(os.getenv("FIELDSAKSHI_OLLAMA_PORT", "11434"))
BASE = f"http://127.0.0.1:{PORT}"
DEFAULT = "nemotron-3-nano:4b"


def installed():
    with httpx.Client(timeout=30, trust_env=False) as client:
        response = client.get(BASE + "/api/tags")
        response.raise_for_status()
        return [m["name"] for m in response.json()["models"]]


def ensure_running():
    try:
        models = installed()
    except httpx.ConnectError:
        exe = shutil.which("ollama")
        if not exe:
            raise RuntimeError("Ollama executable missing")
        process = subprocess.Popen(
            [exe, "serve"], env={**os.environ, "OLLAMA_HOST": BASE,
                                 "OLLAMA_NO_CLOUD": "1", "OLLAMA_NOPRUNE": "1"},
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        try:
            for _ in range(40):
                time.sleep(.5)
                try:
                    models = installed()
                    break
                except httpx.ConnectError:
                    if process.poll() is not None:
                        raise RuntimeError("Ollama exited at startup")
            else:
                raise RuntimeError("Ollama did not respond")
        except BaseException:
            process.terminate()
            raise
    else:
        process = None
    print("Installed Ollama models:", ", ".join(models))
    if "FIELDSAKSHI_MODEL" not in os.environ:
        os.environ["FIELDSAKSHI_MODEL"] = next(
            (name for name in (DEFAULT, "qwen3:8b", "qwen2.5:0.5b") if name in models), "")
    print("FieldSakshi model:", os.environ["FIELDSAKSHI_MODEL"] or "No supported model")
    return process
