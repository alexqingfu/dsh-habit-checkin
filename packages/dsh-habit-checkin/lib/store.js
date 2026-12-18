/**
 * 成长打卡插件本地持久化存储层（纯 JSON 文件，零外部数据库依赖，原子写盘）。
 */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PlanParseError, buildCustomPlan, extractTemplates, extractUnitPrompts, humanizePlanForDisplay, localDateIso, parseMarkdownPlan } from './parser.js'
import { buildPlanBundle, parsePlanBundle } from './protocol.js'
import { computeStats, isValidIsoDate, resolveDayPlan } from './schedule.js'

export class PlanStoreError extends Error {
  constructor(message, code = 'plan-store-error', status = 400) {
    super(message)
    this.name = 'PlanStoreError'
    this.code = code
    this.status = status
  }
}

const VALID_MODES = new Set(['standard', 'busy', 'trip', 'pause'])
const VALID_STATUSES = new Set(['done', 'partial', 'rest'])
const SAMPLE_DIR = resolve(fileURLToPath(new URL('../samples', import.meta.url)))

/** 解析用户配置的目录路径（支持 ~ 与环境变量）。 */
export function resolveConfiguredDir(value, fallback) {
  const raw = String(value || '').trim()
  if (!raw) return fallback
  const expanded = raw.startsWith('~/') ? join(homedir(), raw.slice(2)) : raw
  return isAbsolute(expanded) ? expanded : resolve(expanded)
}

/** 插件默认数据目录：$DSH_HOME/dsh-habit-checkin 或 ~/.dsh/dsh-habit-checkin。 */
export function defaultDataDir() {
  const dshHome = process.env.DSH_HOME ? resolve(process.env.DSH_HOME) : join(homedir(), '.dsh')
  return join(dshHome, 'dsh-habit-checkin')
}

/** 原子写入 JSON，防止中断导致配置损坏。 */
async function writeJsonAtomic(filePath, value) {
  await mkdir(resolve(filePath, '..'), { recursive: true })
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
  await rename(tmp, filePath)
}

async function readJsonOrNull(filePath) {
  try {
    const raw = await readFile(filePath, 'utf8')
    return JSON.parse(raw)
  } catch (err) {
    if (err && err.code === 'ENOENT') return null
    throw err
  }
}

function indexPath(dataDir) {
  return join(dataDir, 'plans-index.json')
}

function planDir(dataDir, planId) {
  if (!planId || /[/\\]|\.\./.test(String(planId))) {
    throw new PlanStoreError('无效的计划 ID。', 'invalid-plan-id', 400)
  }
  return join(dataDir, 'plans', String(planId))
}

function sanitizeFilename(name) {
  return String(name || 'plan')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '-')
    .slice(0, 64)
}

async function readIndex(dataDir) {
  const idx = await readJsonOrNull(indexPath(dataDir))
  if (!idx || !Array.isArray(idx.plans)) {
    return { activePlanId: '', plans: [] }
  }
  return idx
}

async function saveIndex(dataDir, idx) {
  await writeJsonAtomic(indexPath(dataDir), idx)
}

async function loadPlanAndRecord(dataDir, planId) {
  const dir = planDir(dataDir, planId)
  const rawPlan = await readJsonOrNull(join(dir, 'plan.json'))
  if (!rawPlan) {
    throw new PlanStoreError('找不到这个计划，可能已被移除。', 'plan-not-found', 404)
  }
  // 自动为旧版已导入的 Markdown 计划补全模板与题目卡，不改动用户的打卡记录
  if (rawPlan.hasSource && !Array.isArray(rawPlan.templates)) {
    try {
      const src = await readFile(join(dir, 'source.md'), 'utf8')
      rawPlan.templates = extractTemplates(src)
      const prompts = extractUnitPrompts(src)
      if (Array.isArray(rawPlan.units)) {
        rawPlan.units = rawPlan.units.map((u) => ({ ...u, ...(prompts[u.code] || {}) }))
      }
      await writeJsonAtomic(join(dir, 'plan.json'), rawPlan)
    } catch {
      rawPlan.templates = []
    }
  }
  const plan = humanizePlanForDisplay(rawPlan)
  const record = (await readJsonOrNull(join(dir, 'records.json'))) || {
    planId: plan.id,
    startDate: plan.startDate,
    mode: plan.defaultMode || 'standard',
    completedUnits: [],
    checkins: {},
    aiGuides: {},
    aiReviews: {},
    updatedAt: plan.createdAt,
  }
  return { plan, record, dir }
}

/** 供 AI 拆解与点评模块读取指定计划（留空时取当前激活计划）。 */
export async function loadPlanBundleForCoach(dataDir, planId) {
  const { activePlanId } = await listPlans(dataDir)
  const targetId = planId || activePlanId
  if (!targetId) {
    throw new PlanStoreError('请先导入或新建一份提升计划。', 'no-active-plan', 404)
  }
  return loadPlanAndRecord(dataDir, targetId)
}

/** 保存某日的 AI 实操拆解指南并返回最新仪表盘。 */
export async function saveAiGuide(dataDir, planId, dateInput, guideEntry) {
  const { plan, record, dir } = await loadPlanAndRecord(dataDir, planId)
  const date = isValidIsoDate(dateInput) ? dateInput : localDateIso()
  if (!record.aiGuides || typeof record.aiGuides !== 'object') record.aiGuides = {}
  record.aiGuides[date] = guideEntry
  record.updatedAt = new Date().toISOString()
  await writeJsonAtomic(join(dir, 'records.json'), record)
  await syncSummaryInIndex(dataDir, plan, record, false)
  return getPlanDashboard(dataDir, planId, date)
}

/** 保存某日的 AI 草稿点评并返回最新仪表盘。 */
export async function saveAiReview(dataDir, planId, dateInput, reviewEntry) {
  const { plan, record, dir } = await loadPlanAndRecord(dataDir, planId)
  const date = isValidIsoDate(dateInput) ? dateInput : localDateIso()
  if (!record.aiReviews || typeof record.aiReviews !== 'object') record.aiReviews = {}
  record.aiReviews[date] = reviewEntry
  record.updatedAt = new Date().toISOString()
  await writeJsonAtomic(join(dir, 'records.json'), record)
  await syncSummaryInIndex(dataDir, plan, record, false)
  return getPlanDashboard(dataDir, planId, date)
}

/** 根据完整计划与打卡记录生成轻量列表摘要项。 */
function buildPlanSummary(plan, record, todayIso) {
  const stats = computeStats(plan, record, todayIso)
  const todayEntry = record?.checkins?.[todayIso]
  return {
    id: plan.id,
    kind: plan.kind,
    title: plan.title,
    subtitle: plan.subtitle || '',
    startDate: record.startDate || plan.startDate,
    mode: record.mode || plan.defaultMode || 'standard',
    totalUnits: stats.totalUnitCount,
    completedUnits: stats.completedUnitCount,
    completionRate: stats.completionRate,
    totalCheckinDays: stats.totalCheckinDays,
    currentStreak: stats.currentStreak,
    totalMinutes: stats.totalMinutes,
    todayChecked: Boolean(todayEntry && (todayEntry.status === 'done' || todayEntry.status === 'partial')),
    hasSource: Boolean(plan.hasSource),
    importedFrom: plan.importedFrom || 'manual',
    createdAt: plan.createdAt,
    updatedAt: record.updatedAt || plan.createdAt,
  }
}

async function syncSummaryInIndex(dataDir, plan, record, makeActive = false) {
  const idx = await readIndex(dataDir)
  const summary = buildPlanSummary(plan, record, localDateIso())
  const exists = idx.plans.some((p) => p.id === plan.id)
  idx.plans = exists
    ? idx.plans.map((p) => (p.id === plan.id ? summary : p))
    : [summary, ...idx.plans]
  if (makeActive || !idx.activePlanId) {
    idx.activePlanId = plan.id
  }
  await saveIndex(dataDir, idx)
  return { idx, summary }
}

/** 列出全部计划摘要与当前激活计划 ID。 */
export async function listPlans(dataDir) {
  const idx = await readIndex(dataDir)
  const todayIso = localDateIso()
  const refreshed = []
  for (const item of idx.plans) {
    try {
      const { plan, record } = await loadPlanAndRecord(dataDir, item.id)
      refreshed.push(buildPlanSummary(plan, record, todayIso))
    } catch {
      // 跳过已缺失目录
    }
  }
  const activePlanId = refreshed.some((p) => p.id === idx.activePlanId)
    ? idx.activePlanId
    : (refreshed[0]?.id || '')
  return { activePlanId, plans: refreshed }
}

/** 获取指定计划的完整仪表盘（今日任务 + 统计 + 热力图 + 路线图）。 */
export async function getPlanDashboard(dataDir, planId, dateInput) {
  const { activePlanId, plans } = await listPlans(dataDir)
  const targetId = planId || activePlanId
  if (!targetId) {
    return { activePlanId: '', plans, dashboard: null }
  }
  const { plan, record } = await loadPlanAndRecord(dataDir, targetId)
  const todayIso = localDateIso()
  const targetDate = isValidIsoDate(dateInput) ? dateInput : todayIso
  const dayPlan = resolveDayPlan(plan, record, targetDate)
  const stats = computeStats(plan, record, todayIso)
  return {
    activePlanId: targetId,
    plans,
    dashboard: {
      plan,
      record: {
        startDate: record.startDate || plan.startDate,
        mode: record.mode || plan.defaultMode || 'standard',
        completedUnits: Array.isArray(record.completedUnits) ? record.completedUnits : [],
        updatedAt: record.updatedAt,
      },
      dayPlan,
      stats,
    },
  }
}

/** 内部保存新计划并写入索引。 */
async function persistNewPlan(dataDir, parsedPlan, meta = {}) {
  const id = `plan-${randomUUID().slice(0, 8)}`
  const now = new Date().toISOString()
  const plan = {
    id,
    ...parsedPlan,
    hasSource: Boolean(meta.sourceText),
    importedFrom: meta.importedFrom || 'markdown',
    sourceFilename: meta.filename || '',
    createdAt: now,
  }
  const initial = meta.initialProgress || null
  const record = {
    planId: id,
    startDate: initial?.startDate || plan.startDate,
    mode: VALID_MODES.has(initial?.mode) ? initial.mode : (plan.defaultMode || 'standard'),
    completedUnits: Array.isArray(initial?.completedUnits) ? initial.completedUnits : [],
    checkins: initial?.checkins && typeof initial.checkins === 'object' ? initial.checkins : {},
    updatedAt: now,
  }

  const dir = planDir(dataDir, id)
  await mkdir(dir, { recursive: true })
  await writeJsonAtomic(join(dir, 'plan.json'), plan)
  await writeJsonAtomic(join(dir, 'records.json'), record)
  if (meta.sourceText) {
    await writeFile(join(dir, 'source.md'), String(meta.sourceText), 'utf8')
  }

  const { summary } = await syncSummaryInIndex(dataDir, plan, record, true)
  const dash = await getPlanDashboard(dataDir, id)
  return { plan, summary, ...dash }
}

/** 从文本或文件 Buffer 导入新计划（自动识别 .habit-plan.json 分享包 与 .md/.txt 文档）。 */
export async function importPlanFromContent(dataDir, { filename = 'plan.md', text = '', dataBase64 = '', keepProgress = false, startDate = '' }) {
  let content = String(text || '')
  if (!content && dataBase64) {
    const buf = Buffer.from(String(dataBase64), 'base64')
    if (!buf.byteLength) {
      throw new PlanStoreError('上传的文件内容为空。', 'empty-upload', 400)
    }
    content = buf.toString('utf8')
  }
  if (!content.trim()) {
    throw new PlanStoreError('没有收到计划内容，请上传 .md / .txt / .json 文件或粘贴计划文本。', 'missing-content', 400)
  }

  const lower = String(filename || '').toLowerCase()
  const looksLikeJson = lower.endsWith('.json') || content.trim().startsWith('{')

  if (looksLikeJson) {
    const unpacked = parsePlanBundle(content, { keepProgress, startDate })
    return persistNewPlan(dataDir, unpacked.plan, {
      filename,
      importedFrom: unpacked.importedWithProgress ? 'bundle-snapshot' : 'bundle-template',
      initialProgress: unpacked.initialProgress,
    })
  }

  const parsed = parseMarkdownPlan(content, {
    filename,
    startDate: isValidIsoDate(startDate) ? startDate : undefined,
  })
  return persistNewPlan(dataDir, parsed, {
    filename,
    importedFrom: 'markdown',
    sourceText: content,
  })
}

/** 按本地绝对路径直接导入计划文件（供 Agent 工具和初始化使用）。 */
export async function importPlanFromPath(dataDir, filePath, options = {}) {
  const abs = resolveConfiguredDir(filePath, '')
  if (!abs) {
    throw new PlanStoreError('请提供有效的文件路径。', 'missing-file-path', 400)
  }
  let content
  try {
    content = await readFile(abs, 'utf8')
  } catch (err) {
    throw new PlanStoreError(`无法读取文件 ${abs}：${err?.message || err}`, 'read-file-failed', 400)
  }
  return importPlanFromContent(dataDir, {
    filename: basename(abs),
    text: content,
    keepProgress: Boolean(options.keepProgress),
    startDate: options.startDate || '',
  })
}

/** 一键导入内置公开示例模板（方便新用户直接试用）。 */
export async function importSamplePlan(dataDir, sampleName = 'sample-52w-general.md') {
  const safeName = basename(String(sampleName || 'sample-52w-general.md'))
  const samplePath = join(SAMPLE_DIR, safeName)
  return importPlanFromPath(dataDir, samplePath, { startDate: localDateIso() })
}

/** 通过表单自定义创建新计划。 */
export async function createCustomPlan(dataDir, input) {
  const parsed = buildCustomPlan(input)
  return persistNewPlan(dataDir, parsed, {
    filename: '',
    importedFrom: 'custom',
  })
}

/** 切换当前激活计划。 */
export async function setActivePlan(dataDir, planId) {
  await loadPlanAndRecord(dataDir, planId)
  const idx = await readIndex(dataDir)
  idx.activePlanId = planId
  await saveIndex(dataDir, idx)
  return getPlanDashboard(dataDir, planId)
}

/** 保存或更新某一天的打卡记录。 */
export async function saveCheckin(dataDir, planId, payload = {}) {
  const { plan, record, dir } = await loadPlanAndRecord(dataDir, planId)
  const date = isValidIsoDate(payload.date) ? payload.date : localDateIso()
  const dayPlan = resolveDayPlan(plan, record, date)

  const completedTaskIds = Array.isArray(payload.completedTaskIds)
    ? Array.from(new Set(payload.completedTaskIds.map((x) => String(x)).filter(Boolean)))
    : (Array.isArray(record.checkins?.[date]?.completedTaskIds) ? record.checkins[date].completedTaskIds : [])

  let status = String(payload.status || '').trim()
  if (!VALID_STATUSES.has(status)) {
    status = completedTaskIds.length >= Math.max(1, dayPlan.tasks.length)
      ? 'done'
      : completedTaskIds.length > 0
        ? 'partial'
        : 'done'
  }

  const minutesRaw = payload.minutes !== undefined && payload.minutes !== ''
    ? Number(payload.minutes)
    : (status === 'rest' ? 0 : dayPlan.targetMinutes)
  const minutes = status === 'rest'
    ? 0
    : (Number.isFinite(minutesRaw) ? Math.max(0, Math.min(1440, Math.round(minutesRaw))) : 0)
  const note = String(payload.note ?? '').trim().slice(0, 2000)
  const unitCode = String(payload.unitCode || dayPlan.unit?.code || '')

  const now = new Date().toISOString()
  if (!record.checkins || typeof record.checkins !== 'object') {
    record.checkins = {}
  }
  record.checkins[date] = {
    date,
    status,
    minutes,
    completedTaskIds,
    note,
    unitCode,
    mode: record.mode || plan.defaultMode || 'standard',
    updatedAt: now,
  }
  if (plan.kind === 'daily' && status === 'done' && unitCode) {
    const set = new Set(Array.isArray(record.completedUnits) ? record.completedUnits : [])
    set.add(unitCode)
    record.completedUnits = Array.from(set)
  }
  record.updatedAt = now

  await writeJsonAtomic(join(dir, 'records.json'), record)
  await syncSummaryInIndex(dataDir, plan, record, false)
  const dash = await getPlanDashboard(dataDir, planId, date)
  return { checkin: record.checkins[date], ...dash }
}

/** 撤销某一天的打卡记录。 */
export async function deleteCheckin(dataDir, planId, dateInput) {
  const { plan, record, dir } = await loadPlanAndRecord(dataDir, planId)
  const date = isValidIsoDate(dateInput) ? dateInput : localDateIso()
  if (record.checkins && record.checkins[date]) {
    delete record.checkins[date]
    record.updatedAt = new Date().toISOString()
    await writeJsonAtomic(join(dir, 'records.json'), record)
    await syncSummaryInIndex(dataDir, plan, record, false)
  }
  return getPlanDashboard(dataDir, planId, date)
}

/** 标记或取消标记某个周次/天数完成验收。 */
export async function toggleUnitComplete(dataDir, planId, unitCode, completed, dateInput) {
  const { plan, record, dir } = await loadPlanAndRecord(dataDir, planId)
  const code = String(unitCode || '').trim()
  if (!code) {
    throw new PlanStoreError('请指定要标记的周次或天数编号。', 'missing-unit-code', 400)
  }
  const exists = (plan.units || []).some((u) => u.code === code)
  if (!exists) {
    throw new PlanStoreError(`计划里没有编号为 ${code} 的阶段单元。`, 'unknown-unit-code', 404)
  }
  const set = new Set(Array.isArray(record.completedUnits) ? record.completedUnits : [])
  const nextVal = completed === undefined ? !set.has(code) : Boolean(completed)
  if (nextVal) set.add(code)
  else set.delete(code)

  record.completedUnits = Array.from(set)
  record.updatedAt = new Date().toISOString()
  await writeJsonAtomic(join(dir, 'records.json'), record)
  await syncSummaryInIndex(dataDir, plan, record, false)
  return getPlanDashboard(dataDir, planId, dateInput)
}

/** 更新计划运行设置（起始日期、当前模式、名称、副标题）。 */
export async function updatePlanSettings(dataDir, planId, patch = {}) {
  const { plan, record, dir } = await loadPlanAndRecord(dataDir, planId)
  let planChanged = false
  let recordChanged = false

  if (patch.title !== undefined) {
    const nextTitle = String(patch.title).trim()
    if (!nextTitle) throw new PlanStoreError('计划标题不能为空。', 'empty-title', 400)
    plan.title = nextTitle
    planChanged = true
  }
  if (patch.subtitle !== undefined) {
    plan.subtitle = String(patch.subtitle).trim()
    planChanged = true
  }
  if (patch.startDate !== undefined) {
    const nextDate = String(patch.startDate).trim()
    if (!isValidIsoDate(nextDate)) {
      throw new PlanStoreError('开始日期格式必须为 YYYY-MM-DD。', 'invalid-start-date', 400)
    }
    record.startDate = nextDate
    plan.startDate = nextDate
    planChanged = true
    recordChanged = true
  }
  if (patch.mode !== undefined) {
    const nextMode = String(patch.mode).trim()
    if (!VALID_MODES.has(nextMode)) {
      throw new PlanStoreError('模式仅支持 standard / busy / trip / pause。', 'invalid-mode', 400)
    }
    record.mode = nextMode
    recordChanged = true
  }

  const now = new Date().toISOString()
  if (planChanged) {
    await writeJsonAtomic(join(dir, 'plan.json'), plan)
  }
  if (recordChanged || planChanged) {
    record.updatedAt = now
    await writeJsonAtomic(join(dir, 'records.json'), record)
    await syncSummaryInIndex(dataDir, plan, record, false)
  }
  return getPlanDashboard(dataDir, planId, patch.date)
}

/** 删除指定计划及其记录。 */
export async function deletePlan(dataDir, planId) {
  const { plan, dir } = await loadPlanAndRecord(dataDir, planId)
  await rm(dir, { recursive: true, force: true })
  const idx = await readIndex(dataDir)
  idx.plans = idx.plans.filter((p) => p.id !== planId)
  if (idx.activePlanId === planId) {
    idx.activePlanId = idx.plans[0]?.id || ''
  }
  await saveIndex(dataDir, idx)
  const next = await getPlanDashboard(dataDir, idx.activePlanId)
  return { deletedId: planId, deletedTitle: plan.title, ...next }
}

/** 导出标准分享包（模板或含进度），落盘到 exportDir 并返回 JSON 供浏览器下载。 */
export async function exportPlan(dataDir, exportDir, planId, mode = 'template') {
  const { plan, record } = await loadPlanAndRecord(dataDir, planId)
  const bundle = buildPlanBundle(plan, record, { mode })
  const suffix = mode === 'snapshot' ? 'progress' : 'template'
  const filename = `${sanitizeFilename(plan.title)}-${suffix}.habit-plan.json`
  await mkdir(exportDir, { recursive: true })
  const fullPath = join(exportDir, filename)
  await writeJsonAtomic(fullPath, bundle)
  return {
    path: fullPath,
    filename,
    mode,
    title: plan.title,
    bundle,
  }
}

/** 读取计划原始 Markdown 文本（如有）。 */
export async function getPlanSource(dataDir, planId) {
  const { plan, dir } = await loadPlanAndRecord(dataDir, planId)
  try {
    const source = await readFile(join(dir, 'source.md'), 'utf8')
    return { planId: plan.id, title: plan.title, source }
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return { planId: plan.id, title: plan.title, source: '' }
    }
    throw err
  }
}

export { PlanParseError }
