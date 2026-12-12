import { useEffect, useState } from 'react'
import {
  Check,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import type { PlaythroughDifficulty, PlaythroughSlot } from '../types/quest'
import { DIFFICULTY_META } from '../utils/constants'
import { formatRelativeDate } from '../utils/storage'
import { CodexFolioFrame, QuillFeatherIcon } from './CodexIcons'

interface PlaythroughModalProps {
  open: boolean
  slots: PlaythroughSlot[]
  activeSlotId: string
  totalQuests: number
  onClose: () => void
  onSwitchSlot: (slotId: string) => void
  onCreateSlot: (
    name: string,
    difficulty: PlaythroughDifficulty,
    cloneFromActive: boolean,
  ) => void
  onDuplicateSlot: (slotId: string) => void
  onUpdateSlotMeta: (
    slotId: string,
    name: string,
    difficulty: PlaythroughDifficulty,
  ) => void
  onResetSlot: (slotId: string) => void
  onDeleteSlot: (slotId: string) => void
}

const DIFFICULTIES: PlaythroughDifficulty[] = [
  'normal',
  'hardcore',
  'completionist',
  'custom',
]

export function PlaythroughModal({
  open,
  slots,
  activeSlotId,
  totalQuests,
  onClose,
  onSwitchSlot,
  onCreateSlot,
  onDuplicateSlot,
  onUpdateSlotMeta,
  onResetSlot,
  onDeleteSlot,
}: PlaythroughModalProps) {
  const [newName, setNewName] = useState('')
  const [newDifficulty, setNewDifficulty] =
    useState<PlaythroughDifficulty>('hardcore')
  const [cloneCurrent, setCloneCurrent] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editDifficulty, setEditDifficulty] =
    useState<PlaythroughDifficulty>('normal')

  const [confirmAction, setConfirmAction] = useState<{
    type: 'reset' | 'delete'
    slotId: string
  } | null>(null)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const finalName =
      newName.trim() ||
      `第 ${slots.length + 1} 周目 · ${DIFFICULTY_META[newDifficulty].zh}`
    onCreateSlot(finalName, newDifficulty, cloneCurrent)
    setNewName('')
    setCloneCurrent(false)
  }

  const startEdit = (slot: PlaythroughSlot) => {
    setEditingId(slot.id)
    setEditName(slot.name)
    setEditDifficulty(slot.difficulty)
    setConfirmAction(null)
  }

  const saveEdit = (slotId: string) => {
    if (editName.trim()) {
      onUpdateSlotMeta(slotId, editName, editDifficulty)
    }
    setEditingId(null)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playthrough-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="animate-page-reveal w-full max-w-2xl"
        style={{ boxShadow: 'var(--modal-shadow)' }}
      >
        <CodexFolioFrame className="flex max-h-[88vh] flex-col overflow-hidden">
          <div className="codex-ribbon flex items-center justify-between px-5 py-3.5">
            <div>
              <h2
                id="playthrough-modal-title"
                className="font-serif-cn text-base font-bold tracking-wider"
              >
                多周目存档管理
              </h2>
              <p className="mt-0.5 text-xs opacity-85">
                为不同难度、分支路线或全成就周目独立记录进度与备注，修改将自动同步至云端。
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 transition-opacity cursor-pointer hover:opacity-75"
              style={{ color: 'var(--ribbon-ink)' }}
              aria-label="关闭存档管理"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="max-h-[72vh] space-y-4 overflow-y-auto p-5">
            <div className="space-y-2.5">
              {slots.map((slot) => {
                const isActive = slot.id === activeSlotId
                const entries = Object.values(slot.progress)
                const completed = entries.filter(
                  (e) => e.status === 'completed',
                ).length
                const inProgress = entries.filter(
                  (e) => e.status === 'in_progress',
                ).length
                const notes = entries.filter(
                  (e) => e.note.trim().length > 0,
                ).length
                const pct =
                  totalQuests > 0
                    ? Math.round((completed / totalQuests) * 100)
                    : 0
                const isEditing = editingId === slot.id
                const confirmingReset =
                  confirmAction?.type === 'reset' &&
                  confirmAction.slotId === slot.id
                const confirmingDelete =
                  confirmAction?.type === 'delete' &&
                  confirmAction.slotId === slot.id

                return (
                  <div
                    key={slot.id}
                    className="border p-3.5 transition-colors"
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
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="codex-input px-3 py-1.5 text-sm sm:col-span-2"
                            placeholder="周目名称"
                            autoFocus
                          />
                          <select
                            value={editDifficulty}
                            onChange={(e) =>
                              setEditDifficulty(
                                e.target.value as PlaythroughDifficulty,
                              )
                            }
                            className="codex-input px-2.5 py-1.5 text-xs"
                          >
                            {DIFFICULTIES.map((diff) => (
                              <option key={diff} value={diff}>
                                {DIFFICULTY_META[diff].zh}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="border px-3 py-1 text-xs cursor-pointer"
                            style={{
                              borderRadius: '2px',
                              borderColor: 'var(--border-outer)',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(slot.id)}
                            className="border px-3 py-1 text-xs font-serif-cn font-semibold text-white cursor-pointer"
                            style={{
                              borderRadius: '2px',
                              backgroundColor: 'var(--accent-crimson)',
                              borderColor: 'var(--accent-crimson)',
                            }}
                          >
                            保存修改
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="font-serif-cn text-sm font-bold"
                                style={{ color: 'var(--ink-primary)' }}
                              >
                                {slot.name}
                              </span>
                              <span
                                className="border px-1.5 py-0.2 text-[11px] font-medium"
                                style={{
                                  borderRadius: '2px',
                                  backgroundColor: 'var(--bg-well)',
                                  borderColor: 'var(--border-subtle)',
                                  color: 'var(--ink-secondary)',
                                }}
                              >
                                {DIFFICULTY_META[slot.difficulty].zh}
                              </span>
                              {isActive && (
                                <span
                                  className="inline-flex items-center gap-1 px-1.5 py-0.2 font-serif-cn text-[11px] font-semibold text-white"
                                  style={{
                                    borderRadius: '2px',
                                    backgroundColor: 'var(--accent-crimson)',
                                  }}
                                >
                                  <Check className="h-3 w-3" />
                                  当前存档
                                </span>
                              )}
                            </div>

                            <div
                              className="mt-1 flex flex-wrap items-center gap-3 text-xs"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span className="font-mono-num">
                                已完成 {completed}/{totalQuests} ({pct}%)
                              </span>
                              {inProgress > 0 && (
                                <span>进行中 {inProgress}</span>
                              )}
                              <span className="inline-flex items-center gap-1">
                                <QuillFeatherIcon className="h-3 w-3" />
                                备注 {notes}
                              </span>
                              <span>
                                更新于 {formatRelativeDate(slot.updatedAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {!isActive && (
                              <button
                                type="button"
                                onClick={() => onSwitchSlot(slot.id)}
                                className="min-h-[32px] border px-2.5 py-1 text-xs font-serif-cn font-semibold text-white cursor-pointer hover:opacity-90"
                                style={{
                                  borderRadius: '2px',
                                  backgroundColor: 'var(--accent-crimson)',
                                  borderColor: 'var(--accent-crimson)',
                                }}
                              >
                                切换
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => startEdit(slot)}
                              className="min-h-[32px] border p-1.5 cursor-pointer hover:opacity-80"
                              style={{
                                borderRadius: '2px',
                                borderColor: 'var(--border-outer)',
                                backgroundColor: 'var(--bg-page)',
                                color: 'var(--ink-secondary)',
                              }}
                              title="重命名 / 更改模式标签"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => onDuplicateSlot(slot.id)}
                              className="min-h-[32px] border p-1.5 cursor-pointer hover:opacity-80"
                              style={{
                                borderRadius: '2px',
                                borderColor: 'var(--border-outer)',
                                backgroundColor: 'var(--bg-page)',
                                color: 'var(--ink-secondary)',
                              }}
                              title="克隆此存档（适合关键剧情分支前留档）"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmAction(
                                  confirmingReset
                                    ? null
                                    : { type: 'reset', slotId: slot.id },
                                )
                              }
                              className="min-h-[32px] border p-1.5 cursor-pointer hover:opacity-80"
                              style={{
                                borderRadius: '2px',
                                borderColor: 'var(--border-outer)',
                                backgroundColor: 'var(--bg-page)',
                                color: 'var(--accent-gold)',
                              }}
                              title="重置此存档进度"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>

                            {slots.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction(
                                    confirmingDelete
                                      ? null
                                      : { type: 'delete', slotId: slot.id },
                                  )
                                }
                                className="min-h-[32px] border p-1.5 cursor-pointer hover:opacity-80"
                                style={{
                                  borderRadius: '2px',
                                  borderColor: 'var(--border-outer)',
                                  backgroundColor: 'var(--bg-page)',
                                  color: 'var(--accent-crimson)',
                                }}
                                title="删除此周目存档"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div
                          className="mt-2.5 h-1.5 w-full overflow-hidden border"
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
                              backgroundColor: 'var(--accent-crimson)',
                            }}
                          />
                        </div>

                        {(confirmingReset || confirmingDelete) && (
                          <div
                            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border border-l-4 px-3 py-2 text-xs"
                            style={{
                              borderRadius: '2px',
                              backgroundColor: 'var(--ponr-bg)',
                              borderColor: 'var(--accent-crimson-border)',
                              borderLeftColor: 'var(--ponr-border)',
                              color: 'var(--ponr-ink)',
                            }}
                          >
                            <span>
                              {confirmingReset
                                ? '确认清空该存档的全部完成状态和备注？建议先导出 JSON 备份。'
                                : '确认永久删除该周目存档？此操作不可撤销。'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmAction(null)}
                                className="border px-2.5 py-0.5 text-xs cursor-pointer"
                                style={{
                                  borderRadius: '2px',
                                  borderColor: 'var(--ponr-border)',
                                  color: 'var(--ink-primary)',
                                }}
                              >
                                取消
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirmingReset) onResetSlot(slot.id)
                                  else onDeleteSlot(slot.id)
                                  setConfirmAction(null)
                                }}
                                className="px-2.5 py-0.5 text-xs font-serif-cn font-semibold text-white cursor-pointer"
                                style={{
                                  borderRadius: '2px',
                                  backgroundColor: 'var(--accent-crimson)',
                                }}
                              >
                                {confirmingReset ? '确认重置' : '确认删除'}
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>

            <form
              onSubmit={handleCreate}
              className="codex-inset p-4 space-y-3"
            >
              <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold">
                <Plus
                  className="h-4 w-4"
                  style={{ color: 'var(--accent-crimson)' }}
                />
                <span style={{ color: 'var(--ink-primary)' }}>
                  新建周目存档
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  id="new-slot-name-input"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="例如：二周目 · 硬核挑战"
                  className="codex-input min-h-[38px] px-3 py-1.5 text-sm sm:col-span-2"
                />
                <select
                  id="new-slot-difficulty-select"
                  value={newDifficulty}
                  onChange={(e) =>
                    setNewDifficulty(e.target.value as PlaythroughDifficulty)
                  }
                  className="codex-input min-h-[38px] px-3 py-1.5 text-xs font-medium"
                >
                  {DIFFICULTIES.map((diff) => (
                    <option key={diff} value={diff}>
                      {DIFFICULTY_META[diff].zh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  className="inline-flex items-center gap-2 text-xs cursor-pointer"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <input
                    type="checkbox"
                    checked={cloneCurrent}
                    onChange={(e) => setCloneCurrent(e.target.checked)}
                    className="accent-amber-700"
                  />
                  <span>复制当前周目的进度与备注作为起点</span>
                </label>

                <button
                  id="create-slot-submit-btn"
                  type="submit"
                  className="inline-flex min-h-[36px] items-center gap-1.5 border px-4 py-1.5 font-serif-cn text-xs font-semibold text-white transition-opacity cursor-pointer hover:opacity-90"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--accent-crimson)',
                    borderColor: 'var(--accent-crimson)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>创建并切换</span>
                </button>
              </div>
            </form>
          </div>
        </CodexFolioFrame>
      </div>
    </div>
  )
}
