import jwt
from flask import Flask, jsonify, render_template_string, request

app = Flask(__name__)
SECRET = "chocolate"  # VULNERABLE: guessable signing key.
BLOCKED = ["__", "import", "popen", "config", "self", "subprocess"]


@app.get("/")
def index():
    return """<!doctype html><title>Cipherline API</title><h1>Cipherline document API</h1><pre>
POST /api/login          {"username": "guest", "password": "guest"}  returns a token
GET  /api/me             Authorization: Bearer &lt;token&gt;
POST /api/admin/preview  {"template": "Dear {{ name }}"}  admin role only
</pre>"""


def claims():
    header = request.headers.get("Authorization", "")
    try:
        return jwt.decode(header.removeprefix("Bearer "), SECRET, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        return None


@app.post("/api/login")
def login():
    body = request.get_json(silent=True) or {}
    if body.get("username") == "guest" and body.get("password") == "guest":
        return jsonify(token=jwt.encode({"user": "guest", "role": "guest"}, SECRET, algorithm="HS256"))
    return jsonify(error="bad credentials"), 401


@app.get("/api/me")
def me():
    c = claims()
    return (jsonify(c), 200) if c else (jsonify(error="invalid token"), 401)


@app.post("/api/admin/preview")
def preview():
    c = claims()
    if not c:
        return jsonify(error="invalid token"), 401
    if c.get("role") != "admin":
        return jsonify(error="admin role required"), 403
    template = str((request.get_json(silent=True) or {}).get("template", ""))
    if any(word in template.lower() for word in BLOCKED):
        return jsonify(error="blocked by template filter"), 400
    try:
        # VULNERABLE: user input is rendered as a template; the block list is bypassable.
        return jsonify(output=render_template_string(template, name="customer"))
    except Exception as e:
        return jsonify(error=f"{type(e).__name__}: {e}"), 400


app.run(host="0.0.0.0", port=8000, threaded=True)
