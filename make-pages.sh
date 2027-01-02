#!/bin/sh
# Run after editing index.html: every address is a copy of it.
cd "$(dirname "$0")"
for p in my-tasks team archive alerts requests more settings shortcuts holidays policies clients leave help calendar guide; do cp index.html "$p.html"; done
