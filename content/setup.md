# Setup & safety

## What this is
Vulnforge is a self-hosted, boot-to-root practice lab. Six intentionally
vulnerable Linux machines run as Docker containers. You attack them from your Kali box,
capture two flags per machine (`user.txt` and `root.txt`), and submit them here for points.

> Use this only on your own computer, against the boxes in this lab. The same techniques
> against systems you do not own are illegal. Everything here is deliberately broken so
> you can learn safely.

## How the pieces fit together
- **Ubuntu (WSL)** runs Docker and this server. The boxes live on the `10.13.37.0/24` network.
- **Kali (WSL)** is your attack machine. It can reach the box IPs directly — no setup needed.
- **This web app** is the control panel: spawn/stop boxes, read lessons, submit flags.

## Daily startup
1. Start the server (from the project folder, inside Ubuntu WSL):
   `bash scripts/ctl.sh start`
2. Open `http://localhost:7878` in your browser.
3. On the Dashboard, **Spawn** a box. Note its IP (e.g. `10.13.37.11`).
4. Open your Kali terminal and start hacking that IP.

## Important: scanning over WSL
Because the WSL distros share a loopback, use **TCP connect scans**: `nmap -sT`.
A default SYN scan (`-sS`, nmap's root default) can mis-report ports here. Example:
`nmap -sT -sVC -p- 10.13.37.11`.

## Finding flags
- `user.txt` lives in the home directory of the first user you land as.
- `root.txt` lives in `/root` and needs root.
Each flag looks like `VF{...}` and is **regenerated every time you spawn the box**,
so you cannot share or memorise them — you have to actually get the access.

## If a box misbehaves
Stop and re-spawn it from the Dashboard. State (your solves, notes) is saved by the server.
