#!/usr/bin/env bash
# Запуск сервера студии внутри Codespace. Вызывается автоматически при старте Codespace.
set -u
cd "$(dirname "$0")"
if [ -f server.pid ]; then
  OLD=$(cat server.pid 2>/dev/null || true)
  if [ -n "${OLD:-}" ]; then
    kill "$OLD" 2>/dev/null || true
    sleep 1
  fi
fi
nohup python3 server.py > server.log 2>&1 &
echo $! > server.pid
sleep 2
bash push_url.sh
# Публичный порт 8000 при каждом старте: GitHub после перезапуска снова делает порт
# приватным, поэтому ставим его публичным здесь. Повторы идут в фоне до 6 минут —
# порт после старта появляется не мгновенно.
nohup bash -c '
  for i in $(seq 1 36); do
    NAME="${CODESPACE_NAME:-}"
    if [ -z "$NAME" ]; then
      NAME=$(gh api user/codespaces --jq ".codespaces[0].name" 2>/dev/null || true)
    fi
    if [ -n "$NAME" ] && gh codespace ports visibility 8000:public -c "$NAME" >>/tmp/ghvis.log 2>&1; then
      break
    fi
    if gh codespace ports visibility 8000:public </dev/null >>/tmp/ghvis.log 2>&1; then
      break
    fi
    sleep 10
  done
' >/dev/null 2>&1 &
echo "Сервер студии запущен (порт 8000). Лог: server.log"
