FROM node:20-alpine

RUN apk add --no-cache iputils iproute2 curl && npm install -g genieacs@1.2.13

WORKDIR /opt/genieacs

COPY nbi-gateway.mjs /opt/genieacs/nbi-gateway.mjs
COPY entrypoint.sh /opt/genieacs/entrypoint.sh

RUN chmod +x /opt/genieacs/entrypoint.sh

EXPOSE 7547 7557 7567

ENTRYPOINT ["/opt/genieacs/entrypoint.sh"]
