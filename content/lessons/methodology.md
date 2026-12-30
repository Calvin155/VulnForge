# The engagement loop

Every box — easy or hard — is the same loop repeated until you win:

1. **Recon** — find every open port and service. You cannot attack what you have not found.
2. **Enumerate** — interrogate each service. Versions, pages, parameters, hidden files, error messages.
3. **Foothold** — exploit one weakness to run code or log in as *some* user. This earns `user.txt`.
4. **Local enumeration** — now that you are *on* the box, look again from the inside.
5. **Privilege escalation** — abuse a misconfiguration to become `root`. This earns `root.txt`.
6. **Document** — write down what worked. Your Notebook (on each box card) is for this.

## The mindset
- **Enumerate harder.** 90% of boxes are lost at the enumeration step, not the exploit step. When stuck, you have almost always missed something, not failed to exploit it.
- **One finding at a time.** Follow each thread to the end before starting another.
- **Credentials are gold.** A password found in one place is often reused in another (web → SSH, SSH → database).
- **Think in trust boundaries.** Where does untrusted input (you) reach something trusted (a shell, a query, root)?

## Keeping notes
For each box track: open ports, URLs/paths found, parameters, credentials, and your current hypothesis. The Notebook on every box card saves automatically.
