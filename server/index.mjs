import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const SEED_PATH = path.join(ROOT_DIR, 'src', 'data', 'seed-save.json')
const QUESTS_PATH = path.join(ROOT_DIR, 'src', 'data', 'quests.json')

const PORT = Number(process.env.PORT || 3001)
const HOST = process.env.HOST || '0.0.0.0'
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'))
const STATE_FILE = path.join(DATA_DIR, 'tracker-state.json')
const BACKUP_FILE = path.join(DATA_DIR, 'tracker-state.backup.json')
const SYNC_PASSCODE = (process.env.SYNC_PASSCODE || '').trim()
const FORCE_RESEED = process.env.FORCE_RESEED === '1'
const MAX_BODY_BYTES = 2 * 1024 * 1024 // 2 MB
const HEARTBEAT_INTERVAL_MS = 25000

const VALID_STATUSES = new Set(['todo', 'in_progress', 'completed', 'skipped'])
const VALID_DIFFICULTIES = new Set([
  'normal',
  'hardcore',
  'completionist',
  'custom',
])

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
}

let validQuestIds = new Set()
let writeQueue = Promise.resolve()

/** @type {Map<string, { res: http.ServerResponse, clientId: string }>} */
const sseClients = new Map()

function sendSseFrame(res, eventName, payload) {
  try {
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`)
    return true
  } catch {
    return false
  }
}

function broadcastSse(eventName, payload) {
  for (const [connId, client] of sseClients.entries()) {
    const ok = sendSseFrame(client.res, eventName, payload)
    if (!ok) {
      sseClients.delete(connId)
    }
  }
}

function getOnlineDeviceCount() {
  const uniqueClients = new Set()
  for (const client of sseClients.values()) {
    uniqueClients.add(client.clientId)
  }
  return uniqueClients.size
}

function broadcastPresence() {
  broadcastSse('presence', { onlineCount: getOnlineDeviceCount() })
}

async function loadValidQuestIds() {
  try {
    const raw = await fs.readFile(QUESTS_PATH, 'utf-8')
    const quests = JSON.parse(raw)
    if (Array.isArray(quests)) {
      validQuestIds = new Set(
        quests.map((q) => q?.id).filter((id) => typeof id === 'string'),
      )
    }
  } catch (err) {
    console.warn('[cloud-sync] Failed to read quests.json:', err.message)
  }
}

function sanitizeState(raw) {
  const now = new Date().toISOString()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null

  const theme = raw.theme === 'obsidian' ? 'obsidian' : 'parchment'
  const rawSlots = Array.isArray(raw.slots) ? raw.slots : []
  const slots = []

  for (let i = 0; i < rawSlots.length; i += 1) {
    const item = rawSlots[i]
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue

    const progress = {}
    if (
      item.progress &&
      typeof item.progress === 'object' &&
      !Array.isArray(item.progress)
    ) {
      for (const [questId, entry] of Object.entries(item.progress)) {
        if (validQuestIds.size > 0 && !validQuestIds.has(questId)) continue
        if (!entry || typeof entry !== 'object') continue
        const status = VALID_STATUSES.has(entry.status) ? entry.status : 'todo'
        const note = typeof entry.note === 'string' ? entry.note : ''
        const updatedAt =
          typeof entry.updatedAt === 'string' && entry.updatedAt.trim()
            ? entry.updatedAt
            : now
        if (status !== 'todo' || note.trim().length > 0) {
          progress[questId] = { status, note, updatedAt }
        }
      }
    }

    slots.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `save-${crypto.randomBytes(5).toString('hex')}`,
      name:
        typeof item.name === 'string' && item.name.trim()
          ? item.name.trim()
          : `存档 ${i + 1}`,
      difficulty: VALID_DIFFICULTIES.has(item.difficulty)
        ? item.difficulty
        : 'normal',
      createdAt:
        typeof item.createdAt === 'string' && item.createdAt.trim()
          ? item.createdAt
          : now,
      updatedAt:
        typeof item.updatedAt === 'string' && item.updatedAt.trim()
          ? item.updatedAt
          : now,
      progress,
    })
  }

  if (slots.length === 0) return null

  const activeSlotId =
    typeof raw.activeSlotId === 'string' &&
    slots.some((s) => s.id === raw.activeSlotId)
      ? raw.activeSlotId
      : slots[0].id

  return {
    version: 1,
    theme,
    activeSlotId,
    slots,
  }
}

async function buildInitialRecord() {
  const now = new Date().toISOString()
  try {
    const rawSeed = await fs.readFile(SEED_PATH, 'utf-8')
    const parsed = JSON.parse(rawSeed)
    const state = sanitizeState({
      version: 1,
      theme: 'parchment',
      activeSlotId: parsed.slots?.[0]?.id,
      slots: parsed.slots,
    })
    if (state) {
      return {
        revision: 1,
        lastSyncedAt: parsed.exportedAt || now,
        state,
      }
    }
  } catch (err) {
    console.warn(
      '[cloud-sync] Seed file unavailable, creating empty state:',
      err.message,
    )
  }

  const fallbackId = `save-${crypto.randomBytes(5).toString('hex')}`
  return {
    revision: 1,
    lastSyncedAt: now,
    state: {
      version: 1,
      theme: 'parchment',
      activeSlotId: fallbackId,
      slots: [
        {
          id: fallbackId,
          name: '一周目 · 波西米亚启程',
          difficulty: 'normal',
          createdAt: now,
          updatedAt: now,
          progress: {},
        },
      ],
    },
  }
}

async function atomicWriteRecord(record) {
  await fs.mkdir(DATA_DIR, { recursive: true })
  const payload = JSON.stringify(record, null, 2)
  const tmpFile = `${STATE_FILE}.${process.pid}.${Date.now()}.tmp`

  await fs.writeFile(tmpFile, payload, 'utf-8')
  try {
    await fs.copyFile(STATE_FILE, BACKUP_FILE)
  } catch {
    // First write has no previous state file to back up
  }
  await fs.rename(tmpFile, STATE_FILE)
}

async function readStoredRecord() {
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    const state = sanitizeState(parsed.state)
    if (state) {
      return {
        revision:
          typeof parsed.revision === 'number' && parsed.revision >= 1
            ? parsed.revision
            : 1,
        lastSyncedAt:
          typeof parsed.lastSyncedAt === 'string'
            ? parsed.lastSyncedAt
            : new Date().toISOString(),
        state,
      }
    }
  } catch {
    // Initialize from seed if missing or unreadable
  }

  const initial = await buildInitialRecord()
  await atomicWriteRecord(initial)
  return initial
}

function verifyPasscode(req, url) {
  if (!SYNC_PASSCODE) return true
  const fromHeader = String(req.headers['x-sync-passcode'] || '').trim()
  const fromQuery = String(url?.searchParams?.get('passcode') || '').trim()
  const supplied = fromHeader || fromQuery
  if (!supplied) return false
  const a = Buffer.from(supplied)
  const b = Buffer.from(SYNC_PASSCODE)
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0

    req.on('data', (chunk) => {
      total += chunk.length
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8')
        resolve(text ? JSON.parse(text) : {})
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 }))
      }
    })

    req.on('error', reject)
  })
}

async function serveStatic(req, res, pathname) {
  let distExists = false
  try {
    await fs.access(path.join(DIST_DIR, 'index.html'))
    distExists = true
  } catch {
    distExists = false
  }

  if (!distExists) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Frontend dist/ not built yet. Run "npm run build" first.')
    return
  }

  const decodedPath = decodeURIComponent(pathname)
  const safePath = decodedPath === '/' ? '/index.html' : decodedPath
  const resolved = path.resolve(DIST_DIR, `.${safePath}`)

  if (!resolved.startsWith(DIST_DIR)) {
    res.writeHead(403)
    res.end('Forbidden')
    return
  }

  let targetFile = resolved
  try {
    const stat = await fs.stat(targetFile)
    if (stat.isDirectory()) {
      targetFile = path.join(DIST_DIR, 'index.html')
    }
  } catch {
    targetFile = path.join(DIST_DIR, 'index.html')
  }

  const ext = path.extname(targetFile).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'
  const isAsset = targetFile.startsWith(path.join(DIST_DIR, 'assets'))
  const cacheControl = isAsset
    ? 'public, max-age=31536000, immutable'
    : 'no-cache'

  const content = await fs.readFile(targetFile)
  const acceptEncoding = String(req.headers['accept-encoding'] || '')
  const compressible =
    content.length > 1024 &&
    (ext === '.html' ||
      ext === '.js' ||
      ext === '.css' ||
      ext === '.json' ||
      ext === '.svg')

  if (compressible && acceptEncoding.includes('gzip')) {
    const gz = zlib.gzipSync(content)
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Encoding': 'gzip',
      'Cache-Control': cacheControl,
      Vary: 'Accept-Encoding',
    })
    res.end(gz)
    return
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  })
  res.end(content)
}

async function handleRequest(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const pathname = url.pathname

  // Health endpoint
  if (pathname === '/api/health' && req.method === 'GET') {
    const current = await readStoredRecord()
    sendJson(res, 200, {
      ok: true,
      authRequired: Boolean(SYNC_PASSCODE),
      revision: current.revision,
      lastSyncedAt: current.lastSyncedAt,
      onlineCount: getOnlineDeviceCount(),
    })
    return
  }

  // Real-time Server-Sent Events (SSE) stream for live multi-device sync
  if (pathname === '/api/events' && req.method === 'GET') {
    if (!verifyPasscode(req, url)) {
      sendJson(res, 401, {
        ok: false,
        error: '需要有效的同步口令',
        authRequired: true,
      })
      return
    }

    const clientId =
      String(url.searchParams.get('clientId') || '').trim() ||
      `anon-${crypto.randomBytes(4).toString('hex')}`
    const connId = `${clientId}-${crypto.randomBytes(4).toString('hex')}`

    req.socket?.setTimeout?.(0)
    req.socket?.setNoDelay?.(true)
    req.socket?.setKeepAlive?.(true)

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })
    res.flushHeaders?.()
    res.write('retry: 2500\n\n')

    const cleanup = () => {
      if (sseClients.delete(connId)) {
        broadcastPresence()
      }
    }

    res.on('close', cleanup)
    res.on('error', cleanup)

    sseClients.set(connId, { res, clientId })

    const current = await readStoredRecord()
    if (res.writableEnded || res.destroyed) {
      cleanup()
      return
    }

    sendSseFrame(res, 'init', {
      revision: current.revision,
      lastSyncedAt: current.lastSyncedAt,
      state: current.state,
      onlineCount: getOnlineDeviceCount(),
    })
    broadcastPresence()
    return
  }

  // Cloud state GET / PUT
  if (pathname === '/api/state') {
    if (!verifyPasscode(req, url)) {
      sendJson(res, 401, {
        ok: false,
        error: '需要有效的同步口令',
        authRequired: true,
      })
      return
    }

    if (req.method === 'GET') {
      const current = await readStoredRecord()
      sendJson(res, 200, {
        ok: true,
        revision: current.revision,
        lastSyncedAt: current.lastSyncedAt,
        onlineCount: getOnlineDeviceCount(),
        state: current.state,
      })
      return
    }

    if (req.method === 'PUT') {
      let body
      try {
        body = await readJsonBody(req)
      } catch (err) {
        sendJson(res, err.status || 400, {
          ok: false,
          error: err.message || '请求体无效',
        })
        return
      }

      const incomingState = sanitizeState(body.state)
      if (!incomingState) {
        sendJson(res, 400, {
          ok: false,
          error: '提交的存档数据结构无效',
        })
        return
      }

      const baseRevision =
        typeof body.baseRevision === 'number' ? body.baseRevision : null
      const force = Boolean(body.force)
      const originClientId =
        typeof body.clientId === 'string' ? body.clientId.trim() : ''

      const outcome = await (writeQueue = writeQueue.then(async () => {
        const current = await readStoredRecord()
        if (
          !force &&
          baseRevision !== null &&
          baseRevision !== current.revision
        ) {
          return {
            status: 409,
            payload: {
              ok: false,
              conflict: true,
              error: '云端存档已被其他设备更新',
              revision: current.revision,
              lastSyncedAt: current.lastSyncedAt,
              onlineCount: getOnlineDeviceCount(),
              state: current.state,
            },
          }
        }

        const nextRecord = {
          revision: current.revision + 1,
          lastSyncedAt: new Date().toISOString(),
          state: incomingState,
        }
        await atomicWriteRecord(nextRecord)

        const onlineCount = getOnlineDeviceCount()

        // Real-time push to all connected devices (phone, iPad, other tabs)
        broadcastSse('state', {
          revision: nextRecord.revision,
          lastSyncedAt: nextRecord.lastSyncedAt,
          originClientId,
          onlineCount,
          state: nextRecord.state,
        })

        return {
          status: 200,
          payload: {
            ok: true,
            revision: nextRecord.revision,
            lastSyncedAt: nextRecord.lastSyncedAt,
            onlineCount,
            state: nextRecord.state,
          },
        }
      }))

      sendJson(res, outcome.status, outcome.payload)
      return
    }

    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' })
    return
  }

  // Fallback to static SPA files
  if (req.method === 'GET' || req.method === 'HEAD') {
    await serveStatic(req, res, pathname)
    return
  }

  res.writeHead(404)
  res.end('Not Found')
}

async function main() {
  await loadValidQuestIds()

  if (FORCE_RESEED) {
    const seeded = await buildInitialRecord()
    await atomicWriteRecord(seeded)
    console.log('[cloud-sync] FORCE_RESEED=1 applied from seed-save.json')
  }

  const initial = await readStoredRecord()
  const completedCount = Object.values(
    initial.state.slots[0]?.progress || {},
  ).filter((e) => e.status === 'completed').length

  // Periodic SSE keepalive heartbeat so reverse proxies and mobile networks keep stream open
  setInterval(() => {
    for (const [connId, client] of sseClients.entries()) {
      try {
        client.res.write(': ping\n\n')
      } catch {
        sseClients.delete(connId)
      }
    }
  }, HEARTBEAT_INTERVAL_MS).unref()

  const server = http.createServer((req, res) => {
    handleRequest(req, res).catch((err) => {
      console.error('[cloud-sync] Request error:', err)
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: '服务器内部错误' })
      }
    })
  })

  server.listen(PORT, HOST, () => {
    console.log(
      `[cloud-sync] Codex Bohemiae real-time sync server listening on http://${HOST}:${PORT}`,
    )
    console.log(
      `[cloud-sync] Data file: ${STATE_FILE} (rev=${initial.revision}, slots=${initial.state.slots.length}, slot0 completed=${completedCount})`,
    )
    console.log(
      `[cloud-sync] Passcode protection: ${SYNC_PASSCODE ? 'ENABLED' : 'OFF (set SYNC_PASSCODE env to enable)'}`,
    )
  })
}

main().catch((err) => {
  console.error('[cloud-sync] Fatal startup error:', err)
  process.exit(1)
})
