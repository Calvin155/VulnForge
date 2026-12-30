FROM vulnforge/base
RUN useradd -m -s /bin/bash render
RUN mkdir -p /opt/cipherline /opt/queue
COPY --chmod=644 app.py /opt/cipherline/app.py
COPY --chmod=644 worker.py /opt/queue/worker.py
RUN chmod 755 /opt/cipherline /opt/queue
COPY --chmod=700 start.sh /start.sh
