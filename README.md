# Codex Bohemiae — 《天国：拯救 2》交互式任务进度追踪册（VPS 实时云端同步版）

基于 **Vite + React + TypeScript + Tailwind CSS v4 + Node.js SSE 零依赖后端** 构建的《天国：拯救 2》（*Kingdom Come: Deliverance II*）波希米亚手抄本风格任务进度追踪工具。

## 功能概览
- **完整任务库（199 项）**：位于 `src/data/quests.json`，涵盖特罗斯基（54）与库滕贝格（145）两大区域、主线（31）/ 支线（62）/ 事务与活动（106）以及本体与全部官方 DLC（《生死绘梦》《匠心永铸》《教会之谜》《雄狮纹章》）。
- **内置最新进度**：已将「一周目 · 波西米亚启程」最新 **41 项已完成进度**（2026-12-12）写入 `src/data/seed-save.json`。VPS 首次启动且 `data/tracker-state.json` 不存在时会自动用该存档初始化云端数据。
- **真正跨设备实时同步（SSE + 原子持久化 + 轮询兜底）**：
  - **电脑勾选，手机/iPad 毫秒级自动更新**：通过服务端 **Server-Sent Events (`GET /api/events`)** 实时推送，只要电脑与手机同时打开页面，任一端勾选任务、写备注或切换周目，另一端无需手动刷新即刻同步。
  - **熄屏唤醒自动追平**：手机息屏或切换 App 返回页面时自动校验最新版本；若网络环境暂不支持 SSE，自动退回 8 秒轻量轮询。
  - **原子落盘 + 防覆盖冲突**：服务端将存档原子写入 `data/tracker-state.json`（并保留 `data/tracker-state.backup.json` 自动备份），无需安装任何外部数据库；同时保留乐观锁冲突提示与可选 `SYNC_PASSCODE` 同步口令保护。
- **双主题手抄本视觉**：暖旧羊皮纸（浅色）与暗石板（深色），含双线边框、四角中世纪装饰纹、普鲁士靛蓝灰卷眉与手绘纹章风 SVG 图标。

## 本地开发

```bash
npm install
npm run server   # 终端 1：启动实时同步后端（默认 3001 端口）
npm run dev      # 终端 2：启动 Vite 前端开发服务器（5173 端口，自动代理 /api -> 3001）
```

## VPS 一键部署

### 方式 A：Docker Compose（推荐，单容器同时提供前端与实时同步 API）

```bash
# 1. 可选：如果需要口令保护，可先设置环境变量（不设则免口令）
# export SYNC_PASSCODE="你的同步口令"

# 2. 如果是首次部署（或希望用包内最新 41 条进度重置旧的 data/tracker-state.json）：
#    rm -f ./data/tracker-state.json   # 仅在需要覆盖旧云端文件时执行

# 3. 构建并后台启动
docker compose up -d --build
```

- 默认监听宿主机 `8080` 端口。
- 云端存档持久化保存在宿主机 `./data/tracker-state.json`（后续升级重建容器不会丢失进度）。
- 若前置 Nginx 反代，请务必按 `deploy/nginx.conf` 配置 `location /api/events`（关闭 `proxy_buffering`），确保手机端实时接收推送。

### 方式 B：裸机 Node.js（Node 22+，无需 Docker）

```bash
npm install
npm run build
PORT=8080 DATA_DIR=./data npm start
# 如需用最新 seed-save.json 覆盖已有 data/tracker-state.json，首次可加 FORCE_RESEED=1：
# FORCE_RESEED=1 PORT=8080 DATA_DIR=./data npm start
```

建议使用 PM2 或 `systemd` 托管 `node server/index.mjs`，前置 Nginx / Caddy 反代至 `127.0.0.1:8080`（参考 `deploy/nginx.conf`）。

## API 接口说明
- `GET /api/health`：健康检查（返回是否开启口令保护、当前版本号、在线设备数与最近同步时间）
- `GET /api/events`：SSE 实时推送长连接（支持 `X-Sync-Passcode` 请求头或 `?passcode=` 参数，服务端自动带 `X-Accel-Buffering: no`）
- `GET /api/state`：拉取云端完整存档状态
- `PUT /api/state`：推送存档更新（写入后立即向所有在线设备广播 `state` 事件；支持 `baseRevision` 乐观并发检测）
