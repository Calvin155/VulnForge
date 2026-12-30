# Server-Side Request Forgery (SSRF)

## The bug
The server fetches a URL that you control. You point it at things **it** can reach but **you**
cannot — internal services, cloud metadata, admin panels bound to localhost.

```python
urllib.request.urlopen(user_supplied_url)   # vulnerable
```

## Why it is powerful
Internal services often assume "if you can reach me, you are trusted" and skip authentication.
An SSRF turns the vulnerable server into your proxy into that trusted zone.

## Defeating naive SSRF filters
Apps try to block internal addresses by comparing the hostname text. That is easy to evade,
because many different strings resolve to `127.0.0.1`:

- `http://127.1/`            (short form — still 127.0.0.1)
- `http://0177.0.0.1/`       (octal)
- `http://2130706433/`       (decimal of 127.0.0.1)
- `http://[::1]/`            (IPv6 loopback)
- `http://localhost./`       (trailing dot)
- a hostname you control whose DNS points at 127.0.0.1

If the filter checks the *text* of the host but the fetch *resolves* the address, these bypass it.

## Exploiting
Point the SSRF at the internal service and read its response:

```
url=http://127.1:9000/files/deploy_key
```

What you pull back — keys, tokens, config — feeds the next stage. **Vaultline** chains an SSRF
into a stolen SSH key into a root PATH-hijack.
