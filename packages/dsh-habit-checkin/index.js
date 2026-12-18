import { join } from 'node:path'
import { generateDayGuide, getModelInfo, reviewDayDraft } from './lib/coach.js'
import {
  PlanParseError,
  PlanStoreError,
  createCustomPlan,
  defaultDataDir,
  deleteCheckin,
  deletePlan,
  exportPlan,
  getPlanDashboard,
  getPlanSource,
  importPlanFromContent,
  importPlanFromPath,
  importSamplePlan,
  listPlans,
  resolveConfiguredDir,
  saveCheckin,
  setActivePlan,
  toggleUnitComplete,
  updatePlanSettings,
} from './lib/store.js'

export const name = 'dsh-habit-checkin'
export const inject = ['webServer']

const ROUTE_PREFIX = '/api/dsh-habit-checkin'
const MAX_BODY_BYTES = 16 * 1024 * 1024

/** 生成零依赖、兼容 Cordis Standard Schema v1 与 Schemastery 序列化的配置定义。 */
function createStringConfigSchema(vendor, definitions) {
  const entries = Object.entries(definitions)
  const fields = {}
  const dictIds = {}
  const refs = {}
  entries.forEach(([key, info], idx) => {
    const id = idx + 1
    const node = {
      type: 'string',
      meta: { default: info.default ?? '', description: info.description ?? '' },
    }
    fields[key] = node
    dictIds[key] = id
    refs[id] = node
  })
  const rootId = entries.length + 1
  refs[rootId] = { type: 'object', meta: { default: {} }, dict: dictIds }
  return {
    uid: rootId,
    refs,
    type: 'object',
    dict: fields,
    meta: { default: {} },
    toJSON() {
      return { uid: rootId, refs }
    },
    '~standard': {
      version: 1,
      vendor,
      validate(value) {
        if (value !== undefined && (value === null || typeof value !== 'object' || Array.isArray(value))) {
          return { issues: [{ message: '插件配置必须是对象。' }] }
        }
        const src = value || {}
        const resolved = { ...src }
        for (const [key, info] of entries) {
          if (src[key] !== undefined && typeof src[key] !== 'string') {
            return { issues: [{ path: [key], message: `${key} 必须是字符串。` }] }
          }
          resolved[key] = typeof src[key] === 'string' ? src[key] : (info.default ?? '')
        }
        return { value: resolved }
      },
    },
  }
}

export const Config = createStringConfigSchema('dsh-habit-checkin', {
  dataDir: {
    default: '',
    description: '提升计划与打卡记录的本地保存目录。留空默认使用 DSH_HOME/dsh-habit-checkin。',
  },
  exportDir: {
    default: '',
    description: '计划分享包（.habit-plan.json）的默认导出目录。留空使用数据目录下的 exports。',
  },
  provider: {
    default: '',
    description: '选填。AI 拆解步骤与点评草稿使用的模型路由；留空默认跟随 DSH 当前所选模型。',
  },
  model: {
    default: '',
    description: '选填。AI 拆解步骤与点评草稿使用的模型 ID；留空默认跟随 DSH 当前所选模型。',
  },
  reasoningEffort: {
    default: '',
    description: '选填。AI 拆解与点评的推理档位；留空跟随默认选择。',
  },
})

function sendJson(res, status, value) {
  if (res.headersSent) return
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

async function readJsonBody(req) {
  const declared = Number(req.headers?.['content-length'] || 0)
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    const err = new Error('上传的文件过大，请控制在 16 MB 以内。')
    err.status = 413
    throw err
  }
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      const err = new Error('上传的文件过大，请控制在 16 MB 以内。')
      err.status = 413
      throw err
    }
    chunks.push(chunk)
  }
  if (!size) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const err = new Error('请求内容不是有效的 JSON。')
    err.status = 400
    throw err
  }
}

function actionFromRequest(req) {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname
  return pathname.startsWith(`${ROUTE_PREFIX}/`)
    ? pathname.slice(ROUTE_PREFIX.length + 1).replace(/\/+$/, '')
    : ''
}

export class CheckinRouter {
  constructor(ctx, config) {
    this.ctx = ctx
    this.config = config || {}
    this.dataDir = resolveConfiguredDir(this.config.dataDir, defaultDataDir())
    this.exportDir = resolveConfiguredDir(this.config.exportDir, join(this.dataDir, 'exports'))
  }

  async handle(req, res) {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: '仅支持 POST 请求。' })
      return
    }
    const action = actionFromRequest(req)
    try {
      const payload = await readJsonBody(req)
      const result = await this.dispatch(action, payload || {})
      sendJson(res, 200, { ok: true, ...result })
    } catch (error) {
      const isKnown = error instanceof PlanStoreError || error instanceof PlanParseError
      const status = Number(error?.status) || (isKnown ? 400 : 500)
      sendJson(res, status, {
        ok: false,
        error: String(error?.message || error),
        code: error?.code || 'habit-checkin-error',
      })
    }
  }

  async dispatch(action, payload = {}) {
    switch (action) {
      case 'plans':
        return {
          ...(await listPlans(this.dataDir)),
          exportDir: this.exportDir,
        }
      case 'dashboard':
        return {
          ...(await getPlanDashboard(this.dataDir, payload.planId, payload.date)),
          exportDir: this.exportDir,
          modelInfo: getModelInfo(this.ctx, this.config),
        }
      case 'activate':
        return setActivePlan(this.dataDir, payload.planId)
      case 'import':
        return importPlanFromContent(this.dataDir, {
          filename: payload.filename,
          text: payload.text,
          dataBase64: payload.dataBase64,
          keepProgress: Boolean(payload.keepProgress),
          startDate: payload.startDate,
        })
      case 'import-path':
        return importPlanFromPath(this.dataDir, payload.filePath, {
          keepProgress: Boolean(payload.keepProgress),
          startDate: payload.startDate,
        })
      case 'import-sample':
        return importSamplePlan(this.dataDir, payload.sampleName)
      case 'create':
        return createCustomPlan(this.dataDir, payload)
      case 'checkin/save':
        return saveCheckin(this.dataDir, payload.planId, payload)
      case 'checkin/delete':
        return deleteCheckin(this.dataDir, payload.planId, payload.date)
      case 'unit/toggle':
        return toggleUnitComplete(this.dataDir, payload.planId, payload.unitCode, payload.completed, payload.date)
      case 'settings/update':
        return updatePlanSettings(this.dataDir, payload.planId, payload)
      case 'export':
        return exportPlan(this.dataDir, this.exportDir, payload.planId, payload.mode)
      case 'source':
        return getPlanSource(this.dataDir, payload.planId)
      case 'coach/guide':
        return {
          ...(await generateDayGuide(this.ctx, this.config, this.dataDir, payload)),
          modelInfo: getModelInfo(this.ctx, this.config),
        }
      case 'coach/review':
        return {
          ...(await reviewDayDraft(this.ctx, this.config, this.dataDir, payload)),
          modelInfo: getModelInfo(this.ctx, this.config),
        }
      case 'delete':
        return deletePlan(this.dataDir, payload.planId)
      default:
        throw new PlanStoreError(`不支持的操作：${action}`, 'unknown-action', 404)
    }
  }
}

/** 构造供 DSH 会话 Agent 直接调用的成长打卡工具，与前端 UI 共用同一套读写逻辑。 */
function createCheckinTool(router) {
  return {
    name: 'habit_checkin',
    description:
      '管理成长打卡插件的提升计划与每日打卡：列出全部计划、查看今日任务与统计仪表盘、保存或撤销某日打卡、按本地路径导入 Markdown 或 .habit-plan.json 分享包、创建自定义计划、切换周模式或起始日期、标记某周/某天达成、导出可分享给别人的计划包或删除计划。',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'list_plans',
            'get_dashboard',
            'import_file',
            'create_plan',
            'save_checkin',
            'delete_checkin',
            'toggle_unit',
            'update_settings',
            'set_active',
            'export_plan',
            'delete_plan',
            'generate_guide',
            'review_draft',
          ],
          description: '要执行的打卡插件操作。',
        },
        plan_id: {
          type: 'string',
          description: '目标计划 ID；留空时 get_dashboard 默认使用当前激活计划。',
        },
        date: {
          type: 'string',
          description: '目标日期 YYYY-MM-DD；留空默认今天。',
        },
        status: {
          type: 'string',
          enum: ['done', 'partial', 'rest'],
          description: '打卡状态：done（完成）、partial（部分完成）、rest（休息/跳过）。',
        },
        minutes: {
          type: 'number',
          description: '实际投入分钟数。',
        },
        completed_task_ids: {
          type: 'array',
          items: { type: 'string' },
          description: '勾选完成的今日任务 ID 列表。',
        },
        note: {
          type: 'string',
          description: '今日一句话心得或交付物摘要。',
        },
        user_context: {
          type: 'string',
          description: '选填。调用 generate_guide 时补充你手头的具体项目、资料或卡点，让拆解更贴合当下。',
        },
        draft: {
          type: 'string',
          description: '调用 review_draft 时提交的独立初稿或今日产出正文。',
        },
        file_path: {
          type: 'string',
          description: '本地 Markdown 或 .habit-plan.json 文件路径（用于 import_file）。',
        },
        keep_progress: {
          type: 'boolean',
          description: '导入含进度分享包时是否保留原打卡记录，默认 false（按空白计划从头打卡）。',
        },
        start_date: {
          type: 'string',
          description: '计划起始日期 YYYY-MM-DD。',
        },
        mode: {
          type: 'string',
          enum: ['standard', 'busy', 'trip', 'pause'],
          description: '周计划模式（standard/busy/trip/pause）。',
        },
        export_mode: {
          type: 'string',
          enum: ['template', 'snapshot'],
          description: '导出模式：template（纯模板，不含个人打卡记录）或 snapshot（含完整打卡记录）。',
        },
        unit_code: {
          type: 'string',
          description: '要标记完成的周次或天数编号（如 P01 / D01）。',
        },
        completed: {
          type: 'boolean',
          description: '单元完成状态（用于 toggle_unit）。',
        },
        title: {
          type: 'string',
          description: '计划名称（用于 create_plan 或 update_settings）。',
        },
        subtitle: {
          type: 'string',
          description: '计划副标题。',
        },
        kind: {
          type: 'string',
          enum: ['habit', 'daily', 'weekly'],
          description: '新建自定义计划的类型。',
        },
        items: {
          type: 'array',
          items: { type: 'string' },
          description: '新建自定义计划的行动项列表。',
        },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          action: { type: 'string' },
          summary: { type: 'string' },
          dataJson: { type: 'string' },
        },
        required: ['ok', 'action', 'summary', 'dataJson'],
        additionalProperties: false,
      },
      render: (_args, value) => [{
        type: 'text',
        text: `${value.summary}\n${value.dataJson}`,
      }],
    },
    async execute(args) {
      const action = String(args?.action || '')
      let result
      let summary = ''
      switch (action) {
        case 'list_plans':
          result = await router.dispatch('plans', {})
          summary = `当前共有 ${result.plans.length} 份提升计划。`
          break
        case 'get_dashboard':
          result = await router.dispatch('dashboard', { planId: args?.plan_id, date: args?.date })
          summary = result.dashboard
            ? `已读取《${result.dashboard.plan.title}》${result.dashboard.dayPlan.date} 的任务与统计。`
            : '当前还没有导入任何提升计划。'
          break
        case 'import_file':
          result = await router.dispatch('import-path', {
            filePath: args?.file_path,
            keepProgress: args?.keep_progress,
            startDate: args?.start_date,
          })
          summary = `已导入提升计划《${result.plan.title}》（${result.plan.kind}，${result.plan.units.length || result.plan.dailyHabits.length} 项）。`
          break
        case 'create_plan':
          result = await router.dispatch('create', {
            title: args?.title,
            subtitle: args?.subtitle,
            kind: args?.kind,
            startDate: args?.start_date,
            items: args?.items,
          })
          summary = `已创建计划《${result.plan.title}》。`
          break
        case 'save_checkin':
          result = await router.dispatch('checkin/save', {
            planId: args?.plan_id,
            date: args?.date,
            status: args?.status,
            minutes: args?.minutes,
            completedTaskIds: args?.completed_task_ids,
            note: args?.note,
          })
          summary = `已保存 ${result.checkin.date} 的打卡记录（${result.checkin.status}，${result.checkin.minutes} 分钟）。`
          break
        case 'delete_checkin':
          result = await router.dispatch('checkin/delete', {
            planId: args?.plan_id,
            date: args?.date,
          })
          summary = `已撤销 ${args?.date || '今日'} 的打卡记录。`
          break
        case 'toggle_unit':
          result = await router.dispatch('unit/toggle', {
            planId: args?.plan_id,
            unitCode: args?.unit_code,
            completed: args?.completed,
          })
          summary = `已更新 ${args?.unit_code} 的验收状态。`
          break
        case 'update_settings':
          result = await router.dispatch('settings/update', {
            planId: args?.plan_id,
            title: args?.title,
            subtitle: args?.subtitle,
            startDate: args?.start_date,
            mode: args?.mode,
            date: args?.date,
          })
          summary = '已更新计划设置。'
          break
        case 'set_active':
          result = await router.dispatch('activate', { planId: args?.plan_id })
          summary = `已切换到计划 ${args?.plan_id}。`
          break
        case 'export_plan': {
          const exported = await router.dispatch('export', {
            planId: args?.plan_id,
            mode: args?.export_mode || 'template',
          })
          result = {
            path: exported.path,
            filename: exported.filename,
            mode: exported.mode,
            title: exported.title,
          }
          summary = `已导出计划包：${exported.path}`
          break
        }
        case 'delete_plan':
          result = await router.dispatch('delete', { planId: args?.plan_id })
          summary = `已移除计划《${result.deletedTitle}》。`
          break
        case 'generate_guide':
          result = await router.dispatch('coach/guide', {
            planId: args?.plan_id,
            date: args?.date,
            userContext: args?.user_context,
          })
          summary = `已生成 ${args?.date || '今日'} 的具体实操拆解（共 ${result.guide.steps.length} 步）。`
          break
        case 'review_draft':
          result = await router.dispatch('coach/review', {
            planId: args?.plan_id,
            date: args?.date,
            draft: args?.draft,
          })
          summary = `已完成 ${args?.date || '今日'} 草稿的反方点评。`
          break
        default:
          throw new PlanStoreError(`不支持的操作：${action}`, 'unknown-action', 400)
      }
      return {
        ok: true,
        action,
        summary,
        dataJson: JSON.stringify(result, null, 2),
      }
    },
  }
}

export function apply(ctx, config) {
  const router = new CheckinRouter(ctx, config)
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler: (req, res) => router.handle(req, res) }),
    'dsh-habit-checkin: routes',
  )
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], (sub) => {
      sub.effect(() => sub.tools.register(createCheckinTool(router)), 'dsh-habit-checkin: tool')
    })
  } else {
    const tools = ctx.get('tools')
    if (tools && typeof tools.register === 'function') {
      ctx.effect(() => tools.register(createCheckinTool(router)), 'dsh-habit-checkin: tool')
    }
  }
}
