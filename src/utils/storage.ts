import rawSeedSave from '../data/seed-save.json'
import type {
  ParsedImportPreview,
  PlaythroughDifficulty,
  PlaythroughSlot,
  QuestProgressEntry,
  QuestStatus,
  ThemeMode,
  TrackerState,
} from '../types/quest'

const STORAGE_KEY = 'kcd2_codex_tracker_v1'
const PASSCODE_STORAGE_KEY = 'kcd2_codex_sync_passcode_v1'

const VALID_STATUSES = new Set<QuestStatus>([
  'todo',
  'in_progress',
  'completed',
  'skipped',
])
const VALID_DIFFICULTIES = new Set<PlaythroughDifficulty>([
  'normal',
  'hardcore',
  'completionist',
  'custom',
])

export function generateId(prefix = 'slot'): string {
  const randomPart = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${Date.now().toString(36)}-${randomPart}`
}

export function createPlaythroughSlot(
  name: string,
  difficulty: PlaythroughDifficulty = 'normal',
  cloneFrom?: PlaythroughSlot,
): PlaythroughSlot {
  const now = new Date().toISOString()
  const progress: Record<string, QuestProgressEntry> = {}

  if (cloneFrom) {
    for (const [questId, entry] of Object.entries(cloneFrom.progress)) {
      progress[questId] = { ...entry }
    }
  }

  return {
    id: generateId('save'),
    name: name.trim() || '新建周目存档',
    difficulty,
    createdAt: now,
    updatedAt: now,
    progress,
  }
}

function sanitizeProgressMap(
  raw: unknown,
  validQuestIds?: Set<string>,
): { progress: Record<string, QuestProgressEntry>; unknownCount: number } {
  const progress: Record<string, QuestProgressEntry> = {}
  let unknownCount = 0

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { progress, unknownCount }
  }

  const now = new Date().toISOString()
  for (const [questId, value] of Object.entries(
    raw as Record<string, unknown>,
  )) {
    if (validQuestIds && !validQuestIds.has(questId)) {
      unknownCount += 1
      continue
    }

    if (typeof value === 'boolean') {
      if (value) {
        progress[questId] = {
          status: 'completed',
          note: '',
          updatedAt: now,
        }
      }
      continue
    }

    if (value && typeof value === 'object') {
      const obj = value as Record<string, unknown>
      const statusRaw = obj.status
      const status: QuestStatus =
        typeof statusRaw === 'string' &&
        VALID_STATUSES.has(statusRaw as QuestStatus)
          ? (statusRaw as QuestStatus)
          : obj.completed === true
            ? 'completed'
            : 'todo'
      const note = typeof obj.note === 'string' ? obj.note : ''
      const updatedAt =
        typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
          ? obj.updatedAt
          : now

      if (status !== 'todo' || note.trim().length > 0) {
        progress[questId] = { status, note, updatedAt }
      }
    }
  }

  return { progress, unknownCount }
}

function sanitizeSlot(
  raw: unknown,
  fallbackName: string,
  validQuestIds?: Set<string>,
): { slot: PlaythroughSlot; unknownCount: number } | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  const now = new Date().toISOString()

  const difficultyRaw = obj.difficulty
  const difficulty: PlaythroughDifficulty =
    typeof difficultyRaw === 'string' &&
    VALID_DIFFICULTIES.has(difficultyRaw as PlaythroughDifficulty)
      ? (difficultyRaw as PlaythroughDifficulty)
      : 'normal'

  const { progress, unknownCount } = sanitizeProgressMap(
    obj.progress,
    validQuestIds,
  )

  return {
    slot: {
      id:
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim()
          : generateId('save'),
      name:
        typeof obj.name === 'string' && obj.name.trim()
          ? obj.name.trim()
          : fallbackName,
      difficulty,
      createdAt:
        typeof obj.createdAt === 'string' && obj.createdAt.trim()
          ? obj.createdAt
          : now,
      updatedAt:
        typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
          ? obj.updatedAt
          : now,
      progress,
    },
    unknownCount,
  }
}

export function sanitizeTrackerState(
  raw: unknown,
  validQuestIds?: Set<string>,
): TrackerState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const parsed = raw as Record<string, unknown>
  const theme: ThemeMode =
    parsed.theme === 'obsidian' ? 'obsidian' : 'parchment'

  const slots: PlaythroughSlot[] = []
  if (Array.isArray(parsed.slots)) {
    parsed.slots.forEach((item, idx) => {
      const res = sanitizeSlot(item, `存档 ${idx + 1}`, validQuestIds)
      if (res) slots.push(res.slot)
    })
  }

  if (slots.length === 0) return null

  const activeSlotId =
    typeof parsed.activeSlotId === 'string' &&
    slots.some((s) => s.id === parsed.activeSlotId)
      ? parsed.activeSlotId
      : slots[0].id

  return {
    version: 1,
    theme,
    activeSlotId,
    slots,
  }
}

export function createDefaultState(validQuestIds?: Set<string>): TrackerState {
  const seed = sanitizeTrackerState(
    {
      version: 1,
      theme: 'parchment',
      activeSlotId: (rawSeedSave as { slots?: { id?: string }[] })?.slots?.[0]
        ?.id,
      slots: (rawSeedSave as { slots?: unknown[] })?.slots ?? [],
    },
    validQuestIds,
  )

  if (seed) return seed

  const defaultSlot = createPlaythroughSlot('一周目 · 波西米亚启程', 'normal')
  return {
    version: 1,
    theme: 'parchment',
    activeSlotId: defaultSlot.id,
    slots: [defaultSlot],
  }
}

export function loadTrackerState(validQuestIds?: Set<string>): TrackerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultState(validQuestIds)
    const parsed = JSON.parse(raw) as unknown
    const sanitized = sanitizeTrackerState(parsed, validQuestIds)
    return sanitized ?? createDefaultState(validQuestIds)
  } catch {
    return createDefaultState(validQuestIds)
  }
}

export function saveTrackerState(state: TrackerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota issues silently
  }
}

export function loadSyncPasscode(): string {
  try {
    return window.localStorage.getItem(PASSCODE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveSyncPasscode(passcode: string): void {
  try {
    const trimmed = passcode.trim()
    if (trimmed) {
      window.localStorage.setItem(PASSCODE_STORAGE_KEY, trimmed)
    } else {
      window.localStorage.removeItem(PASSCODE_STORAGE_KEY)
    }
  } catch {
    // Ignore storage issues
  }
}

export interface ExportEnvelope {
  app: 'kcd2-quest-tracker'
  schemaVersion: 1
  mode: 'single' | 'all'
  exportedAt: string
  activeSlotId?: string
  slots: PlaythroughSlot[]
}

export function buildSingleSlotExportJson(slot: PlaythroughSlot): string {
  const payload: ExportEnvelope = {
    app: 'kcd2-quest-tracker',
    schemaVersion: 1,
    mode: 'single',
    exportedAt: new Date().toISOString(),
    slots: [slot],
  }
  return JSON.stringify(payload, null, 2)
}

export function buildAllSlotsExportJson(state: TrackerState): string {
  const payload: ExportEnvelope = {
    app: 'kcd2-quest-tracker',
    schemaVersion: 1,
    mode: 'all',
    exportedAt: new Date().toISOString(),
    activeSlotId: state.activeSlotId,
    slots: state.slots,
  }
  return JSON.stringify(payload, null, 2)
}

export function downloadJsonFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function slugifyFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return cleaned || 'save'
}

export function summarizeSlots(slots: PlaythroughSlot[]): {
  totalCompleted: number
  totalInProgress: number
  totalSkipped: number
  totalNotes: number
} {
  let totalCompleted = 0
  let totalInProgress = 0
  let totalSkipped = 0
  let totalNotes = 0

  for (const slot of slots) {
    for (const entry of Object.values(slot.progress)) {
      if (entry.status === 'completed') totalCompleted += 1
      else if (entry.status === 'in_progress') totalInProgress += 1
      else if (entry.status === 'skipped') totalSkipped += 1
      if (entry.note.trim().length > 0) totalNotes += 1
    }
  }

  return { totalCompleted, totalInProgress, totalSkipped, totalNotes }
}

export function parseAndValidateImportJson(
  rawText: string,
  validQuestIds: Set<string>,
): { ok: true; preview: ParsedImportPreview } | { ok: false; error: string } {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return { ok: false, error: '请上传 JSON 文件或粘贴 JSON 内容。' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (err) {
    const message = err instanceof Error ? err.message : '语法错误'
    return { ok: false, error: `JSON 解析失败：${message}` }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'JSON 根节点必须是对象格式。' }
  }

  const obj = parsed as Record<string, unknown>
  const slots: PlaythroughSlot[] = []
  let unknownQuestIds = 0
  let mode: 'single' | 'all' | 'legacy' = 'single'
  const exportedAt =
    typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined

  if (Array.isArray(obj.slots)) {
    mode = obj.mode === 'all' || obj.slots.length > 1 ? 'all' : 'single'
    obj.slots.forEach((rawSlot, idx) => {
      const res = sanitizeSlot(rawSlot, `导入存档 ${idx + 1}`, validQuestIds)
      if (res) {
        slots.push(res.slot)
        unknownQuestIds += res.unknownCount
      }
    })
  } else if (obj.progress && typeof obj.progress === 'object') {
    mode = 'single'
    const res = sanitizeSlot(obj, '导入周目存档', validQuestIds)
    if (res) {
      slots.push(res.slot)
      unknownQuestIds += res.unknownCount
    }
  } else if (Array.isArray(obj.completedIds)) {
    mode = 'legacy'
    const now = new Date().toISOString()
    const progress: Record<string, QuestProgressEntry> = {}
    for (const id of obj.completedIds) {
      if (typeof id === 'string') {
        if (validQuestIds.has(id)) {
          progress[id] = { status: 'completed', note: '', updatedAt: now }
        } else {
          unknownQuestIds += 1
        }
      }
    }
    slots.push({
      id: generateId('save'),
      name:
        typeof obj.name === 'string' && obj.name.trim()
          ? obj.name.trim()
          : '导入的任务进度',
      difficulty: 'normal',
      createdAt: now,
      updatedAt: now,
      progress,
    })
  } else {
    return {
      ok: false,
      error:
        '未识别到有效的存档结构。请导入由本工具导出的 JSON（包含 slots 或 progress 字段）。',
    }
  }

  if (slots.length === 0) {
    return { ok: false, error: '导入文件中没有可用的存档槽位。' }
  }

  const summary = summarizeSlots(slots)
  return {
    ok: true,
    preview: {
      mode,
      slots,
      ...summary,
      unknownQuestIds,
      exportedAt,
    },
  }
}

export function formatRelativeDate(isoString: string): string {
  try {
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) return '—'
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return '—'
  }
}
