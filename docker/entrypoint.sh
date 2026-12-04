#!/bin/sh
# Own the data folder, then run without root. PUID/PGID default to Unraid's nobody:users.
set -e
umask 077
mkdir -p "$DATA_DIR"
chown -R "$PUID:$PGID" "$DATA_DIR"
exec su-exec "$PUID:$PGID" node /app/server/server.mjs
