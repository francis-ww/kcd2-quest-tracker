import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileJson,
  FileText,
  Upload,
  X,
} from 'lucide-react'
import type {
  ImportStrategy,
  ParsedImportPreview,
  PlaythroughSlot,
} from '../types/quest'
import { parseAndValidateImportJson, summarizeSlots } from '../utils/storage'
import { CodexFolioFrame } from './CodexIcons'

interface DataTransferModalProps {
  open: boolean
  activeSlot: PlaythroughSlot
  slots: PlaythroughSlot[]
  validQuestIds: Set<string>
  onClose: () => void
  onExportCurrent: () => void
  onExportAll: () => void
  onCopyJson: (scope: 'single' | 'all') => Promise<boolean>
  onApplyImport: (
    preview: ParsedImportPreview,
    strategy: ImportStrategy,
  ) => void
  onOpenReportModal?: () => void
}

export function DataTransferModal({
  open,
  activeSlot,
  slots,
  validQuestIds,
  onClose,
  onExportCurrent,
  onExportAll,
  onCopyJson,
  onApplyImport,
  onOpenReportModal,
}: DataTransferModalProps) {
  const [tab, setTab] = useState<'export' | 'import'>('export')
  const [rawInput, setRawInput] = useState('')
  const [strategy, setStrategy] = useState<ImportStrategy>('as-new')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const activeSummary = useMemo(
    () => summarizeSlots([activeSlot]),
    [activeSlot],
  )
  const allSummary = useMemo(() => summarizeSlots(slots), [slots])

  const parsedResult = useMemo(() => {
    if (!rawInput.trim()) return null
    return parseAndValidateImportJson(rawInput, validQuestIds)
  }, [rawInput, validQuestIds])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const readFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawInput(reader.result)
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) readFile(file)
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) readFile(file)
  }

  const handleConfirmImport = () => {
    if (!parsedResult || !parsedResult.ok) return
    onApplyImport(parsedResult.preview, strategy)
    setRawInput('')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-transfer-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="animate-page-reveal w-full max-w-xl"
        style={{ boxShadow: 'var(--modal-shadow)' }}
      >
        <CodexFolioFrame className="flex max-h-[88vh] flex-col overflow-hidden">
          <div className="codex-ribbon flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <FileJson className="h-5 w-5" />
              <div>
                <h2
                  id="data-transfer-modal-title"
                  className="font-serif-cn text-base font-bold tracking-wider"
                >
                  JSON 导入与导出
                </h2>
                <p className="text-xs opacity-85">
                  支持离线归档备份与存档迁移，导入后会自动同步到云端
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 cursor-pointer hover:opacity-75"
              style={{ color: 'var(--ribbon-ink)' }}
              aria-label="关闭导入导出窗口"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="grid grid-cols-2 border-b text-xs font-serif-cn font-semibold"
            style={{
              borderColor: 'var(--border-outer)',
              backgroundColor: 'var(--bg-tab-inactive)',
            }}
          >
            <button
              id="transfer-tab-export"
              type="button"
              onClick={() => setTab('export')}
              className="flex min-h-[40px] items-center justify-center gap-1.5 py-2.5 transition-colors cursor-pointer border-r"
              style={{
                borderRightColor: 'var(--border-outer)',
                backgroundColor:
                  tab === 'export' ? 'var(--bg-page)' : 'transparent',
                color:
                  tab === 'export'
                    ? 'var(--accent-crimson)'
                    : 'var(--ink-secondary)',
                boxShadow:
                  tab === 'export'
                    ? 'inset 0 2px 0 var(--accent-gold-bright)'
                    : 'none',
              }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>导出备份</span>
            </button>

            <button
              id="transfer-tab-import"
              type="button"
              onClick={() => setTab('import')}
              className="flex min-h-[40px] items-center justify-center gap-1.5 py-2.5 transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  tab === 'import' ? 'var(--bg-page)' : 'transparent',
                color:
                  tab === 'import'
                    ? 'var(--accent-crimson)'
                    : 'var(--ink-secondary)',
                boxShadow:
                  tab === 'import'
                    ? 'inset 0 2px 0 var(--accent-gold-bright)'
                    : 'none',
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>导入存档</span>
            </button>
          </div>

          <div className="max-h-[68vh] overflow-y-auto p-5">
            {tab === 'export' ? (
              <div className="space-y-4">
                {onOpenReportModal && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border p-3.5"
                    style={{
                      borderRadius: '2px',
                      background: 'var(--gold-leaf-active)',
                      borderColor: 'var(--accent-gold-bright)',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className="font-serif-cn text-sm font-bold"
                        style={{ color: 'var(--accent-crimson)' }}
                      >
                        导出图文并茂的 PDF 进度报告
                      </div>
                      <p
                        className="mt-0.5 text-xs"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        包含完成率圆环、区域/DLC 进度表、已完成任务清单与个人备注，适合存档留念或打印。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onOpenReportModal()
                      }}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 border px-3 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                      style={{
                        borderRadius: '2px',
                        backgroundColor: 'var(--accent-crimson)',
                        borderColor: 'var(--accent-crimson)',
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>预览并导出 PDF</span>
                    </button>
                  </div>
                )}

                <div
                  className="border p-4 space-y-3"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-outer)',
                  }}
                >
                  <div>
                    <div
                      className="font-serif-cn text-sm font-bold"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      导出当前周目：{activeSlot.name}
                    </div>
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      已完成 {activeSummary.totalCompleted} 项 · 进行中{' '}
                      {activeSummary.totalInProgress} 项 · 跳过{' '}
                      {activeSummary.totalSkipped} 项 · 含备注{' '}
                      {activeSummary.totalNotes} 条
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      id="export-current-slot-btn"
                      type="button"
                      onClick={onExportCurrent}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border px-3.5 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                      style={{
                        borderRadius: '2px',
                        backgroundColor: 'var(--accent-crimson)',
                        borderColor: 'var(--accent-crimson)',
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>下载当前周目 .json</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void onCopyJson('single')}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border px-3 py-1.5 text-xs font-medium cursor-pointer hover:opacity-85"
                      style={{
                        borderRadius: '2px',
                        borderColor: 'var(--border-outer)',
                        backgroundColor: 'var(--bg-page)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" />
                      <span>复制 JSON</span>
                    </button>
                  </div>
                </div>

                <div
                  className="border p-4 space-y-3"
                  style={{
                    borderRadius: '2px',
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-outer)',
                  }}
                >
                  <div>
                    <div
                      className="font-serif-cn text-sm font-bold"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      导出全部周目完整备份 ({slots.length} 个存档)
                    </div>
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      打包全部多周目存档、任务状态与备注（合计已完成{' '}
                      {allSummary.totalCompleted} 项、备注{' '}
                      {allSummary.totalNotes} 条）。
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      id="export-all-slots-btn"
                      type="button"
                      onClick={onExportAll}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border px-3.5 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                      style={{
                        borderRadius: '2px',
                        backgroundColor: 'var(--accent-indigo)',
                        borderColor: 'var(--accent-indigo)',
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>下载全量备份 .json</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void onCopyJson('all')}
                      className="inline-flex min-h-[36px] items-center gap-1.5 border px-3 py-1.5 text-xs font-medium cursor-pointer hover:opacity-85"
                      style={{
                        borderRadius: '2px',
                        borderColor: 'var(--border-outer)',
                        backgroundColor: 'var(--bg-page)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" />
                      <span>复制全量 JSON</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center border border-dashed p-5 text-center transition-colors cursor-pointer"
                  style={{
                    borderRadius: '2px',
                    borderColor: dragOver
                      ? 'var(--accent-gold-bright)'
                      : 'var(--border-strong)',
                    backgroundColor: dragOver
                      ? 'var(--accent-gold-soft)'
                      : 'var(--bg-well)',
                  }}
                >
                  <Upload
                    className="mb-2 h-6 w-6"
                    style={{ color: 'var(--accent-gold)' }}
                  />
                  <p
                    className="font-serif-cn text-xs font-semibold"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    点击选择 .json 备份文件，或直接拖拽到此处
                  </p>
                  <p
                    className="mt-1 text-[11px]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    支持单周目导出文件、全量多周目备份文件或标准进度 JSON
                  </p>
                  <input
                    ref={fileInputRef}
                    id="import-json-file-input"
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="import-json-textarea"
                    className="block font-serif-cn text-xs font-semibold"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    或直接粘贴 JSON 文本：
                  </label>
                  <textarea
                    id="import-json-textarea"
                    rows={5}
                    value={rawInput}
                    onChange={(e) => setRawInput(e.target.value)}
                    placeholder='{"app": "kcd2-quest-tracker", "slots": [...]}'
                    className="codex-input font-mono-num w-full p-2.5 text-xs"
                  />
                </div>

                {parsedResult && !parsedResult.ok && (
                  <div
                    className="flex items-start gap-2 border border-l-4 px-3 py-2.5 text-xs"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--ponr-bg)',
                      borderColor: 'var(--accent-crimson-border)',
                      borderLeftColor: 'var(--ponr-border)',
                      color: 'var(--ponr-ink)',
                    }}
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{parsedResult.error}</span>
                  </div>
                )}

                {parsedResult && parsedResult.ok && (
                  <div
                    className="space-y-3 border border-l-4 p-3.5"
                    style={{
                      borderRadius: '2px',
                      backgroundColor: 'var(--accent-forest-soft)',
                      borderColor: 'var(--border-outer)',
                      borderLeftColor: 'var(--accent-forest)',
                    }}
                  >
                    <div
                      className="flex items-center gap-2 font-serif-cn text-xs font-bold"
                      style={{ color: 'var(--accent-forest)' }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>校验通过，检测到以下存档数据：</span>
                    </div>

                    <div
                      className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      <div>
                        <span style={{ color: 'var(--ink-muted)' }}>
                          存档数：
                        </span>
                        <strong className="font-mono-num">
                          {parsedResult.preview.slots.length}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--ink-muted)' }}>
                          已完成：
                        </span>
                        <strong className="font-mono-num">
                          {parsedResult.preview.totalCompleted}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--ink-muted)' }}>
                          进行中：
                        </span>
                        <strong className="font-mono-num">
                          {parsedResult.preview.totalInProgress}
                        </strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--ink-muted)' }}>
                          备注数：
                        </span>
                        <strong className="font-mono-num">
                          {parsedResult.preview.totalNotes}
                        </strong>
                      </div>
                    </div>

                    {parsedResult.preview.unknownQuestIds > 0 && (
                      <p
                        className="text-[11px]"
                        style={{ color: 'var(--accent-gold)' }}
                      >
                        注：已自动忽略 {parsedResult.preview.unknownQuestIds}{' '}
                        条未在当前 199 项任务库中匹配到的旧 ID。
                      </p>
                    )}

                    <div className="space-y-1.5 pt-1">
                      <div
                        className="font-serif-cn text-xs font-semibold"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        选择导入策略：
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="import-strategy"
                            checked={strategy === 'as-new'}
                            onChange={() => setStrategy('as-new')}
                          />
                          <span>
                            <strong>作为新周目导入</strong>
                            （推荐，不影响现有存档）
                          </span>
                        </label>

                        {parsedResult.preview.slots.length === 1 && (
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="import-strategy"
                              checked={strategy === 'merge-current'}
                              onChange={() => setStrategy('merge-current')}
                            />
                            <span>
                              <strong>合并到当前周目</strong>
                              （保留现有记录并补充导入项）
                            </span>
                          </label>
                        )}

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="import-strategy"
                            checked={strategy === 'replace-all'}
                            onChange={() => setStrategy('replace-all')}
                          />
                          <span style={{ color: 'var(--accent-crimson)' }}>
                            <strong>覆盖全部存档</strong>（并同步覆盖云端）
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        id="confirm-import-json-btn"
                        type="button"
                        onClick={handleConfirmImport}
                        className="inline-flex min-h-[36px] items-center gap-1.5 border px-4 py-1.5 font-serif-cn text-xs font-semibold text-white cursor-pointer hover:opacity-90"
                        style={{
                          borderRadius: '2px',
                          backgroundColor: 'var(--accent-forest)',
                          borderColor: 'var(--accent-forest)',
                        }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>确认导入并同步</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </CodexFolioFrame>
      </div>
    </div>
  )
}
