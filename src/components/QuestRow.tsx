import { memo, useEffect, useRef, useState } from 'react'
import { ExternalLink, Trash2 } from 'lucide-react'
import type {
  Quest,
  QuestProgressEntry,
  QuestRegion,
  QuestStatus,
} from '../types/quest'
import {
  CATEGORY_LABELS,
  DLC_LABELS,
  QUICK_NOTE_TEMPLATES,
  REGION_LABELS,
  STATUS_LABELS,
} from '../utils/constants'
import { formatRelativeDate } from '../utils/storage'
import {
  ActivityEmblem,
  CompletedShieldSeal,
  InProgressMedallion,
  MainQuestEmblem,
  MinorQuestEmblem,
  PonrWaxSealIcon,
  QuillFeatherIcon,
  SideQuestEmblem,
  SkippedShieldSeal,
  TodoShieldSeal,
} from './CodexIcons'

interface QuestRowProps {
  quest: Quest
  entry?: QuestProgressEntry
  onToggleCompleted: (questId: string) => void
  onSetStatus: (questId: string, status: QuestStatus) => void
  onSetNote: (questId: string, note: string) => void
  onInspectRegionRemaining: (region: QuestRegion) => void
}

export const QuestRow = memo(function QuestRow({
  quest,
  entry,
  onToggleCompleted,
  onSetStatus,
  onSetNote,
  onInspectRegionRemaining,
}: QuestRowProps) {
  const status: QuestStatus = entry?.status ?? 'todo'
  const savedNote = entry?.note ?? ''
  const hasNote = savedNote.trim().length > 0

  const [noteOpen, setNoteOpen] = useState(false)
  const [localDraft, setLocalDraft] = useState<string | null>(null)
  const debounceRef = useRef<number | null>(null)

  const draftNote = localDraft ?? savedNote
  const isSaving = localDraft !== null && localDraft !== savedNote

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current)
      }
    }
  }, [])

  const scheduleNoteSave = (nextValue: string) => {
    setLocalDraft(nextValue)
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current)
    }
    debounceRef.current = window.setTimeout(() => {
      onSetNote(quest.id, nextValue)
      setLocalDraft(null)
      debounceRef.current = null
    }, 300)
  }

  const commitNoteNow = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current)
      debounceRef.current = null
    }
    if (localDraft !== null) {
      if (localDraft !== savedNote) {
        onSetNote(quest.id, localDraft)
      }
      setLocalDraft(null)
    }
  }

  const appendTemplate = (tpl: string) => {
    const next = draftNote.trim() ? `${draftNote.trim()}\n${tpl}` : tpl
    scheduleNoteSave(next)
  }

  const isCompleted = status === 'completed'
  const isInProgress = status === 'in_progress'
  const isSkipped = status === 'skipped'

  const categoryTag =
    quest.category === 'Main Quest'
      ? {
          color: 'var(--accent-crimson)',
          border: 'var(--accent-crimson-border)',
          bg: 'var(--accent-crimson-soft)',
          label: CATEGORY_LABELS['Main Quest'].short,
        }
      : quest.category === 'Side Quest'
        ? {
            color: 'var(--accent-indigo)',
            border: 'var(--border-subtle)',
            bg: 'var(--accent-indigo-soft)',
            label: CATEGORY_LABELS['Side Quest'].short,
          }
        : {
            color:
              quest.inaraCategory === 'Activities'
                ? 'var(--accent-indigo)'
                : 'var(--accent-gold)',
            border: 'var(--border-subtle)',
            bg:
              quest.inaraCategory === 'Activities'
                ? 'var(--accent-indigo-soft)'
                : 'var(--accent-gold-soft)',
            label:
              quest.inaraCategory === 'Activities' ? '活动' : '小型任务',
          }

  return (
    <article
      id={`quest-row-${quest.id}`}
      data-status={status}
      className="codex-quest-row group"
    >
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
        {/* Tactile Heraldic Shield Status Seal (Comfortable 36px touch target for iPad & Desktop) */}
        <button
          id={`quest-toggle-${quest.id}`}
          type="button"
          onClick={() => onToggleCompleted(quest.id)}
          className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center transition-transform active:scale-95 cursor-pointer"
          aria-label={`将任务 ${quest.title} 标记为${isCompleted ? '未开始' : '已完成'}`}
          title={
            isCompleted
              ? '已完成（点击恢复未开始）'
              : `当前：${STATUS_LABELS[status].zh}（点击标记为已完成）`
          }
        >
          {isCompleted ? (
            <CompletedShieldSeal className="h-6 w-6" />
          ) : isInProgress ? (
            <InProgressMedallion className="h-6 w-6" />
          ) : isSkipped ? (
            <SkippedShieldSeal className="h-6 w-6" />
          ) : (
            <TodoShieldSeal className="h-6 w-6 transition-opacity group-hover:opacity-90" />
          )}
        </button>

        {/* Hand-Crafted Category Heraldic Emblem */}
        <div
          className="mt-1.5 hidden shrink-0 sm:block"
          title={
            quest.category === 'Task'
              ? quest.inaraCategory || 'Task'
              : quest.category
          }
        >
          {quest.category === 'Main Quest' ? (
            <MainQuestEmblem className="h-5 w-5" />
          ) : quest.category === 'Side Quest' ? (
            <SideQuestEmblem className="h-5 w-5" />
          ) : quest.inaraCategory === 'Activities' ? (
            <ActivityEmblem className="h-5 w-5" />
          ) : (
            <MinorQuestEmblem className="h-5 w-5" />
          )}
        </div>

        {/* Main Manuscript Entry Column */}
        <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <h3
                  className={`font-manuscript text-[17px] font-semibold leading-snug tracking-wide transition-colors ${
                    isCompleted
                      ? 'codex-quill-strike'
                      : isSkipped
                        ? 'line-through opacity-55'
                        : ''
                  }`}
                  style={{
                    color: isInProgress
                      ? 'var(--accent-crimson)'
                      : 'var(--ink-primary)',
                  }}
                >
                  {quest.title}
                </h3>

                {/* Category Hairline Stamp */}
                <span
                  className="inline-flex items-center border px-1.5 py-0.2 font-serif-cn text-[11px] font-semibold"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: categoryTag.bg,
                    borderColor: categoryTag.border,
                    color: categoryTag.color,
                  }}
                >
                  {categoryTag.label}
                </span>

                {/* Region Stamp */}
                <span
                  className="inline-flex items-center border px-1.5 py-0.2 text-[11px] font-medium"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-well)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {REGION_LABELS[quest.region].zh}
                </span>

                {/* Non-base DLC Stamp */}
                {quest.dlc !== 'Base Game' && (
                  <span
                    className="inline-flex items-center border px-1.5 py-0.2 font-serif-cn text-[11px] font-semibold"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--accent-gold)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    {DLC_LABELS[quest.dlc]?.zh ?? quest.dlc}
                  </span>
                )}

                {/* Active Status Indicators */}
                {isInProgress && (
                  <span
                    className="inline-flex items-center border px-1.5 py-0.2 font-serif-cn text-[11px] font-semibold"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--accent-gold)',
                      borderColor: 'var(--accent-gold)',
                      color: '#FAF4E6',
                    }}
                  >
                    进行中
                  </span>
                )}
                {isSkipped && (
                  <span
                    className="inline-flex items-center border px-1.5 py-0.2 text-[11px] font-medium"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--bg-well)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    已跳过 / 失败
                  </span>
                )}

                {/* PONR Wax Seal Pill */}
                {quest.ponrWarning && (
                  <span
                    className="inline-flex items-center gap-1 border px-1.5 py-0.2 font-serif-cn text-[11px] font-bold"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--ponr-bg)',
                      borderColor: 'var(--ponr-border)',
                      color: 'var(--ponr-ink)',
                    }}
                  >
                    <PonrWaxSealIcon className="h-3.5 w-3.5" />
                    剧情锁 PONR
                  </span>
                )}

                {quest.questGiver && (
                  <span
                    className="text-xs"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    接取：{quest.questGiver}
                  </span>
                )}
              </div>
            </div>

            {/* Right Action Cluster — Crisp Sharp Controls with iPad-Friendly Hit Targets */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onSetStatus(
                    quest.id,
                    isInProgress ? 'todo' : 'in_progress',
                  )
                }
                className="min-h-[32px] border px-2.5 py-1 text-[11px] font-serif-cn font-semibold transition-colors cursor-pointer"
                style={{
                  borderRadius: '2px',
                  backgroundColor: isInProgress
                    ? 'var(--accent-gold)'
                    : 'var(--bg-elevated)',
                  borderColor: isInProgress
                    ? 'var(--accent-gold)'
                    : 'var(--border-outer)',
                  color: isInProgress ? '#FAF4E6' : 'var(--ink-secondary)',
                }}
                title={isInProgress ? '取消进行中状态' : '标记为进行中'}
              >
                进行中
              </button>

              <button
                type="button"
                onClick={() =>
                  onSetStatus(quest.id, isSkipped ? 'todo' : 'skipped')
                }
                className="min-h-[32px] border px-2.5 py-1 text-[11px] font-serif-cn font-medium transition-colors cursor-pointer"
                style={{
                  borderRadius: '2px',
                  backgroundColor: isSkipped
                    ? 'var(--accent-indigo)'
                    : 'var(--bg-elevated)',
                  borderColor: isSkipped
                    ? 'var(--accent-indigo)'
                    : 'var(--border-outer)',
                  color: isSkipped ? '#FAF4E6' : 'var(--ink-secondary)',
                }}
                title={isSkipped ? '取消跳过/失败标记' : '标记为已跳过或失败'}
              >
                跳过
              </button>

              <button
                id={`quest-note-btn-${quest.id}`}
                type="button"
                onClick={() => setNoteOpen((open) => !open)}
                className="inline-flex min-h-[32px] items-center gap-1 border px-2.5 py-1 text-[11px] font-serif-cn font-semibold transition-colors cursor-pointer"
                style={{
                  borderRadius: '2px',
                  backgroundColor:
                    noteOpen || hasNote
                      ? 'var(--accent-gold-soft)'
                      : 'var(--bg-elevated)',
                  borderColor:
                    noteOpen || hasNote
                      ? 'var(--accent-gold-bright)'
                      : 'var(--border-outer)',
                  color:
                    noteOpen || hasNote
                      ? 'var(--accent-crimson)'
                      : 'var(--ink-secondary)',
                }}
                aria-expanded={noteOpen}
                title={hasNote ? '查看或编辑任务备注' : '添加任务备注'}
              >
                <QuillFeatherIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {hasNote ? '备注' : '写备注'}
                </span>
              </button>

              {quest.wikiUrl && (
                <a
                  href={quest.wikiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1 border px-2 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-outer)',
                    color: 'var(--ink-secondary)',
                  }}
                  title={`在 INARA 查看 ${quest.title} 详情`}
                >
                  <span className="hidden md:inline">INARA</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          {/* Wax-Seal PONR Warning Banner */}
          {quest.ponrWarning && (
            <div
              className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border border-l-4 px-3 py-2 text-xs md:flex-nowrap"
              style={{
                borderRadius: '2px',
                backgroundColor: 'var(--ponr-bg)',
                borderColor: 'var(--accent-crimson-border)',
                borderLeftColor: 'var(--ponr-border)',
                color: 'var(--ponr-ink)',
              }}
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <PonrWaxSealIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="leading-relaxed">{quest.ponrWarning}</p>
              </div>
              <button
                type="button"
                onClick={() => onInspectRegionRemaining(quest.region)}
                className="shrink-0 border px-2.5 py-1 text-[11px] font-serif-cn font-semibold transition-opacity cursor-pointer hover:opacity-85"
                style={{
                  borderRadius: '2px',
                  borderColor: 'var(--ponr-border)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--ponr-ink)',
                }}
              >
                查看{REGION_LABELS[quest.region].zh}未完成任务
              </button>
            </div>
          )}

          {/* Collapsed Margin Note Preview */}
          {!noteOpen && hasNote && (
            <button
              type="button"
              onClick={() => setNoteOpen(true)}
              className="mt-1 flex w-full items-start gap-2 border border-l-2 px-3 py-1.5 text-left text-xs transition-colors cursor-pointer"
              style={{
                borderRadius: '2px',
                backgroundColor: 'var(--bg-well)',
                borderColor: 'var(--border-subtle)',
                borderLeftColor: 'var(--accent-gold)',
                color: 'var(--ink-secondary)',
              }}
            >
              <QuillFeatherIcon
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
              />
              <span className="line-clamp-2 font-serif-cn whitespace-pre-wrap break-words leading-relaxed">
                {savedNote}
              </span>
            </button>
          )}

          {/* Expandable Parchment Margin Note Drawer */}
          {noteOpen && (
            <div
              className="animate-page-reveal mt-2 border p-3.5 space-y-2.5"
              style={{
                borderRadius: '2px',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-outer)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-serif-cn font-bold">
                  <QuillFeatherIcon className="h-4 w-4" />
                  <span style={{ color: 'var(--accent-crimson)' }}>
                    任务备注 · {quest.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px]">
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {isSaving
                      ? '正在保存…'
                      : entry?.updatedAt
                        ? `已保存 · ${formatRelativeDate(entry.updatedAt)}`
                        : '输入即自动保存并同步'}
                  </span>
                  {draftNote.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (debounceRef.current !== null) {
                          window.clearTimeout(debounceRef.current)
                          debounceRef.current = null
                        }
                        setLocalDraft(null)
                        onSetNote(quest.id, '')
                      }}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 cursor-pointer hover:opacity-80"
                      style={{ color: 'var(--accent-crimson)' }}
                    >
                      <Trash2 className="h-3 w-3" />
                      清空
                    </button>
                  )}
                </div>
              </div>

              <textarea
                id={`quest-note-input-${quest.id}`}
                rows={3}
                value={draftNote}
                onChange={(e) => scheduleNoteSave(e.target.value)}
                onBlur={commitNoteNow}
                placeholder="记录接取 NPC、口才/威吓检定、分支选择、限时提醒或奖励信息…"
                className="codex-input w-full resize-y p-2.5 font-serif-cn text-xs leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_NOTE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => appendTemplate(tpl)}
                      className="border px-2 py-0.5 text-[11px] transition-colors cursor-pointer hover:opacity-85"
                      style={{
                        borderRadius: '2px',
                        backgroundColor: 'var(--bg-well)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      + {tpl.replace(/：$/, '')}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    commitNoteNow()
                    setNoteOpen(false)
                  }}
                  className="border px-3 py-1 text-xs font-serif-cn font-semibold cursor-pointer hover:opacity-90"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--accent-crimson)',
                    borderColor: 'var(--accent-crimson)',
                    color: '#FAF4E6',
                  }}
                >
                  完成收起
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  )
})
