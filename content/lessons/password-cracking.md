# Password & hash cracking

Recovering a hash is only half the job — you still need the plaintext.

## Identify the hash
Length and charset hint at the type. 32 hex chars is usually MD5; 60 chars starting `$2b$` is bcrypt.

## Crack with a wordlist
`rockyou.txt` ships with Kali at `/usr/share/wordlists/rockyou.txt` (gunzip it once if needed).

```
# MD5 (hashcat mode 0)
hashcat -m 0 hashes.txt /usr/share/wordlists/rockyou.txt
# or with john
echo '9fd8301ac24fb88e65d9d7cd1dd1b1ec' > h.txt
john --format=raw-md5 --wordlist=/usr/share/wordlists/rockyou.txt h.txt
```

## Cracking SSH key passphrases
An encrypted private key (`BEGIN ... PRIVATE KEY` with `ENCRYPTED`) needs a passphrase. Convert and crack:

```
ssh2john deploy_key > key.hash
john --wordlist=/usr/share/wordlists/rockyou.txt key.hash
```

## Credential reuse
Always try a cracked password everywhere else — the web login, SSH, `su` to another user.
People reuse passwords, and boxes model that on purpose.
