#!/usr/bin/env bash
# Vulnforge one-shot setup. Installs every prerequisite, builds the box images,
# and starts the control panel — doing only the work that isn't already done.
# Safe to re-run. Intended for the machine that RUNS the lab (Raspberry Pi OS /
# Debian / Ubuntu). For the Kali attack box, use kali-prep.sh instead.
#
#   bash scripts/setup.sh            # install + build + start (skips finished steps)
#   bash scripts/setup.sh --rebuild  # force-rebuild the box images and the panel
set -euo pipefail

REBUILD=0
[ "${1:-}" = "--rebuild" ] && REBUILD=1
# (--build is accepted as a no-op alias: building is now part of the default run.)
[ "${1:-}" = "--build" ] && REBUILD=0

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BOXES="doorstop pingback ledger parcel cipherline vaultline"

cyan(){ printf '\033[36m%s\033[0m\n' "$*"; }
yellow(){ printf '\033[33m%s\033[0m\n' "$*"; }
red(){ printf '\033[31m%s\033[0m\n' "$*"; }
have(){ command -v "$1" >/dev/null 2>&1; }

# Privilege helper: use sudo when we are not already root.
if [ "$(id -u)" -eq 0 ]; then SUDO=""; else
  if have sudo; then SUDO="sudo"; else red "Need root or sudo to install packages."; exit 1; fi
fi

if have apt-get; then PM="apt"; else
  PM="none"; yellow "No apt-get here — can't auto-install packages. Install Docker, git and curl yourself, then re-run."
fi

APT_UPDATED=0
apt_install(){
  [ "$PM" = "apt" ] || { red "Cannot auto-install '$*'."; return 1; }
  if [ "$APT_UPDATED" -eq 0 ]; then cyan "Updating package lists…"; $SUDO apt-get update -y; APT_UPDATED=1; fi
  cyan "Installing: $*"; $SUDO DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "$@"
}
ensure_cmd(){ # ensure_cmd <command> <apt-package>
  if have "$1"; then echo "[+] $1 present"; else
    yellow "[!] $1 missing"; apt_install "$2"; have "$1" || { red "Failed to install $1"; exit 1; }
    echo "[+] $1 installed"
  fi
}

# ---------------------------------------------------------------------------
cyan "== 1/5  Base tools =="
ensure_cmd curl curl
ensure_cmd git  git
if [ "$PM" = "apt" ] && ! dpkg -s ca-certificates >/dev/null 2>&1; then apt_install ca-certificates; else echo "[+] ca-certificates present"; fi

# ---------------------------------------------------------------------------
cyan "== 2/5  Docker engine =="
if have docker; then
  echo "[+] docker present ($(docker --version 2>/dev/null))"
else
  yellow "[!] docker missing — installing via get.docker.com (arm64/Pi-friendly)"
  curl -fsSL https://get.docker.com -o /tmp/get-docker.sh
  $SUDO sh /tmp/get-docker.sh; rm -f /tmp/get-docker.sh
  have docker || { red "Docker install failed."; exit 1; }
  echo "[+] docker installed"
fi

if docker compose version >/dev/null 2>&1; then
  echo "[+] docker compose present ($(docker compose version --short 2>/dev/null))"
else
  yellow "[!] docker compose plugin missing — installing"
  apt_install docker-compose-plugin || red "Install the compose plugin manually: https://docs.docker.com/compose/install/"
fi

# run docker without sudo
if [ -n "$SUDO" ] && ! id -nG "$USER" | tr ' ' '\n' | grep -qx docker; then
  yellow "Adding '$USER' to the 'docker' group."
  $SUDO usermod -aG docker "$USER" || true
  NEED_RELOGIN=1
else
  echo "[+] docker group OK"
fi

# daemon running
if have systemctl; then $SUDO systemctl enable --now docker >/dev/null 2>&1 || true; fi

# Everything past here needs a working Docker daemon for THIS user.
if ! docker info >/dev/null 2>&1; then
  yellow "Docker is installed but not usable in this shell yet (group change needs a new login)."
  yellow "Run:  newgrp docker   (or log out/in), then re-run:  bash scripts/setup.sh"
  exit 0
fi

# ---------------------------------------------------------------------------
cyan "== 3/5  Lab network =="
if docker network inspect vulnforge_lab >/dev/null 2>&1; then
  echo "[+] network vulnforge_lab present"
else
  yellow "[!] creating network vulnforge_lab"
  docker network create vulnforge_lab --subnet 10.13.37.0/24 --gateway 10.13.37.1 >/dev/null
  echo "[+] network created"
fi

# ---------------------------------------------------------------------------
cyan "== 4/5  Box images =="
if [ "$REBUILD" -eq 1 ]; then
  yellow "--rebuild: rebuilding the base image and all boxes"
  bash "$ROOT/scripts/build.sh"
else
  MISSING=""
  if docker image inspect vulnforge/base >/dev/null 2>&1; then echo "[+] vulnforge/base present"; else
    yellow "[!] vulnforge/base missing"; MISSING="all"; fi
  if [ "$MISSING" != "all" ]; then
    for b in $BOXES; do
      if docker image inspect "vulnforge/$b" >/dev/null 2>&1; then echo "[+] vulnforge/$b present"; else
        yellow "[!] vulnforge/$b missing"; MISSING="$MISSING $b"; fi
    done
  fi
  MISSING="$(echo "$MISSING" | xargs || true)"
  if [ "$MISSING" = "all" ]; then
    cyan "Building base image + all six boxes (first run; a few minutes on a Pi)…"
    bash "$ROOT/scripts/build.sh"
  elif [ -n "$MISSING" ]; then
    cyan "Building missing boxes: $MISSING"
    bash "$ROOT/scripts/build.sh" $MISSING
  else
    echo "[+] all box images already built — skipping (use --rebuild to force)"
  fi
fi

# ---------------------------------------------------------------------------
cyan "== 5/5  Control panel =="
PANEL_UP=0
docker ps --format '{{.Names}}' 2>/dev/null | grep -qx vulnforge_panel && PANEL_UP=1
if [ "$REBUILD" -eq 1 ]; then
  cyan "Rebuilding and (re)starting the panel…"
  ( cd "$ROOT" && docker compose up -d --build )
elif [ "$PANEL_UP" -eq 1 ]; then
  echo "[+] panel already running (vulnforge_panel) — leaving it as is"
  echo "    to pick up code changes:  docker compose up -d --build   (or re-run with --rebuild)"
else
  cyan "Starting the panel (docker compose up -d --build)…"
  ( cd "$ROOT" && docker compose up -d --build )
fi

# ---------------------------------------------------------------------------
IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
cyan "Done. Open the panel at:  http://${IP:-<this-host>}:7878"
echo "First visit asks you to create your login (or set VF_ADMIN_USER/PASS in .env)."
if [ "${NEED_RELOGIN:-0}" = "1" ]; then
  yellow "Note: you were added to the 'docker' group — log out/in (or 'newgrp docker') so plain 'docker' works without sudo."
fi
