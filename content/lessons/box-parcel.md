# Box: Parcel  ·  medium

**Skills:** file-upload bypass, webshells, Linux capabilities privesc.

The proof-of-delivery uploader is fussier than Doorstop but still beatable. Get a webshell,
read a config the developer left behind, log in as them, then abuse a capability that silently grants root.

## Your plan
1. Upload a real image to learn the rules.
2. Work out which check is weak (hint: it trusts something the client sends, and blocks only one extension).
3. Land a webshell, read the app's DB config for credentials, SSH in for `user.txt`.
4. Look for file **capabilities**, not just SUID.

Read the **File-upload attacks** lesson first.
