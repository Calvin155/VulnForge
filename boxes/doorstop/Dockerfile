FROM vulnforge/base
RUN useradd -m -s /bin/bash mira && echo 'mira:Welcome-Doorstop-24' | chpasswd \
 && echo 'mira ALL=(root) NOPASSWD: /usr/bin/find' > /etc/sudoers.d/mira && chmod 440 /etc/sudoers.d/mira
COPY --chmod=755 site /var/www/html
RUN find /var/www/html -type f -exec chmod 644 {} +
COPY --chmod=700 start.sh /start.sh
