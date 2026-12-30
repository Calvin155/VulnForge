"""Print queue worker. Runs as root so it can talk to the printer. Listens on localhost only."""
import base64
import pickle
from flask import Flask, request

app = Flask(__name__)


@app.get("/")
def index():
    return "queue worker: POST a base64 pickled job to /job\n"


@app.post("/job")
def job():
    # VULNERABLE: unpickling untrusted data runs code.
    data = pickle.loads(base64.b64decode(request.get_data()))
    return f"queued {data!r}\n"


app.run(host="127.0.0.1", port=7000)
