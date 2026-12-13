import { useMemo } from 'react'
import type {
  PlaythroughSlot,
  Quest,
  QuestCategory,
  ReportOptions,
} from '../types/quest'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DIFFICULTY_META,
  DLC_LABELS,
  REGION_LABELS,
  STATUS_LABELS,
} from '../utils/constants'
import {
  computeReportData,
  formatReportDate,
  formatShortTimestamp,
  type ReportQuestGroup,
} from '../utils/reportStats'
import { QuestLogCrestIcon } from './CodexIcons'

interface PrintableReportProps {
  quests: Quest[]
  activeSlot: PlaythroughSlot
  allSlots: PlaythroughSlot[]
  options: ReportOptions
  generatedAt: string
}

export function PrintableReport({
  quests,
  activeSlot,
  allSlots,
  options,
  generatedAt,
}: PrintableReportProps) {
  const data = useMemo(
    () => computeReportData(quests, activeSlot, options),
    [quests, activeSlot, options],
  )

  const isParchment = options.paperStyle === 'parchment'

  const palette = isParchment
    ? {
        pageBg: '#f6f0e2',
        cardBg: '#fbf7ee',
        wellBg: '#ece2cb',
        headerBg: '#2b2319',
        headerBorder: '#b79652',
        headerTitle: '#e6c271',
        headerSub: '#d2c4a8',
        ribbonBg: '#314b5c',
        ribbonText: '#ecd088',
        subBandBg: '#e2e6e6',
        borderOuter: '#9b8660',
        borderSubtle: '#d6c8ab',
        ink: '#241b13',
        inkSec: '#544535',
        inkMuted: '#786855',
        crimson: '#8b1e1a',
        crimsonSoft: '#f6e4e1',
        gold: '#9a6e1c',
        goldSoft: '#f5ebd3',
        indigo: '#2e4c60',
        forest: '#2e5c31',
        forestSoft: '#e4efe4',
      }
    : {
        pageBg: '#ffffff',
        cardBg: '#ffffff',
        wellBg: '#f5f5f3',
        headerBg: '#1f1c19',
        headerBorder: '#8d784e',
        headerTitle: '#f3e5c3',
        headerSub: '#cfc7b8',
        ribbonBg: '#2e4250',
        ribbonText: '#ffffff',
        subBandBg: '#f0f2f4',
        borderOuter: '#b8b2a6',
        borderSubtle: '#dedad2',
        ink: '#1c1814',
        inkSec: '#4b443c',
        inkMuted: '#6f675e',
        crimson: '#8b1e1a',
        crimsonSoft: '#fdf1f0',
        gold: '#8a6216',
        goldSoft: '#fbf5e8',
        indigo: '#2c485c',
        forest: '#2a5a2d',
        forestSoft: '#eef6ee',
      }

  const radius = 34
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference * (1 - data.overall.pct / 100)

  const scopeLabel =
    options.regionScope === 'ALL'
      ? '全波希米亚（特罗斯基 + 库滕贝格）'
      : `${REGION_LABELS[options.regionScope].zh}地区 (${options.regionScope})`

  const categoryColor: Record<QuestCategory, string> = {
    'Main Quest': palette.crimson,
    'Side Quest': palette.indigo,
    Task: palette.gold,
  }

  const renderQuestSection = (
    sectionTitle: string,
    sectionEn: string,
    accent: string,
    groups: ReportQuestGroup[],
    totalCount: number,
    badgeMode: 'completed' | 'in_progress' | 'skipped' | 'todo',
  ) => {
    if (totalCount === 0) return null

    return (
      <section style={{ marginTop: '18px' }}>
        <div
          className="report-section-head"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: palette.ribbonBg,
            color: palette.ribbonText,
            padding: '7px 12px',
            borderLeft: `4px solid ${accent}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span
              className="font-serif-cn"
              style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.05em' }}
            >
              {sectionTitle}
            </span>
            <span
              className="font-manuscript"
              style={{ fontSize: '12px', opacity: 0.85, fontStyle: 'italic' }}
            >
              {sectionEn}
            </span>
          </div>
          <span className="font-mono-num" style={{ fontSize: '12px', fontWeight: 600 }}>
            共 {totalCount} 项
          </span>
        </div>

        <div
          style={{
            border: `1px solid ${palette.borderOuter}`,
            borderTop: 'none',
            backgroundColor: palette.cardBg,
          }}
        >
          {groups.map((group) => (
            <div key={group.key}>
              {/* Group Sub-Header */}
              <div
                className="report-section-head"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 12px',
                  backgroundColor: palette.subBandBg,
                  borderBottom: `1px solid ${palette.borderSubtle}`,
                  borderTop: `1px solid ${palette.borderSubtle}`,
                  color: palette.ink,
                }}
              >
                <span
                  className="font-serif-cn"
                  style={{ fontSize: '11.5px', fontWeight: 700 }}
                >
                  {group.title}{' '}
                  <span
                    className="font-manuscript"
                    style={{
                      fontWeight: 500,
                      fontStyle: 'italic',
                      color: palette.inkSec,
                    }}
                  >
                    {group.subtitle}
                  </span>
                </span>
                <span
                  className="font-mono-num"
                  style={{ fontSize: '11px', color: palette.inkSec }}
                >
                  {group.items.length} 项
                </span>
              </div>

              {/* Dense Crisp Ledger Table */}
              <div>
                {group.items.map(({ quest, entry }, idx) => {
                  const subCat =
                    quest.category === 'Main Quest'
                      ? '主线'
                      : quest.category === 'Side Quest'
                        ? '支线'
                        : quest.inaraCategory === 'Activities'
                          ? '活动'
                          : '小型任务'
                  const noteText = options.includeNotes ? entry?.note?.trim() : ''

                  return (
                    <div
                      key={quest.id}
                      className="report-avoid-break"
                      style={{
                        padding: '6px 12px',
                        borderBottom:
                          idx === group.items.length - 1
                            ? 'none'
                            : `1px solid ${palette.borderSubtle}`,
                        backgroundColor:
                          idx % 2 === 1 && isParchment
                            ? 'rgba(220, 208, 182, 0.24)'
                            : 'transparent',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          {/* Status Glyph */}
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '15px',
                              height: '15px',
                              flexShrink: 0,
                              fontSize: '10px',
                              fontWeight: 700,
                              borderRadius: '2px',
                              border: `1px solid ${
                                badgeMode === 'completed'
                                  ? palette.forest
                                  : badgeMode === 'in_progress'
                                    ? palette.gold
                                    : badgeMode === 'skipped'
                                      ? palette.inkMuted
                                      : palette.borderOuter
                              }`,
                              backgroundColor:
                                badgeMode === 'completed'
                                  ? palette.forest
                                  : badgeMode === 'in_progress'
                                    ? palette.gold
                                    : badgeMode === 'skipped'
                                      ? palette.wellBg
                                      : 'transparent',
                              color:
                                badgeMode === 'completed' ||
                                badgeMode === 'in_progress'
                                  ? '#ffffff'
                                  : palette.inkMuted,
                            }}
                          >
                            {badgeMode === 'completed'
                              ? '✓'
                              : badgeMode === 'in_progress'
                                ? '●'
                                : badgeMode === 'skipped'
                                  ? '×'
                                  : ''}
                          </span>

                          {/* Quest Title */}
                          <span
                            className="font-manuscript"
                            style={{
                              fontSize: '13.5px',
                              fontWeight: 600,
                              color: palette.ink,
                              lineHeight: 1.25,
                            }}
                          >
                            {quest.title}
                          </span>

                          {/* Compact Metadata Tags */}
                          <span
                            style={{
                              fontSize: '10px',
                              padding: '0 4px',
                              border: `1px solid ${palette.borderSubtle}`,
                              backgroundColor: palette.wellBg,
                              color: palette.inkSec,
                              borderRadius: '2px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {subCat}
                          </span>

                          <span
                            style={{
                              fontSize: '10px',
                              color: palette.inkMuted,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {REGION_LABELS[quest.region].zh}
                          </span>

                          {quest.dlc !== 'Base Game' && (
                            <span
                              style={{
                                fontSize: '10px',
                                padding: '0 4px',
                                border: `1px solid ${palette.gold}`,
                                color: palette.gold,
                                borderRadius: '2px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {DLC_LABELS[quest.dlc]?.zh ?? quest.dlc}
                            </span>
                          )}

                          {quest.ponrWarning && (
                            <span
                              style={{
                                fontSize: '10px',
                                padding: '0 4px',
                                border: `1px solid ${palette.crimson}`,
                                backgroundColor: palette.crimsonSoft,
                                color: palette.crimson,
                                fontWeight: 700,
                                borderRadius: '2px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              剧情锁 PONR
                            </span>
                          )}
                        </div>

                        {/* Right Timestamp */}
                        {badgeMode !== 'todo' && entry?.updatedAt && (
                          <span
                            className="font-mono-num"
                            style={{
                              fontSize: '10px',
                              color: palette.inkMuted,
                              flexShrink: 0,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatShortTimestamp(entry.updatedAt)}
                          </span>
                        )}
                      </div>

                      {/* Personal Note */}
                      {noteText && (
                        <div
                          className="font-serif-cn"
                          style={{
                            marginTop: '4px',
                            marginLeft: '22px',
                            padding: '3px 8px',
                            borderLeft: `2px solid ${palette.gold}`,
                            backgroundColor: palette.wellBg,
                            fontSize: '11px',
                            color: palette.inkSec,
                            lineHeight: 1.45,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          备注：{noteText}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div
      style={{
        backgroundColor: palette.pageBg,
        color: palette.ink,
        padding: '18px 20px 22px',
        border: `1px solid ${palette.borderOuter}`,
        fontSize: '12px',
        lineHeight: 1.5,
      }}
    >
      {/* Masthead Cover Strip */}
      <header
        className="report-avoid-break"
        style={{
          backgroundColor: palette.headerBg,
          borderBottom: `2px solid ${palette.headerBorder}`,
          padding: '14px 16px',
          color: '#efe5cf',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: `1px solid ${palette.headerBorder}`,
              backgroundColor: 'rgba(10, 8, 5, 0.45)',
              flexShrink: 0,
            }}
          >
            <QuestLogCrestIcon className="h-8 w-8" />
          </div>
          <div>
            <div
              className="font-display"
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: palette.headerTitle,
                letterSpacing: '0.1em',
                lineHeight: 1.2,
              }}
            >
              CODEX BOHEMIAE · A.D. 1403
            </div>
            <div
              className="font-serif-cn"
              style={{ fontSize: '12px', color: palette.headerSub, marginTop: '2px' }}
            >
              《天国：拯救 2》任务进度编年报告
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right', fontSize: '11px', color: palette.headerSub }}>
          <div
            className="font-serif-cn"
            style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}
          >
            {activeSlot.name}
          </div>
          <div style={{ marginTop: '2px' }}>
            {DIFFICULTY_META[activeSlot.difficulty].zh} · 生成于{' '}
            <span className="font-mono-num">{formatReportDate(generatedAt)}</span>
          </div>
        </div>
      </header>

      {/* Report Scope Strip */}
      <div
        className="report-avoid-break"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '6px 12px',
          backgroundColor: palette.wellBg,
          border: `1px solid ${palette.borderOuter}`,
          borderTop: 'none',
          fontSize: '11px',
          color: palette.inkSec,
        }}
      >
        <span>
          统计范围：<strong style={{ color: palette.ink }}>{scopeLabel}</strong>
        </span>
        {data.nextMainQuest && (
          <span>
            下一主线：
            <strong
              className="font-manuscript"
              style={{ fontSize: '12px', color: palette.crimson }}
            >
              {data.nextMainQuest.title}
            </strong>{' '}
            ({REGION_LABELS[data.nextMainQuest.region].zh})
          </span>
        )}
      </div>

      {/* Section 1: Progress Overview */}
      {options.includeOverview && (
        <section style={{ marginTop: '14px' }}>
          {/* Row A: Completion Ring + Category Progress */}
          <div
            className="report-avoid-break"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1.25fr',
              gap: '12px',
            }}
          >
            {/* Overall Ring Card */}
            <div
              style={{
                border: `1px solid ${palette.borderOuter}`,
                backgroundColor: palette.cardBg,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '84px',
                  height: '84px',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  viewBox="0 0 88 88"
                  width="84"
                  height="84"
                  style={{ transform: 'rotate(-90deg)' }}
                >
                  <circle
                    cx="44"
                    cy="44"
                    r="40"
                    fill="none"
                    stroke={palette.borderSubtle}
                    strokeWidth="1"
                    strokeDasharray="2 3"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r={radius}
                    fill="none"
                    stroke={palette.wellBg}
                    strokeWidth="6.5"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r={radius}
                    fill="none"
                    stroke={palette.crimson}
                    strokeWidth="6.5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    className="font-mono-num"
                    style={{ fontSize: '18px', fontWeight: 700, lineHeight: 1 }}
                  >
                    {data.overall.pct}%
                  </span>
                  <span
                    className="font-mono-num"
                    style={{
                      fontSize: '10px',
                      color: palette.inkMuted,
                      marginTop: '3px',
                    }}
                  >
                    {data.overall.completed}/{data.overall.total}
                  </span>
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <div
                  style={{ fontSize: '10.5px', color: palette.inkMuted }}
                >
                  总完成度
                </div>
                <div
                  className="font-serif-cn"
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    color: palette.crimson,
                    marginBottom: '8px',
                  }}
                >
                  已完成 {data.overall.completed} 项
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '4px 10px',
                    fontSize: '11px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: palette.inkSec }}>进行中</span>
                    <strong className="font-mono-num" style={{ color: palette.gold }}>
                      {data.overall.inProgress}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: palette.inkSec }}>未开始</span>
                    <strong className="font-mono-num">{data.overall.todo}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: palette.inkSec }}>跳过/失败</span>
                    <strong className="font-mono-num" style={{ color: palette.indigo }}>
                      {data.overall.skipped}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: palette.inkSec }}>备注数</span>
                    <strong className="font-mono-num" style={{ color: palette.crimson }}>
                      {data.notesCount}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Category Progress Card */}
            <div
              style={{
                border: `1px solid ${palette.borderOuter}`,
                backgroundColor: palette.cardBg,
                padding: '12px 14px',
              }}
            >
              <div
                className="font-serif-cn"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: palette.inkSec,
                  marginBottom: '8px',
                }}
              >
                任务分类进度
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {CATEGORY_ORDER.map((cat) => {
                  const b = data.byCategory[cat]
                  return (
                    <div key={cat}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '11px',
                          marginBottom: '3px',
                        }}
                      >
                        <span className="font-serif-cn" style={{ fontWeight: 600 }}>
                          {CATEGORY_LABELS[cat].zh}
                          {cat === 'Task' && (
                            <span
                              style={{
                                fontWeight: 400,
                                color: palette.inkMuted,
                                marginLeft: '6px',
                                fontSize: '10px',
                              }}
                            >
                              (小型 {data.taskSub.minorDone}/{data.taskSub.minorTotal} ·
                              活动 {data.taskSub.actDone}/{data.taskSub.actTotal})
                            </span>
                          )}
                        </span>
                        <span className="font-mono-num" style={{ fontWeight: 600 }}>
                          {b.completed}/{b.total} · {b.pct}%
                        </span>
                      </div>
                      <div
                        style={{
                          height: '6px',
                          backgroundColor: palette.wellBg,
                          border: `1px solid ${palette.borderSubtle}`,
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${b.pct}%`,
                            backgroundColor: categoryColor[cat],
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Row B: Regional Progress & PONR Status + DLC Progress Table */}
          <div
            className="report-avoid-break"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1.25fr',
              gap: '12px',
              marginTop: '10px',
            }}
          >
            {/* Regions & PONR */}
            <div
              style={{
                border: `1px solid ${palette.borderOuter}`,
                backgroundColor: palette.cardBg,
                padding: '11px 14px',
              }}
            >
              <div
                className="font-serif-cn"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: palette.inkSec,
                  marginBottom: '8px',
                }}
              >
                区域进度与关键剧情锁（PONR）
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    options.regionScope === 'ALL' ? '1fr 1fr' : '1fr',
                  gap: '8px',
                }}
              >
                {(['Trosky', 'Kuttenberg'] as const)
                  .filter(
                    (reg) =>
                      options.regionScope === 'ALL' || options.regionScope === reg,
                  )
                  .map((reg) => {
                    const rb = data.byRegion[reg]
                    return (
                      <div
                        key={reg}
                        style={{
                          border: `1px solid ${palette.borderSubtle}`,
                          backgroundColor: palette.wellBg,
                          padding: '8px 10px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'baseline',
                          }}
                        >
                          <span
                            className="font-serif-cn"
                            style={{ fontWeight: 700, fontSize: '12px' }}
                          >
                            {REGION_LABELS[reg].zh}
                          </span>
                          <span
                            className="font-mono-num"
                            style={{
                              fontWeight: 700,
                              fontSize: '12px',
                              color: palette.gold,
                            }}
                          >
                            {rb.pct}%
                          </span>
                        </div>
                        <div
                          style={{
                            height: '5px',
                            backgroundColor: palette.cardBg,
                            border: `1px solid ${palette.borderSubtle}`,
                            margin: '5px 0',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${rb.pct}%`,
                              backgroundColor:
                                reg === 'Trosky' ? palette.gold : palette.indigo,
                            }}
                          />
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '10px',
                          }}
                        >
                          <span className="font-mono-num" style={{ color: palette.inkMuted }}>
                            {rb.completed}/{rb.total}
                          </span>
                          <span
                            style={{
                              color:
                                rb.sideRemaining > 0
                                  ? palette.crimson
                                  : palette.forest,
                              fontWeight: 600,
                            }}
                          >
                            {rb.sideRemaining > 0
                              ? `待清 ${rb.sideRemaining} 项`
                              : '支线已清'}
                          </span>
                        </div>
                      </div>
                    )
                  })}
              </div>

              {/* PONR Node Checklist */}
              {data.ponrNodes.length > 0 && (
                <div
                  style={{
                    marginTop: '8px',
                    paddingTop: '7px',
                    borderTop: `1px solid ${palette.borderSubtle}`,
                    fontSize: '10.5px',
                  }}
                >
                  {data.ponrNodes.map(({ quest, status }) => (
                    <div
                      key={quest.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '2px 0',
                      }}
                    >
                      <span>
                        <strong className="font-manuscript" style={{ fontSize: '11.5px' }}>
                          {quest.title}
                        </strong>{' '}
                        <span style={{ color: palette.inkMuted }}>
                          ({REGION_LABELS[quest.region].zh})
                        </span>
                      </span>
                      <span
                        style={{
                          fontWeight: 600,
                          color:
                            status === 'completed'
                              ? palette.forest
                              : palette.crimson,
                        }}
                      >
                        {status === 'completed' ? '已通过' : STATUS_LABELS[status].zh}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* DLC Breakdown Table */}
            <div
              style={{
                border: `1px solid ${palette.borderOuter}`,
                backgroundColor: palette.cardBg,
                padding: '11px 14px',
              }}
            >
              <div
                className="font-serif-cn"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: palette.inkSec,
                  marginBottom: '8px',
                }}
              >
                本体与 DLC 完成进度
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '11px',
                }}
              >
                <tbody>
                  {data.byDlc.map(({ dlc, zh, bucket }) => (
                    <tr
                      key={dlc}
                      style={{ borderBottom: `1px solid ${palette.borderSubtle}` }}
                    >
                      <td style={{ padding: '4px 0', fontWeight: 600 }}>
                        <span className="font-serif-cn">{zh}</span>
                        {dlc !== 'Base Game' && (
                          <span
                            className="font-manuscript"
                            style={{
                              fontWeight: 400,
                              fontStyle: 'italic',
                              color: palette.inkMuted,
                              marginLeft: '5px',
                              fontSize: '11px',
                            }}
                          >
                            {dlc}
                          </span>
                        )}
                      </td>
                      <td style={{ width: '74px', padding: '4px 6px' }}>
                        <div
                          style={{
                            height: '5px',
                            backgroundColor: palette.wellBg,
                            border: `1px solid ${palette.borderSubtle}`,
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${bucket.pct}%`,
                              backgroundColor:
                                dlc === 'Base Game' ? palette.crimson : palette.gold,
                            }}
                          />
                        </div>
                      </td>
                      <td
                        className="font-mono-num"
                        style={{
                          textAlign: 'right',
                          whiteSpace: 'nowrap',
                          color: palette.inkSec,
                          padding: '4px 0',
                        }}
                      >
                        {bucket.completed}/{bucket.total} ({bucket.pct}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Optional Multi-Playthrough Comparison Table (shown when >= 2 slots) */}
          {options.includeSlotComparison && allSlots.length > 1 && (
            <div
              className="report-avoid-break"
              style={{
                marginTop: '10px',
                border: `1px solid ${palette.borderOuter}`,
                backgroundColor: palette.cardBg,
                padding: '10px 14px',
              }}
            >
              <div
                className="font-serif-cn"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: palette.inkSec,
                  marginBottom: '6px',
                }}
              >
                多周目存档对比（共 {allSlots.length} 个存档）
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '11px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: `1px solid ${palette.borderOuter}`,
                      color: palette.inkMuted,
                      textAlign: 'left',
                    }}
                  >
                    <th style={{ padding: '4px 0' }}>存档名称</th>
                    <th style={{ padding: '4px 6px' }}>模式</th>
                    <th style={{ padding: '4px 6px', textAlign: 'right' }}>已完成</th>
                    <th style={{ padding: '4px 6px', textAlign: 'right' }}>进行中</th>
                    <th style={{ padding: '4px 0', textAlign: 'right' }}>最近更新</th>
                  </tr>
                </thead>
                <tbody>
                  {allSlots.map((slot) => {
                    const entries = Object.values(slot.progress)
                    const done = entries.filter((e) => e.status === 'completed').length
                    const prog = entries.filter((e) => e.status === 'in_progress').length
                    const pct =
                      quests.length > 0 ? Math.round((done / quests.length) * 100) : 0
                    const isCurrent = slot.id === activeSlot.id
                    return (
                      <tr
                        key={slot.id}
                        style={{
                          borderBottom: `1px solid ${palette.borderSubtle}`,
                          backgroundColor: isCurrent ? palette.goldSoft : 'transparent',
                        }}
                      >
                        <td className="font-serif-cn" style={{ padding: '4px 0', fontWeight: isCurrent ? 700 : 500 }}>
                          {slot.name} {isCurrent ? '（当前报告）' : ''}
                        </td>
                        <td style={{ padding: '4px 6px', color: palette.inkSec }}>
                          {DIFFICULTY_META[slot.difficulty].zh}
                        </td>
                        <td className="font-mono-num" style={{ padding: '4px 6px', textAlign: 'right', fontWeight: 600 }}>
                          {done}/{quests.length} ({pct}%)
                        </td>
                        <td className="font-mono-num" style={{ padding: '4px 6px', textAlign: 'right' }}>
                          {prog}
                        </td>
                        <td className="font-mono-num" style={{ padding: '4px 0', textAlign: 'right', color: palette.inkMuted }}>
                          {formatShortTimestamp(slot.updatedAt)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Section 2: In-Progress Quests */}
      {options.includeInProgress &&
        renderQuestSection(
          '进行中任务',
          'Active Quests',
          palette.gold,
          data.groupedByStatus.in_progress,
          data.byStatus.in_progress.length,
          'in_progress',
        )}

      {/* Section 3: Completed Quests */}
      {options.includeCompleted &&
        renderQuestSection(
          '已完成任务清单',
          'Completed Chronicle',
          palette.forest,
          data.groupedByStatus.completed,
          data.byStatus.completed.length,
          'completed',
        )}

      {/* Section 4: Skipped / Failed Quests */}
      {options.includeSkipped &&
        renderQuestSection(
          '已跳过 / 失败任务',
          'Skipped or Failed',
          palette.indigo,
          data.groupedByStatus.skipped,
          data.byStatus.skipped.length,
          'skipped',
        )}

      {/* Section 5: Remaining Todo Checklist (Optional) */}
      {options.includeTodo &&
        renderQuestSection(
          '未开始任务待办清单',
          'Remaining Quests Checklist',
          palette.crimson,
          data.groupedByStatus.todo,
          data.byStatus.todo.length,
          'todo',
        )}

      {/* Empty Notice if user unchecked all list sections and overview */}
      {!options.includeOverview &&
        !(options.includeCompleted && data.byStatus.completed.length > 0) &&
        !(options.includeInProgress && data.byStatus.in_progress.length > 0) &&
        !(options.includeSkipped && data.byStatus.skipped.length > 0) &&
        !(options.includeTodo && data.byStatus.todo.length > 0) && (
          <div
            style={{
              marginTop: '18px',
              padding: '24px',
              textAlign: 'center',
              border: `1px solid ${palette.borderOuter}`,
              color: palette.inkMuted,
            }}
          >
            当前选项下暂无可导出的任务条目，请勾选「进度总览」或其他任务状态分类。
          </div>
        )}

      {/* Report Footer */}
      <footer
        className="report-avoid-break"
        style={{
          marginTop: '20px',
          paddingTop: '10px',
          borderTop: `1px solid ${palette.borderOuter}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '10px',
          color: palette.inkMuted,
        }}
      >
        <span>Codex Bohemiae · Kingdom Come: Deliverance II 任务进度追踪册</span>
        <span>数据源自 INARA · 报告生成于 {formatReportDate(generatedAt)}</span>
      </footer>
    </div>
  )
}
