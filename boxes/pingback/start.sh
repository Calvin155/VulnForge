cd /home/netops
while :; do runuser -u netops -- python3 /opt/pingback/app.py; sleep 1; done
