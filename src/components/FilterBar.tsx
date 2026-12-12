import { useEffect, useRef } from 'react'
import {
  ChevronsDownUp,
  ChevronsUpDown,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type {
  FilterState,
  GroupByOption,
  QuestCategory,
  QuestRegion,
  QuestStatus,
  SortByOption,
  TaskSubcategoryFilter,
} from '../types/quest'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DLC_LABELS,
  DLC_ORDER,
  REGION_LABELS,
  STATUS_LABELS,
} from '../utils/constants'
import {
  ActivityEmblem,
  CodexFolioFrame,
  MainQuestEmblem,
  MinorQuestEmblem,
  PonrWaxSealIcon,
  QuillFeatherIcon,
  SideQuestEmblem,
} from './CodexIcons'

interface FilterBarProps {
  filters: FilterState
  totalCount: number
  filteredCount: number
  categoryCounts: Record<'ALL' | QuestCategory, number>
  availableDlcs: string[]
  allGroupsCollapsed: boolean
  onChangeFilter: (patch: Partial<FilterState>) => void
  onResetFilters: () => void
  onToggleCollapseAllGroups: () => void
}

export function FilterBar({
  filters,
  totalCount,
  filteredCount,
  categoryCounts,
  availableDlcs,
  allGroupsCollapsed,
  onChangeFilter,
  onResetFilters,
  onToggleCollapseAllGroups,
}: FilterBarProps) {
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const orderedDlcs = [
    ...DLC_ORDER.filter((d) => availableDlcs.includes(d)),
    ...availableDlcs.filter((d) => !DLC_ORDER.includes(d)),
  ]

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.category !== 'ALL' ||
    filters.taskSubcategory !== 'ALL' ||
    filters.region !== 'ALL' ||
    filters.dlc !== 'ALL' ||
    filters.status !== 'ALL' ||
    filters.onlyPonr ||
    filters.onlyWithNotes

  const activeChips: { label: string; clear: () => void }[] = []
  if (filters.search.trim()) {
    activeChips.push({
      label: `关键词：${filters.search.trim()}`,
      clear: () => onChangeFilter({ search: '' }),
    })
  }
  if (filters.category !== 'ALL') {
    activeChips.push({
      label: `分类：${CATEGORY_LABELS[filters.category].zh}`,
      clear: () => onChangeFilter({ category: 'ALL', taskSubcategory: 'ALL' }),
    })
  }
  if (filters.taskSubcategory !== 'ALL') {
    activeChips.push({
      label:
        filters.taskSubcategory === 'Minor quests'
          ? '子类：小型任务'
          : '子类：常规活动',
      clear: () => onChangeFilter({ taskSubcategory: 'ALL' }),
    })
  }
  if (filters.region !== 'ALL') {
    activeChips.push({
      label: `区域：${REGION_LABELS[filters.region].zh}`,
      clear: () => onChangeFilter({ region: 'ALL' }),
    })
  }
  if (filters.dlc !== 'ALL') {
    activeChips.push({
      label: `内容：${DLC_LABELS[filters.dlc]?.zh ?? filters.dlc}`,
      clear: () => onChangeFilter({ dlc: 'ALL' }),
    })
  }
  if (filters.status !== 'ALL') {
    activeChips.push({
      label: `状态：${STATUS_LABELS[filters.status].zh}`,
      clear: () => onChangeFilter({ status: 'ALL' }),
    })
  }
  if (filters.onlyPonr) {
    activeChips.push({
      label: '仅看剧情锁 (PONR)',
      clear: () => onChangeFilter({ onlyPonr: false }),
    })
  }
  if (filters.onlyWithNotes) {
    activeChips.push({
      label: '仅有备注',
      clear: () => onChangeFilter({ onlyWithNotes: false }),
    })
  }

  return (
    <section aria-label="任务书签与多维度筛选">
      {/* Cut-Parchment Bookmark Tabs Row */}
      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5 px-1">
        {/* Category Bookmark Tabs */}
        <div
          className="flex flex-wrap items-end gap-1"
          role="tablist"
          aria-label="任务分类书签"
        >
          {(['ALL', ...CATEGORY_ORDER] as const).map((cat) => {
            const active = filters.category === cat
            const label = cat === 'ALL' ? '全部任务' : CATEGORY_LABELS[cat].zh
            return (
              <button
                key={cat}
                id={`filter-cat-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active}
                onClick={() =>
                  onChangeFilter({
                    category: cat,
                    taskSubcategory:
                      cat === 'Task' ? filters.taskSubcategory : 'ALL',
                  })
                }
                className="codex-bookmark-tab -mb-px flex min-h-[38px] items-center gap-1.5 px-2.5 py-1.5 font-serif-cn text-xs font-semibold cursor-pointer lg:px-4 lg:text-[13px]"
              >
                {cat === 'Main Quest' && (
                  <MainQuestEmblem className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                )}
                {cat === 'Side Quest' && (
                  <SideQuestEmblem className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                )}
                {cat === 'Task' && (
                  <MinorQuestEmblem className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                )}
                <span className="whitespace-nowrap">{label}</span>
                <span className="font-mono-num text-[11px] opacity-75">
                  {categoryCounts[cat]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Regional Bookmark Tabs */}
        <div
          className="flex items-end gap-1"
          role="group"
          aria-label="区域快捷切换"
        >
          {(
            [
              { id: 'ALL', label: '全部区域' },
              { id: 'Trosky', label: '特罗斯基' },
              { id: 'Kuttenberg', label: '库滕贝格' },
            ] as { id: 'ALL' | QuestRegion; label: string }[]
          ).map((reg) => {
            const active = filters.region === reg.id
            return (
              <button
                key={reg.id}
                type="button"
                data-active={active}
                onClick={() => onChangeFilter({ region: reg.id })}
                className="codex-bookmark-tab -mb-px flex min-h-[34px] items-center whitespace-nowrap px-2.5 py-1 font-serif-cn text-xs font-semibold cursor-pointer lg:px-3"
              >
                {reg.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Manuscript Filter Folio */}
      <CodexFolioFrame showCorners={false}>
        <div className="codex-ribbon flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif-cn font-semibold tracking-wider">
              任务筛选
            </span>
            <span className="opacity-50">·</span>
            <span>
              显示{' '}
              <strong className="font-mono-num text-[13px]">
                {filteredCount}
              </strong>{' '}
              / <span className="font-mono-num">{totalCount}</span> 项任务
            </span>
          </div>

          <div className="flex items-center gap-3">
            {filters.groupBy !== 'none' && (
              <button
                type="button"
                onClick={onToggleCollapseAllGroups}
                className="inline-flex items-center gap-1 text-xs font-medium transition-opacity cursor-pointer hover:opacity-80"
                style={{ color: 'var(--ribbon-ink)' }}
              >
                {allGroupsCollapsed ? (
                  <>
                    <ChevronsUpDown className="h-3.5 w-3.5" />
                    <span>展开全部分组</span>
                  </>
                ) : (
                  <>
                    <ChevronsDownUp className="h-3.5 w-3.5" />
                    <span>折叠全部分组</span>
                  </>
                )}
              </button>
            )}

            {hasActiveFilters && (
              <button
                id="reset-filters-btn"
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 border px-2 py-0.5 text-xs font-semibold transition-opacity cursor-pointer hover:opacity-85"
                style={{
                  borderRadius: '2px',
                  borderColor: 'rgba(229, 198, 120, 0.5)',
                  backgroundColor: 'rgba(139, 30, 26, 0.55)',
                  color: '#FAF1DB',
                }}
              >
                <RotateCcw className="h-3 w-3" />
                <span>重置筛选</span>
              </button>
            )}
          </div>
        </div>

        {/* Parchment Controls Area */}
        <div className="space-y-3 px-4 py-3.5 sm:px-5">
          {filters.category === 'Task' && (
            <div className="animate-page-reveal flex flex-wrap items-center gap-2 text-xs">
              <span
                className="font-serif-cn font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                事务细分：
              </span>
              {(
                [
                  { value: 'ALL', label: '全部事务 (106)', icon: null },
                  {
                    value: 'Minor quests',
                    label: '小型任务 Minor quests (51)',
                    icon: 'minor',
                  },
                  {
                    value: 'Activities',
                    label: '常规活动 Activities (55)',
                    icon: 'activity',
                  },
                ] as {
                  value: TaskSubcategoryFilter
                  label: string
                  icon: 'minor' | 'activity' | null
                }[]
              ).map((item) => {
                const active = filters.taskSubcategory === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() =>
                      onChangeFilter({ taskSubcategory: item.value })
                    }
                    className="inline-flex min-h-[32px] items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      borderRadius: '2px',
                      background: active
                        ? 'var(--gold-leaf-active)'
                        : 'var(--bg-elevated)',
                      borderColor: active
                        ? 'var(--accent-gold-bright)'
                        : 'var(--border-outer)',
                      color: active
                        ? 'var(--accent-crimson)'
                        : 'var(--ink-secondary)',
                    }}
                  >
                    {item.icon === 'minor' && (
                      <MinorQuestEmblem className="h-3.5 w-3.5" />
                    )}
                    {item.icon === 'activity' && (
                      <ActivityEmblem className="h-3.5 w-3.5" />
                    )}
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Row 1: Search + Grouping & Sorting */}
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--ink-muted)' }}
              />
              <input
                ref={searchRef}
                id="quest-search-input"
                type="text"
                value={filters.search}
                onChange={(e) => onChangeFilter({ search: e.target.value })}
                placeholder="搜索任务英文名、编号、DLC 或备注… (按 / 聚焦)"
                className="codex-input min-h-[38px] w-full py-1.5 pl-9 pr-8 text-xs sm:text-sm"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onChangeFilter({ search: '' })}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 cursor-pointer hover:opacity-75"
                  style={{ color: 'var(--ink-muted)' }}
                  aria-label="清空搜索"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <Layers
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--ink-muted)' }}
                />
                <select
                  id="filter-groupby-select"
                  value={filters.groupBy}
                  onChange={(e) =>
                    onChangeFilter({ groupBy: e.target.value as GroupByOption })
                  }
                  className="codex-input min-h-[38px] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  aria-label="分组方式"
                >
                  <option value="category">按分类分组</option>
                  <option value="region">按区域分组</option>
                  <option value="dlc">按 DLC 分组</option>
                  <option value="none">平铺列表</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--ink-muted)' }}
                />
                <select
                  id="filter-sortby-select"
                  value={filters.sortBy}
                  onChange={(e) =>
                    onChangeFilter({ sortBy: e.target.value as SortByOption })
                  }
                  className="codex-input min-h-[38px] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  aria-label="排序方式"
                >
                  <option value="default">默认顺序</option>
                  <option value="status">未完成优先</option>
                  <option value="title">英文标题 A–Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* Row 2: Dimensional Filters + Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center text-xs">
              <span className="sr-only">按区域筛选</span>
              <select
                id="filter-region-select"
                value={filters.region}
                onChange={(e) =>
                  onChangeFilter({
                    region: e.target.value as 'ALL' | QuestRegion,
                  })
                }
                className="codex-input min-h-[36px] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <option value="ALL">区域：全部地区</option>
                <option value="Trosky">区域：特罗斯基 (Trosky)</option>
                <option value="Kuttenberg">区域：库滕贝格 (Kuttenberg)</option>
              </select>
            </label>

            <label className="flex items-center text-xs">
              <span className="sr-only">按 DLC 筛选</span>
              <select
                id="filter-dlc-select"
                value={filters.dlc}
                onChange={(e) => onChangeFilter({ dlc: e.target.value })}
                className="codex-input min-h-[36px] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <option value="ALL">内容：全部本体与 DLC</option>
                {orderedDlcs.map((dlc) => (
                  <option key={dlc} value={dlc}>
                    {DLC_LABELS[dlc] ? `${DLC_LABELS[dlc].zh} (${dlc})` : dlc}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center text-xs">
              <span className="sr-only">按状态筛选</span>
              <select
                id="filter-status-select"
                value={filters.status}
                onChange={(e) =>
                  onChangeFilter({
                    status: e.target.value as 'ALL' | QuestStatus,
                  })
                }
                className="codex-input min-h-[36px] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <option value="ALL">状态：全部状态</option>
                <option value="todo">状态：未开始</option>
                <option value="in_progress">状态：进行中</option>
                <option value="completed">状态：已完成</option>
                <option value="skipped">状态：跳过 / 失败</option>
              </select>
            </label>

            <button
              id="filter-ponr-toggle"
              type="button"
              onClick={() => onChangeFilter({ onlyPonr: !filters.onlyPonr })}
              className="inline-flex min-h-[36px] items-center gap-1.5 border px-2.5 py-1.5 text-xs font-serif-cn font-semibold transition-colors cursor-pointer"
              style={{
                borderRadius: '2px',
                backgroundColor: filters.onlyPonr
                  ? 'var(--ponr-bg)'
                  : 'var(--bg-elevated)',
                borderColor: filters.onlyPonr
                  ? 'var(--ponr-border)'
                  : 'var(--border-outer)',
                color: filters.onlyPonr
                  ? 'var(--ponr-ink)'
                  : 'var(--ink-secondary)',
              }}
            >
              <PonrWaxSealIcon className="h-4 w-4" />
              <span>剧情锁</span>
            </button>

            <button
              id="filter-notes-toggle"
              type="button"
              onClick={() =>
                onChangeFilter({ onlyWithNotes: !filters.onlyWithNotes })
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 border px-2.5 py-1.5 text-xs font-serif-cn font-semibold transition-colors cursor-pointer"
              style={{
                borderRadius: '2px',
                background: filters.onlyWithNotes
                  ? 'var(--gold-leaf-active)'
                  : 'var(--bg-elevated)',
                borderColor: filters.onlyWithNotes
                  ? 'var(--accent-gold-bright)'
                  : 'var(--border-outer)',
                color: filters.onlyWithNotes
                  ? 'var(--accent-crimson)'
                  : 'var(--ink-secondary)',
              }}
            >
              <QuillFeatherIcon className="h-3.5 w-3.5" />
              <span>有备注</span>
            </button>
          </div>

          {activeChips.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5 border-t pt-2.5 text-xs"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span
                className="font-serif-cn text-[11px]"
                style={{ color: 'var(--ink-muted)' }}
              >
                当前筛选：
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-medium transition-opacity cursor-pointer hover:opacity-80"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-well)',
                    borderColor: 'var(--border-outer)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
        </div>
      </CodexFolioFrame>
    </section>
  )
}
