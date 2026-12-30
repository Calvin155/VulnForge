# Box: Cipherline  ·  hard

**Skills:** JWT forgery, SSTI with filter bypass, insecure deserialization.

A document API signs tokens with a guessable secret. Forge an admin token, defeat a template
filter that blocks the obvious words, get code execution, then pivot to a local worker that will
run any object you send it — as root.

## Your plan
1. Log in as guest, read your token, identify the algorithm and guess/crack the secret.
2. Forge a token with `role: admin`.
3. Use the admin preview endpoint for SSTI — but the filter blocks `__`, `import`, `popen`… encode around it.
4. From your `render` shell, reach the localhost print-queue worker and feed it a malicious pickle.

Lessons: **JWT**, **SSTI**, **Insecure deserialization**. This is a hard box — expect to iterate.
