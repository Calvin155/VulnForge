(while :; do runuser -u deploy -- python3 /opt/agent/agent.py; sleep 1; done) &
while :; do python3 /opt/preview/app.py; sleep 1; done
