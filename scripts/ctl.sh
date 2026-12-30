#!/usr/bin/env bash
# Vulnforge server control (run inside Ubuntu WSL). Usage: ctl.sh start|stop|restart|status
set -e
cd "$(dirname "$0")/.."
mkdir -p data
PIDF=data/server.pid
is_up(){ [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; }
stop(){ if is_up; then kill "$(cat "$PIDF")" 2>/dev/null || true; fi; rm -f "$PIDF"; }
start(){ if is_up; then echo "already running (pid $(cat "$PIDF"))"; exit 0; fi
  setsid node server/server.mjs >data/server.log 2>&1 </dev/null &
  echo $! > "$PIDF"; sleep 1.2; echo "started pid $(cat "$PIDF")"; cat data/server.log; }
case "${1:-start}" in
  start) start;; stop) stop; echo stopped;; restart) stop; sleep 0.3; start;;
  status) if is_up; then echo "up pid $(cat "$PIDF")"; else echo down; fi;; esac
