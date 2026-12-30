"""Deploy agent. Bound to localhost, so it was assumed to need no login."""
from flask import Flask, send_from_directory

app = Flask(__name__)


@app.get("/")
def index():
    return "deploy agent\nuser: deploy\nfiles: /files/deploy_key\n"


@app.get("/files/<path:name>")
def files(name):
    return send_from_directory("/opt/agent/files", name, mimetype="text/plain")


app.run(host="127.0.0.1", port=9000)
