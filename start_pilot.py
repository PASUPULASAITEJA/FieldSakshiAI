"""Start the connected pilot on this computer only."""
from pathlib import Path
import os
import threading
import webbrowser
import socket
import time
import uvicorn

def open_workspace():
    for _ in range(60):
        try:
            with socket.create_connection(("127.0.0.1", 3000), timeout=1):
                webbrowser.open("http://localhost:3000/#/connected")
                return
        except OSError:
            time.sleep(0.25)

if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    with socket.socket() as check:
        check.bind(("127.0.0.1",3000))
    threading.Thread(target=open_workspace,daemon=True).start()
    uvicorn.run("api.main:app",host="127.0.0.1",port=3000)

