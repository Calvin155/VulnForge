(while :; do python3 /opt/queue/worker.py; sleep 1; done) &
cd /home/render
while :; do runuser -u render -- python3 /opt/cipherline/app.py; sleep 1; done
