FROM vulnforge/base
RUN useradd -m -s /bin/bash dana && echo 'dana:Tr4ck-Every-Parcel!' | chpasswd \
 && mkdir -p /opt/tools /var/www/config && cp "$(readlink -f /usr/bin/python3)" /opt/tools/python3 \
 && chown root:dana /opt/tools/python3 && chmod 750 /opt/tools/python3 \
 && setcap cap_setuid=ep /opt/tools/python3
COPY --chmod=644 index.php /var/www/html/index.php
COPY --chmod=640 --chown=root:www-data db.php /var/www/config/db.php
RUN chmod 755 /var/www/html /var/www/config && mkdir /var/www/html/uploads \
 && chown www-data: /var/www/html/uploads
COPY --chmod=700 start.sh /start.sh
