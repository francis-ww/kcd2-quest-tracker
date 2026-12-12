#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-8080}"
DATA_DIR="${DATA_DIR:-./data}"
RESEED=0

for arg in "$@"; do
  case "$arg" in
    --reseed)
      RESEED=1
      ;;
  esac
done

echo "==> Codex Bohemiae (KCD2 Quest Tracker) 一键部署脚本"

mkdir -p "$DATA_DIR"

if [[ "$RESEED" -eq 1 && -f "$DATA_DIR/tracker-state.json" ]]; then
  BACKUP_NAME="$DATA_DIR/tracker-state.pre-reseed-$(date +%Y%m%d-%H%M%S).json"
  cp "$DATA_DIR/tracker-state.json" "$BACKUP_NAME"
  rm -f "$DATA_DIR/tracker-state.json"
  echo "==> 已备份旧云端存档至 $BACKUP_NAME，本次启动将载入最新 41 项初始进度"
fi

if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "==> 检测到 Docker Compose，正在构建并启动容器 (端口: $PORT)..."
  docker compose up -d --build
elif command -v node >/dev/null 2>&1; then
  echo "==> 未检测到 Docker Compose，使用 Node.js 裸机模式部署 (端口: $PORT)..."
  npm install
  npm run build
  if command -v pm2 >/dev/null 2>&1; then
    pm2 delete kcd2-quest-tracker >/dev/null 2>&1 || true
    PORT="$PORT" DATA_DIR="$DATA_DIR" pm2 start server/index.mjs --name kcd2-quest-tracker
    pm2 save >/dev/null 2>&1 || true
  else
    pkill -f "node server/index.mjs" >/dev/null 2>&1 || true
    nohup env PORT="$PORT" DATA_DIR="$DATA_DIR" node server/index.mjs > kcd2-server.log 2>&1 &
    echo "==> 已后台启动 (日志: kcd2-server.log)，建议后续改用 pm2 或 systemd 守护"
  fi
else
  echo "错误：未检测到 Docker Compose 或 Node.js，请先安装其中之一。" >&2
  exit 1
fi

echo "==> 等待服务就绪并自检 /api/health ..."
for i in $(seq 1 15); do
  if curl -sf "http://127.0.0.1:${PORT}/api/health" >/tmp/kcd2_health.json 2>/dev/null; then
    echo "==> 部署成功！健康检查返回："
    cat /tmp/kcd2_health.json
    echo ""
    rm -f /tmp/kcd2_health.json
    echo "==> 提示：若前置 Nginx 反代，请确保包含 deploy/nginx.conf 中的 location /api/events（proxy_buffering off）以启用手机实时同步。"
    exit 0
  fi
  sleep 1
done

echo "警告：服务启动较慢，请检查 docker compose logs 或 kcd2-server.log" >&2
exit 1
