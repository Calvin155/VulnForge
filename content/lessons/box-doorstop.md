# Box: Doorstop  ·  easy

**Skills:** web enumeration, information disclosure, SSH, `sudo` GTFOBins.

Doorstop is your first machine and the gentlest. It teaches the core loop end to end:
scan → find something that should not be public → turn a leak into a login → abuse one
`sudo` rule to reach root.

## Your plan
1. Scan all ports. Two services are open.
2. The web server politely tells crawlers which directory to avoid. Go there.
3. A file left behind leaks a credential. Use it.
4. Once on the box, ask what you are allowed to run with `sudo`, and look that binary up on GTFOBins.

Open the **Doorstop** card on the Dashboard, spawn it, and work the hints only when stuck.
