FROM vulnforge/base
RUN useradd -m -s /bin/bash netops && chmod u+s /usr/bin/env
RUN mkdir -p /opt/pingback
COPY --chmod=644 app.py /opt/pingback/app.py
RUN chmod 755 /opt/pingback
COPY --chmod=700 start.sh /start.sh
