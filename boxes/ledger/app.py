import hashlib
import os
import sqlite3
from flask import Flask, render_template_string, request

DB = "/home/ledger/ledger.db"
app = Flask(__name__)
PAGE = """<!doctype html><title>Ledger</title>
<h1>Ledger invoice search</h1>
<form action="/search"><input name="q" value="{{ q }}" placeholder="Customer name"><button>Search</button></form>
{% if error %}<p>Database error: {{ error }}</p>{% endif %}
{% if rows is not none %}<table border="1"><tr><th>#</th><th>Customer</th><th>Amount</th></tr>
{% for r in rows %}<tr>{% for c in r %}<td>{{ c }}</td>{% endfor %}</tr>{% endfor %}</table>{% endif %}
<p><small>Staff use the same password here and on the server. Contact IT to change it.</small></p>"""


def seed():
    if os.path.exists(DB):
        os.remove(DB)
    md5 = lambda s: hashlib.md5(s.encode()).hexdigest()
    con = sqlite3.connect(DB)
    con.executescript("CREATE TABLE invoices(id INTEGER, customer TEXT, amount TEXT);"
                      "CREATE TABLE staff(username TEXT, role TEXT, password_md5 TEXT);")
    con.executemany("INSERT INTO invoices VALUES(?,?,?)", [
        (1001, "Alder & Sons", "240.00"), (1002, "Birch Bakery", "88.50"), (1003, "Cedar Cycles", "1310.00")])
    con.executemany("INSERT INTO staff VALUES(?,?,?)", [
        ("helena", "director", md5(os.urandom(16).hex())), ("tomas", "finance", md5("butterfly")),
        ("priya", "support", md5(os.urandom(16).hex()))])
    con.commit()
    con.close()


@app.route("/")
def index():
    return render_template_string(PAGE, q="", rows=None, error=None)


@app.route("/search")
def search():
    q, rows, error = request.args.get("q", ""), None, None
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    try:
        # VULNERABLE: the query is built by string concatenation.
        rows = con.execute(f"SELECT id, customer, amount FROM invoices WHERE customer LIKE '%{q}%'").fetchall()
    except sqlite3.Error as e:
        error = str(e)
    finally:
        con.close()
    return render_template_string(PAGE, q=q, rows=rows, error=error)


seed()
app.run(host="0.0.0.0", port=80, threaded=True)
