import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type {
  FilterState,
  Quest,
  QuestCategory,
  QuestProgressEntry,
  QuestRegion,
} from '../types/quest'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DLC_LABELS,
  DLC_ORDER,
  REGION_LABELS,
  REGION_ORDER,
} from '../utils/constants'
import {
  CodexFolioFrame,
  MainQuestEmblem,
  MinorQuestEmblem,
  PonrWaxSealIcon,
  QuillFeatherIcon,
  SideQuestEmblem,
} from './CodexIcons'

interface ProgressDashboardProps {
  quests: Quest[]
  progress: Record<string, QuestProgressEntry>
  filters: FilterState
  onApplyQuickFilter: (patch: Partial<FilterState>) => void
}

interface StatBucket {
  total: number
  completed: number
  inProgress: number
  skipped: number
}

function emptyBucket(): StatBucket {
  return { total: 0, completed: 0, inProgress: 0, skipped: 0 }
}

export function ProgressDashboard({
  quests,
  progress,
  filters,
  onApplyQuickFilter,
}: ProgressDashboardProps) {
  const [collapsed, setCollapsed] = useState(false)

  const stats = useMemo(() => {
    const overall = emptyBucket()
    let notesCount = 0

    const byCategory: Record<QuestCategory, StatBucket> = {
      'Main Quest': emptyBucket(),
      'Side Quest': emptyBucket(),
      Task: emptyBucket(),
    }

    const byTaskSub = {
      minorTotal: 0,
      minorDone: 0,
      actTotal: 0,
      actDone: 0,
    }

    const byRegion: Record<QuestRegion, StatBucket> = {
      Trosky: emptyBucket(),
      Kuttenberg: emptyBucket(),
      Unknown: emptyBucket(),
    }

    const byDlc: Record<string, StatBucket> = {}

    const regionalSideRemaining: Record<'Trosky' | 'Kuttenberg', number> = {
      Trosky: 0,
      Kuttenberg: 0,
    }

    const ponrQuests: Quest[] = []

    for (const quest of quests) {
      const entry = progress[quest.id]
      const status = entry?.status ?? 'todo'
      const isDone = status === 'completed'
      const isProg = status === 'in_progress'
      const isSkip = status === 'skipped'

      if (entry?.note?.trim()) notesCount += 1

      const bump = (bucket: StatBucket) => {
        bucket.total += 1
        if (isDone) bucket.completed += 1
        else if (isProg) bucket.inProgress += 1
        else if (isSkip) bucket.skipped += 1
      }

      bump(overall)
      bump(byCategory[quest.category])
      bump(byRegion[quest.region])

      if (!byDlc[quest.dlc]) byDlc[quest.dlc] = emptyBucket()
      bump(byDlc[quest.dlc])

      if (quest.category === 'Task') {
        if (quest.inaraCategory === 'Activities') {
          byTaskSub.actTotal += 1
          if (isDone) byTaskSub.actDone += 1
        } else {
          byTaskSub.minorTotal += 1
          if (isDone) byTaskSub.minorDone += 1
        }
      }

      if (
        (quest.region === 'Trosky' || quest.region === 'Kuttenberg') &&
        quest.category !== 'Main Quest' &&
        !isDone &&
        !isSkip
      ) {
        regionalSideRemaining[quest.region] += 1
      }

      if (quest.ponrWarning) {
        ponrQuests.push(quest)
      }
    }

    const pendingPonr = ponrQuests.filter((q) => {
      const st = progress[q.id]?.status ?? 'todo'
      return st !== 'completed' && st !== 'skipped'
    })

    const nextMainQuest = quests.find(
      (q) =>
        q.category === 'Main Quest' &&
        (progress[q.id]?.status ?? 'todo') !== 'completed' &&
        (progress[q.id]?.status ?? 'todo') !== 'skipped',
    )

    return {
      overall,
      notesCount,
      byCategory,
      byTaskSub,
      byRegion,
      byDlc,
      regionalSideRemaining,
      pendingPonr,
      nextMainQuest,
    }
  }, [quests, progress])

  const totalPct =
    stats.overall.total > 0
      ? Math.round((stats.overall.completed / stats.overall.total) * 100)
      : 0

  const remainingTotal =
    stats.overall.total -
    stats.overall.completed -
    stats.overall.inProgress -
    stats.overall.skipped

  const radius = 37
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference * (1 - totalPct / 100)

  const orderedDlcs = [
    ...DLC_ORDER.filter((name) => stats.byDlc[name]),
    ...Object.keys(stats.byDlc).filter((name) => !DLC_ORDER.includes(name)),
  ]

  const categoryColorVar: Record<QuestCategory, string> = {
    'Main Quest': 'var(--accent-crimson)',
    'Side Quest': 'var(--accent-indigo)',
    Task: 'var(--accent-gold)',
  }

  return (
    <section aria-label="任务进度总览" className="space-y-3">
      <CodexFolioFrame>
        {/* Top Manuscript Ribbon */}
        <div className="codex-ribbon flex flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif-cn text-sm font-bold tracking-wider">
              进度总览
            </h2>
            <span className="hidden text-xs opacity-50 sm:inline">|</span>
            {stats.nextMainQuest && (
              <button
                type="button"
                onClick={() =>
                  onApplyQuickFilter({
                    search: stats.nextMainQuest?.title ?? '',
                    category: 'Main Quest',
                    region: 'ALL',
                    dlc: 'ALL',
                    status: 'ALL',
                    onlyPonr: false,
                    onlyWithNotes: false,
                  })
                }
                className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs transition-opacity cursor-pointer hover:opacity-90"
                style={{
                  borderRadius: '2px',
                  borderColor: 'rgba(229, 198, 120, 0.4)',
                  backgroundColor: 'rgba(15, 25, 34, 0.35)',
                  color: 'var(--ribbon-ink)',
                }}
                title="点击在列表中定位当前待推进的主线任务"
              >
                <span className="opacity-80">下一主线：</span>
                <span className="font-manuscript text-sm font-semibold">
                  {stats.nextMainQuest.title}
                </span>
                <span className="text-[11px] opacity-80">
                  ({REGION_LABELS[stats.nextMainQuest.region].zh})
                </span>
              </button>
            )}
          </div>

          <button
            id="toggle-dashboard-btn"
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium transition-opacity cursor-pointer hover:opacity-80"
            style={{ color: 'var(--ribbon-ink)' }}
          >
            <span className="font-mono-num mr-1 hidden sm:inline">
              {stats.overall.completed}/{stats.overall.total}
            </span>
            <span>{collapsed ? '展开总览' : '收起总览'}</span>
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="animate-page-reveal">
            {/* Unified 3-Column Manuscript Spread */}
            <div
              className="grid grid-cols-1 divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {/* Column 1: Overall Progress Ring & Status Tallies */}
              <div
                className="flex items-center gap-4 px-5 py-4 lg:col-span-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg
                    viewBox="0 0 96 96"
                    className="h-24 w-24 -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="48"
                      cy="48"
                      r="43"
                      fill="none"
                      stroke="var(--border-subtle)"
                      strokeWidth="1"
                      strokeDasharray="2 3"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={radius}
                      fill="none"
                      stroke="var(--bg-well)"
                      strokeWidth="6.5"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={radius}
                      fill="none"
                      stroke="var(--accent-crimson)"
                      strokeWidth="6.5"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      style={{ transition: 'stroke-dashoffset 400ms ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className="font-mono-num text-xl font-bold leading-none"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {totalPct}%
                    </span>
                    <span
                      className="font-mono-num mt-1 text-[11px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {stats.overall.completed}/{stats.overall.total}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <div
                      className="text-[11px] font-medium tracking-wider"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      总完成度
                    </div>
                    <div
                      className="font-serif-cn text-base font-bold"
                      style={{ color: 'var(--accent-crimson)' }}
                    >
                      已完成 {stats.overall.completed} 项
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        onApplyQuickFilter({
                          status:
                            filters.status === 'in_progress'
                              ? 'ALL'
                              : 'in_progress',
                        })
                      }
                      className="flex items-center justify-between px-1.5 py-0.5 text-left transition-colors cursor-pointer"
                      style={{
                        borderRadius: '2px',
                        backgroundColor:
                          filters.status === 'in_progress'
                            ? 'var(--accent-gold-soft)'
                            : 'transparent',
                      }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>
                        进行中
                      </span>
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: 'var(--accent-gold)' }}
                      >
                        {stats.overall.inProgress}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onApplyQuickFilter({
                          status: filters.status === 'todo' ? 'ALL' : 'todo',
                        })
                      }
                      className="flex items-center justify-between px-1.5 py-0.5 text-left transition-colors cursor-pointer"
                      style={{
                        borderRadius: '2px',
                        backgroundColor:
                          filters.status === 'todo'
                            ? 'var(--bg-well)'
                            : 'transparent',
                      }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>
                        未开始
                      </span>
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {remainingTotal}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onApplyQuickFilter({
                          status:
                            filters.status === 'skipped' ? 'ALL' : 'skipped',
                        })
                      }
                      className="flex items-center justify-between px-1.5 py-0.5 text-left transition-colors cursor-pointer"
                      style={{
                        borderRadius: '2px',
                        backgroundColor:
                          filters.status === 'skipped'
                            ? 'var(--accent-indigo-soft)'
                            : 'transparent',
                      }}
                    >
                      <span style={{ color: 'var(--ink-secondary)' }}>
                        跳过/失败
                      </span>
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: 'var(--accent-indigo)' }}
                      >
                        {stats.overall.skipped}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onApplyQuickFilter({
                          onlyWithNotes: !filters.onlyWithNotes,
                        })
                      }
                      className="flex items-center justify-between px-1.5 py-0.5 text-left transition-colors cursor-pointer"
                      style={{
                        borderRadius: '2px',
                        backgroundColor: filters.onlyWithNotes
                          ? 'var(--accent-gold-soft)'
                          : 'transparent',
                      }}
                    >
                      <span
                        className="inline-flex items-center gap-1"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        <QuillFeatherIcon className="h-3 w-3" />
                        备注
                      </span>
                      <span
                        className="font-mono-num font-semibold"
                        style={{ color: 'var(--accent-crimson)' }}
                      >
                        {stats.notesCount}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Column 2: Category Progress */}
              <div
                className="flex flex-col justify-between px-5 py-4 lg:col-span-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="mb-2 flex items-baseline justify-between">
                  <span
                    className="font-serif-cn text-xs font-bold tracking-wider"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    任务分类进度
                  </span>
                  <span
                    className="text-[11px]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    点击可快速筛选
                  </span>
                </div>

                <div className="space-y-2">
                  {CATEGORY_ORDER.map((category) => {
                    const bucket = stats.byCategory[category]
                    const pct =
                      bucket.total > 0
                        ? Math.round((bucket.completed / bucket.total) * 100)
                        : 0
                    const isActive = filters.category === category

                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() =>
                          onApplyQuickFilter({
                            category: isActive ? 'ALL' : category,
                            taskSubcategory: 'ALL',
                          })
                        }
                        className="block w-full px-2 py-1 text-left transition-colors cursor-pointer"
                        style={{
                          borderRadius: '2px',
                          background: isActive
                            ? 'var(--gold-leaf-active)'
                            : 'transparent',
                        }}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {category === 'Main Quest' ? (
                              <MainQuestEmblem className="h-4 w-4 shrink-0" />
                            ) : category === 'Side Quest' ? (
                              <SideQuestEmblem className="h-4 w-4 shrink-0" />
                            ) : (
                              <MinorQuestEmblem className="h-4 w-4 shrink-0" />
                            )}
                            <span
                              className="whitespace-nowrap font-serif-cn font-semibold"
                              style={{ color: 'var(--ink-primary)' }}
                            >
                              {CATEGORY_LABELS[category].zh}
                            </span>
                          </div>
                          <span
                            className="font-mono-num shrink-0 whitespace-nowrap text-[11px] font-medium"
                            style={{ color: 'var(--ink-primary)' }}
                          >
                            {bucket.completed}/{bucket.total} · {pct}%
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full overflow-hidden border"
                          style={{
                            borderRadius: '1px',
                            backgroundColor: 'var(--bg-well)',
                            borderColor: 'var(--border-subtle)',
                          }}
                        >
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: categoryColorVar[category],
                            }}
                          />
                        </div>
                        {category === 'Task' && (
                          <div
                            className="mt-1 flex items-center justify-between text-[11px] font-medium"
                            style={{ color: 'var(--ink-secondary)' }}
                          >
                            <span>
                              小型任务{' '}
                              <span className="font-mono-num">
                                {stats.byTaskSub.minorDone}/
                                {stats.byTaskSub.minorTotal}
                              </span>
                            </span>
                            <span>
                              常规活动{' '}
                              <span className="font-mono-num">
                                {stats.byTaskSub.actDone}/
                                {stats.byTaskSub.actTotal}
                              </span>
                            </span>
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Column 3: Trosky & Kuttenberg Regional Plates */}
              <div
                className="flex flex-col justify-between px-5 py-4 lg:col-span-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="mb-2 flex items-baseline justify-between">
                  <span
                    className="font-serif-cn text-xs font-bold tracking-wider"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    区域进度
                  </span>
                  <span
                    className="text-[11px]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    剧情锁前支线核查
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {REGION_ORDER.map((region) => {
                    const bucket = stats.byRegion[region]
                    const pct =
                      bucket.total > 0
                        ? Math.round((bucket.completed / bucket.total) * 100)
                        : 0
                    const isActive = filters.region === region
                    const sideLeft =
                      region === 'Trosky' || region === 'Kuttenberg'
                        ? stats.regionalSideRemaining[region]
                        : 0

                    return (
                      <button
                        key={region}
                        type="button"
                        onClick={() =>
                          onApplyQuickFilter({
                            region: isActive ? 'ALL' : region,
                          })
                        }
                        className="flex flex-col justify-between border px-3 py-2.5 text-left transition-colors cursor-pointer"
                        style={{
                          borderRadius: '2px',
                          background: isActive
                            ? 'var(--gold-leaf-active)'
                            : 'var(--bg-elevated)',
                          borderColor: isActive
                            ? 'var(--accent-gold-bright)'
                            : 'var(--border-outer)',
                        }}
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-1">
                            <span
                              className="font-display text-xs font-bold"
                              style={{
                                color: isActive
                                  ? 'var(--accent-crimson)'
                                  : 'var(--ink-primary)',
                              }}
                            >
                              {region}
                            </span>
                            <span
                              className="font-mono-num text-xs font-semibold"
                              style={{ color: 'var(--accent-gold)' }}
                            >
                              {pct}%
                            </span>
                          </div>
                          <div
                            className="font-serif-cn text-xs"
                            style={{ color: 'var(--ink-secondary)' }}
                          >
                            {REGION_LABELS[region].zh}地区
                          </div>
                        </div>

                        <div className="mt-2.5 space-y-1.5">
                          <div
                            className="h-1.5 w-full overflow-hidden border"
                            style={{
                              borderRadius: '1px',
                              backgroundColor: 'var(--bg-well)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <div
                              className="h-full transition-all duration-300"
                              style={{
                                width: `${pct}%`,
                                backgroundColor:
                                  region === 'Trosky'
                                    ? 'var(--accent-gold)'
                                    : 'var(--accent-indigo)',
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className="font-mono-num"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              {bucket.completed}/{bucket.total}
                            </span>
                            <span
                              className="font-medium"
                              style={{
                                color:
                                  sideLeft > 0
                                    ? 'var(--accent-crimson)'
                                    : 'var(--accent-forest)',
                              }}
                            >
                              {sideLeft > 0 ? `待清 ${sideLeft} 项` : '支线已清'}
                            </span>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Integrated DLC Progress Strip */}
            <div
              className="flex flex-wrap items-center gap-2 border-t px-5 py-2.5"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-page-alt)',
              }}
            >
              <span
                className="font-serif-cn pr-1 text-xs font-semibold"
                style={{ color: 'var(--ink-secondary)' }}
              >
                本体与 DLC：
              </span>

              {orderedDlcs.map((dlcName) => {
                const bucket = stats.byDlc[dlcName]
                const isActive = filters.dlc === dlcName
                const meta = DLC_LABELS[dlcName]

                return (
                  <button
                    key={dlcName}
                    type="button"
                    onClick={() =>
                      onApplyQuickFilter({
                        dlc: isActive ? 'ALL' : dlcName,
                      })
                    }
                    className="inline-flex min-h-[30px] items-center gap-1.5 border px-2.5 py-1 text-xs transition-colors cursor-pointer"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: isActive
                        ? 'var(--accent-crimson-soft)'
                        : 'var(--bg-elevated)',
                      borderColor: isActive
                        ? 'var(--accent-crimson)'
                        : 'var(--border-outer)',
                      color: isActive
                        ? 'var(--accent-crimson)'
                        : 'var(--ink-primary)',
                    }}
                  >
                    <span className="font-serif-cn font-semibold">
                      {meta ? meta.zh : dlcName}
                    </span>
                    {dlcName !== 'Base Game' && meta && (
                      <span
                        className="font-manuscript hidden text-[13px] italic sm:inline"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {dlcName}
                      </span>
                    )}
                    <span
                      className="font-mono-num border-l pl-1.5 text-[11px]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      {bucket.completed}/{bucket.total}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </CodexFolioFrame>

      {/* Wax-Seal PONR Warning Strip */}
      {!collapsed && stats.pendingPonr.length > 0 && (
        <div
          className="animate-page-reveal flex flex-wrap items-center justify-between gap-3 border border-l-4 px-4 py-2.5 text-xs md:flex-nowrap"
          style={{
            borderRadius: '2px',
            backgroundColor: 'var(--ponr-bg)',
            borderColor: 'var(--accent-crimson-border)',
            borderLeftColor: 'var(--ponr-border)',
            color: 'var(--ponr-ink)',
          }}
        >
          <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
            <PonrWaxSealIcon className="h-6 w-6 shrink-0" />
            <div className="leading-relaxed">
              <span className="font-serif-cn font-bold">
                剧情锁防错过提醒：
              </span>
              <span>
                当前存档还有 {stats.pendingPonr.length} 个关键剧情节点（Point
                of No Return）未推进（
                <span className="font-manuscript text-[13px] font-semibold">
                  {stats.pendingPonr.map((q) => q.title).join(' / ')}
                </span>
                ）。推进前建议先清完对应区域支线与事务：特罗斯基剩{' '}
                <strong className="font-mono-num">
                  {stats.regionalSideRemaining.Trosky}
                </strong>{' '}
                项、库滕贝格剩{' '}
                <strong className="font-mono-num">
                  {stats.regionalSideRemaining.Kuttenberg}
                </strong>{' '}
                项。
              </span>
            </div>
          </div>

          <button
            id="quick-filter-ponr-btn"
            type="button"
            onClick={() =>
              onApplyQuickFilter({
                onlyPonr: !filters.onlyPonr,
                category: 'ALL',
                region: 'ALL',
                dlc: 'ALL',
                status: 'ALL',
              })
            }
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 border px-3 py-1.5 text-xs font-serif-cn font-semibold transition-opacity cursor-pointer hover:opacity-90"
            style={{
              borderRadius: '2px',
              borderColor: 'var(--ponr-border)',
              backgroundColor: filters.onlyPonr
                ? 'var(--ponr-border)'
                : 'var(--bg-elevated)',
              color: filters.onlyPonr ? '#FAF4E6' : 'var(--ponr-ink)',
            }}
          >
            <span>
              {filters.onlyPonr ? '已筛选剧情锁' : '仅看剧情锁节点'}
            </span>
          </button>
        </div>
      )}
    </section>
  )
}
