import { useCallback, useMemo, useState } from 'react'
import { RotateCcw, ScrollText } from 'lucide-react'
import rawQuests from './data/quests.json'
import type {
  FilterState,
  Quest,
  QuestCategory,
  QuestRegion,
  QuestStatus,
  ReportOptions,
} from './types/quest'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DEFAULT_FILTERS,
  DLC_LABELS,
  DLC_ORDER,
  REGION_LABELS,
  REGION_ORDER,
} from './utils/constants'
import { DEFAULT_REPORT_OPTIONS } from './utils/reportStats'
import { slugifyFilename } from './utils/storage'
import { useQuestTracker } from './hooks/useQuestTracker'
import { Header } from './components/Header'
import { ProgressDashboard } from './components/ProgressDashboard'
import { FilterBar } from './components/FilterBar'
import { QuestGroupSection } from './components/QuestGroupSection'
import { QuestRow } from './components/QuestRow'
import { PlaythroughModal } from './components/PlaythroughModal'
import { DataTransferModal } from './components/DataTransferModal'
import { SyncModal } from './components/SyncModal'
import { ReportModal } from './components/ReportModal'
import { PrintableReport } from './components/PrintableReport'
import { ToastContainer } from './components/ToastContainer'
import { CodexDivider, CodexFolioFrame } from './components/CodexIcons'

const QUESTS = rawQuests as Quest[]

const STATUS_SORT_WEIGHT: Record<QuestStatus, number> = {
  in_progress: 0,
  todo: 1,
  skipped: 2,
  completed: 3,
}

interface QuestGroup {
  key: string
  title: string
  subtitle?: string
  accentColor: string
  quests: Quest[]
}

export function App() {
  const {
    state,
    activeSlot,
    syncInfo,
    passcode,
    toasts,
    dismissToast,
    toggleTheme,
    setQuestStatus,
    toggleQuestCompleted,
    setQuestNote,
    batchSetQuestStatus,
    switchSlot,
    createSlot,
    duplicateSlot,
    updateSlotMeta,
    resetSlotProgress,
    deleteSlot,
    syncPullNow,
    syncPushNow,
    resolveConflict,
    submitPasscode,
    clearPasscode,
    exportCurrentSlot,
    exportAllSlots,
    copyExportJson,
    applyImport,
  } = useQuestTracker(QUESTS)

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({})
  const [slotModalOpen, setSlotModalOpen] = useState(false)
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [syncModalOpen, setSyncModalOpen] = useState(false)
  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [reportOptions, setReportOptions] = useState<ReportOptions>(
    DEFAULT_REPORT_OPTIONS,
  )
  const [reportGeneratedAt, setReportGeneratedAt] = useState<string>(() =>
    new Date().toISOString(),
  )

  const handleOpenReportModal = useCallback(() => {
    setReportGeneratedAt(new Date().toISOString())
    setReportModalOpen(true)
  }, [])

  const handleChangeReportOptions = useCallback(
    (patch: Partial<ReportOptions>) => {
      setReportOptions((prev) => ({ ...prev, ...patch }))
    },
    [],
  )

  const handleTriggerPrintPdf = useCallback(() => {
    const prevTitle = document.title
    const dateTag = new Date().toISOString().slice(0, 10)
    const cleanSlot = slugifyFilename(activeSlot.name)
    document.title = `Codex-Bohemiae-进度报告-${cleanSlot}-${dateTag}`

    let restored = false
    const restoreTitle = () => {
      if (restored) return
      restored = true
      document.title = prevTitle
      window.removeEventListener('afterprint', restoreTitle)
    }

    window.addEventListener('afterprint', restoreTitle)
    window.setTimeout(() => {
      window.print()
      window.setTimeout(restoreTitle, 1500)
    }, 60)
  }, [activeSlot.name])

  const validQuestIds = useMemo(() => new Set(QUESTS.map((q) => q.id)), [])

  const availableDlcs = useMemo(
    () => Array.from(new Set(QUESTS.map((q) => q.dlc))),
    [],
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<'ALL' | QuestCategory, number> = {
      ALL: QUESTS.length,
      'Main Quest': 0,
      'Side Quest': 0,
      Task: 0,
    }
    for (const q of QUESTS) {
      counts[q.category] += 1
    }
    return counts
  }, [])

  const activeTotals = useMemo(() => {
    let completed = 0
    let inProgress = 0
    for (const entry of Object.values(activeSlot.progress)) {
      if (entry.status === 'completed') completed += 1
      else if (entry.status === 'in_progress') inProgress += 1
    }
    return { completed, inProgress }
  }, [activeSlot.progress])

  const handleChangeFilter = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleResetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      groupBy: prev.groupBy,
      sortBy: prev.sortBy,
    }))
  }, [])

  const handleInspectRegionRemaining = useCallback((region: QuestRegion) => {
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      region,
      status: 'todo',
      groupBy: 'category',
      sortBy: prev.sortBy,
    }))
  }, [])

  const filteredQuests = useMemo(() => {
    const query = filters.search.trim().toLowerCase()
    const progress = activeSlot.progress

    const matched = QUESTS.filter((quest) => {
      const entry = progress[quest.id]
      const status: QuestStatus = entry?.status ?? 'todo'
      const note = entry?.note ?? ''

      if (filters.category !== 'ALL' && quest.category !== filters.category) {
        return false
      }
      if (
        filters.category === 'Task' &&
        filters.taskSubcategory !== 'ALL' &&
        quest.inaraCategory !== filters.taskSubcategory
      ) {
        return false
      }
      if (filters.region !== 'ALL' && quest.region !== filters.region) {
        return false
      }
      if (filters.dlc !== 'ALL' && quest.dlc !== filters.dlc) {
        return false
      }
      if (filters.status !== 'ALL' && status !== filters.status) {
        return false
      }
      if (filters.onlyPonr && !quest.ponrWarning && !quest.isMissable) {
        return false
      }
      if (filters.onlyWithNotes && note.trim().length === 0) {
        return false
      }

      if (query) {
        const dlcZh = DLC_LABELS[quest.dlc]?.zh ?? ''
        const regionZh = REGION_LABELS[quest.region]?.zh ?? ''
        const haystack = [
          quest.title,
          quest.id,
          quest.category,
          quest.inaraCategory ?? '',
          quest.region,
          regionZh,
          quest.dlc,
          dlcZh,
          quest.questGiver,
          quest.ponrWarning ?? '',
          note,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }

      return true
    })

    if (filters.sortBy === 'title') {
      return [...matched].sort((a, b) => a.title.localeCompare(b.title))
    }

    if (filters.sortBy === 'status') {
      return [...matched].sort((a, b) => {
        const sa = progress[a.id]?.status ?? 'todo'
        const sb = progress[b.id]?.status ?? 'todo'
        return STATUS_SORT_WEIGHT[sa] - STATUS_SORT_WEIGHT[sb]
      })
    }

    return matched
  }, [filters, activeSlot.progress])

  const groupedQuests = useMemo<QuestGroup[]>(() => {
    if (filters.groupBy === 'none') return []

    if (filters.groupBy === 'category') {
      const colorMap: Record<QuestCategory, string> = {
        'Main Quest': 'var(--accent-crimson)',
        'Side Quest': 'var(--accent-indigo)',
        Task: 'var(--accent-gold)',
      }
      return CATEGORY_ORDER.map((cat) => ({
        key: `cat-${cat}`,
        title: CATEGORY_LABELS[cat].zh,
        subtitle: CATEGORY_LABELS[cat].en,
        accentColor: colorMap[cat],
        quests: filteredQuests.filter((q) => q.category === cat),
      })).filter((g) => g.quests.length > 0)
    }

    if (filters.groupBy === 'region') {
      const allRegions: QuestRegion[] = [...REGION_ORDER, 'Unknown']
      return allRegions
        .map((region) => ({
          key: `reg-${region}`,
          title: `${REGION_LABELS[region].zh}地区`,
          subtitle: region,
          accentColor:
            region === 'Trosky' ? 'var(--accent-gold)' : 'var(--accent-indigo)',
          quests: filteredQuests.filter((q) => q.region === region),
        }))
        .filter((g) => g.quests.length > 0)
    }

    const orderedDlcs = [
      ...DLC_ORDER.filter((d) => availableDlcs.includes(d)),
      ...availableDlcs.filter((d) => !DLC_ORDER.includes(d)),
    ]
    return orderedDlcs
      .map((dlc) => ({
        key: `dlc-${dlc}`,
        title: DLC_LABELS[dlc]?.zh ?? dlc,
        subtitle: dlc,
        accentColor:
          dlc === 'Base Game' ? 'var(--accent-crimson)' : 'var(--accent-gold)',
        quests: filteredQuests.filter((q) => q.dlc === dlc),
      }))
      .filter((g) => g.quests.length > 0)
  }, [filters.groupBy, filteredQuests, availableDlcs])

  const allGroupsCollapsed = useMemo(() => {
    if (groupedQuests.length === 0) return false
    return groupedQuests.every((g) => Boolean(collapsedGroups[g.key]))
  }, [groupedQuests, collapsedGroups])

  const handleToggleCollapseGroup = useCallback((key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const handleToggleCollapseAllGroups = useCallback(() => {
    setCollapsedGroups((prev) => {
      const shouldCollapse = !groupedQuests.every((g) => Boolean(prev[g.key]))
      const next: Record<string, boolean> = { ...prev }
      for (const g of groupedQuests) {
        next[g.key] = shouldCollapse
      }
      return next
    })
  }, [groupedQuests])

  return (
    <>
      <div className="codex-screen-root flex min-h-screen flex-col">
        <Header
          theme={state.theme}
          onToggleTheme={toggleTheme}
          slots={state.slots}
          activeSlot={activeSlot}
          totalQuests={QUESTS.length}
          syncInfo={syncInfo}
          onSwitchSlot={switchSlot}
          onOpenSlotManager={() => setSlotModalOpen(true)}
          onOpenDataTransfer={() => setTransferModalOpen(true)}
          onOpenSyncModal={() => setSyncModalOpen(true)}
          onOpenReportModal={handleOpenReportModal}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-5 sm:px-6 sm:py-6">
          <ProgressDashboard
            quests={QUESTS}
            progress={activeSlot.progress}
            filters={filters}
            onApplyQuickFilter={handleChangeFilter}
          />

          <CodexDivider />

          <FilterBar
            filters={filters}
            totalCount={QUESTS.length}
            filteredCount={filteredQuests.length}
            categoryCounts={categoryCounts}
            availableDlcs={availableDlcs}
            allGroupsCollapsed={allGroupsCollapsed}
            onChangeFilter={handleChangeFilter}
            onResetFilters={handleResetFilters}
            onToggleCollapseAllGroups={handleToggleCollapseAllGroups}
          />

          {/* Quest Ledger */}
          {filteredQuests.length === 0 ? (
            <CodexFolioFrame>
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <ScrollText
                  className="mb-3 h-9 w-9 opacity-45"
                  style={{ color: 'var(--ink-muted)' }}
                />
                <h3
                  className="font-serif-cn text-base font-bold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  没有找到匹配的任务
                </h3>
                <p
                  className="mt-1 max-w-md text-xs leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  当前组合筛选条件下没有符合的任务，请尝试放宽区域、状态或搜索关键词。
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 border px-4 py-2 text-xs font-serif-cn font-semibold text-white cursor-pointer hover:opacity-90"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--accent-crimson)',
                    borderColor: 'var(--accent-crimson)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置所有筛选条件</span>
                </button>
              </div>
            </CodexFolioFrame>
          ) : filters.groupBy === 'none' ? (
            <CodexFolioFrame className="overflow-hidden">
              <section aria-label="任务平铺列表">
                {filteredQuests.map((quest) => (
                  <QuestRow
                    key={quest.id}
                    quest={quest}
                    entry={activeSlot.progress[quest.id]}
                    onToggleCompleted={toggleQuestCompleted}
                    onSetStatus={setQuestStatus}
                    onSetNote={setQuestNote}
                    onInspectRegionRemaining={handleInspectRegionRemaining}
                  />
                ))}
              </section>
            </CodexFolioFrame>
          ) : (
            <div className="space-y-4">
              {groupedQuests.map((group) => (
                <QuestGroupSection
                  key={group.key}
                  groupKey={group.key}
                  title={group.title}
                  subtitle={group.subtitle}
                  accentColor={group.accentColor}
                  quests={group.quests}
                  progress={activeSlot.progress}
                  collapsed={Boolean(collapsedGroups[group.key])}
                  onToggleCollapse={handleToggleCollapseGroup}
                  onToggleCompleted={toggleQuestCompleted}
                  onSetStatus={setQuestStatus}
                  onSetNote={setQuestNote}
                  onBatchSetStatus={batchSetQuestStatus}
                  onInspectRegionRemaining={handleInspectRegionRemaining}
                />
              ))}
            </div>
          )}
        </main>

        <footer className="codex-ribbon mt-8 py-3 text-xs">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-3 font-manuscript text-sm">
              <span className="font-semibold">
                Completed / Total:{' '}
                <strong className="font-mono-num">
                  {activeTotals.completed}/{QUESTS.length}
                </strong>
              </span>
              <span className="opacity-45">·</span>
              <span>
                Active:{' '}
                <strong className="font-mono-num">
                  {activeTotals.inProgress}
                </strong>
              </span>
            </div>
            <span className="font-serif-cn text-[11px] opacity-90">
              Codex Bohemiae · 数据源自 INARA · 已接入 VPS 实时云端同步与 PDF
              编年报告导出
            </span>
          </div>
        </footer>

        <PlaythroughModal
          open={slotModalOpen}
          slots={state.slots}
          activeSlotId={activeSlot.id}
          totalQuests={QUESTS.length}
          onClose={() => setSlotModalOpen(false)}
          onSwitchSlot={switchSlot}
          onCreateSlot={createSlot}
          onDuplicateSlot={duplicateSlot}
          onUpdateSlotMeta={updateSlotMeta}
          onResetSlot={resetSlotProgress}
          onDeleteSlot={deleteSlot}
        />

        <DataTransferModal
          open={transferModalOpen}
          activeSlot={activeSlot}
          slots={state.slots}
          validQuestIds={validQuestIds}
          onClose={() => setTransferModalOpen(false)}
          onExportCurrent={exportCurrentSlot}
          onExportAll={exportAllSlots}
          onCopyJson={copyExportJson}
          onApplyImport={applyImport}
          onOpenReportModal={handleOpenReportModal}
        />

        <SyncModal
          open={syncModalOpen}
          syncInfo={syncInfo}
          localState={state}
          initialPasscode={passcode}
          onClose={() => setSyncModalOpen(false)}
          onPullNow={syncPullNow}
          onPushNow={syncPushNow}
          onResolveConflict={resolveConflict}
          onSubmitPasscode={submitPasscode}
          onClearPasscode={clearPasscode}
        />

        <ReportModal
          open={reportModalOpen}
          quests={QUESTS}
          activeSlot={activeSlot}
          allSlots={state.slots}
          options={reportOptions}
          generatedAt={reportGeneratedAt}
          onChangeOptions={handleChangeReportOptions}
          onTriggerPrintPdf={handleTriggerPrintPdf}
          onClose={() => setReportModalOpen(false)}
        />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>

      {/* Dedicated A4 Print Container (hidden on screen, rendered cleanly on Desktop & iOS Safari PDF Print) */}
      <div className="codex-print-root">
        <PrintableReport
          quests={QUESTS}
          activeSlot={activeSlot}
          allSlots={state.slots}
          options={reportOptions}
          generatedAt={reportGeneratedAt}
        />
      </div>
    </>
  )
}

export default App
