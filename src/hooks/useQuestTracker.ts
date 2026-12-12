import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  CloudSyncInfo,
  ImportStrategy,
  ParsedImportPreview,
  PlaythroughDifficulty,
  PlaythroughSlot,
  Quest,
  QuestProgressEntry,
  QuestStatus,
  ThemeMode,
  ToastMessage,
  TrackerState,
} from '../types/quest'
import {
  fetchCloudState,
  getTabClientId,
  pushCloudState,
  subscribeCloudEvents,
} from '../utils/cloudSync'
import {
  buildAllSlotsExportJson,
  buildSingleSlotExportJson,
  createPlaythroughSlot,
  downloadJsonFile,
  generateId,
  loadSyncPasscode,
  loadTrackerState,
  saveSyncPasscode,
  saveTrackerState,
  slugifyFilename,
} from '../utils/storage'

export function useQuestTracker(quests: Quest[]) {
  const validQuestIds = useMemo(
    () => new Set(quests.map((q) => q.id)),
    [quests],
  )

  const [state, setState] = useState<TrackerState>(() =>
    loadTrackerState(validQuestIds),
  )
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [passcode, setPasscodeState] = useState<string>(() => loadSyncPasscode())
  const [syncInfo, setSyncInfo] = useState<CloudSyncInfo>(() => ({
    status: 'loading',
    revision: null,
    lastSyncedAt: null,
    errorMessage: null,
    conflict: null,
    hasPasscode: Boolean(loadSyncPasscode()),
    realtimeConnected: false,
    onlineCount: 1,
  }))

  const stateRef = useRef(state)
  const passcodeRef = useRef(passcode)
  const revisionRef = useRef<number | null>(null)
  const pushTimerRef = useRef<number | null>(null)
  const isPushingRef = useRef(false)
  const dirtyRef = useRef(false)
  const realtimeConnectedRef = useRef(false)
  const lastRemoteToastAtRef = useRef(0)

  useEffect(() => {
    stateRef.current = state
    document.documentElement.setAttribute('data-theme', state.theme)
    saveTrackerState(state)
  }, [state])

  useEffect(() => {
    passcodeRef.current = passcode
  }, [passcode])

  const pushToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = generateId('toast')
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id))
      }, 3200)
    },
    [],
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const applyRemoteSnapshot = useCallback(
    (
      remote: {
        revision: number
        lastSyncedAt: string
        onlineCount: number
        state: TrackerState
      },
      options?: { announce?: boolean },
    ) => {
      const prevRevision = revisionRef.current
      revisionRef.current = remote.revision
      dirtyRef.current = false

      if (prevRevision === null || remote.revision !== prevRevision) {
        stateRef.current = remote.state
        setState(remote.state)

        if (options?.announce && prevRevision !== null) {
          const now = Date.now()
          if (now - lastRemoteToastAtRef.current > 4000) {
            lastRemoteToastAtRef.current = now
            pushToast('已实时同步来自其他设备的进度更新', 'info')
          }
        }
      }

      setSyncInfo((prev) => ({
        ...prev,
        status: 'synced',
        revision: remote.revision,
        lastSyncedAt: remote.lastSyncedAt,
        onlineCount: prev.realtimeConnected
          ? Math.max(1, remote.onlineCount || prev.onlineCount)
          : Math.max(1, remote.onlineCount),
        errorMessage: null,
        conflict: null,
        hasPasscode: Boolean(passcodeRef.current.trim()),
      }))
    },
    [pushToast],
  )

  const pullFromCloud = useCallback(
    async (options?: {
      silent?: boolean
      overridePasscode?: string
      announceUpdate?: boolean
    }) => {
      const code = options?.overridePasscode ?? passcodeRef.current
      if (!options?.silent) {
        setSyncInfo((prev) => ({
          ...prev,
          status: 'loading',
          errorMessage: null,
        }))
      }

      const result = await fetchCloudState(code, validQuestIds)

      if (result.kind === 'ok') {
        applyRemoteSnapshot(result, { announce: options?.announceUpdate })
        return true
      }

      if (result.kind === 'auth_required') {
        setSyncInfo((prev) => ({
          ...prev,
          status: 'auth_required',
          errorMessage: result.message,
          conflict: null,
          realtimeConnected: false,
          hasPasscode: Boolean(code.trim()),
        }))
        return false
      }

      if (result.kind === 'offline') {
        setSyncInfo((prev) => ({
          ...prev,
          status: 'offline',
          realtimeConnected: false,
          errorMessage: result.message,
        }))
        return false
      }

      setSyncInfo((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: result.message,
      }))
      return false
    },
    [validQuestIds, applyRemoteSnapshot],
  )

  const flushCloudPush = useCallback(
    async (force = false) => {
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current)
        pushTimerRef.current = null
      }

      isPushingRef.current = true
      setSyncInfo((prev) => ({
        ...prev,
        status: 'syncing',
        errorMessage: null,
      }))

      const snapshot = stateRef.current
      const result = await pushCloudState(
        snapshot,
        revisionRef.current,
        passcodeRef.current,
        validQuestIds,
        force,
      )
      isPushingRef.current = false

      if (result.kind === 'ok') {
        revisionRef.current = result.revision
        dirtyRef.current = false
        setSyncInfo((prev) => ({
          ...prev,
          status: 'synced',
          revision: result.revision,
          lastSyncedAt: result.lastSyncedAt,
          onlineCount: prev.realtimeConnected
            ? Math.max(1, result.onlineCount || prev.onlineCount)
            : Math.max(1, result.onlineCount),
          errorMessage: null,
          conflict: null,
          hasPasscode: Boolean(passcodeRef.current.trim()),
        }))
        return true
      }

      if (result.kind === 'conflict') {
        setSyncInfo((prev) => ({
          ...prev,
          status: 'conflict',
          onlineCount: result.onlineCount,
          errorMessage: '云端存档已被其他设备修改，请选择保留版本',
          conflict: {
            serverRevision: result.revision,
            serverLastSyncedAt: result.lastSyncedAt,
            serverState: result.state,
          },
        }))
        pushToast('检测到多设备同步冲突，请点击顶部同步状态处理', 'warning')
        return false
      }

      if (result.kind === 'auth_required') {
        setSyncInfo((prev) => ({
          ...prev,
          status: 'auth_required',
          realtimeConnected: false,
          errorMessage: result.message,
        }))
        return false
      }

      if (result.kind === 'offline') {
        setSyncInfo((prev) => ({
          ...prev,
          status: 'offline',
          realtimeConnected: false,
          errorMessage: result.message,
        }))
        return false
      }

      setSyncInfo((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: result.message,
      }))
      return false
    },
    [validQuestIds, pushToast],
  )

  const scheduleCloudPush = useCallback(() => {
    dirtyRef.current = true
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current)
    }
    // Short 150ms debounce so PC -> Phone updates feel near-instant
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null
      void flushCloudPush(false)
    }, 150)
  }, [flushCloudPush])

  // Initial pull + live SSE subscription for real-time cross-device updates
  useEffect(() => {
    const bootstrap = async () => {
      await pullFromCloud({ silent: true })
    }
    void bootstrap()

    const unsubscribe = subscribeCloudEvents(passcode, validQuestIds, {
      onOpen: () => {
        realtimeConnectedRef.current = true
        setSyncInfo((prev) => ({ ...prev, realtimeConnected: true }))
      },
      onDisconnect: () => {
        realtimeConnectedRef.current = false
        setSyncInfo((prev) => ({ ...prev, realtimeConnected: false }))
      },
      onInit: (payload) => {
        realtimeConnectedRef.current = true
        setSyncInfo((prev) => ({
          ...prev,
          realtimeConnected: true,
          onlineCount: payload.onlineCount,
        }))
        if (!dirtyRef.current && !isPushingRef.current) {
          applyRemoteSnapshot(payload, { announce: false })
        }
      },
      onRemoteState: (payload) => {
        setSyncInfo((prev) => ({ ...prev, onlineCount: payload.onlineCount }))
        // Ignore echo of our own push
        if (payload.originClientId === getTabClientId()) {
          if (
            revisionRef.current === null ||
            payload.revision > revisionRef.current
          ) {
            revisionRef.current = payload.revision
          }
          return
        }
        // Apply immediately when this tab has no unsaved local mutations
        if (!dirtyRef.current && !isPushingRef.current) {
          applyRemoteSnapshot(payload, { announce: true })
        }
      },
      onPresence: (onlineCount) => {
        setSyncInfo((prev) => ({ ...prev, onlineCount }))
      },
    })

    return () => {
      unsubscribe()
      realtimeConnectedRef.current = false
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current)
      }
    }
  }, [passcode, validQuestIds, pullFromCloud, applyRemoteSnapshot])

  // Refresh immediately when waking a phone/iPad screen or returning to the tab,
  // plus lightweight 8s fallback polling ONLY if SSE stream is disconnected
  useEffect(() => {
    const refreshIfIdle = () => {
      if (document.visibilityState === 'hidden') return
      if (dirtyRef.current || isPushingRef.current) return
      void pullFromCloud({ silent: true, announceUpdate: true })
    }

    const fallbackInterval = window.setInterval(() => {
      if (realtimeConnectedRef.current) return
      refreshIfIdle()
    }, 8000)

    window.addEventListener('focus', refreshIfIdle)
    window.addEventListener('pageshow', refreshIfIdle)
    window.addEventListener('online', refreshIfIdle)
    document.addEventListener('visibilitychange', refreshIfIdle)

    return () => {
      window.clearInterval(fallbackInterval)
      window.removeEventListener('focus', refreshIfIdle)
      window.removeEventListener('pageshow', refreshIfIdle)
      window.removeEventListener('online', refreshIfIdle)
      document.removeEventListener('visibilitychange', refreshIfIdle)
    }
  }, [pullFromCloud])

  const commitState = useCallback(
    (updater: (prev: TrackerState) => TrackerState) => {
      setState((prev) => {
        const next = updater(prev)
        stateRef.current = next
        return next
      })
      scheduleCloudPush()
    },
    [scheduleCloudPush],
  )

  const activeSlot: PlaythroughSlot = useMemo(() => {
    return (
      state.slots.find((slot) => slot.id === state.activeSlotId) ??
      state.slots[0]
    )
  }, [state.slots, state.activeSlotId])

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      commitState((prev) => ({ ...prev, theme }))
      pushToast(
        theme === 'parchment'
          ? '已切换至羊皮纸浅色模式'
          : '已切换至暗石板深色模式',
        'info',
      )
    },
    [commitState, pushToast],
  )

  const toggleTheme = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      theme: prev.theme === 'parchment' ? 'obsidian' : 'parchment',
    }))
  }, [commitState])

  const updateActiveSlot = useCallback(
    (updater: (slot: PlaythroughSlot) => PlaythroughSlot) => {
      commitState((prev) => {
        const now = new Date().toISOString()
        const slots = prev.slots.map((slot) => {
          if (slot.id !== prev.activeSlotId) return slot
          const updated = updater(slot)
          return { ...updated, updatedAt: now }
        })
        return { ...prev, slots }
      })
    },
    [commitState],
  )

  const setQuestStatus = useCallback(
    (questId: string, status: QuestStatus) => {
      const now = new Date().toISOString()
      updateActiveSlot((slot) => {
        const current = slot.progress[questId]
        const note = current?.note ?? ''
        const nextProgress = { ...slot.progress }

        if (status === 'todo' && note.trim().length === 0) {
          delete nextProgress[questId]
        } else {
          nextProgress[questId] = { status, note, updatedAt: now }
        }
        return { ...slot, progress: nextProgress }
      })
    },
    [updateActiveSlot],
  )

  const toggleQuestCompleted = useCallback(
    (questId: string) => {
      const currentStatus = activeSlot.progress[questId]?.status ?? 'todo'
      const nextStatus: QuestStatus =
        currentStatus === 'completed' ? 'todo' : 'completed'
      setQuestStatus(questId, nextStatus)
    },
    [activeSlot.progress, setQuestStatus],
  )

  const setQuestNote = useCallback(
    (questId: string, note: string) => {
      const now = new Date().toISOString()
      updateActiveSlot((slot) => {
        const current = slot.progress[questId]
        const status: QuestStatus = current?.status ?? 'todo'
        const nextProgress = { ...slot.progress }

        if (status === 'todo' && note.trim().length === 0) {
          delete nextProgress[questId]
        } else {
          nextProgress[questId] = { status, note, updatedAt: now }
        }
        return { ...slot, progress: nextProgress }
      })
    },
    [updateActiveSlot],
  )

  const batchSetQuestStatus = useCallback(
    (questIds: string[], status: QuestStatus, label?: string) => {
      if (questIds.length === 0) return
      const now = new Date().toISOString()
      updateActiveSlot((slot) => {
        const nextProgress = { ...slot.progress }
        for (const questId of questIds) {
          const note = nextProgress[questId]?.note ?? ''
          if (status === 'todo' && note.trim().length === 0) {
            delete nextProgress[questId]
          } else {
            nextProgress[questId] = { status, note, updatedAt: now }
          }
        }
        return { ...slot, progress: nextProgress }
      })
      if (label) {
        pushToast(label, 'success')
      }
    },
    [updateActiveSlot, pushToast],
  )

  // Multi-playthrough CRUD
  const switchSlot = useCallback(
    (slotId: string) => {
      const target = state.slots.find((s) => s.id === slotId)
      if (!target || target.id === state.activeSlotId) return
      commitState((prev) => ({ ...prev, activeSlotId: slotId }))
      pushToast(`已切换存档：${target.name}`, 'info')
    },
    [state.slots, state.activeSlotId, commitState, pushToast],
  )

  const createSlot = useCallback(
    (
      name: string,
      difficulty: PlaythroughDifficulty,
      cloneFromActive = false,
    ) => {
      const newSlot = createPlaythroughSlot(
        name,
        difficulty,
        cloneFromActive ? activeSlot : undefined,
      )
      commitState((prev) => ({
        ...prev,
        activeSlotId: newSlot.id,
        slots: [...prev.slots, newSlot],
      }))
      pushToast(
        cloneFromActive
          ? `已复制并创建存档：${newSlot.name}`
          : `已创建新周目存档：${newSlot.name}`,
        'success',
      )
      return newSlot
    },
    [activeSlot, commitState, pushToast],
  )

  const duplicateSlot = useCallback(
    (slotId: string) => {
      const source = state.slots.find((s) => s.id === slotId)
      if (!source) return
      const copy = createPlaythroughSlot(
        `${source.name} (副本)`,
        source.difficulty,
        source,
      )
      commitState((prev) => ({
        ...prev,
        activeSlotId: copy.id,
        slots: [...prev.slots, copy],
      }))
      pushToast(`已克隆存档：${copy.name}`, 'success')
    },
    [state.slots, commitState, pushToast],
  )

  const updateSlotMeta = useCallback(
    (slotId: string, name: string, difficulty: PlaythroughDifficulty) => {
      const trimmed = name.trim()
      if (!trimmed) return
      const now = new Date().toISOString()
      commitState((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === slotId
            ? { ...slot, name: trimmed, difficulty, updatedAt: now }
            : slot,
        ),
      }))
      pushToast(`已更新存档信息：${trimmed}`, 'success')
    },
    [commitState, pushToast],
  )

  const resetSlotProgress = useCallback(
    (slotId: string) => {
      const target = state.slots.find((s) => s.id === slotId)
      if (!target) return
      const now = new Date().toISOString()
      commitState((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === slotId
            ? { ...slot, progress: {}, updatedAt: now }
            : slot,
        ),
      }))
      pushToast(`已清空「${target.name}」的任务进度与备注`, 'warning')
    },
    [state.slots, commitState, pushToast],
  )

  const deleteSlot = useCallback(
    (slotId: string) => {
      if (state.slots.length <= 1) {
        pushToast('至少需要保留一个周目存档', 'warning')
        return
      }
      const target = state.slots.find((s) => s.id === slotId)
      commitState((prev) => {
        const remaining = prev.slots.filter((s) => s.id !== slotId)
        const nextActive =
          prev.activeSlotId === slotId ? remaining[0].id : prev.activeSlotId
        return { ...prev, activeSlotId: nextActive, slots: remaining }
      })
      if (target) {
        pushToast(`已删除存档：${target.name}`, 'warning')
      }
    },
    [state.slots, commitState, pushToast],
  )

  // Manual cloud sync controls
  const syncPullNow = useCallback(async () => {
    const ok = await pullFromCloud({ silent: false })
    if (ok) {
      pushToast('已从云端刷新最新存档', 'success')
    }
    return ok
  }, [pullFromCloud, pushToast])

  const syncPushNow = useCallback(
    async (force = false) => {
      const ok = await flushCloudPush(force)
      if (ok) {
        pushToast('已将当前进度同步至云端并广播至其他设备', 'success')
      }
      return ok
    },
    [flushCloudPush, pushToast],
  )

  const resolveConflict = useCallback(
    async (choice: 'pull-cloud' | 'push-local') => {
      if (choice === 'pull-cloud' && syncInfo.conflict) {
        revisionRef.current = syncInfo.conflict.serverRevision
        dirtyRef.current = false
        stateRef.current = syncInfo.conflict.serverState
        setState(syncInfo.conflict.serverState)
        setSyncInfo((prev) => ({
          ...prev,
          status: 'synced',
          revision: syncInfo.conflict!.serverRevision,
          lastSyncedAt: syncInfo.conflict!.serverLastSyncedAt,
          errorMessage: null,
          conflict: null,
          hasPasscode: Boolean(passcodeRef.current.trim()),
        }))
        pushToast('已采用云端最新进度', 'success')
        return
      }

      const ok = await flushCloudPush(true)
      if (ok) {
        pushToast('已以当前设备进度覆盖云端', 'success')
      }
    },
    [syncInfo.conflict, flushCloudPush, pushToast],
  )

  const submitPasscode = useCallback(
    async (nextCode: string) => {
      const trimmed = nextCode.trim()
      setPasscodeState(trimmed)
      passcodeRef.current = trimmed
      saveSyncPasscode(trimmed)

      const ok = await pullFromCloud({
        silent: false,
        overridePasscode: trimmed,
      })
      if (ok) {
        pushToast('同步口令验证通过，已连接实时云端同步', 'success')
      } else {
        pushToast('同步口令验证未通过，请检查服务端配置', 'warning')
      }
      return ok
    },
    [pullFromCloud, pushToast],
  )

  const clearPasscode = useCallback(() => {
    setPasscodeState('')
    passcodeRef.current = ''
    saveSyncPasscode('')
    setSyncInfo((prev) => ({ ...prev, hasPasscode: false }))
    pushToast('已清除本地保存的同步口令', 'info')
  }, [pushToast])

  // Export & Import
  const exportCurrentSlot = useCallback(() => {
    const json = buildSingleSlotExportJson(activeSlot)
    const dateTag = new Date().toISOString().slice(0, 10)
    const filename = `kcd2-${slugifyFilename(activeSlot.name)}-${dateTag}.json`
    downloadJsonFile(filename, json)
    pushToast(`已导出当前周目：${filename}`, 'success')
  }, [activeSlot, pushToast])

  const exportAllSlots = useCallback(() => {
    const json = buildAllSlotsExportJson(state)
    const dateTag = new Date().toISOString().slice(0, 10)
    const filename = `kcd2-all-saves-${dateTag}.json`
    downloadJsonFile(filename, json)
    pushToast(`已导出全部 ${state.slots.length} 个周目存档`, 'success')
  }, [state, pushToast])

  const copyExportJson = useCallback(
    async (scope: 'single' | 'all') => {
      const json =
        scope === 'single'
          ? buildSingleSlotExportJson(activeSlot)
          : buildAllSlotsExportJson(state)
      try {
        await navigator.clipboard.writeText(json)
        pushToast(
          scope === 'single'
            ? '当前周目 JSON 已复制到剪贴板'
            : '全部周目备份 JSON 已复制到剪贴板',
          'success',
        )
        return true
      } catch {
        pushToast('剪贴板写入受限，请直接下载 JSON 文件', 'warning')
        return false
      }
    },
    [activeSlot, state, pushToast],
  )

  const applyImport = useCallback(
    (preview: ParsedImportPreview, strategy: ImportStrategy) => {
      const now = new Date().toISOString()

      if (strategy === 'replace-all') {
        const freshSlots = preview.slots.map((slot) => ({
          ...slot,
          id: generateId('save'),
          updatedAt: now,
        }))
        commitState((prev) => ({
          ...prev,
          activeSlotId: freshSlots[0].id,
          slots: freshSlots,
        }))
        pushToast(
          `已恢复备份并实时同步云端，共载入 ${freshSlots.length} 个周目存档`,
          'success',
        )
        return
      }

      if (strategy === 'merge-current') {
        const sourceSlot = preview.slots[0]
        updateActiveSlot((slot) => {
          const merged: Record<string, QuestProgressEntry> = {
            ...slot.progress,
          }
          for (const [questId, incoming] of Object.entries(
            sourceSlot.progress,
          )) {
            const existing = merged[questId]
            if (!existing) {
              merged[questId] = { ...incoming }
            } else {
              merged[questId] = {
                status:
                  incoming.status !== 'todo'
                    ? incoming.status
                    : existing.status,
                note: incoming.note.trim() ? incoming.note : existing.note,
                updatedAt: now,
              }
            }
          }
          return { ...slot, progress: merged }
        })
        pushToast(`已将导入进度合并至「${activeSlot.name}」并实时同步`, 'success')
        return
      }

      const appended = preview.slots.map((slot) => ({
        ...slot,
        id: generateId('save'),
        name: state.slots.some((existing) => existing.name === slot.name)
          ? `${slot.name} (导入)`
          : slot.name,
        updatedAt: now,
      }))
      commitState((prev) => ({
        ...prev,
        activeSlotId: appended[0].id,
        slots: [...prev.slots, ...appended],
      }))
      pushToast(
        `已作为新周目导入 ${appended.length} 个存档并实时同步`,
        'success',
      )
    },
    [activeSlot.name, state.slots, commitState, updateActiveSlot, pushToast],
  )

  return {
    state,
    activeSlot,
    syncInfo,
    passcode,
    toasts,
    dismissToast,
    setTheme,
    toggleTheme,
    setQuestStatus,
    toggleQuestCompleted,
    setQuestNote,
    batchSetQuestStatus,
    switchSlot,
    createSlot,
    duplicateSlot,
    updateSlotMeta,
    resetSlotProgress,
    deleteSlot,
    syncPullNow,
    syncPushNow,
    resolveConflict,
    submitPasscode,
    clearPasscode,
    exportCurrentSlot,
    exportAllSlots,
    copyExportJson,
    applyImport,
  }
}
