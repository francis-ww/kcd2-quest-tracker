import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  CloudUpload,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { CloudSyncInfo, TrackerState } from '../types/quest'
import { formatRelativeDate, summarizeSlots } from '../utils/storage'
import { CodexFolioFrame } from './CodexIcons'

interface SyncModalProps {
  open: boolean
  syncInfo: CloudSyncInfo
  localState: TrackerState
  initialPasscode: string
  onClose: () => void
  onPullNow: () => Promise<boolean>
  onPushNow: (force?: boolean) => Promise<boolean>
  onResolveConflict: (choice: 'pull-cloud' | 'push-local') => Promise<void>
  onSubmitPasscode: (code: string) => Promise<boolean>
  onClearPasscode: () => void
}

export function SyncModal({
  open,
  syncInfo,
  localState,
  initialPasscode,
  onClose,
  onPullNow,
  onPushNow,
  onResolveConflict,
  onSubmitPasscode,
  onClearPasscode,
}: SyncModalProps) {
  const [passcodeInput, setPasscodeInput] = useState(initialPasscode)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const localSummary = summarizeSlots(localState.slots)
  const serverSummary = syncInfo.conflict
    ? summarizeSlots(syncInfo.conflict.serverState.slots)
    : null

  const statusMeta = (() => {
    switch (syncInfo.status) {
      case 'synced':
        return {
          label: '已与 VPS 云端同步',
          color: 'var(--accent-forest)',
          icon: <ShieldCheck className="h-4 w-4" />,
        }
      case 'syncing':
      case 'loading':
        return {
          label: '正在同步云端数据…',
          color: 'var(--accent-gold)',
          icon: <RefreshCw className="h-4 w-4 animate-spin" />,
        }
      case 'conflict':
        return {
          label: '检测到多设备同步冲突',
          color: 'var(--accent-crimson)',
          icon: <AlertTriangle className="h-4 w-4" />,
        }
      case 'auth_required':
        return {
          label: '需要填写同步口令',
          color: 'var(--accent-crimson)',
          icon: <KeyRound className="h-4 w-4" />,
        }
      case 'offline':
        return {
          label: '离线本地缓存模式',
          color: 'var(--ink-muted)',
          icon: <CloudOff className="h-4 w-4" />,
        }
      default:
        return {
          label: '云端同步异常',
          color: 'var(--accent-crimson)',
          icon: <AlertTriangle className="h-4 w-4" />,
        }
    }
  })()

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    await onSubmitPasscode(passcodeInput)
    setBusy(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="animate-page-reveal w-full max-w-lg"
        style={{ boxShadow: 'var(--modal-shadow)' }}
      >
        <CodexFolioFrame className="flex max-h-[88vh] flex-col overflow-hidden">
          <div className="codex-ribbon flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Cloud className="h-5 w-5" />
              <div>
                <h2
                  id="sync-modal-title"
                  className="font-serif-cn text-base font-bold tracking-wider"
                >
                  VPS 云端同步状态
                </h2>
                <p className="text-xs opacity-85">
                  电脑与 iPad 实时共享同一份服务端存档，同时保留本地离线缓存
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 cursor-pointer hover:opacity-75"
              style={{ color: 'var(--ribbon-ink)' }}
              aria-label="关闭云端同步面板"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
            {/* Current Sync Status Summary */}
            <div
              className="border p-4 space-y-2.5"
              style={{
                borderRadius: '2px',
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-outer)',
              }}
            >
              <div
                className="flex items-center justify-between gap-2 text-sm font-serif-cn font-bold"
                style={{ color: statusMeta.color }}
              >
                <span className="inline-flex items-center gap-2">
                  {statusMeta.icon}
                  {statusMeta.label}
                </span>
                {syncInfo.revision !== null && (
                  <span
                    className="font-mono-num text-xs font-medium"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    版本 #{syncInfo.revision}
                  </span>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <span>
                  实时推送：
                  <strong
                    style={{
                      color: syncInfo.realtimeConnected
                        ? 'var(--accent-forest)'
                        : 'var(--ink-muted)',
                    }}
                  >
                    {syncInfo.realtimeConnected
                      ? `已连接（在线 ${syncInfo.onlineCount} 台设备）`
                      : '自动轮询回退中'}
                  </strong>
                </span>
                <span>
                  最近同步：
                  <strong className="font-mono-num">
                    {syncInfo.lastSyncedAt
                      ? formatRelativeDate(syncInfo.lastSyncedAt)
                      : '尚未同步'}
                  </strong>
                </span>
                <span>
                  当前设备：{localState.slots.length} 个周目 / 已完成{' '}
                  <strong className="font-mono-num">
                    {localSummary.totalCompleted}
                  </strong>{' '}
                  项
                </span>
              </div>

              {syncInfo.errorMessage && (
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: 'var(--accent-crimson)' }}
                >
                  {syncInfo.errorMessage}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  id="sync-pull-now-btn"
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true)
                    await onPullNow()
                    setBusy(false)
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1.5 border px-3 py-1.5 font-serif-cn text-xs font-semibold cursor-pointer hover:opacity-85 disabled:opacity-50"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-page)',
                    borderColor: 'var(--border-outer)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>从云端拉取最新</span>
                </button>

                <button
                  id="sync-push-now-btn"
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true)
                    await onPushNow(true)
                    setBusy(false)
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1.5 border px-3 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--accent-indigo)',
                    borderColor: 'var(--accent-indigo)',
                  }}
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  <span>推送当前设备至云端</span>
                </button>
              </div>
            </div>

            {/* Conflict Resolution Panel */}
            {syncInfo.conflict && serverSummary && (
              <div
                className="border border-l-4 p-4 space-y-3"
                style={{
                  borderRadius: '2px',
                  backgroundColor: 'var(--ponr-bg)',
                  borderColor: 'var(--accent-crimson-border)',
                  borderLeftColor: 'var(--ponr-border)',
                }}
              >
                <div
                  className="font-serif-cn text-xs font-bold"
                  style={{ color: 'var(--ponr-ink)' }}
                >
                  另一台设备已更新云端存档（版本 #{syncInfo.conflict.serverRevision}）
                </div>

                <div
                  className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <div className="codex-inset p-2.5">
                    <div className="font-semibold">云端最新版本</div>
                    <div
                      className="mt-1 text-[11px]"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {syncInfo.conflict.serverState.slots.length} 个周目 · 已完成{' '}
                      {serverSummary.totalCompleted} 项 · 备注{' '}
                      {serverSummary.totalNotes} 条
                    </div>
                  </div>

                  <div className="codex-inset p-2.5">
                    <div className="font-semibold">当前设备版本</div>
                    <div
                      className="mt-1 text-[11px]"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {localState.slots.length} 个周目 · 已完成{' '}
                      {localSummary.totalCompleted} 项 · 备注{' '}
                      {localSummary.totalNotes} 条
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true)
                      await onResolveConflict('pull-cloud')
                      setBusy(false)
                    }}
                    className="min-h-[34px] border px-3 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--accent-forest)',
                      borderColor: 'var(--accent-forest)',
                    }}
                  >
                    采用云端最新（推荐）
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true)
                      await onResolveConflict('push-local')
                      setBusy(false)
                    }}
                    className="min-h-[34px] border px-3 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--accent-crimson)',
                      borderColor: 'var(--accent-crimson)',
                    }}
                  >
                    以当前设备覆盖云端
                  </button>
                </div>
              </div>
            )}

            {/* Optional Sync Passcode Form */}
            <form
              onSubmit={handlePasscodeSubmit}
              className="codex-inset p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 font-serif-cn text-xs font-bold"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <KeyRound
                    className="h-3.5 w-3.5"
                    style={{ color: 'var(--accent-gold)' }}
                  />
                  同步口令（可选）
                </span>
                {syncInfo.hasPasscode && (
                  <button
                    type="button"
                    onClick={() => {
                      setPasscodeInput('')
                      onClearPasscode()
                    }}
                    className="text-[11px] cursor-pointer hover:opacity-80"
                    style={{ color: 'var(--accent-crimson)' }}
                  >
                    清除已存口令
                  </button>
                )}
              </div>

              <p
                className="text-[11px] leading-relaxed"
                style={{ color: 'var(--ink-muted)' }}
              >
                若你的 VPS 环境变量设置了{' '}
                <code className="font-mono-num">SYNC_PASSCODE</code>
                ，在此填写相同口令即可解锁读写；未设置则留空即可直接同步。
              </p>

              <div className="flex gap-2">
                <input
                  id="sync-passcode-input"
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="输入服务端设置的 SYNC_PASSCODE"
                  className="codex-input min-h-[36px] flex-1 px-3 py-1.5 text-xs"
                />
                <button
                  id="sync-passcode-submit-btn"
                  type="submit"
                  disabled={busy}
                  className="min-h-[36px] border px-3.5 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90 disabled:opacity-50"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--accent-crimson)',
                    borderColor: 'var(--accent-crimson)',
                  }}
                >
                  验证并同步
                </button>
              </div>
            </form>
          </div>
        </CodexFolioFrame>
      </div>
    </div>
  )
}
