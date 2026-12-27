"""Start the connected pilot on this computer only."""
from pathlib import Path
import os
import threading
import webbrowser
import socket
import time
import uvicorn

PORT = int(os.environ.get("FIELDSAKSHI_PORT", "3000"))

def open_workspace():
    for _ in range(60):
        try:
            with socket.create_connection(("127.0.0.1", PORT), timeout=1):
                webbrowser.open(f"http://localhost:{PORT}/#/connected")
                return
        except OSError:
            time.sleep(0.25)

if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    with socket.socket() as check:
        check.bind(("127.0.0.1",PORT))
    from api.local_model import ensure_running
    server = None
    try:
        server = ensure_running()
    except Exception as error:
        print("Local model unavailable. Manual workflow remains available.", error)
    threading.Thread(target=open_workspace,daemon=True).start()
    try:
        uvicorn.run("api.main:app",host="127.0.0.1",port=PORT)
    finally:
        if server and server.poll() is None:
            server.terminate()
            server.wait(timeout=10)
