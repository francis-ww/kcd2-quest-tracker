import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownUp,
  Check,
  ChevronDown,
  CloudCheck,
  CloudOff,
  FileText,
  Flame,
  FolderCog,
  KeyRound,
  Plus,
  RefreshCw,
  ScrollText,
} from 'lucide-react'
import type { CloudSyncInfo, PlaythroughSlot, ThemeMode } from '../types/quest'
import { DIFFICULTY_META } from '../utils/constants'
import { CodexFolioFrame, QuestLogCrestIcon } from './CodexIcons'

interface HeaderProps {
  theme: ThemeMode
  onToggleTheme: () => void
  slots: PlaythroughSlot[]
  activeSlot: PlaythroughSlot
  totalQuests: number
  syncInfo: CloudSyncInfo
  onSwitchSlot: (slotId: string) => void
  onOpenSlotManager: () => void
  onOpenDataTransfer: () => void
  onOpenSyncModal: () => void
  onOpenReportModal: () => void
}

function getSlotCompletedCount(slot: PlaythroughSlot): number {
  return Object.values(slot.progress).filter(
    (entry) => entry.status === 'completed',
  ).length
}

export function Header({
  theme,
  onToggleTheme,
  slots,
  activeSlot,
  totalQuests,
  syncInfo,
  onSwitchSlot,
  onOpenSlotManager,
  onOpenDataTransfer,
  onOpenSyncModal,
  onOpenReportModal,
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dropdownOpen) return
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [dropdownOpen])

  const activeCompleted = getSlotCompletedCount(activeSlot)
  const activePercent =
    totalQuests > 0 ? Math.round((activeCompleted / totalQuests) * 100) : 0

  const syncBadge = (() => {
    switch (syncInfo.status) {
      case 'synced': {
        const liveLabel = syncInfo.realtimeConnected
          ? syncInfo.onlineCount > 1
            ? `实时同步 · ${syncInfo.onlineCount}`
            : '实时同步'
          : '已同步'
        const liveTitle = syncInfo.realtimeConnected
          ? `SSE 实时推送已连接（当前在线 ${syncInfo.onlineCount} 台设备），任意设备勾选都会即时刷新`
          : '进度已同步至云端（点击查看详情或手动同步）'
        return {
          text: liveLabel,
          title: liveTitle,
          icon: <CloudCheck className="h-3.5 w-3.5" style={{ color: '#84c986' }} />,
          borderColor: 'rgba(132, 201, 134, 0.5)',
          bg: 'rgba(40, 74, 42, 0.35)',
        }
      }
      case 'syncing':
      case 'loading':
        return {
          text: '同步中',
          title: '正在与云端同步进度…',
          icon: (
            <RefreshCw
              className="h-3.5 w-3.5 animate-spin"
              style={{ color: 'var(--frame-brass-bright)' }}
            />
          ),
          borderColor: 'var(--frame-brass)',
          bg: 'rgba(15, 11, 8, 0.5)',
        }
      case 'conflict':
        return {
          text: '同步冲突',
          title: '检测到多设备修改冲突，点击处理',
          icon: <AlertTriangle className="h-3.5 w-3.5" style={{ color: '#f08a7e' }} />,
          borderColor: '#cf4e41',
          bg: 'rgba(139, 30, 26, 0.5)',
        }
      case 'auth_required':
        return {
          text: '需口令',
          title: '服务端已开启同步口令，点击输入',
          icon: <KeyRound className="h-3.5 w-3.5" style={{ color: '#f0c36d' }} />,
          borderColor: '#cfa956',
          bg: 'rgba(139, 30, 26, 0.4)',
        }
      case 'offline':
        return {
          text: '本地模式',
          title: '当前离线，修改已保存在本地（点击重试云端同步）',
          icon: (
            <CloudOff
              className="h-3.5 w-3.5"
              style={{ color: 'var(--frame-text-muted)' }}
            />
          ),
          borderColor: 'rgba(162, 136, 79, 0.5)',
          bg: 'rgba(15, 11, 8, 0.45)',
        }
      default:
        return {
          text: '同步异常',
          title: syncInfo.errorMessage ?? '云端同步异常，点击查看详情',
          icon: <AlertTriangle className="h-3.5 w-3.5" style={{ color: '#f08a7e' }} />,
          borderColor: '#cf4e41',
          bg: 'rgba(139, 30, 26, 0.4)',
        }
    }
  })()

  return (
    <header className="codex-binding-header sticky top-0 z-30">
      <div
        className="h-[2px] w-full opacity-55"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--frame-brass-bright) 25%, var(--frame-brass-bright) 75%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Heraldic Identity */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center border"
            style={{
              borderRadius: '2px',
              backgroundColor: 'rgba(12, 9, 6, 0.45)',
              borderColor: 'var(--frame-brass)',
              boxShadow: 'inset 0 0 10px rgba(207, 169, 86, 0.14)',
            }}
          >
            <QuestLogCrestIcon className="h-9 w-9" />
          </div>

          <div>
            <div className="flex items-baseline gap-2.5">
              <h1
                className="font-display text-base font-bold tracking-[0.12em] sm:text-lg"
                style={{ color: 'var(--frame-brass-bright)' }}
              >
                CODEX BOHEMIAE
              </h1>
              <span
                className="hidden border px-1.5 py-0.2 font-display text-[10px] tracking-widest sm:inline"
                style={{
                  borderRadius: '2px',
                  borderColor: 'rgba(207, 169, 86, 0.4)',
                  color: 'var(--frame-text-muted)',
                }}
              >
                A.D. 1403
              </span>
            </div>
            <p
              className="font-serif-cn text-xs tracking-wide"
              style={{ color: 'var(--frame-text-muted)' }}
            >
              《天国：拯救 2》任务进度追踪册
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Cloud Sync Status Pill */}
          <button
            id="open-sync-modal-btn"
            type="button"
            onClick={onOpenSyncModal}
            className="flex min-h-[38px] items-center gap-1.5 border px-2.5 py-1.5 text-xs font-serif-cn font-medium transition-opacity cursor-pointer hover:opacity-90"
            style={{
              borderRadius: '2px',
              backgroundColor: syncBadge.bg,
              borderColor: syncBadge.borderColor,
              color: 'var(--frame-text)',
            }}
            title={syncBadge.title}
          >
            {syncBadge.icon}
            <span className="hidden sm:inline">{syncBadge.text}</span>
          </button>

          {/* Playthrough Slot Quick-Switcher */}
          <div className="relative" ref={menuRef}>
            <button
              id="playthrough-switcher-btn"
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              className="flex min-h-[38px] items-center gap-2.5 border px-3 py-1.5 text-left transition-colors cursor-pointer"
              style={{
                borderRadius: '2px',
                backgroundColor: 'rgba(15, 11, 8, 0.55)',
                borderColor: dropdownOpen
                  ? 'var(--frame-brass-bright)'
                  : 'var(--frame-brass)',
                color: 'var(--frame-text)',
              }}
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
            >
              <div className="max-w-[130px] sm:max-w-[180px]">
                <div className="truncate font-serif-cn text-xs font-semibold leading-tight">
                  {activeSlot.name}
                </div>
                <div
                  className="font-mono-num text-[11px] leading-tight"
                  style={{ color: 'var(--frame-brass-bright)' }}
                >
                  {activeCompleted}/{totalQuests} · {activePercent}%
                </div>
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--frame-brass-bright)' }}
              />
            </button>

            {dropdownOpen && (
              <div
                className="animate-page-reveal absolute right-0 mt-2 w-76 z-50"
                style={{ boxShadow: 'var(--modal-shadow)' }}
                role="listbox"
                aria-label="选择周目存档"
              >
                <CodexFolioFrame>
                  <div className="codex-ribbon px-3.5 py-2 text-[11px] font-serif-cn font-semibold tracking-wider">
                    多周目存档 ({slots.length})
                  </div>

                  <div
                    className="max-h-64 divide-y overflow-y-auto p-1.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {slots.map((slot) => {
                      const isActive = slot.id === activeSlot.id
                      const done = getSlotCompletedCount(slot)
                      const pct =
                        totalQuests > 0
                          ? Math.round((done / totalQuests) * 100)
                          : 0

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            onSwitchSlot(slot.id)
                            setDropdownOpen(false)
                          }}
                          className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left transition-colors cursor-pointer"
                          style={{
                            borderRadius: '2px',
                            background: isActive
                              ? 'var(--gold-leaf-active)'
                              : 'transparent',
                            color: 'var(--ink-primary)',
                          }}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-serif-cn text-sm font-semibold">
                                {slot.name}
                              </span>
                              {isActive && (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0"
                                  style={{ color: 'var(--accent-crimson)' }}
                                />
                              )}
                            </div>
                            <div
                              className="mt-0.5 flex items-center gap-2 text-[11px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span>{DIFFICULTY_META[slot.difficulty].zh}</span>
                              <span>·</span>
                              <span className="font-mono-num">
                                {done}/{totalQuests} ({pct}%)
                              </span>
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <div
                    className="border-t p-2"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <button
                      id="open-slot-manager-menu-btn"
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false)
                        onOpenSlotManager()
                      }}
                      className="flex w-full items-center gap-2 border px-3 py-2 text-xs font-serif-cn font-semibold transition-opacity cursor-pointer hover:opacity-90"
                      style={{
                        borderRadius: '2px',
                        color: 'var(--accent-crimson)',
                        borderColor: 'var(--accent-crimson-border)',
                        backgroundColor: 'var(--accent-crimson-soft)',
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>新建 / 管理周目存档</span>
                      <FolderCog className="ml-auto h-3.5 w-3.5 opacity-80" />
                    </button>
                  </div>
                </CodexFolioFrame>
              </div>
            )}
          </div>

          {/* PDF Chronicle Report Button */}
          <button
            id="open-report-modal-btn"
            type="button"
            onClick={onOpenReportModal}
            className="flex min-h-[38px] items-center gap-1.5 border px-3 py-1.5 text-xs font-serif-cn font-medium transition-colors cursor-pointer hover:opacity-90"
            style={{
              borderRadius: '2px',
              backgroundColor: 'rgba(15, 11, 8, 0.45)',
              borderColor: 'var(--frame-brass)',
              color: 'var(--frame-text)',
            }}
            title="预览并导出 PDF / 离线排版进度报告"
          >
            <FileText
              className="h-3.5 w-3.5"
              style={{ color: 'var(--frame-brass-bright)' }}
            />
            <span className="hidden lg:inline">导出报告</span>
          </button>

          {/* Data Backup / Import-Export Button */}
          <button
            id="open-data-transfer-btn"
            type="button"
            onClick={onOpenDataTransfer}
            className="flex min-h-[38px] items-center gap-1.5 border px-3 py-1.5 text-xs font-serif-cn font-medium transition-colors cursor-pointer hover:opacity-90"
            style={{
              borderRadius: '2px',
              backgroundColor: 'rgba(15, 11, 8, 0.45)',
              borderColor: 'var(--frame-brass)',
              color: 'var(--frame-text)',
            }}
            title="导出或导入 JSON 进度备份"
          >
            <ArrowDownUp
              className="h-3.5 w-3.5"
              style={{ color: 'var(--frame-brass-bright)' }}
            />
            <span className="hidden xl:inline">导入 / 导出</span>
          </button>

          {/* Dual Theme Switcher */}
          <button
            id="theme-toggle-btn"
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[38px] items-center gap-1.5 border px-3 py-1.5 text-xs font-serif-cn font-medium transition-colors cursor-pointer hover:opacity-90"
            style={{
              borderRadius: '2px',
              backgroundColor:
                theme === 'parchment'
                  ? 'rgba(139, 30, 26, 0.35)'
                  : 'rgba(15, 11, 8, 0.55)',
              borderColor: 'var(--frame-brass)',
              color: 'var(--frame-text)',
            }}
            aria-label={
              theme === 'parchment'
                ? '切换至暗石板深色模式'
                : '切换至羊皮纸浅色模式'
            }
            title={
              theme === 'parchment'
                ? '当前：羊皮纸浅色模式（点击切换深色）'
                : '当前：暗石板深色模式（点击切换羊皮纸）'
            }
          >
            {theme === 'parchment' ? (
              <>
                <ScrollText
                  className="h-3.5 w-3.5"
                  style={{ color: 'var(--frame-brass-bright)' }}
                />
                <span className="hidden md:inline">羊皮纸</span>
              </>
            ) : (
              <>
                <Flame
                  className="h-3.5 w-3.5"
                  style={{ color: 'var(--frame-brass-bright)' }}
                />
                <span className="hidden md:inline">暗石板</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
