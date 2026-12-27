#!/bin/bash

set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ACTION="${1:-apply}"

case "$ACTION" in
  apply|restore) ;;
  *)
    echo "用法：$0 [apply|restore] [--force] [--no-restart]" >&2
    exit 2
    ;;
esac

if [ "$#" -gt 0 ]; then
  shift
fi
exec /usr/bin/perl "$SCRIPT_DIR/lmstudio_zhcn_mac.pl" --action "$ACTION" --project "$PROJECT_DIR" "$@"
