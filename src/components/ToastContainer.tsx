import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import type { ToastMessage } from '../types/quest'

interface ToastContainerProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconColor =
          toast.tone === 'success'
            ? 'var(--accent-forest)'
            : toast.tone === 'warning' || toast.tone === 'error'
              ? 'var(--accent-crimson)'
              : 'var(--accent-gold)'

        return (
          <div
            key={toast.id}
            className="animate-page-reveal pointer-events-auto flex items-center gap-2.5 border border-l-4 px-3.5 py-2.5 font-serif-cn text-xs font-medium"
            style={{
              borderRadius: '2px',
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-outer)',
              borderLeftColor: iconColor,
              color: 'var(--ink-primary)',
              boxShadow: 'var(--modal-shadow)',
            }}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                style={{ color: iconColor }}
              />
            ) : toast.tone === 'warning' || toast.tone === 'error' ? (
              <AlertTriangle
                className="h-4 w-4 shrink-0"
                style={{ color: iconColor }}
              />
            ) : (
              <Info className="h-4 w-4 shrink-0" style={{ color: iconColor }} />
            )}

            <span className="flex-1 leading-snug">{toast.text}</span>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-0.5 cursor-pointer hover:opacity-75"
              style={{ color: 'var(--ink-muted)' }}
              aria-label="关闭通知"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
