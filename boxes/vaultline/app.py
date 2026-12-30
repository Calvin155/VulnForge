import urllib.request
from urllib.parse import urlparse
from flask import Flask, render_template_string, request

app = Flask(__name__)
BLOCKED = {"localhost", "127.0.0.1", "0.0.0.0", "::1"}
PAGE = """<!doctype html><title>Vaultline link preview</title><h1>Link preview</h1>
<form method="post"><input name="url" size="50" value="{{ url }}" placeholder="http://example.com"><button>Fetch</button></form>
{% if out %}<pre>{{ out }}</pre>{% endif %}
<p><small>Internal addresses are blocked. The deploy agent on port 9000 is not reachable from here.</small></p>"""


def fetch(url):
    parts = urlparse(url)
    if parts.scheme not in ("http", "https"):
        return "Only http and https links are supported."
    # VULNERABLE: compares the text of the host name, not the address it resolves to.
    if (parts.hostname or "").lower() in BLOCKED:
        return "Blocked: internal address."
    try:
        with urllib.request.urlopen(url, timeout=4) as r:
            return r.read(20000).decode("utf-8", "replace")
    except Exception as e:
        return f"Fetch failed: {e}"


@app.route("/", methods=["GET", "POST"])
def index():
    url = request.form.get("url", "")
    return render_template_string(PAGE, url=url, out=fetch(url) if url else None)


app.run(host="0.0.0.0", port=80, threaded=True)
