import subprocess
from flask import Flask, render_template_string, request

app = Flask(__name__)
PAGE = """<!doctype html><title>Pingback diagnostics</title>
<h1>Network diagnostics</h1>
<form method="post"><label>Host to ping <input name="host" value="{{ host }}"></label>
<button>Run</button></form>
{% if out is not none %}<pre>{{ out }}</pre>{% endif %}"""


@app.route("/", methods=["GET", "POST"])
def index():
    host, out = request.form.get("host", ""), None
    if host:
        try:
            # VULNERABLE: user input reaches a shell.
            out = subprocess.run(f"ping -c 1 -W 1 {host}", shell=True, text=True, timeout=3600,
                                 stdout=subprocess.PIPE, stderr=subprocess.STDOUT).stdout
        except subprocess.TimeoutExpired:
            out = "timed out"
    return render_template_string(PAGE, host=host, out=out)


app.run(host="0.0.0.0", port=8080, threaded=True)
