# Vulnforge — a self-hosted boot-to-root practice lab

Six intentionally vulnerable Linux machines (easy → hard), a guided learning path, and a
retro React control panel where you spawn boxes and submit the flags you capture. You attack
the boxes from a Kali machine over real IPs and real ports — scan, enumerate, exploit, privesc.

> ⚠️ **For authorized self-practice only.** Every machine here is deliberately broken so you can
> learn safely on your own computer. Running these techniques against systems you do not own is
> illegal. Don't expose these containers to a network you don't fully control.

This project is **not affiliated with, endorsed by, or derived from** any commercial training
platform. It's an independent learning tool.

## Architecture

```
Browser ──http://localhost:7878──► Node server (Ubuntu/WSL) ──docker──► boxes on 10.13.37.0/24
                                                                               ▲
                    Kali  ───────────────── attacks box IPs directly ──────────┘
```

Each box is one Docker container on a private bridge network. The setup here assumes two WSL2
distros (Ubuntu for Docker + the server, Kali to attack from) that share a network namespace,
so Kali reaches the box IPs with no routing setup. It also runs on a single Linux host.

## First-time setup

On the machine that runs the lab, one script does everything — installs prerequisites
(Docker, Docker Compose, git, curl), builds the six box images + lab network, and starts the
control panel. It checks each step and skips whatever is already done, so it's safe to re-run:
```bash
bash scripts/setup.sh            # full setup (install + build + start)
bash scripts/setup.sh --rebuild  # force-rebuild the box images and the panel
```
Works on Debian / Ubuntu / Raspberry Pi OS. If it just installed Docker, it may ask you to
`newgrp docker` (or re-login) once, then re-run.

Or do it by hand. In the distro that runs Docker (e.g. **Ubuntu** on WSL), from the repo root:
```bash
bash scripts/build.sh          # builds the base image, all six boxes, and the lab network
```

On your attack box (**Kali**), optionally prepare tooling:
```bash
bash scripts/kali-prep.sh      # unzips rockyou, checks for nmap/gobuster/john/etc.
```

Build (or rebuild) the web UI after changing it:
```bash
cd web && npm install && npm run build
```

## Logging in

The panel is gated by a login. On first launch it asks you to **create the first operator
account** right in the browser. Passwords are stored **salted and scrypt-hashed** (never in
plaintext) under `data/users.json`; sessions are a signed, HttpOnly cookie.

- Add or reset an account from the command line:
  `node scripts/adduser.mjs <username> <password>` (then restart the server).
- Or pre-seed an admin with env vars `VF_ADMIN_USER` / `VF_ADMIN_PASS` (used only if no users
  exist yet). Set `VF_SESSION_SECRET` (e.g. `openssl rand -hex 32`) to keep sessions valid
  across restarts.

## Daily use

1. Start the server and open the panel:
   - Windows: `./start-vulnforge.ps1` (auto-detects its own path)
   - or from the Docker distro: `bash scripts/ctl.sh start`, then open <http://localhost:7878>
   - or run the panel itself in Docker — see **Deploying on a home server** below.
2. On the **Dashboard**, **Spawn** a box. The card shows the **target host** and the **port**
   each service landed on (ssh on `221x`, web on `801x`).
3. From **Kali**, attack the lab host on those ports. The card's **copy nmap** button fills in
   the exact ports, and the **Toolkit** auto-fills every command (e.g. `ssh -p 2211 mira@<host>`,
   `http://<host>:8011/`). On the same machine the host is `localhost`; on a home-server
   deployment it's the server's LAN IP (e.g. `192.168.8.70`) — whatever address you opened the
   panel on.
4. Capture `user.txt` and `root.txt`, paste them into the box card for points.
5. Each running box's website is one click away via the **open web ↗** link on its card.

> **Networking note:** the boxes are published on the lab host's ports, so you attack
> `host:port`, not the internal `10.13.37.x` bridge IPs (those are reachable only *on* the lab
> host, for box-to-box traffic). If you'd rather give each box a real LAN IP (direct, all-ports
> scanning), switch the spawn network to `macvlan` — ask and this can be wired up.

Stop with `bash scripts/ctl.sh stop`.

## Deploying on a home server (Raspberry Pi 5)

The control panel runs as a Docker container. It builds natively on the Pi 5 (arm64). The
vulnerable boxes stay as plain host containers; the panel drives them through the host's Docker
socket.

```bash
# on the Pi, from the repo root
cp .env.example .env                  # optional: set VF_ADMIN_USER/PASS and VF_SESSION_SECRET
bash scripts/setup.sh                 # installs Docker, builds the boxes, starts the panel
```
`setup.sh` is idempotent — re-run it any time; it rebuilds only what's missing. (The manual
equivalent is `bash scripts/build.sh && docker compose up -d --build`.)

Then open `http://<pi-ip>:7878` from any machine on your LAN and sign in (or create the first
account). Your logins, progress and notes persist in `./data` on the Pi.

Notes:
- The panel mounts `/var/run/docker.sock`, which is effectively root on the host. That's fine
  for a private home lab — **do not expose this panel to the public internet.** Put it behind
  your LAN / VPN only.
- The panel container and the boxes share the host Docker, so `scripts/build.sh` (host) and the
  panel (container) must run on the **same machine**.
- Update after pulling changes: `docker compose up -d --build`.

## The boxes

| Box | Diff | Foothold | Root |
|-----|------|----------|------|
| Doorstop   | easy   | info disclosure → SSH        | `sudo find` (GTFOBins) |
| Pingback   | easy   | command injection            | SUID `env` |
| Ledger     | medium | SQL injection → crack → SSH  | writable root cron |
| Parcel     | medium | upload bypass → webshell     | `cap_setuid` on python |
| Cipherline | hard   | JWT forge → SSTI RCE         | pickle worker (root) |
| Vaultline  | hard   | SSRF → steal+crack SSH key   | SUID `tar` PATH hijack |

Flags (`VF{...}`) are **regenerated on every spawn**, so you must actually earn the access.

## Learning path & help

- **Tools & Skills** tab — the attack loop (recon → web enum → foothold → privesc) with each
  phase's steps explained, plus basic + intermediate usage for the core tools (nmap, gobuster,
  ffuf, sqlmap, john, nc, sudo -l, getcap…). Edit it in `content/tools-skills.json`.
- **Learning Path** tab — concept lessons (recon, injection, uploads, privesc, JWT, SSTI,
  deserialization, SSRF, cracking) each paired with the box that uses it.
- **Field Manual** tab — a copy-paste command cheat sheet.
- Each box card has a **Toolkit** (tools + commands auto-filled with the live IP), progressive
  **hints**, and a full **walkthrough** behind a spoiler.

## Layout

```
boxes/        one folder per box (Dockerfile + vulnerable app)
server/       dependency-free Node orchestration server + boxes.json registry
web/          React + Vite + Tailwind control panel (build output in web/dist)
content/      learning-path.json, lessons/*.md, boxes/*.json (hints, toolkits, walkthroughs)
scripts/      setup.sh (host prereqs), build.sh, ctl.sh (start/stop), kali-prep.sh, adduser.mjs, gen_content.py
data/         your progress, notes and server log (created at runtime; gitignored)
```

## Adding your own box

1. Copy a folder under `boxes/` and write the vulnerable service + a `start.sh`.
2. Add an entry to `server/boxes.json` (id, image, a free `10.13.37.x` IP, web port, services, points).
3. Edit `scripts/gen_content.py` and re-run it to produce `content/boxes/<id>.json` (hints, toolkit, walkthrough).
4. `bash scripts/build.sh <id>` and restart the server.

## License

Released under the [MIT License](LICENSE) — free to use, modify and share, with no warranty.
