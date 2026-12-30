# Box: Pingback  ·  easy

**Skills:** command injection, reverse shells, SUID privilege escalation.

A network diagnostics page runs a command for you. Make it run *your* command, catch a shell,
then find a binary that was given the SUID bit it never needed.

## Your plan
1. Find the web service (not on port 80).
2. Submit the form honestly, then with a shell metacharacter appended.
3. Confirm code execution, then upgrade to a reverse shell to grab `user.txt`.
4. Hunt SUID binaries. One of them is a classic GTFOBins root.

Read the **Command injection** lesson first if you have not.
