#!/bin/sh
# Starts the Renewal System on Cloud Run.
# The database schema is brought up to date in the background (the same "prisma db push" Vercel runs on each
# deploy), so pages are served straight away. When nothing has changed it does nothing. It never deletes data:
# if a change would lose data it stops and logs the reason instead.
if [ "${SKIP_DB_PUSH:-}" != "1" ]; then
  (node node_modules/prisma/build/index.js db push --skip-generate && echo "Database is up to date." \
    || echo "Database update did not run; see the message above.") &
fi
exec node server.js
