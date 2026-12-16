FROM node:20-alpine

RUN apk add --no-cache iputils traceroute iproute2

WORKDIR /opt/cwmp-sim

COPY cwmp-simulator.mjs /opt/cwmp-sim/cwmp-simulator.mjs

EXPOSE 7547

CMD ["node", "/opt/cwmp-sim/cwmp-simulator.mjs"]
