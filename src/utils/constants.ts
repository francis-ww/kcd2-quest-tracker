import type {
  FilterState,
  PlaythroughDifficulty,
  QuestCategory,
  QuestRegion,
  QuestStatus,
} from '../types/quest'

export const CATEGORY_ORDER: QuestCategory[] = [
  'Main Quest',
  'Side Quest',
  'Task',
]

export const CATEGORY_LABELS: Record<
  QuestCategory,
  { zh: string; short: string; en: string }
> = {
  'Main Quest': { zh: '主线任务', short: '主线', en: 'Main Quest' },
  'Side Quest': { zh: '支线任务', short: '支线', en: 'Side Quest' },
  Task: { zh: '事务与活动', short: '事务', en: 'Task' },
}

export const REGION_ORDER: QuestRegion[] = ['Trosky', 'Kuttenberg']

export const REGION_LABELS: Record<QuestRegion, { zh: string; en: string }> = {
  Trosky: { zh: '特罗斯基', en: 'Trosky' },
  Kuttenberg: { zh: '库滕贝格', en: 'Kuttenberg' },
  Unknown: { zh: '未知区域', en: 'Unknown' },
}

export const DLC_ORDER: string[] = [
  'Base Game',
  'Brushes with Death',
  'Legacy of the Forge',
  'Mysteria Ecclesiae',
  "The Lion's Crest",
]

export const DLC_LABELS: Record<string, { zh: string; short: string }> = {
  'Base Game': { zh: '游戏本体', short: '本体' },
  'Brushes with Death': { zh: '生死绘梦', short: '生死绘梦' },
  'Legacy of the Forge': { zh: '匠心永铸', short: '匠心永铸' },
  'Mysteria Ecclesiae': { zh: '教会之谜', short: '教会之谜' },
  "The Lion's Crest": { zh: '雄狮纹章', short: '雄狮纹章' },
}

export const STATUS_LABELS: Record<
  QuestStatus,
  { zh: string; en: string }
> = {
  todo: { zh: '未开始', en: 'Pending' },
  in_progress: { zh: '进行中', en: 'In Progress' },
  completed: { zh: '已完成', en: 'Completed' },
  skipped: { zh: '跳过/失败', en: 'Skipped' },
}

export const DIFFICULTY_META: Record<
  PlaythroughDifficulty,
  { zh: string; desc: string }
> = {
  normal: { zh: '普通周目', desc: '标准体验与剧情探索' },
  hardcore: { zh: '硬核模式', desc: '负面特质 / 无指南针挑战' },
  completionist: { zh: '全收集 / 奖杯', desc: '100% 全任务与成就达成' },
  custom: { zh: '自定义存档', desc: '分支测试或速通记录' },
}

export const QUICK_NOTE_TEMPLATES: string[] = [
  '待回访 / 先升级装备',
  '限时任务注意时间',
  '分支选择：',
  '关键奖励 / 掉落记录：',
  '前置条件 / 接取位置：',
]

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  category: 'ALL',
  taskSubcategory: 'ALL',
  region: 'ALL',
  dlc: 'ALL',
  status: 'ALL',
  onlyPonr: false,
  onlyWithNotes: false,
  groupBy: 'category',
  sortBy: 'default',
}
