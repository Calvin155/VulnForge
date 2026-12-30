# Box: Vaultline  ·  hard

**Skills:** SSRF filter bypass, SSH key passphrase cracking, SUID PATH hijacking.

A link-preview feature swears it will never touch internal addresses. Prove it wrong, steal a
protected key, crack it, log in, then exploit a root program that trusts your `PATH`.

## Your plan
1. Preview a harmless external URL, then ask how it decides an address is "internal".
2. Bypass the host check to reach the deploy agent on an internal port; download the SSH key.
3. The key is encrypted — crack the passphrase with `ssh2john` + rockyou, then SSH in.
4. Find a SUID binary that calls a command without a full path. Hijack it via `PATH`.

Lessons: **SSRF**, **Password & hash cracking**, **The privesc checklist**.
