#!/usr/bin/env bash
# Run ONCE inside Kali to make sure the common tools and wordlist are ready.
set -e
echo "[*] Kali lab IP(s):"; ip -4 addr show eth0 | grep inet | awk '{print "   "$2}'
if [ -f /usr/share/wordlists/rockyou.txt.gz ] && [ ! -f /usr/share/wordlists/rockyou.txt ]; then
  echo "[*] unzipping rockyou.txt"; sudo gunzip -k /usr/share/wordlists/rockyou.txt.gz
fi
for t in nmap gobuster ffuf sqlmap john hashcat whatweb nc curl ssh ssh2john; do
  command -v "$t" >/dev/null && echo "[+] $t" || echo "[!] MISSING $t  (sudo apt install -y $t)"
done
echo "[*] Try a box:  nmap -sT -sVC -p- 10.13.37.11"
