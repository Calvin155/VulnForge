#!/bin/sh
# Nightly archive (every minute while we test). Finance may adjust the paths below.
tar czf /var/backups/ledger.tgz -C /home/ledger . 2>/dev/null
