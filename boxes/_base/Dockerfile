# Shared base for every box. Intentionally vulnerable things live in the box images, not here.
FROM debian:12-slim
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      openssh-server sudo cron curl procps iproute2 iputils-ping netcat-openbsd \
      python3 python3-flask python3-jwt libcap2-bin less nano \
      apache2 libapache2-mod-php \
 && rm -rf /var/lib/apt/lists/* /etc/ssh/ssh_host_* /var/www/html/index.html
COPY --chmod=755 boxinit /usr/local/sbin/boxinit
CMD ["/usr/local/sbin/boxinit"]
