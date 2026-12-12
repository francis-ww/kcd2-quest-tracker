import { CheckCheck, ChevronDown, ChevronRight, RotateCcw } from 'lucide-react'
import type {
  Quest,
  QuestProgressEntry,
  QuestRegion,
  QuestStatus,
} from '../types/quest'
import {
  ActivityEmblem,
  CodexFolioFrame,
  MainQuestEmblem,
  SideQuestEmblem,
} from './CodexIcons'
import { QuestRow } from './QuestRow'

interface QuestGroupSectionProps {
  groupKey: string
  title: string
  subtitle?: string
  accentColor: string
  quests: Quest[]
  progress: Record<string, QuestProgressEntry>
  collapsed: boolean
  onToggleCollapse: (groupKey: string) => void
  onToggleCompleted: (questId: string) => void
  onSetStatus: (questId: string, status: QuestStatus) => void
  onSetNote: (questId: string, note: string) => void
  onBatchSetStatus: (
    questIds: string[],
    status: QuestStatus,
    label?: string,
  ) => void
  onInspectRegionRemaining: (region: QuestRegion) => void
}

export function QuestGroupSection({
  groupKey,
  title,
  subtitle,
  accentColor,
  quests,
  progress,
  collapsed,
  onToggleCollapse,
  onToggleCompleted,
  onSetStatus,
  onSetNote,
  onBatchSetStatus,
  onInspectRegionRemaining,
}: QuestGroupSectionProps) {
  const completedCount = quests.filter(
    (q) => progress[q.id]?.status === 'completed',
  ).length
  const pct =
    quests.length > 0 ? Math.round((completedCount / quests.length) * 100) : 0
  const allDone = quests.length > 0 && completedCount === quests.length

  const renderGroupEmblem = () => {
    if (groupKey === 'cat-Main Quest') {
      return <MainQuestEmblem className="h-5 w-5 shrink-0" />
    }
    if (groupKey === 'cat-Side Quest') {
      return <SideQuestEmblem className="h-5 w-5 shrink-0" />
    }
    if (groupKey === 'cat-Task') {
      return <ActivityEmblem className="h-5 w-5 shrink-0" />
    }
    return (
      <span
        className="h-2.5 w-2.5 shrink-0 rotate-45 border"
        style={{
          backgroundColor: accentColor,
          borderColor: 'var(--accent-gold-bright)',
        }}
        aria-hidden="true"
      />
    )
  }

  return (
    <CodexFolioFrame className="overflow-hidden">
      <section aria-label={title}>
        {/* Authentic Washed Prussian-Slate Sub-Header Band (from KCD "Main Quests" / "Side Quests" bands) */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-5"
          style={{
            backgroundColor: 'var(--ribbon-bg-soft)',
            borderColor: collapsed ? 'transparent' : 'var(--border-outer)',
          }}
        >
          <button
            type="button"
            onClick={() => onToggleCollapse(groupKey)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <ChevronRight
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--ink-secondary)' }}
              />
            ) : (
              <ChevronDown
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--ink-secondary)' }}
              />
            )}

            {renderGroupEmblem()}

            <div className="flex flex-wrap items-baseline gap-2 min-w-0">
              <h2
                className="font-serif-cn text-[15px] font-bold tracking-wider"
                style={{ color: 'var(--ink-primary)' }}
              >
                {title}
              </h2>
              {subtitle && (
                <span
                  className="font-manuscript text-sm italic"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {subtitle}
                </span>
              )}
            </div>
          </button>

          {/* Right: Progress Meter + Subtle Batch Action */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className="hidden h-1.5 w-24 overflow-hidden border sm:block"
                style={{
                  borderRadius: '1px',
                  backgroundColor: 'var(--bg-well)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: accentColor }}
                />
              </div>
              <span
                className="font-mono-num text-xs font-semibold"
                style={{ color: 'var(--ink-primary)' }}
              >
                {completedCount}/{quests.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                onBatchSetStatus(
                  quests.map((q) => q.id),
                  allDone ? 'todo' : 'completed',
                  allDone
                    ? `已将「${title}」中的 ${quests.length} 项重置为未开始`
                    : `已将「${title}」中的 ${quests.length} 项标记为已完成`,
                )
              }
              className="inline-flex min-h-[30px] items-center gap-1 border px-2.5 py-1 text-[11px] font-serif-cn font-semibold transition-opacity cursor-pointer hover:opacity-85"
              style={{
                borderRadius: '2px',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-outer)',
                color: allDone ? 'var(--ink-muted)' : 'var(--ink-primary)',
              }}
              title={
                allDone ? '将本组所有任务恢复为未开始' : '将本组所有任务标记为已完成'
              }
            >
              {allDone ? (
                <>
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">取消全选</span>
                </>
              ) : (
                <>
                  <CheckCheck className="h-3 w-3" />
                  <span className="hidden sm:inline">全标完成</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quest Rows */}
        {!collapsed && (
          <div>
            {quests.map((quest) => (
              <QuestRow
                key={quest.id}
                quest={quest}
                entry={progress[quest.id]}
                onToggleCompleted={onToggleCompleted}
                onSetStatus={onSetStatus}
                onSetNote={onSetNote}
                onInspectRegionRemaining={onInspectRegionRemaining}
              />
            ))}
          </div>
        )}
      </section>
    </CodexFolioFrame>
  )
}
