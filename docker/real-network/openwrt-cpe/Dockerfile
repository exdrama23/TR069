FROM openwrt/rootfs:x86-64 AS openwrt-rootfs

RUN mkdir -p /export/sbin /export/lib /export/etc \
    && cp -a /sbin/uci /export/sbin/uci \
    && for f in /lib/libuci* /lib/libubox* /lib/libblobmsg* /lib/libjson* /lib/libgcc_s* /usr/lib/libuci* /usr/lib/libubox* /usr/lib/libblobmsg* /usr/lib/libjson* /usr/lib/libgcc_s*; do \
         if [ -e "$f" ]; then cp -a "$f" /export/lib/; fi; \
       done \
    && cp -a /etc/openwrt_release /etc/openwrt_version /export/etc/

FROM node:20-alpine

RUN apk add --no-cache iproute2 iputils traceroute

COPY --from=openwrt-rootfs /export/sbin/uci /sbin/uci
COPY --from=openwrt-rootfs /export/lib/ /lib/
COPY --from=openwrt-rootfs /export/etc/ /etc/
COPY uci-config/ /etc/config/

RUN ln -sf /lib/ld-musl-x86_64.so.1 /lib/libc.so \
    && chmod +x /sbin/uci \
    && mkdir -p /var/run /var/lock \
    && /sbin/uci show cwmp >/dev/null

WORKDIR /opt/openwrt-cpe

COPY openwrt-cwmp-agent.mjs /opt/openwrt-cpe/openwrt-cwmp-agent.mjs

EXPOSE 7547

CMD ["node", "/opt/openwrt-cpe/openwrt-cwmp-agent.mjs"]
