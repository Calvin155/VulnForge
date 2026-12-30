#!/usr/bin/env bash
# Vulnforge host setup — checks the packages the lab needs and installs any that
# are missing (Docker, Docker Compose, git, curl, …). Safe to re-run: it only
# installs what is absent. Intended for the machine that RUNS the lab
# (Raspberry Pi OS / Debian / Ubuntu). For the Kali attack box, use kali-prep.sh.
#
#   bash scripts/setup.sh            # install prerequisites
#   bash scripts/setup.sh --build    # also build the boxes and start the panel
set -euo pipefail

BUILD=0
[ "${1:-}" = "--build" ] && BUILD=1

cyan(){ printf '\033[36m%s\033[0m\n' "$*"; }
yellow(){ printf '\033[33m%s\033[0m\n' "$*"; }
red(){ printf '\033[31m%s\033[0m\n' "$*"; }
have(){ command -v "$1" >/dev/null 2>&1; }

# Pick a privilege helper. Many steps need root; use sudo when we are not root.
if [ "$(id -u)" -eq 0 ]; then SUDO=""; else
  if have sudo; then SUDO="sudo"; else red "Need root or sudo to install packages."; exit 1; fi
fi

# Figure out the package manager (apt on Debian/Ubuntu/Raspberry Pi OS).
if have apt-get; then PM="apt"; else
  yellow "No apt-get found. Install Docker, git and curl manually, then re-run with --build."
  PM="none"
fi

APT_UPDATED=0
apt_install(){ # apt_install <pkg...>
  [ "$PM" = "apt" ] || { red "Cannot auto-install '$*' on this system."; return 1; }
  if [ "$APT_UPDATED" -eq 0 ]; then cyan "Updating package lists…"; $SUDO apt-get update -y; APT_UPDATED=1; fi
  cyan "Installing: $*"; $SUDO DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "$@"
}

ensure_cmd(){ # ensure_cmd <command> <apt-package>
  if have "$1"; then echo "[+] $1 present"; else
    yellow "[!] $1 missing"; apt_install "$2"
    have "$1" && echo "[+] $1 installed" || { red "Failed to install $1"; exit 1; }
  fi
}

cyan "== Vulnforge host setup =="

# --- base tools --------------------------------------------------------------
ensure_cmd curl curl
ensure_cmd git  git
# ca-certificates has no command of its own; install it directly if we can.
[ "$PM" = "apt" ] && ! dpkg -s ca-certificates >/dev/null 2>&1 && apt_install ca-certificates || true

# --- Docker engine -----------------------------------------------------------
if have docker; then
  echo "[+] docker present ($(docker --version 2>/dev/null))"
else
  yellow "[!] docker missing — installing via get.docker.com (works on arm64 / Pi)"
  curl -fsSL https://get.docker.com -o /tmp/get-docker.sh
  $SUDO sh /tmp/get-docker.sh
  rm -f /tmp/get-docker.sh
  have docker && echo "[+] docker installed" || { red "Docker install failed."; exit 1; }
fi

# --- Docker Compose v2 plugin ------------------------------------------------
if docker compose version >/dev/null 2>&1; then
  echo "[+] docker compose present ($(docker compose version --short 2>/dev/null))"
else
  yellow "[!] docker compose plugin missing — installing"
  apt_install docker-compose-plugin || red "Could not install the compose plugin via apt; see https://docs.docker.com/compose/install/"
fi

# --- let the current user run docker without sudo ----------------------------
if [ -n "$SUDO" ] && ! id -nG "$USER" | tr ' ' '\n' | grep -qx docker; then
  yellow "Adding '$USER' to the 'docker' group (log out/in, or run 'newgrp docker', to take effect)."
  $SUDO usermod -aG docker "$USER" || true
fi

# --- make sure the Docker daemon is running ----------------------------------
if have systemctl; then
  $SUDO systemctl enable --now docker >/dev/null 2>&1 || true
fi
if ! docker info >/dev/null 2>&1; then
  yellow "Docker is installed but the daemon is not reachable for this user yet."
  yellow "Run 'newgrp docker' (or re-login) and re-run this script."
fi

cyan "All prerequisites are in place."

# --- optional: build the lab and start the panel ----------------------------
if [ "$BUILD" -eq 1 ]; then
  ROOT="$(cd "$(dirname "$0")/.." && pwd)"
  cyan "Building the box images and lab network…"
  ( cd "$ROOT" && bash scripts/build.sh )
  cyan "Starting the control panel (docker compose)…"
  ( cd "$ROOT" && docker compose up -d --build )
  IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
  cyan "Done. Open the panel at:  http://${IP:-<this-host>}:7878"
  echo "First visit asks you to create your login. (Or set VF_ADMIN_USER/PASS in .env.)"
else
  echo
  echo "Next steps:"
  echo "  bash scripts/build.sh          # build the six boxes + lab network"
  echo "  docker compose up -d --build   # start the control panel on :7878"
  echo "  (or re-run:  bash scripts/setup.sh --build  to do both now)"
fi
