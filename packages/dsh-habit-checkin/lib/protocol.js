/**
 * 标准提升计划分享包协议 (.habit-plan.json v1)。
 * 支持导出两类包：
 * - template：纯计划模板（自动剥离个人打卡记录、笔记与本地路径），方便发给别人直接导入打卡。
 * - snapshot：完整进度包（含计划结构 + 打卡记录 + 完成状态），方便换机迁移或让别人参考你的记录。
 */

import { PlanParseError, defaultModes, defaultWeeklyRhythm, localDateIso } from './parser.js'

export const BUNDLE_FORMAT = 'dsh-habit-checkin/plan-bundle'
export const BUNDLE_SCHEMA_VERSION = 1

/** 生成分享包对象。 */
export function buildPlanBundle(plan, record, options = {}) {
  const mode = options.mode === 'snapshot' ? 'snapshot' : 'template'
  const cleanPlan = {
    kind: plan.kind,
    title: plan.title,
    subtitle: plan.subtitle || '',
    description: plan.description || '',
    startDate: plan.startDate || localDateIso(),
    defaultMode: plan.defaultMode || 'standard',
    weeklyRhythm: plan.weeklyRhythm || defaultWeeklyRhythm(),
    modes: plan.modes || defaultModes(),
    templates: Array.isArray(plan.templates) ? plan.templates : [],
    phases: Array.isArray(plan.phases) ? plan.phases : [],
    units: Array.isArray(plan.units) ? plan.units : [],
    dailyHabits: Array.isArray(plan.dailyHabits) ? plan.dailyHabits : [],
  }

  const bundle = {
    format: BUNDLE_FORMAT,
    schemaVersion: BUNDLE_SCHEMA_VERSION,
    bundleType: mode,
    exportedAt: new Date().toISOString(),
    plan: cleanPlan,
  }

  if (mode === 'snapshot') {
    bundle.progress = {
      mode: record?.mode || cleanPlan.defaultMode || 'standard',
      startDate: record?.startDate || cleanPlan.startDate,
      completedUnits: Array.isArray(record?.completedUnits) ? record.completedUnits : [],
      checkins: record?.checkins && typeof record.checkins === 'object' ? record.checkins : {},
    }
  }

  return bundle
}

/** 校验并解包 .habit-plan.json 分享包。 */
export function parsePlanBundle(raw, options = {}) {
  let obj = raw
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw.replace(/^\uFEFF/, ''))
    } catch {
      throw new PlanParseError('这个 JSON 文件格式损坏，无法解析为计划包。', 'invalid-json-bundle', 400)
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new PlanParseError('计划包内容必须是 JSON 对象。', 'invalid-bundle-root', 400)
  }
  if (obj.format !== BUNDLE_FORMAT) {
    throw new PlanParseError(
      `这不是成长打卡插件的计划包（缺少 format: "${BUNDLE_FORMAT}"）。`,
      'unsupported-bundle-format',
      400,
    )
  }
  const srcPlan = obj.plan
  if (!srcPlan || typeof srcPlan !== 'object' || !String(srcPlan.title || '').trim()) {
    throw new PlanParseError('计划包缺少有效的 plan.title。', 'missing-bundle-plan', 400)
  }

  const kind = ['weekly', 'daily', 'habit'].includes(srcPlan.kind) ? srcPlan.kind : 'weekly'
  const units = Array.isArray(srcPlan.units) ? srcPlan.units : []
  const dailyHabits = Array.isArray(srcPlan.dailyHabits) ? srcPlan.dailyHabits : []
  if (kind !== 'habit' && units.length === 0) {
    throw new PlanParseError('计划包的任务列表为空，无法导入。', 'empty-bundle-units', 400)
  }
  if (kind === 'habit' && dailyHabits.length === 0) {
    throw new PlanParseError('习惯计划包缺少每日习惯列表。', 'empty-bundle-habits', 400)
  }

  const includeProgress = Boolean(options.keepProgress) && obj.bundleType === 'snapshot' && obj.progress && typeof obj.progress === 'object'
  const startDate = options.startDate && /^\d{4}-\d{2}-\d{2}$/.test(options.startDate)
    ? options.startDate
    : (includeProgress && /^\d{4}-\d{2}-\d{2}$/.test(String(obj.progress.startDate || ''))
        ? String(obj.progress.startDate)
        : (/^\d{4}-\d{2}-\d{2}$/.test(String(srcPlan.startDate || '')) ? String(srcPlan.startDate) : localDateIso()))

  const plan = {
    kind,
    title: String(srcPlan.title).trim(),
    subtitle: String(srcPlan.subtitle || '').trim(),
    description: String(srcPlan.description || '').trim(),
    startDate,
    defaultMode: String(srcPlan.defaultMode || 'standard'),
    weeklyRhythm: srcPlan.weeklyRhythm && typeof srcPlan.weeklyRhythm === 'object'
      ? srcPlan.weeklyRhythm
      : defaultWeeklyRhythm(),
    modes: srcPlan.modes && typeof srcPlan.modes === 'object'
      ? srcPlan.modes
      : defaultModes(),
    templates: Array.isArray(srcPlan.templates) ? srcPlan.templates : [],
    phases: Array.isArray(srcPlan.phases) ? srcPlan.phases : [],
    units,
    dailyHabits,
  }

  const initialProgress = includeProgress
    ? {
        mode: String(obj.progress.mode || plan.defaultMode || 'standard'),
        startDate,
        completedUnits: Array.isArray(obj.progress.completedUnits) ? obj.progress.completedUnits : [],
        checkins: obj.progress.checkins && typeof obj.progress.checkins === 'object' ? obj.progress.checkins : {},
      }
    : null

  return {
    bundleType: obj.bundleType === 'snapshot' ? 'snapshot' : 'template',
    importedWithProgress: Boolean(initialProgress),
    exportedAt: obj.exportedAt || null,
    plan,
    initialProgress,
  }
}
