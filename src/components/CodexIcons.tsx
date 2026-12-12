import type { ReactNode } from 'react'

interface IconProps {
  className?: string
}

/**
 * KCD Quest Log inspired heraldic shield: crimson field, golden crown,
 * diagonal goose quill, and heraldic cross on ivory base.
 */
export function QuestLogCrestIcon({ className = 'h-9 w-9' }: IconProps) {
  return (
    <svg
      viewBox="0 0 40 44"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Shield base */}
      <path
        d="M20 2.5L35.5 7.2V21.5C35.5 31.6 28.9 38.4 20 41.5C11.1 38.4 4.5 31.6 4.5 21.5V7.2L20 2.5Z"
        fill="#8B1E1A"
        stroke="#CFA956"
        strokeWidth="2"
      />
      {/* Lower ivory chevron field */}
      <path
        d="M5.7 24.5C7.1 32.3 12.6 37.7 20 40.3C27.4 37.7 32.9 32.3 34.3 24.5L20 28.8L5.7 24.5Z"
        fill="#EDE4D1"
      />
      {/* Miniature royal crown top-left */}
      <path
        d="M10.5 13.5L11.4 9.5L13.7 11.4L15.5 8.8L17.3 11.4L19.6 9.5L20.5 13.5H10.5Z"
        fill="#E5C169"
        stroke="#4F3814"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      {/* Diagonal medieval quill feather */}
      <path
        d="M12.5 24.8C16.2 19.4 22.8 13.4 30.2 10.6C28.8 16.4 23.4 21.8 16.5 23.8L12.5 24.8Z"
        fill="#FAF4E6"
        stroke="#5E1714"
        strokeWidth="0.8"
      />
      <path
        d="M11.6 25.6L28.5 11.8"
        stroke="#CFA956"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Cross pattee on lower ivory field */}
      <path
        d="M18.6 31.2H21.4L20.8 33.4L22.8 32.8V35.2L20.8 34.6L21.4 36.8H18.6L19.2 34.6L17.2 35.2V32.8L19.2 33.4L18.6 31.2Z"
        fill="#2A2018"
      />
    </svg>
  )
}

/**
 * Main Quest Emblem — Crimson & gold royal shield with crown finial.
 */
export function MainQuestEmblem({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.5L20 5.3V12.2C20 17.4 16.6 20.6 12 22C7.4 20.6 4 17.4 4 12.2V5.3L12 2.5Z"
        fill="var(--accent-crimson)"
        stroke="var(--accent-gold-bright)"
        strokeWidth="1.5"
      />
      <path
        d="M7.6 13.5L8.4 9.5L10.3 11.3L12 8.7L13.7 11.3L15.6 9.5L16.4 13.5H7.6Z"
        fill="#F3DC9B"
      />
      <path d="M8.5 15.6H15.5" stroke="#F3DC9B" strokeWidth="1.2" />
    </svg>
  )
}

/**
 * Side Quest Emblem — Prussian-indigo / bronze heraldic shield with diamond boss.
 */
export function SideQuestEmblem({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.5L19.8 5.4V12.2C19.8 17.2 16.5 20.4 12 21.8C7.5 20.4 4.2 17.2 4.2 12.2V5.4L12 2.5Z"
        fill="var(--accent-indigo)"
        stroke="var(--accent-gold-bright)"
        strokeWidth="1.5"
      />
      <path
        d="M12 6.8L15.2 11.5L12 16.4L8.8 11.5L12 6.8Z"
        fill="none"
        stroke="#E8CE88"
        strokeWidth="1.35"
      />
      <circle cx="12" cy="11.5" r="1.4" fill="#E8CE88" />
    </svg>
  )
}

/**
 * Minor Quest Emblem — Rolled medieval writ / heraldic pennant.
 */
export function MinorQuestEmblem({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.5 3.5V20.5"
        stroke="var(--ink-secondary)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M6.5 4.8H18.5L15.4 8.9L18.5 13H6.5V4.8Z"
        fill="var(--accent-gold-soft)"
        stroke="var(--accent-gold)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 8.9H13.4"
        stroke="var(--accent-gold)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Activity Emblem — 8-point Bohemian compass star (seen on KCD Map & Activities).
 */
export function ActivityEmblem({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8.2"
        fill="var(--accent-indigo-soft)"
        stroke="var(--accent-indigo)"
        strokeWidth="1.3"
      />
      <path
        d="M12 4.8L13.7 10.3L19.2 12L13.7 13.7L12 19.2L10.3 13.7L4.8 12L10.3 10.3L12 4.8Z"
        fill="var(--accent-gold-bright)"
        stroke="var(--ink-primary)"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.5" fill="var(--bg-page)" />
    </svg>
  )
}

/**
 * PONR Warning — Scalloped crimson royal wax seal stamp.
 */
export function PonrWaxSealIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.2L14.4 3.6L17.2 3.3L18.5 5.8L20.9 7.3L20.4 10.1L21.8 12.5L20.2 14.8L20.4 17.6L17.8 18.8L16.2 21.1L13.4 20.5L11 21.8L8.8 20.2L6 20.4L4.8 17.8L2.6 16.1L3.3 13.3L2 10.9L3.7 8.7L3.6 5.9L6.2 4.7L7.9 2.5L10.7 3.2L12 2.2Z"
        fill="var(--accent-crimson)"
        stroke="var(--accent-gold-bright)"
        strokeWidth="1.1"
      />
      <circle
        cx="12"
        cy="12"
        r="6.2"
        fill="none"
        stroke="rgba(244, 224, 174, 0.55)"
        strokeWidth="0.9"
      />
      <path
        d="M12 8.2V13.1"
        stroke="#FAF1DB"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="12" cy="15.8" r="1.15" fill="#FAF1DB" />
    </svg>
  )
}

/**
 * Quill Feather Icon — Hand-drawn goose quill pen for personal quest notes.
 */
export function QuillFeatherIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M19.8 3.6C15.1 4.2 10.2 7.5 7.4 12.4L5.6 18.4L11.6 16.6C16.5 13.8 19.8 8.9 20.4 4.2L19.8 3.6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M4.2 20L15.4 8.8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M11.8 12.4H15.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Completed Heraldic Shield Seal (Directly echoes KCD's emerald objective shield).
 */
export function CompletedShieldSeal({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.6L19.4 5.3V12C19.4 16.9 16.3 20 12 21.4C7.7 20 4.6 16.9 4.6 12V5.3L12 2.6Z"
        fill="var(--accent-forest)"
        stroke="var(--accent-gold-bright)"
        strokeWidth="1.4"
      />
      <path
        d="M8.5 11.8L11 14.3L15.8 9.2"
        stroke="#F6EFDD"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * In-Progress Golden Medallion (Directly echoes KCD's active gold circular objective marker).
 */
export function InProgressMedallion({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill="var(--accent-gold-bright)"
        stroke="var(--ink-primary)"
        strokeWidth="1.3"
      />
      <circle
        cx="12"
        cy="12"
        r="5.6"
        fill="none"
        stroke="var(--ink-primary)"
        strokeWidth="1.1"
        strokeDasharray="2 1.5"
      />
      <path d="M12 8.2L14.6 12L12 15.8L9.4 12L12 8.2Z" fill="#261D15" />
    </svg>
  )
}

/**
 * Skipped / Failed Weathered Shield Mark.
 */
export function SkippedShieldSeal({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.6L19.4 5.3V12C19.4 16.9 16.3 20 12 21.4C7.7 20 4.6 16.9 4.6 12V5.3L12 2.6Z"
        fill="var(--bg-well)"
        stroke="var(--ink-muted)"
        strokeWidth="1.4"
      />
      <path
        d="M9 9L15 15M15 9L9 15"
        stroke="var(--ink-muted)"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Todo Empty Manuscript Shield Checkbox.
 */
export function TodoShieldSeal({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.8L19.2 5.4V12C19.2 16.7 16.2 19.7 12 21.1C7.8 19.7 4.8 16.7 4.8 12V5.4L12 2.8Z"
        fill="var(--bg-elevated)"
        stroke="var(--border-strong)"
        strokeWidth="1.4"
      />
      <path
        d="M12 6.4L16.2 8V12C16.2 14.9 14.5 16.9 12 17.8C9.5 16.9 7.8 14.9 7.8 12V8L12 6.4Z"
        fill="none"
        stroke="var(--border-subtle)"
        strokeWidth="0.9"
      />
    </svg>
  )
}

/**
 * Subtle Medieval Corner Flourish SVG (placed on 4 corners of manuscript folios).
 */
function CornerFlourish({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const transformMap = {
    tl: 'top-1 left-1',
    tr: 'top-1 right-1 -scale-x-100',
    bl: 'bottom-1 left-1 -scale-y-100',
    br: 'bottom-1 right-1 -scale-x-100 -scale-y-100',
  }
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 h-3.5 w-3.5 ${transformMap[position]}`}
      style={{ color: 'var(--flourish-color)' }}
    >
      <path
        d="M1.5 14V3.5C1.5 2.4 2.4 1.5 3.5 1.5H14"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M5 1.5V5H1.5" stroke="currentColor" strokeWidth="1" />
      <rect
        x="4.2"
        y="4.2"
        width="2.4"
        height="2.4"
        transform="rotate(45 5.4 5.4)"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * CodexFolioFrame — Authentic double-line manuscript container with 4 SVG corner flourishes.
 */
interface CodexFolioFrameProps {
  children: ReactNode
  className?: string
  showCorners?: boolean
}

export function CodexFolioFrame({
  children,
  className = '',
  showCorners = true,
}: CodexFolioFrameProps) {
  return (
    <div className={`codex-folio ${className}`}>
      {showCorners && (
        <>
          <CornerFlourish position="tl" />
          <CornerFlourish position="tr" />
          <CornerFlourish position="bl" />
          <CornerFlourish position="br" />
        </>
      )}
      <div className="codex-folio-content">{children}</div>
    </div>
  )
}

/**
 * CodexDivider — Horizontal sepia/brass rule with centered diamond-and-cross-star ornament.
 */
export function CodexDivider({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center justify-center gap-3 py-1 ${className}`}
      aria-hidden="true"
    >
      <div
        className="h-px flex-1"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--border-outer) 100%)',
        }}
      />
      <svg
        viewBox="0 0 36 14"
        className="h-3.5 w-9 shrink-0"
        fill="none"
        style={{ color: 'var(--flourish-color)' }}
      >
        <path
          d="M2 7H11M25 7H34"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.7"
        />
        <path
          d="M18 1.2L22.5 7L18 12.8L13.5 7L18 1.2Z"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <path
          d="M18 4.2L19.8 7L18 9.8L16.2 7L18 4.2Z"
          fill="currentColor"
        />
        <circle cx="9.5" cy="7" r="1.2" fill="currentColor" />
        <circle cx="26.5" cy="7" r="1.2" fill="currentColor" />
      </svg>
      <div
        className="h-px flex-1"
        style={{
          background:
            'linear-gradient(90deg, var(--border-outer) 0%, transparent 100%)',
        }}
      />
    </div>
  )
}
