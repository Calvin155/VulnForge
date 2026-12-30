FROM debian:12-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev
COPY vault-backup.c /
RUN gcc -o /vault-backup /vault-backup.c

FROM vulnforge/base
RUN useradd -m -s /bin/bash deploy && useradd -r -s /usr/sbin/nologin preview \
 && mkdir -p /opt/vault /opt/agent/files /home/deploy/.ssh \
 && echo 'quarterly keys rotate on the 1st' > /opt/vault/README \
 && ssh-keygen -q -t rsa -b 2048 -m PEM -N liverpool -C deploy@vaultline -f /opt/agent/files/deploy_key \
 && mv /opt/agent/files/deploy_key.pub /home/deploy/.ssh/authorized_keys \
 && chown -R deploy: /home/deploy/.ssh /opt/agent && chmod 700 /home/deploy/.ssh /opt/agent
RUN mkdir -p /opt/preview
COPY --chmod=644 app.py /opt/preview/app.py
RUN chmod 755 /opt/preview
COPY --chmod=644 agent.py /opt/agent/agent.py
COPY --from=build --chmod=4755 /vault-backup /usr/local/bin/vault-backup
COPY --chmod=700 start.sh /start.sh
