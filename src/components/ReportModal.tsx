import { useEffect, useMemo, useRef } from 'react'
import { Download, FileText, Printer, X } from 'lucide-react'
import type {
  PlaythroughSlot,
  Quest,
  ReportGroupBy,
  ReportOptions,
  ReportPaperStyle,
  ReportRegionScope,
} from '../types/quest'
import {
  computeReportData,
  downloadStandaloneHtmlReport,
} from '../utils/reportStats'
import { slugifyFilename } from '../utils/storage'
import { CodexFolioFrame } from './CodexIcons'
import { PrintableReport } from './PrintableReport'

interface ReportModalProps {
  open: boolean
  quests: Quest[]
  activeSlot: PlaythroughSlot
  allSlots: PlaythroughSlot[]
  options: ReportOptions
  generatedAt: string
  onChangeOptions: (patch: Partial<ReportOptions>) => void
  onTriggerPrintPdf: () => void
  onClose: () => void
}

export function ReportModal({
  open,
  quests,
  activeSlot,
  allSlots,
  options,
  generatedAt,
  onChangeOptions,
  onTriggerPrintPdf,
  onClose,
}: ReportModalProps) {
  const previewRef = useRef<HTMLDivElement>(null)

  const summary = useMemo(
    () => computeReportData(quests, activeSlot, options),
    [quests, activeSlot, options],
  )

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleDownloadHtml = () => {
    const html = previewRef.current?.innerHTML
    if (!html) return
    const dateTag = new Date().toISOString().slice(0, 10)
    const filename = `kcd2-report-${slugifyFilename(activeSlot.name)}-${dateTag}.html`
    downloadStandaloneHtmlReport(
      `Codex Bohemiae 进度报告 - ${activeSlot.name}`,
      filename,
      html,
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="animate-page-reveal w-full max-w-6xl"
        style={{ boxShadow: 'var(--modal-shadow)' }}
      >
        <CodexFolioFrame className="flex max-h-[90vh] flex-col overflow-hidden">
          {/* Header Ribbon */}
          <div className="codex-ribbon flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5" />
              <div>
                <h2
                  id="report-modal-title"
                  className="font-serif-cn text-base font-bold tracking-wider"
                >
                  导出进度报告（PDF / 离线排版版）
                </h2>
                <p className="text-xs opacity-85">
                  矢量高清中文排版，支持自定义区域、已完成清单、待办检查表与个人备注
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 cursor-pointer hover:opacity-75"
              style={{ color: 'var(--ribbon-ink)' }}
              aria-label="关闭报告导出窗口"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body: Left Controls + Right Live A4 Preview */}
          <div className="grid max-h-[78vh] grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
            {/* Left Sidebar Options */}
            <div
              className="space-y-4 border-b p-4 sm:p-5 lg:col-span-4 lg:overflow-y-auto lg:border-b-0 lg:border-r"
              style={{
                borderColor: 'var(--border-outer)',
                backgroundColor: 'var(--bg-page)',
              }}
            >
              {/* Paper Style */}
              <div className="space-y-1.5">
                <div
                  className="font-serif-cn text-xs font-bold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  报告纸面风格
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        value: 'parchment',
                        label: '典藏羊皮纸',
                        desc: '暖色手抄本彩印',
                      },
                      {
                        value: 'clean',
                        label: '简约白底',
                        desc: '省墨物理打印版',
                      },
                    ] as {
                      value: ReportPaperStyle
                      label: string
                      desc: string
                    }[]
                  ).map((item) => {
                    const active = options.paperStyle === item.value
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() =>
                          onChangeOptions({ paperStyle: item.value })
                        }
                        className="border p-2.5 text-left transition-colors cursor-pointer"
                        style={{
                          borderRadius: '2px',
                          background: active
                            ? 'var(--gold-leaf-active)'
                            : 'var(--bg-elevated)',
                          borderColor: active
                            ? 'var(--accent-gold-bright)'
                            : 'var(--border-outer)',
                        }}
                      >
                        <div
                          className="font-serif-cn text-xs font-bold"
                          style={{
                            color: active
                              ? 'var(--accent-crimson)'
                              : 'var(--ink-primary)',
                          }}
                        >
                          {item.label}
                        </div>
                        <div
                          className="mt-0.5 text-[11px]"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {item.desc}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Scope & Grouping */}
              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1 text-xs">
                  <span
                    className="block font-serif-cn font-bold"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    统计区域范围
                  </span>
                  <select
                    id="report-region-select"
                    value={options.regionScope}
                    onChange={(e) =>
                      onChangeOptions({
                        regionScope: e.target.value as ReportRegionScope,
                      })
                    }
                    className="codex-input min-h-[36px] w-full px-2.5 py-1.5 text-xs font-medium"
                  >
                    <option value="ALL">全部区域 (199)</option>
                    <option value="Trosky">仅特罗斯基 (54)</option>
                    <option value="Kuttenberg">仅库滕贝格 (145)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span
                    className="block font-serif-cn font-bold"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    清单分组方式
                  </span>
                  <select
                    id="report-groupby-select"
                    value={options.groupBy}
                    onChange={(e) =>
                      onChangeOptions({
                        groupBy: e.target.value as ReportGroupBy,
                      })
                    }
                    className="codex-input min-h-[36px] w-full px-2.5 py-1.5 text-xs font-medium"
                  >
                    <option value="category">按主线/支线/事务</option>
                    <option value="region">按特罗斯基/库滕贝格</option>
                  </select>
                </label>
              </div>

              {/* Included Sections */}
              <div className="space-y-2">
                <div
                  className="font-serif-cn text-xs font-bold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  包含板块
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        style={{ accentColor: 'var(--accent-crimson)' }}
                        checked={options.includeOverview}
                        onChange={(e) =>
                          onChangeOptions({ includeOverview: e.target.checked })
                        }
                      />
                      <span>进度总览（圆环 / 分类 / 区域 / DLC / 剧情锁）</span>
                    </span>
                  </label>

                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        style={{ accentColor: 'var(--accent-crimson)' }}
                        checked={options.includeCompleted}
                        onChange={(e) =>
                          onChangeOptions({
                            includeCompleted: e.target.checked,
                          })
                        }
                      />
                      <span>已完成任务清单</span>
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ color: 'var(--accent-forest)' }}
                    >
                      {summary.byStatus.completed.length} 项
                    </span>
                  </label>

                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        style={{ accentColor: 'var(--accent-crimson)' }}
                        checked={options.includeInProgress}
                        onChange={(e) =>
                          onChangeOptions({
                            includeInProgress: e.target.checked,
                          })
                        }
                      />
                      <span>进行中任务</span>
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ color: 'var(--accent-gold)' }}
                    >
                      {summary.byStatus.in_progress.length} 项
                    </span>
                  </label>

                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        style={{ accentColor: 'var(--accent-crimson)' }}
                        checked={options.includeSkipped}
                        onChange={(e) =>
                          onChangeOptions({ includeSkipped: e.target.checked })
                        }
                      />
                      <span>已跳过 / 失败任务</span>
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {summary.byStatus.skipped.length} 项
                    </span>
                  </label>

                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        id="report-include-todo-checkbox"
                        type="checkbox"
                        style={{ accentColor: 'var(--accent-crimson)' }}
                        checked={options.includeTodo}
                        onChange={(e) =>
                          onChangeOptions({ includeTodo: e.target.checked })
                        }
                      />
                      <span>未开始待办清单（可打钩打印）</span>
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {summary.byStatus.todo.length} 项
                    </span>
                  </label>

                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        style={{ accentColor: 'var(--accent-crimson)' }}
                        checked={options.includeNotes}
                        onChange={(e) =>
                          onChangeOptions({ includeNotes: e.target.checked })
                        }
                      />
                      <span>附带个人任务备注</span>
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {summary.notesCount} 条
                    </span>
                  </label>

                  {allSlots.length > 1 && (
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          style={{ accentColor: 'var(--accent-crimson)' }}
                          checked={options.includeSlotComparison}
                          onChange={(e) =>
                            onChangeOptions({
                              includeSlotComparison: e.target.checked,
                            })
                          }
                        />
                        <span>多周目存档进度对比表</span>
                      </span>
                      <span
                        className="font-mono-num text-[11px]"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {allSlots.length} 个
                      </span>
                    </label>
                  )}
                </div>
              </div>

              {/* Estimated Output & Actions */}
              <div className="codex-inset p-3.5 space-y-3">
                <div
                  className="flex items-center justify-between text-xs"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <span>预计 A4 篇幅</span>
                  <strong
                    className="font-mono-num"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    约 {summary.estimatedPages} 页
                  </strong>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    id="export-pdf-print-btn"
                    type="button"
                    onClick={onTriggerPrintPdf}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 border px-4 py-2 font-serif-cn text-xs font-bold text-white transition-opacity cursor-pointer hover:opacity-90"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--accent-crimson)',
                      borderColor: 'var(--accent-crimson)',
                    }}
                  >
                    <Printer className="h-4 w-4" />
                    <span>导出 / 打印 PDF 报告</span>
                  </button>

                  <button
                    id="export-standalone-html-btn"
                    type="button"
                    onClick={handleDownloadHtml}
                    className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 border px-3 py-1.5 font-serif-cn text-xs font-semibold transition-opacity cursor-pointer hover:opacity-85"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-outer)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>下载独立离线 HTML 报告</span>
                  </button>
                </div>

                <p
                  className="text-[11px] leading-relaxed"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  电脑端请在打印窗口目标中选择「另存为 PDF」并勾选「背景图形」；iPhone
                  Safari 可在打印预览中双指放大后点击分享即可存为 PDF。
                </p>
              </div>
            </div>

            {/* Right Live Scrollable A4 Preview */}
            <div
              className="p-4 sm:p-5 lg:col-span-8 lg:overflow-y-auto"
              style={{ backgroundColor: 'var(--bg-well)' }}
            >
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span
                  className="font-serif-cn font-semibold"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  报告实时预览（A4 纵向版式）
                </span>
                <span
                  className="font-mono-num text-[11px]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {summary.overall.completed}/{summary.overall.total} ·{' '}
                  {summary.overall.pct}%
                </span>
              </div>

              <div
                ref={previewRef}
                className="mx-auto max-w-[780px] shadow-md"
              >
                <PrintableReport
                  quests={quests}
                  activeSlot={activeSlot}
                  allSlots={allSlots}
                  options={options}
                  generatedAt={generatedAt}
                />
              </div>
            </div>
          </div>
        </CodexFolioFrame>
      </div>
    </div>
  )
}
