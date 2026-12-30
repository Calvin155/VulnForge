# Insecure deserialization

## The bug
Deserialization rebuilds an object from bytes. Some formats (Python `pickle`, Java
serialization, Ruby/PHP) can run code *during* reconstruction. Feeding attacker-controlled
bytes to such a deserialiser is remote code execution.

## Python pickle
`pickle.loads(untrusted)` is dangerous. An object's `__reduce__` method tells pickle how to
rebuild it — you make it rebuild by calling `os.system`:

```python
import pickle, base64, os
class Exploit:
    def __reduce__(self):
        return (os.system, ("id",))
payload = base64.b64encode(pickle.dumps(Exploit()))
print(payload.decode())
```

Send that payload to the service that unpickles it and your command runs **as that service's user** —
frequently root for background workers.

## Finding the sink
Look for internal services (bound to `127.0.0.1`) that accept serialized data. You often reach
them only after you already have a foothold, pivoting from your user shell to a root-owned local daemon.

**Cipherline's** print-queue worker unpickles whatever you POST it, and it runs as root.
