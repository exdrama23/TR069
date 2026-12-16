#!/bin/sh
set -eu

export GENIEACS_MONGODB_CONNECTION_URL="${GENIEACS_MONGODB_CONNECTION_URL:-mongodb://mongo:27017/genieacs}"
export GENIEACS_CWMP_INTERFACE="0.0.0.0"
export GENIEACS_CWMP_PORT="7547"
export GENIEACS_NBI_INTERFACE="127.0.0.1"
export GENIEACS_NBI_PORT="17557"
export GENIEACS_FS_INTERFACE="0.0.0.0"
export GENIEACS_FS_PORT="7567"

genieacs-cwmp &
genieacs-nbi &
genieacs-fs &

exec node /opt/genieacs/nbi-gateway.mjs
