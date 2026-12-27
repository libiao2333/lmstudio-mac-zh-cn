#!/bin/bash

cd "$(dirname "$0")" || exit 1
exec ./tools/lmstudio_zhcn_mac.sh restore
