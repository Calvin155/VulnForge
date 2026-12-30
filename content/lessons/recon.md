# Recon & enumeration

## Port scanning
Start wide, then go deep. In this lab use **TCP connect** scans (`-sT`):

```
nmap -sn 10.13.37.0/24              # which hosts are up
nmap -sT -p- --min-rate 2000 TARGET # every TCP port, fast
nmap -sT -sVC -p22,80 TARGET        # versions + default scripts on found ports
```

`-sV` identifies the service/version; `-sC` runs safe discovery scripts; `-p-` is all 65535 ports.

## Web enumeration
If port 80/8080/8000 is open, the web app is usually the way in.

```
whatweb http://TARGET            # tech fingerprint
curl -sI http://TARGET/          # headers (Server, framework hints)
curl -s http://TARGET/robots.txt # paths the owner tried to hide
gobuster dir -u http://TARGET -w /usr/share/wordlists/dirb/common.txt -x txt,php
```

Read what the app tells you. Comments in HTML, `robots.txt`, error messages, and odd
parameters are all leads. Developers leak secrets in exactly these places.

## What you are looking for
- A page or file that should not be public (notes, backups, configs, `.git`).
- An input that reaches something dangerous (a command, a query, the filesystem).
- A version with a known vulnerability.
- Any username, email, or password — write them all down.
