import type {
  PlaythroughSlot,
  Quest,
  QuestCategory,
  QuestProgressEntry,
  QuestRegion,
  QuestStatus,
  ReportOptions,
} from '../types/quest'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DLC_LABELS,
  DLC_ORDER,
  REGION_LABELS,
  REGION_ORDER,
} from './constants'

export const DEFAULT_REPORT_OPTIONS: ReportOptions = {
  paperStyle: 'parchment',
  regionScope: 'ALL',
  groupBy: 'category',
  includeOverview: true,
  includeCompleted: true,
  includeInProgress: true,
  includeSkipped: true,
  includeTodo: false,
  includeNotes: true,
  includeSlotComparison: true,
}

export interface ReportQuestItem {
  quest: Quest
  entry?: QuestProgressEntry
  status: QuestStatus
}

export interface ReportQuestGroup {
  key: string
  title: string
  subtitle: string
  items: ReportQuestItem[]
}

export interface ReportBucket {
  total: number
  completed: number
  inProgress: number
  skipped: number
  todo: number
  pct: number
}

export interface ReportComputedData {
  scopedQuests: Quest[]
  overall: ReportBucket
  notesCount: number
  byCategory: Record<QuestCategory, ReportBucket>
  taskSub: {
    minorDone: number
    minorTotal: number
    actDone: number
    actTotal: number
  }
  byRegion: Record<'Trosky' | 'Kuttenberg', ReportBucket & { sideRemaining: number }>
  byDlc: { dlc: string; zh: string; bucket: ReportBucket }[]
  ponrNodes: {
    quest: Quest
    status: QuestStatus
  }[]
  nextMainQuest: Quest | null
  byStatus: Record<QuestStatus, ReportQuestItem[]>
  groupedByStatus: Record<QuestStatus, ReportQuestGroup[]>
  estimatedPages: number
}

function makeBucket(): ReportBucket {
  return { total: 0, completed: 0, inProgress: 0, skipped: 0, todo: 0, pct: 0 }
}

function finalizeBucket(b: ReportBucket): ReportBucket {
  b.todo = Math.max(0, b.total - b.completed - b.inProgress - b.skipped)
  b.pct = b.total > 0 ? Math.round((b.completed / b.total) * 100) : 0
  return b
}

function groupItems(
  items: ReportQuestItem[],
  groupBy: ReportOptions['groupBy'],
): ReportQuestGroup[] {
  if (items.length === 0) return []

  if (groupBy === 'region') {
    const regions: QuestRegion[] = [...REGION_ORDER, 'Unknown']
    return regions
      .map((region) => ({
        key: `reg-${region}`,
        title: `${REGION_LABELS[region].zh}地区`,
        subtitle: region,
        items: items.filter((item) => item.quest.region === region),
      }))
      .filter((g) => g.items.length > 0)
  }

  return CATEGORY_ORDER.map((cat) => ({
    key: `cat-${cat}`,
    title: CATEGORY_LABELS[cat].zh,
    subtitle: CATEGORY_LABELS[cat].en,
    items: items.filter((item) => item.quest.category === cat),
  })).filter((g) => g.items.length > 0)
}

export function computeReportData(
  allQuests: Quest[],
  slot: PlaythroughSlot,
  options: ReportOptions,
): ReportComputedData {
  const scopedQuests =
    options.regionScope === 'ALL'
      ? allQuests
      : allQuests.filter((q) => q.region === options.regionScope)

  const overall = makeBucket()
  let notesCount = 0

  const byCategory: Record<QuestCategory, ReportBucket> = {
    'Main Quest': makeBucket(),
    'Side Quest': makeBucket(),
    Task: makeBucket(),
  }

  const taskSub = {
    minorDone: 0,
    minorTotal: 0,
    actDone: 0,
    actTotal: 0,
  }

  const byRegion: Record<
    'Trosky' | 'Kuttenberg',
    ReportBucket & { sideRemaining: number }
  > = {
    Trosky: { ...makeBucket(), sideRemaining: 0 },
    Kuttenberg: { ...makeBucket(), sideRemaining: 0 },
  }

  const dlcMap = new Map<string, ReportBucket>()
  const byStatus: Record<QuestStatus, ReportQuestItem[]> = {
    completed: [],
    in_progress: [],
    skipped: [],
    todo: [],
  }
  const ponrNodes: { quest: Quest; status: QuestStatus }[] = []

  const bump = (bucket: ReportBucket, status: QuestStatus) => {
    bucket.total += 1
    if (status === 'completed') bucket.completed += 1
    else if (status === 'in_progress') bucket.inProgress += 1
    else if (status === 'skipped') bucket.skipped += 1
  }

  for (const quest of scopedQuests) {
    const entry = slot.progress[quest.id]
    const status: QuestStatus = entry?.status ?? 'todo'
    if (entry?.note?.trim()) notesCount += 1

    bump(overall, status)
    bump(byCategory[quest.category], status)

    if (quest.region === 'Trosky' || quest.region === 'Kuttenberg') {
      bump(byRegion[quest.region], status)
      if (
        quest.category !== 'Main Quest' &&
        status !== 'completed' &&
        status !== 'skipped'
      ) {
        byRegion[quest.region].sideRemaining += 1
      }
    }

    if (!dlcMap.has(quest.dlc)) {
      dlcMap.set(quest.dlc, makeBucket())
    }
    bump(dlcMap.get(quest.dlc)!, status)

    if (quest.category === 'Task') {
      if (quest.inaraCategory === 'Activities') {
        taskSub.actTotal += 1
        if (status === 'completed') taskSub.actDone += 1
      } else {
        taskSub.minorTotal += 1
        if (status === 'completed') taskSub.minorDone += 1
      }
    }

    if (quest.ponrWarning) {
      ponrNodes.push({ quest, status })
    }

    byStatus[status].push({ quest, entry, status })
  }

  finalizeBucket(overall)
  for (const cat of CATEGORY_ORDER) finalizeBucket(byCategory[cat])
  finalizeBucket(byRegion.Trosky)
  finalizeBucket(byRegion.Kuttenberg)

  const orderedDlcKeys = [
    ...DLC_ORDER.filter((d) => dlcMap.has(d)),
    ...Array.from(dlcMap.keys()).filter((d) => !DLC_ORDER.includes(d)),
  ]
  const byDlc = orderedDlcKeys.map((dlc) => ({
    dlc,
    zh: DLC_LABELS[dlc]?.zh ?? dlc,
    bucket: finalizeBucket(dlcMap.get(dlc)!),
  }))

  const nextMainQuest =
    scopedQuests.find((q) => {
      const st = slot.progress[q.id]?.status ?? 'todo'
      return q.category === 'Main Quest' && st !== 'completed' && st !== 'skipped'
    }) ?? null

  const groupedByStatus: Record<QuestStatus, ReportQuestGroup[]> = {
    completed: groupItems(byStatus.completed, options.groupBy),
    in_progress: groupItems(byStatus.in_progress, options.groupBy),
    skipped: groupItems(byStatus.skipped, options.groupBy),
    todo: groupItems(byStatus.todo, options.groupBy),
  }

  // Rough A4 page count estimate for UI feedback
  let rowUnits = options.includeOverview ? 26 : 6
  if (options.includeCompleted) rowUnits += byStatus.completed.length * 1.15
  if (options.includeInProgress) rowUnits += byStatus.in_progress.length * 1.3
  if (options.includeSkipped) rowUnits += byStatus.skipped.length * 1.15
  if (options.includeTodo) rowUnits += byStatus.todo.length * 1.05
  const estimatedPages = Math.max(1, Math.ceil(rowUnits / 34))

  return {
    scopedQuests,
    overall,
    notesCount,
    byCategory,
    taskSub,
    byRegion,
    byDlc,
    ponrNodes,
    nextMainQuest,
    byStatus,
    groupedByStatus,
    estimatedPages,
  }
}

export function formatReportDate(iso?: string): string {
  const date = iso ? new Date(iso) : new Date()
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatShortTimestamp(iso?: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function downloadStandaloneHtmlReport(
  title: string,
  filename: string,
  reportHtml: string,
): void {
  const fullDocument = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title.replace(/</g, '&lt;')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=EB+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;600&family=Noto+Serif+SC:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #dfd5c0; color: #241b13; font-family: "Inter", "Noto Sans SC", -apple-system, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .font-display { font-family: "Cinzel", "Noto Serif SC", Georgia, serif; letter-spacing: 0.06em; }
    .font-manuscript { font-family: "EB Garamond", "Noto Serif SC", Georgia, serif; }
    .font-serif-cn { font-family: "Noto Serif SC", "EB Garamond", Georgia, serif; }
    .font-mono-num { font-family: "JetBrains Mono", ui-monospace, monospace; font-variant-numeric: tabular-nums; }
    .toolbar { position: sticky; top: 0; z-index: 20; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 20px; background: #261f16; border-bottom: 2px solid #a2884f; color: #efe5cf; font-size: 13px; }
    .toolbar button { background: #8b1e1a; color: #faf4e6; border: 1px solid #cfa956; padding: 7px 14px; font-size: 12px; font-weight: 600; cursor: pointer; border-radius: 2px; }
    .toolbar button:hover { opacity: 0.9; }
    .sheet { max-width: 210mm; margin: 20px auto; box-shadow: 0 10px 30px rgba(24, 17, 9, 0.22); }
    .report-avoid-break { break-inside: avoid; page-break-inside: avoid; }
    .report-section-head { break-after: avoid; page-break-after: avoid; }
    @page { size: A4 portrait; margin: 12mm; }
    @media print {
      html, body { background: #fff !important; }
      .toolbar { display: none !important; }
      .sheet { max-width: none; margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span><strong>Codex Bohemiae</strong> · 离线任务进度报告</span>
    <button type="button" onclick="window.print()">打印 / 另存为 PDF</button>
  </div>
  <div class="sheet">${reportHtml}</div>
</body>
</html>`

  const blob = new Blob([fullDocument], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}
