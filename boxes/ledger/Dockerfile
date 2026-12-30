FROM vulnforge/base
RUN useradd -r -m -s /usr/sbin/nologin ledger && groupadd finance \
 && useradd -m -s /bin/bash -G finance tomas && echo 'tomas:butterfly' | chpasswd
RUN mkdir -p /opt/ledger
COPY --chmod=644 app.py /opt/ledger/app.py
RUN chmod 755 /opt/ledger
COPY --chmod=770 --chown=root:finance archive.sh /opt/ledger/archive.sh
RUN echo '* * * * * root /opt/ledger/archive.sh' > /etc/cron.d/ledger-archive && chmod 644 /etc/cron.d/ledger-archive
COPY --chmod=700 start.sh /start.sh
