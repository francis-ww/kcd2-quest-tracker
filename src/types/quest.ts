export type QuestCategory = 'Main Quest' | 'Side Quest' | 'Task'

export type InaraCategory =
  | 'Main quests'
  | 'Side quests'
  | 'Minor quests'
  | 'Activities'

export type QuestRegion = 'Trosky' | 'Kuttenberg' | 'Unknown'

export interface Quest {
  id: string
  title: string
  category: QuestCategory
  inaraCategory?: InaraCategory | string
  region: QuestRegion
  dlc: string
  questGiver: string
  wikiUrl: string
  isMissable: boolean
  ponrWarning: string | null
}

export type QuestStatus = 'todo' | 'in_progress' | 'completed' | 'skipped'

export interface QuestProgressEntry {
  status: QuestStatus
  note: string
  updatedAt: string
}

export type PlaythroughDifficulty =
  | 'normal'
  | 'hardcore'
  | 'completionist'
  | 'custom'

export interface PlaythroughSlot {
  id: string
  name: string
  difficulty: PlaythroughDifficulty
  createdAt: string
  updatedAt: string
  progress: Record<string, QuestProgressEntry>
}

export type ThemeMode = 'parchment' | 'obsidian'

export interface TrackerState {
  version: 1
  theme: ThemeMode
  activeSlotId: string
  slots: PlaythroughSlot[]
}

export type CloudSyncStatus =
  | 'loading'
  | 'syncing'
  | 'synced'
  | 'conflict'
  | 'auth_required'
  | 'offline'
  | 'error'

export interface CloudConflictData {
  serverRevision: number
  serverLastSyncedAt: string
  serverState: TrackerState
}

export interface CloudSyncInfo {
  status: CloudSyncStatus
  revision: number | null
  lastSyncedAt: string | null
  errorMessage: string | null
  conflict: CloudConflictData | null
  hasPasscode: boolean
  realtimeConnected: boolean
  onlineCount: number
}

export type GroupByOption = 'category' | 'region' | 'dlc' | 'none'
export type SortByOption = 'default' | 'status' | 'title'
export type TaskSubcategoryFilter = 'ALL' | 'Minor quests' | 'Activities'

export interface FilterState {
  search: string
  category: 'ALL' | QuestCategory
  taskSubcategory: TaskSubcategoryFilter
  region: 'ALL' | QuestRegion
  dlc: 'ALL' | string
  status: 'ALL' | QuestStatus
  onlyPonr: boolean
  onlyWithNotes: boolean
  groupBy: GroupByOption
  sortBy: SortByOption
}

export interface ToastMessage {
  id: string
  text: string
  tone: 'success' | 'info' | 'warning' | 'error'
}

export type ImportStrategy = 'as-new' | 'merge-current' | 'replace-all'

export interface ParsedImportPreview {
  mode: 'single' | 'all' | 'legacy'
  slots: PlaythroughSlot[]
  totalCompleted: number
  totalInProgress: number
  totalSkipped: number
  totalNotes: number
  unknownQuestIds: number
  exportedAt?: string
}

export type ReportPaperStyle = 'parchment' | 'clean'
export type ReportRegionScope = 'ALL' | 'Trosky' | 'Kuttenberg'
export type ReportGroupBy = 'category' | 'region'

export interface ReportOptions {
  paperStyle: ReportPaperStyle
  regionScope: ReportRegionScope
  groupBy: ReportGroupBy
  includeOverview: boolean
  includeCompleted: boolean
  includeInProgress: boolean
  includeSkipped: boolean
  includeTodo: boolean
  includeNotes: boolean
  includeSlotComparison: boolean
}
