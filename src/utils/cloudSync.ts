import type { TrackerState } from '../types/quest'
import { generateId, sanitizeTrackerState } from './storage'

const API_STATE_ENDPOINT = './api/state'
const API_EVENTS_ENDPOINT = './api/events'

let cachedClientId: string | null = null

export function getTabClientId(): string {
  if (!cachedClientId) {
    cachedClientId = generateId('tab')
  }
  return cachedClientId
}

export type FetchCloudResult =
  | {
      kind: 'ok'
      revision: number
      lastSyncedAt: string
      onlineCount: number
      state: TrackerState
    }
  | { kind: 'auth_required'; message: string }
  | { kind: 'offline'; message: string }
  | { kind: 'error'; message: string }

export type PushCloudResult =
  | {
      kind: 'ok'
      revision: number
      lastSyncedAt: string
      onlineCount: number
    }
  | {
      kind: 'conflict'
      revision: number
      lastSyncedAt: string
      onlineCount: number
      state: TrackerState
    }
  | { kind: 'auth_required'; message: string }
  | { kind: 'offline'; message: string }
  | { kind: 'error'; message: string }

function buildHeaders(passcode: string, hasJsonBody = false): HeadersInit {
  const headers: Record<string, string> = {}
  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json'
  }
  if (passcode.trim()) {
    headers['X-Sync-Passcode'] = passcode.trim()
  }
  return headers
}

export async function fetchCloudState(
  passcode: string,
  validQuestIds: Set<string>,
): Promise<FetchCloudResult> {
  try {
    const response = await fetch(API_STATE_ENDPOINT, {
      method: 'GET',
      headers: buildHeaders(passcode),
      cache: 'no-store',
    })

    if (response.status === 401) {
      return { kind: 'auth_required', message: '服务端已开启同步口令保护' }
    }

    if (!response.ok) {
      return {
        kind: 'error',
        message: `云端读取失败 (HTTP ${response.status})`,
      }
    }

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      return {
        kind: 'offline',
        message: '未检测到云端同步接口，当前使用本地缓存模式',
      }
    }

    const data = (await response.json()) as {
      revision?: number
      lastSyncedAt?: string
      onlineCount?: number
      state?: unknown
    }
    const sanitized = sanitizeTrackerState(data.state, validQuestIds)
    if (!sanitized) {
      return { kind: 'error', message: '云端返回的数据格式异常' }
    }

    return {
      kind: 'ok',
      revision: typeof data.revision === 'number' ? data.revision : 1,
      lastSyncedAt:
        typeof data.lastSyncedAt === 'string'
          ? data.lastSyncedAt
          : new Date().toISOString(),
      onlineCount: typeof data.onlineCount === 'number' ? data.onlineCount : 1,
      state: sanitized,
    }
  } catch {
    return {
      kind: 'offline',
      message: '无法连接云端服务，当前已自动切换为本地缓存',
    }
  }
}

export async function pushCloudState(
  state: TrackerState,
  baseRevision: number | null,
  passcode: string,
  validQuestIds: Set<string>,
  force = false,
): Promise<PushCloudResult> {
  try {
    const response = await fetch(API_STATE_ENDPOINT, {
      method: 'PUT',
      headers: buildHeaders(passcode, true),
      body: JSON.stringify({
        state,
        baseRevision,
        force,
        clientId: getTabClientId(),
      }),
    })

    if (response.status === 401) {
      return { kind: 'auth_required', message: '同步口令无效或未填写' }
    }

    if (response.status === 409) {
      const data = (await response.json()) as {
        revision?: number
        lastSyncedAt?: string
        onlineCount?: number
        state?: unknown
      }
      const serverState = sanitizeTrackerState(data.state, validQuestIds)
      if (serverState) {
        return {
          kind: 'conflict',
          revision: typeof data.revision === 'number' ? data.revision : 1,
          lastSyncedAt:
            typeof data.lastSyncedAt === 'string'
              ? data.lastSyncedAt
              : new Date().toISOString(),
          onlineCount:
            typeof data.onlineCount === 'number' ? data.onlineCount : 1,
          state: serverState,
        }
      }
      return { kind: 'error', message: '检测到同步冲突，请手动刷新云端数据' }
    }

    if (!response.ok) {
      return {
        kind: 'error',
        message: `云端保存失败 (HTTP ${response.status})`,
      }
    }

    const data = (await response.json()) as {
      revision?: number
      lastSyncedAt?: string
      onlineCount?: number
    }

    return {
      kind: 'ok',
      revision:
        typeof data.revision === 'number'
          ? data.revision
          : (baseRevision ?? 0) + 1,
      lastSyncedAt:
        typeof data.lastSyncedAt === 'string'
          ? data.lastSyncedAt
          : new Date().toISOString(),
      onlineCount: typeof data.onlineCount === 'number' ? data.onlineCount : 1,
    }
  } catch {
    return {
      kind: 'offline',
      message: '网络异常，本次更改已暂存到本地，恢复后可点击重新同步',
    }
  }
}

export interface CloudEventHandlers {
  onOpen: () => void
  onDisconnect: () => void
  onInit: (payload: {
    revision: number
    lastSyncedAt: string
    onlineCount: number
    state: TrackerState
  }) => void
  onRemoteState: (payload: {
    revision: number
    lastSyncedAt: string
    originClientId: string
    onlineCount: number
    state: TrackerState
  }) => void
  onPresence: (onlineCount: number) => void
}

export function subscribeCloudEvents(
  passcode: string,
  validQuestIds: Set<string>,
  handlers: CloudEventHandlers,
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {}
  }

  const params = new URLSearchParams({ clientId: getTabClientId() })
  if (passcode.trim()) {
    params.set('passcode', passcode.trim())
  }

  const es = new EventSource(`${API_EVENTS_ENDPOINT}?${params.toString()}`)

  es.onopen = () => {
    handlers.onOpen()
  }

  es.onerror = () => {
    handlers.onDisconnect()
  }

  es.addEventListener('init', (event: MessageEvent<string>) => {
    try {
      const data = JSON.parse(event.data) as {
        revision?: number
        lastSyncedAt?: string
        onlineCount?: number
        state?: unknown
      }
      const sanitized = sanitizeTrackerState(data.state, validQuestIds)
      if (!sanitized) return
      handlers.onInit({
        revision: typeof data.revision === 'number' ? data.revision : 1,
        lastSyncedAt:
          typeof data.lastSyncedAt === 'string'
            ? data.lastSyncedAt
            : new Date().toISOString(),
        onlineCount: typeof data.onlineCount === 'number' ? data.onlineCount : 1,
        state: sanitized,
      })
    } catch {
      // Ignore malformed SSE payload
    }
  })

  es.addEventListener('state', (event: MessageEvent<string>) => {
    try {
      const data = JSON.parse(event.data) as {
        revision?: number
        lastSyncedAt?: string
        originClientId?: string
        onlineCount?: number
        state?: unknown
      }
      const sanitized = sanitizeTrackerState(data.state, validQuestIds)
      if (!sanitized) return
      handlers.onRemoteState({
        revision: typeof data.revision === 'number' ? data.revision : 1,
        lastSyncedAt:
          typeof data.lastSyncedAt === 'string'
            ? data.lastSyncedAt
            : new Date().toISOString(),
        originClientId:
          typeof data.originClientId === 'string' ? data.originClientId : '',
        onlineCount: typeof data.onlineCount === 'number' ? data.onlineCount : 1,
        state: sanitized,
      })
    } catch {
      // Ignore malformed SSE payload
    }
  })

  es.addEventListener('presence', (event: MessageEvent<string>) => {
    try {
      const data = JSON.parse(event.data) as { onlineCount?: number }
      if (typeof data.onlineCount === 'number') {
        handlers.onPresence(data.onlineCount)
      }
    } catch {
      // Ignore malformed presence payload
    }
  })

  return () => {
    es.close()
  }
}
