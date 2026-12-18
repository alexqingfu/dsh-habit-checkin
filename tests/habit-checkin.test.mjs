import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { Config, apply } from '../packages/dsh-habit-checkin/index.js'
import { buildCustomPlan, parseMarkdownPlan } from '../packages/dsh-habit-checkin/lib/parser.js'
import { BUNDLE_FORMAT, buildPlanBundle, parsePlanBundle } from '../packages/dsh-habit-checkin/lib/protocol.js'
import { computeStats, resolveDayPlan } from '../packages/dsh-habit-checkin/lib/schedule.js'
import {
  createCustomPlan,
  deleteCheckin,
  deletePlan,
  exportPlan,
  getPlanDashboard,
  getPlanSource,
  importPlanFromContent,
  importSamplePlan,
  listPlans,
  saveCheckin,
  setActivePlan,
  toggleUnitComplete,
  updatePlanSettings,
} from '../packages/dsh-habit-checkin/lib/store.js'

const ROOT_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)))
const PKG_DIR = join(ROOT_DIR, 'packages', 'dsh-habit-checkin')
const ALEX_LOCAL_PLAN = '/Users/alexliu1/Desktop/个人文件/提升/Alex_52周个人提升计划_dsh执行版.md'

async function makeTempDir() {
  return mkdtemp(join(tmpdir(), 'dsh-habit-checkin-test-'))
}

function makeMockHost(dataDir, exportDir, mockLlmText = '') {
  let route = null
  let registeredTool = null
  const cleanups = []
  const ctx = {
    webServer: {
      register(r) {
        route = r
        return () => { route = null }
      },
    },
    get(key) {
      if (key === 'tools') {
        return {
          register(tool) {
            registeredTool = tool
            return () => { registeredTool = null }
          },
        }
      }
      if (key === 'agentDefaultModel') {
        return { currentSelection: () => ({ provider: 'mock-provider', model: 'mock-model' }) }
      }
      if (key === 'llm' && mockLlmText) {
        return {
          async *stream() {
            yield { type: 'text-delta', text: mockLlmText }
            yield { type: 'finish', reason: { kind: 'stop' } }
          },
        }
      }
      return undefined
    },
    effect(fn) {
      const cleanup = fn()
      if (typeof cleanup === 'function') cleanups.push(cleanup)
      return cleanup
    },
  }
  apply(ctx, { dataDir, exportDir })

  async function post(action, payload = {}) {
    const bodyStr = JSON.stringify(payload)
    const req = Readable.from([Buffer.from(bodyStr, 'utf8')])
    req.method = 'POST'
    req.url = `/api/dsh-habit-checkin/${action}`
    req.headers = { 'content-length': String(Buffer.byteLength(bodyStr)) }
    let status = 200
    let headers = {}
    let responseBody = ''
    const res = {
      headersSent: false,
      writeHead(code, h) {
        status = code
        headers = h
        this.headersSent = true
      },
      end(chunk) {
        responseBody += String(chunk || '')
      },
    }
    await route.handler(req, res)
    return { status, headers, body: JSON.parse(responseBody) }
  }

  return {
    post,
    getTool: () => registeredTool,
    dispose: () => cleanups.forEach((fn) => fn()),
  }
}

test('解析内置 12 周示例 Markdown 计划并完整还原节奏、模式与周表', async () => {
  const sampleMd = await readFile(join(PKG_DIR, 'samples', 'sample-52w-general.md'), 'utf8')
  const parsed = parseMarkdownPlan(sampleMd, { filename: 'sample-52w-general.md' })

  assert.equal(parsed.kind, 'weekly')
  assert.equal(parsed.startDate, '2027-01-11')
  assert.equal(parsed.units.length, 12)
  assert.equal(parsed.units[0].code, 'P01')
  assert.equal(parsed.units[11].code, 'P12')
  assert.equal(parsed.phases.length, 3)

  const sumMins = Object.values(parsed.weeklyRhythm).reduce((s, x) => s + x.minutes, 0)
  assert.equal(sumMins, 300)
  assert.equal(parsed.modes.busy.weeklyMinutes, 150)
  assert.equal(parsed.modes.trip.weeklyMinutes, 90)
  assert.equal(parsed.modes.pause.weeklyMinutes, 0)
})

test('若本机存在 Alex 52 周计划原稿，能零遗漏解析全部 P01-P52 与 420 分钟标准周', async (t) => {
  if (!existsSync(ALEX_LOCAL_PLAN)) {
    t.skip('非本机环境，跳过私有计划文件检查')
    return
  }
  const md = await readFile(ALEX_LOCAL_PLAN, 'utf8')
  const parsed = parseMarkdownPlan(md, { filename: 'Alex_52周个人提升计划_dsh执行版.md' })

  assert.equal(parsed.kind, 'weekly')
  assert.equal(parsed.title, 'Alex 的 52 周个人提升计划')
  assert.equal(parsed.startDate, '2027-01-11')
  assert.equal(parsed.units.length, 52)
  assert.equal(parsed.units[0].code, 'P01')
  assert.equal(parsed.units[51].code, 'P52')
  assert.equal(parsed.phases.length, 4)

  const sumMins = Object.values(parsed.weeklyRhythm).reduce((s, x) => s + x.minutes, 0)
  assert.equal(sumMins, 420)
  assert.equal(parsed.weeklyRhythm[1].minutes, 30)
  assert.equal(parsed.weeklyRhythm[7].minutes, 90)
  assert.equal(parsed.modes.busy.weeklyMinutes, 180)
  assert.equal(parsed.modes.trip.weeklyMinutes, 90)
  assert.ok(parsed.templates.length >= 6)
  // 面向用户的文案不应泄露内部编码（P01 / P01—P13 / 第 1.3 节），内部 code 仅作隐藏键
  assert.ok(parsed.units[0].promptCard && parsed.units[0].promptCard.includes('这个月，下一天工作时间最值得用在哪里'))
  assert.ok(!parsed.units[0].promptCard.startsWith('P01'))
  assert.ok(!parsed.units[0].action.includes('1.3'))
  assert.ok(parsed.units[0].action.includes('这个月，下一天工作时间最值得用在哪里'))
  assert.ok(!parsed.phases[0].name.includes('P01'))
  assert.ok(!parsed.units[2].acceptance.includes('P01'))
  assert.ok(parsed.units[2].acceptance.includes('第 1 周'))
})

test('支持多种不同格式的提升计划（每日表格、Day 标题、每日习惯清单、自定义新建）', () => {
  const habitMd = '# 晨间成长习惯\n- 英语口语跟读 20 分钟\n- 精读行业文章 30 分钟\n- 写 1 条复盘笔记 10 分钟\n'
  const habit = parseMarkdownPlan(habitMd)
  assert.equal(habit.kind, 'habit')
  assert.equal(habit.dailyHabits.length, 3)

  const dailyMd = '# 3 天 AI 实操冲刺\n## Day 1: 搭建工作流\n- 梳理高频任务\n- 写提示词模板\n### Day 2: 跑通自动化\n- 接入测试数据\n'
  const daily = parseMarkdownPlan(dailyMd)
  assert.equal(daily.kind, 'daily')
  assert.equal(daily.units.length, 2)
  assert.equal(daily.units[0].code, 'D01')
  assert.equal(daily.units[0].tasks.length, 2)

  // 自定义起始日期必须优先覆盖文档内的建议周期日期
  const customStartMd = '# 测试\n**建议周期 2027-01-11 至 2027-04-04**\n| P01 | 行动一 | 验收一 |\n'
  const overridden = parseMarkdownPlan(customStartMd, { startDate: '2026-12-20' })
  assert.equal(overridden.startDate, '2026-12-20')

  const custom = buildCustomPlan({
    title: '西语商务口语 4 周',
    kind: 'weekly',
    startDate: '2027-02-01',
    itemsText: '自我介绍与公司介绍 | 录一段 2 分钟音频\n渠道报价谈判 | 演练 3 轮异议处理',
  })
  assert.equal(custom.kind, 'weekly')
  assert.equal(custom.units.length, 2)
  assert.equal(custom.units[0].acceptance, '录一段 2 分钟音频')
})

test('日程计算与统计引擎：多模式任务生成、连击、16 周热力图与 14 天时长图', async () => {
  const sampleMd = await readFile(join(PKG_DIR, 'samples', 'sample-52w-general.md'), 'utf8')
  const plan = { id: 'p-1', ...parseMarkdownPlan(sampleMd) }
  const record = {
    startDate: '2027-01-11',
    mode: 'standard',
    completedUnits: ['P01'],
    checkins: {
      '2027-01-11': { date: '2027-01-11', status: 'done', minutes: 35, completedTaskIds: ['P01-rhythm'], unitCode: 'P01', note: '完成独立判断' },
      '2027-01-12': { date: '2027-01-12', status: 'done', minutes: 50, completedTaskIds: ['P01-rhythm'], unitCode: 'P01', note: '阅读两篇案例' },
      '2027-01-13': { date: '2027-01-13', status: 'partial', minutes: 25, completedTaskIds: ['P01-rhythm'], unitCode: 'P01', note: '手算半张表' },
    },
  }

  const mon = resolveDayPlan(plan, record, '2027-01-11')
  assert.equal(mon.unit.code, 'P01')
  assert.equal(mon.unit.displayLabel, '第 1 周')
  assert.equal(mon.unit.displayLabelEn, 'Week 1')
  assert.equal(mon.weekday, 1)
  assert.equal(mon.targetMinutes, 30)
  assert.ok(mon.playbook.steps.length >= 2)
  assert.equal(mon.tasks.length, mon.playbook.steps.length)
  assert.equal(mon.tasks[0].id, mon.playbook.steps[0].id)
  assert.ok(!mon.tasks.some((t) => /P\d{2}|第\s*\d+(?:\.\d+)*\s*节/.test(`${t.title} ${t.detail}`)))
  assert.ok(mon.playbook.matchedTemplate && mon.playbook.matchedTemplate.content.length > 20)
  assert.ok(mon.playbook.selfChecks.length >= 2)

  const upcoming = resolveDayPlan(plan, record, '2027-01-01')
  assert.equal(upcoming.scheduleState, 'upcoming')
  assert.equal(upcoming.daysUntilStart, 10)

  const busy = resolveDayPlan(plan, { ...record, mode: 'busy' }, '2027-01-13')
  assert.equal(busy.mode, 'busy')
  assert.ok(busy.tasks[0].title.includes('忙碌周'))

  const stats = computeStats(plan, record, '2027-01-13')
  assert.equal(stats.totalCheckinDays, 3)
  assert.equal(stats.currentStreak, 3)
  assert.equal(stats.bestStreak, 3)
  assert.equal(stats.totalMinutes, 110)
  assert.equal(stats.heatmap.length, 112)
  assert.equal(stats.recent14Days.length, 14)
  assert.equal(stats.completedUnitCount, 1)
  assert.equal(stats.completionRate, Math.round((1 / 12) * 100))
})

test('多计划共存、每日打卡、分享模板给别人导入且不泄露个人记录', async () => {
  const dirA = await makeTempDir()
  const dirB = await makeTempDir()
  const exportDir = join(dirA, 'exports')

  try {
    // 用户 A 导入两个不同计划
    const p1 = await importSamplePlan(dirA)
    const p2 = await createCustomPlan(dirA, {
      title: '每日阅读与写作',
      kind: 'habit',
      startDate: '2026-12-18',
      items: ['精读 30 分钟', '输出 300 字短评'],
    })

    const listed = await listPlans(dirA)
    assert.equal(listed.plans.length, 2)
    assert.equal(listed.activePlanId, p2.plan.id)

    // 切回第一个计划并打卡、标记 P01 达成
    await setActivePlan(dirA, p1.plan.id)
    await saveCheckin(dirA, p1.plan.id, {
      date: '2027-01-11',
      status: 'done',
      minutes: 40,
      note: '我的私密业务复盘笔记',
    })
    await toggleUnitComplete(dirA, p1.plan.id, 'P01', true)
    await updatePlanSettings(dirA, p1.plan.id, { mode: 'busy' })

    const src = await getPlanSource(dirA, p1.plan.id)
    assert.ok(src.source.includes('12 周职场能力跃迁'))

    // 1) 导出纯模板给用户 B：不应包含用户 A 的私密笔记与打卡记录
    const tplExport = await exportPlan(dirA, exportDir, p1.plan.id, 'template')
    assert.equal(tplExport.bundle.format, BUNDLE_FORMAT)
    assert.equal(tplExport.bundle.bundleType, 'template')
    assert.equal(tplExport.bundle.progress, undefined)
    assert.ok(!JSON.stringify(tplExport.bundle).includes('我的私密业务复盘笔记'))

    // 用户 B 导入模板并独立打卡
    const importedByB = await importPlanFromContent(dirB, {
      filename: tplExport.filename,
      text: JSON.stringify(tplExport.bundle),
      startDate: '2027-03-01',
    })
    assert.equal(importedByB.plan.units.length, 12)
    assert.equal(importedByB.dashboard.stats.totalCheckinDays, 0)
    assert.equal(importedByB.dashboard.record.startDate, '2027-03-01')

    await saveCheckin(dirB, importedByB.plan.id, {
      date: '2027-03-01',
      status: 'done',
      minutes: 30,
      note: '用户 B 的第一天打卡',
    })
    const dashB = await getPlanDashboard(dirB, importedByB.plan.id, '2027-03-01')
    assert.equal(dashB.dashboard.stats.totalCheckinDays, 1)

    // 2) 导出完整进度包并测试 keepProgress=false 与 keepProgress=true
    const snapExport = await exportPlan(dirA, exportDir, p1.plan.id, 'snapshot')
    assert.equal(snapExport.bundle.bundleType, 'snapshot')
    assert.ok(snapExport.bundle.progress.checkins['2027-01-11'])

    const parsedClean = parsePlanBundle(snapExport.bundle, { keepProgress: false })
    assert.equal(parsedClean.importedWithProgress, false)
    assert.equal(parsedClean.initialProgress, null)

    const parsedKeep = parsePlanBundle(snapExport.bundle, { keepProgress: true })
    assert.equal(parsedKeep.importedWithProgress, true)
    assert.equal(parsedKeep.initialProgress.completedUnits[0], 'P01')

    // 撤销打卡与删除计划
    await deleteCheckin(dirA, p1.plan.id, '2027-01-11')
    const afterUndo = await getPlanDashboard(dirA, p1.plan.id, '2027-01-11')
    assert.equal(afterUndo.dashboard.dayPlan.checkin, null)

    const afterDel = await deletePlan(dirA, p2.plan.id)
    assert.equal(afterDel.plans.length, 1)
  } finally {
    await rm(dirA, { recursive: true, force: true })
    await rm(dirB, { recursive: true, force: true })
  }
})

test('Host HTTP 路由与 Agent 工具共享同一套状态，错误输入明确拒绝', async () => {
  const dir = await makeTempDir()
  const host = makeMockHost(dir, join(dir, 'exports'))

  try {
    // 校验 Config schema
    const validCfg = Config['~standard'].validate({ dataDir: dir })
    assert.equal(validCfg.value.dataDir, dir)
    const badCfg = Config['~standard'].validate({ dataDir: 123 })
    assert.ok(badCfg.issues?.length > 0)

    // 通过 Agent 工具新建计划
    const tool = host.getTool()
    assert.equal(tool.name, 'habit_checkin')
    const created = await tool.execute({
      action: 'create_plan',
      title: '每日算法与架构',
      kind: 'habit',
      start_date: '2026-12-18',
      items: ['刷 1 道题', '读 1 篇设计文档'],
    })
    assert.equal(created.ok, true)
    const createdData = JSON.parse(created.dataJson)
    const planId = createdData.plan.id

    // 通过 HTTP 路由打卡
    const saved = await host.post('checkin/save', {
      planId,
      date: '2026-12-18',
      status: 'done',
      minutes: 45,
      note: '前后端联调验证',
    })
    assert.equal(saved.status, 200)
    assert.equal(saved.body.ok, true)

    // Agent 工具立刻读到同一份打卡记录
    const dashRes = await tool.execute({ action: 'get_dashboard', plan_id: planId, date: '2026-12-18' })
    const dashData = JSON.parse(dashRes.dataJson)
    assert.equal(dashData.dashboard.dayPlan.checkin.minutes, 45)
    assert.equal(dashData.dashboard.dayPlan.checkin.note, '前后端联调验证')

    // 异常输入直接报错，不做静默兜底
    const badImport = await host.post('import', { filename: 'bad.json', text: '{"format":"wrong"}' })
    assert.equal(badImport.status, 400)
    assert.equal(badImport.body.ok, false)

    const unknownAction = await host.post('not-exists', {})
    assert.equal(unknownAction.status, 404)
  } finally {
    host.dispose()
    await rm(dir, { recursive: true, force: true })
  }
})

test('插件清单、多语言元数据与图标资源完整性检查', async () => {
  const pkg = JSON.parse(await readFile(join(PKG_DIR, 'package.json'), 'utf8'))
  const zh = JSON.parse(await readFile(join(PKG_DIR, 'locale', 'zh.json'), 'utf8'))
  const en = JSON.parse(await readFile(join(PKG_DIR, 'locale', 'en.json'), 'utf8'))
  const svg = await readFile(join(PKG_DIR, 'icon.svg'), 'utf8')

  assert.equal(pkg.name, '@local/dsh-habit-checkin')
  assert.ok(pkg.engines?.dsh)
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  assert.ok(zh.meta.title && zh.meta.description)
  assert.ok(en.meta.title && en.meta.description)
  assert.ok(svg.includes('viewBox="0 0 36 36"'))
  assert.ok(!svg.includes('<script') && !svg.includes('<style') && !svg.includes('<text'))
  assert.ok(buildPlanBundle({ kind: 'habit', title: 't', dailyHabits: [{ id: '1', title: 'a', targetMinutes: 10 }] }, {}).format === BUNDLE_FORMAT)
})

test('AI 实操拆解（coach/guide）与草稿点评（coach/review）可生成并持久化到当天仪表盘', async () => {
  const dir = await makeTempDir()
  const guidePayload = JSON.stringify({
    todayOutput: '完成一份 400 字的 P01 独立取舍初稿和 1 条 14 天预测',
    steps: [
      { minutes: 20, title: '限时独立写初稿', howTo: '不查资料，按下方模板写出你的选择、放弃项与失败信号。' },
      { minutes: 10, title: '登记二元预测', howTo: '写出 14 天后的核对日期、证据来源与把握度百分比。' },
    ],
    draftTemplate: '# P01 独立判断\n- 我的选择：\n- 我放弃了什么：',
    selfChecks: ['是否写了放弃项？', '是否写了可观察的反证？'],
  })
  const host = makeMockHost(dir, join(dir, 'exports'), guidePayload)
  const reviewHost = makeMockHost(dir, join(dir, 'exports'), '1. 最值得保留：思路清晰。\n2. 最薄弱：缺少样本分母。')

  try {
    const imported = await host.post('import-sample', {})
    const planId = imported.body.plan.id

    const guided = await host.post('coach/guide', {
      planId,
      date: '2027-01-11',
      userContext: '我手头只有两家渠道的口头反馈',
    })
    assert.equal(guided.status, 200)
    assert.equal(guided.body.ok, true)
    assert.equal(guided.body.guide.steps.length, 2)
    assert.equal(guided.body.dashboard.dayPlan.playbook.aiGuide.steps[0].title, '限时独立写初稿')

    const reviewed = await reviewHost.post('coach/review', {
      planId,
      date: '2027-01-11',
      draft: '我决定先做低成本验证，放弃盲目跟进 A 渠道。',
    })
    assert.equal(reviewed.status, 200)
    assert.equal(reviewed.body.ok, true)
    assert.ok(reviewed.body.dashboard.dayPlan.playbook.aiReview.feedback.includes('最值得保留'))
  } finally {
    host.dispose()
    reviewHost.dispose()
    await rm(dir, { recursive: true, force: true })
  }
})
