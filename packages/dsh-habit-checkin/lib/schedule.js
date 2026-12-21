/**
 * 打卡日程与可视化统计引擎（纯函数、无外部依赖、严格按日历日计算无时区偏移）。
 */

import {
  defaultModes,
  defaultWeeklyRhythm,
  humanizePhaseName,
  humanizePromptCard,
  humanizeUnitAcceptance,
  humanizeUnitAction,
  localDateIso,
} from './parser.js'

const WEEKDAY_ZH = { 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 7: '周日' }
const WEEKDAY_EN = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 7: 'Sun' }

/** 校验 YYYY-MM-DD 格式。 */
export function isValidIsoDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))
}

/** 将 YYYY-MM-DD 转为 UTC 午夜毫秒时间戳，消除本地 DST 误差。 */
function isoToUtcMs(iso) {
  const [y, m, d] = String(iso).split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

/** 日期加减天，返回 YYYY-MM-DD。 */
export function addDays(iso, delta) {
  const ms = isoToUtcMs(iso) + delta * 86400000
  const dt = new Date(ms)
  const y = dt.getUTCFullYear()
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(dt.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 计算两个 YYYY-MM-DD 之间相差的天数（end - start）。 */
export function daysBetween(startIso, endIso) {
  return Math.round((isoToUtcMs(endIso) - isoToUtcMs(startIso)) / 86400000)
}

/** 返回星期几：1=周一 .. 7=周日。 */
export function getWeekday(iso) {
  const day = new Date(isoToUtcMs(iso)).getUTCDay()
  return day === 0 ? 7 : day
}

/** 返回某日期所在周的周一日期。 */
export function weekMonday(iso) {
  return addDays(iso, -(getWeekday(iso) - 1))
}

/** 将内部编码（P01/W01/D01）转成面向用户的中文/英文期数名（如 "第 1 周" / "Week 1"）。 */
export function formatUnitDisplay(unit, kind) {
  if (!unit) return { label: '', labelEn: '' }
  const num = Number(unit.index) || Number(String(unit.code || '').replace(/^\D+/, '')) || 1
  if (kind === 'daily') {
    return { label: `第 ${num} 天`, labelEn: `Day ${num}` }
  }
  return { label: `第 ${num} 周`, labelEn: `Week ${num}` }
}

/** 面向界面展示前清洗单个周期单元（保留内部 code 不变）。 */
function decorateUnitForDisplay(unit, kind) {
  if (!unit) return null
  const display = formatUnitDisplay(unit, kind)
  const promptCard = humanizePromptCard(unit.promptCard)
  const action = humanizeUnitAction(unit.action, promptCard, kind)
  const acceptance = humanizeUnitAcceptance(unit.acceptance, kind)
  const phase = humanizePhaseName(unit.phase) || '核心阶段'
  return {
    ...unit,
    phase,
    promptCard,
    action,
    acceptance,
    title: `${display.label} · ${action.slice(0, 28)}`,
    displayLabel: display.label,
    displayLabelEn: display.labelEn,
  }
}

/** 从计划自带模板中挑选最贴合今天星期与本周主题的一份模板；若无模板则动态拼出一份可填骨架。 */
function pickTemplateForDay(plan, unit, weekday, mode, targetDate) {
  const templates = Array.isArray(plan.templates) ? plan.templates : []
  const combined = `${unit?.action || ''} ${unit?.acceptance || ''}`

  if (templates.length > 0) {
    const findBy = (re) => templates.find((t) => re.test(t.title))
    if (weekday === 5) {
      const rev = findBy(/复盘/)
      if (rev) return rev
    }
    if (weekday === 1) {
      const pred = findBy(/预测|判断|任务卡/)
      if (pred) return pred
    }
    if (/协作|同事|经销商|沟通|谈判|关系图|争取/.test(combined)) {
      const collab = findBy(/协作/)
      if (collab) return collab
    }
    if (/备忘录|决定|选择|取舍|优先级/.test(combined)) {
      const memo = findBy(/备忘录/)
      if (memo) return memo
    }
    if (weekday === 7 || /稿|写作|成稿|作品/.test(combined)) {
      const write = findBy(/写作|成稿/)
      if (write) return write
    }
    return templates[0]
  }

  // 通用计划没有附带模板时，自动生成一份拿来就能填的 Markdown 草稿骨架
  const display = formatUnitDisplay(unit, plan.kind)
  const header = unit ? `# ${display.label} · ${targetDate} 今日产出` : `# ${plan.title} · ${targetDate} 今日打卡`
  if (mode === 'trip') {
    return {
      id: 'auto-trip',
      title: '出差轻量记录骨架',
      content: `${header}\n- 今日 1 条一手观察：\n- 它如何改变或验证了我的原判断：\n- 下一步最小动作：`,
    }
  }
  return {
    id: 'auto-daily',
    title: '今日实操草稿骨架',
    content: [
      header,
      unit ? `- 今日聚焦目标：${unit.action}` : `- 今日聚焦：${plan.title}`,
      '- 1. 我的独立判断 / 核心做法：',
      '- 2. 支撑依据或关键数字（写清来源，不知道就标“待查”）：',
      '- 3. 一个反例或最大风险：',
      unit?.acceptance ? `- 4. 对照验收（${unit.acceptance}）还缺什么：` : '- 4. 明天的第一步：',
    ].join('\n'),
  }
}

/** 根据验收标准拆出 2-3 条做完就能自查的清单问题。 */
function buildSelfChecks(unit, mode, tasks) {
  if (mode === 'pause') {
    return ['已确认今日休整不焦虑，并记录了恢复后要回看的最近一条决定。']
  }
  const checks = []
  if (unit?.acceptance) {
    const parts = unit.acceptance
      .split(/[、，,。；;]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .slice(0, 3)
    parts.forEach((p) => checks.push(`是否已产出或推进：「${p}」？`))
  }
  if (checks.length < 2) {
    checks.push('是否把自己的原始想法/数字落在了下方写作框，而不只是脑子里想了一遍？')
  }
  if (checks.length < 3 && tasks.length > 0) {
    checks.push('是否明确了明天坐下来要做的第一步（具体到 1 个动作）？')
  }
  return checks.slice(0, 3)
}

/** 为每一天组装“不用思考就能上手”的分步操作指南（含离线步骤 + 原稿题目卡 + 配套模板 + AI 深度拆解/点评）。 */
function buildPlaybook({ plan, record, unit, weekday, scheduleState, mode, modeInfo, dayRhythm, targetMinutes, targetDate, tasks }) {
  const effectiveWeekday = plan.kind === 'weekly' && scheduleState === 'upcoming' ? 1 : weekday
  const aiGuide = (record?.aiGuides && record.aiGuides[targetDate]) || null
  const aiReview = (record?.aiReviews && record.aiReviews[targetDate]) || null
  const matchedTemplate = pickTemplateForDay(plan, unit, effectiveWeekday, mode, targetDate)
  const selfChecks = buildSelfChecks(unit, mode, tasks)
  const total = Math.max(15, Number(targetMinutes) || 30)

  let todayOutput = ''
  let steps = []

  if (mode === 'pause') {
    todayOutput = '今天休整不断档，不强制产出。'
    steps = [
      {
        step: 1,
        minutes: 5,
        title: '记录今日休整与恢复接续点',
        howTo: modeInfo?.summary || '写一句恢复后要先回看的最近一条决定，然后点「休息 / 跳过」保存。',
        placeholder: '例：今天出差休整，恢复后先接着核对上周渠道验证结果…',
        required: false,
      },
    ]
  } else if (plan.kind === 'habit') {
    todayOutput = `完成今日 ${tasks.length} 项习惯动作并留下一句复盘`
    steps = tasks.map((t, idx) => ({
      id: t.id,
      step: idx + 1,
      minutes: Number(t.targetMinutes) || 15,
      title: t.title,
      howTo: t.detail || `完成后可顺手记一句今天的关键收获或卡点。`,
      placeholder: `简记「${t.title}」的完成情况或一句心得（选填）…`,
      required: false,
    }))
  } else if (plan.kind === 'daily') {
    todayOutput = unit?.acceptance || unit?.action || '完成当日核心动作'
    if (Array.isArray(unit?.tasks) && unit.tasks.length > 0 && tasks.length > 0) {
      steps = tasks.map((t, idx) => ({
        id: t.id,
        step: idx + 1,
        minutes: Number(t.targetMinutes) || Math.max(5, Math.round(total / tasks.length)),
        title: t.title,
        howTo: t.detail || '完成这一项后，把关键结果、数字或遇到的卡点记在这里。',
        placeholder: `记录「${t.title}」的结果或想法…`,
        required: true,
      }))
    } else {
      const p1 = Math.max(5, Math.round(total * 0.35))
      const p2 = Math.max(10, Math.round(total * 0.4))
      const p3 = Math.max(5, total - p1 - p2)
      steps = [
        {
          step: 1,
          minutes: p1,
          title: '今天的核心做法或判断',
          howTo: `围绕「${unit?.action || plan.title}」，直接写下你的判断、具体做法或核心结论。`,
          placeholder: '写清你准备怎么做、为什么这样选…',
          required: true,
        },
        {
          step: 2,
          minutes: p2,
          title: '关键证据、数字或遇到的卡点',
          howTo: '列出支撑你结论的事实或数字；目前还不确定的地方直接标「不知道」。',
          placeholder: '已知事实/数据：…；尚不确定：…',
          required: true,
        },
        {
          step: 3,
          minutes: p3,
          title: '对照验收的差距与下一步',
          howTo: unit?.acceptance
            ? `对照「${unit.acceptance}」，写清还缺哪一块，以及明天第一步具体做什么。`
            : '写清今天最大的一个收获，以及明天坐下来第一步具体做什么。',
          placeholder: '还缺什么 / 明天第一步：…',
          required: true,
        },
      ]
    }
  } else {
    // weekly 计划（如 52 周计划）：直接生成当天需要作答的 2-4 个直填问题栏
    const rhythmTask = dayRhythm?.task || '按节奏推进本周核心任务'
    const rhythmSupport = dayRhythm?.support || ''
    const display = formatUnitDisplay(unit, plan.kind)
    todayOutput = unit
      ? `${display.label} · ${rhythmTask}`
      : rhythmTask

    if (mode === 'trip') {
      steps = [
        {
          step: 1,
          minutes: 10,
          title: '今天遇到的一条一手观察',
          howTo: `结合本周重点（${unit?.action || ''}），写一件今天在客户、渠道或同事沟通中听到的具体事实。`,
          placeholder: '例：今天和某客户沟通时发现…',
          required: true,
        },
        {
          step: 2,
          minutes: 10,
          title: '它如何影响你的判断与下一步',
          howTo: '写清这件事是强化还是动摇了你原来的判断，以及还缺哪一条证据。',
          placeholder: '原判断变化：…；下一步最小验证：…',
          required: true,
        },
      ]
    } else if (mode === 'busy') {
      const m1 = Math.max(15, Math.round(total * 0.6))
      const m2 = Math.max(10, total - m1)
      steps = [
        {
          step: 1,
          minutes: m1,
          title: `忙碌周核心结论（${rhythmTask}）`,
          howTo: `围绕本周重点「${unit?.action || ''}」，只抓最关键的 1 个判断、1 个数字和 1 条理由。`,
          placeholder: '核心结论 + 支撑数字/事实…',
          required: true,
        },
        {
          step: 2,
          minutes: m2,
          title: '一条反例与本周最小交付',
          howTo: unit?.acceptance
            ? `写一条最可能推翻结论的反例，并对照验收「${unit.acceptance}」记下最小版交付。`
            : '写一条最可能推翻结论的反例，以及下一步要核实的事。',
          placeholder: '反例/风险：…；下一步核实：…',
          required: true,
        },
      ]
    } else if (effectiveWeekday === 1) {
      const m1 = Math.max(8, Math.round(total * 0.35))
      const m2 = Math.max(5, Math.round(total * 0.2))
      const m3 = Math.max(5, Math.round(total * 0.2))
      const m4 = Math.max(5, total - m1 - m2 - m3)
      steps = [
        {
          step: 1,
          minutes: m1,
          title: '我的选择与具体安排',
          howTo: unit?.promptCard
            ? '先不查资料，写清你优先选哪一个、接下来上午/下午怎么排、预计花多久、想拿到哪条关键信息。'
            : `针对「${unit?.action || ''}」，先不查资料，直接写下你的核心选择、执行安排和主要理由。`,
          placeholder: '我优先选…；上午先做…，下午做…；重点想确认…',
          required: true,
        },
        {
          step: 2,
          minutes: m2,
          title: '我放弃了什么，代价是什么',
          howTo: '明确写出你暂时不做的选项、可能带来的损失或风险，以及为什么现在先不做。',
          placeholder: '我暂时放弃…；可能代价是…；但现在先不做是因为…',
          required: true,
        },
        {
          step: 3,
          minutes: m3,
          title: '什么结果能证明我选错了',
          howTo: '写一个具体可观察的事件或记录：一旦看到它，就说明当前判断有问题，届时你会改做什么。',
          placeholder: '如果在__前看到__，说明我选错了，我会改做…',
          required: true,
        },
        {
          step: 4,
          minutes: m4,
          title: '复核证据与一条概率预测',
          howTo: '写清截止日（如 14 天后）看哪份具体记录算对（计 1）或算错（计 0），以及你现在的把握度（0%–100%）。',
          placeholder: '截止日：__；看这份记录：__；算对(1)：__；算错(0)：__；当前把握度：__%',
          required: true,
        },
      ]
    } else if (effectiveWeekday === 2 || effectiveWeekday === 4) {
      const m1 = Math.max(15, Math.round(total * 0.45))
      const m2 = Math.max(10, Math.round(total * 0.3))
      const m3 = Math.max(10, total - m1 - m2)
      steps = [
        {
          step: 1,
          minutes: m1,
          title: '今天定向查到的核心事实 / 资料',
          howTo: `围绕「${unit?.action || ''}」，记下你查到的 1 份最关键资料或问到的 1 条一手信息（写清出处）。${rhythmSupport ? `（${rhythmSupport}）` : ''}`,
          placeholder: '资料/信息来源：…；关键事实：…',
          required: true,
        },
        {
          step: 2,
          minutes: m2,
          title: '一条可用推论（能直接指导动作）',
          howTo: '用大白话写下：这条事实支持你得出什么可执行结论？会怎么影响你本周的决定？',
          placeholder: '因此我判断/调整为…',
          required: true,
        },
        {
          step: 3,
          minutes: m3,
          title: '一条适用边界（什么情况下会失效）',
          howTo: '写清这条推论在什么前提下才成立、遇到什么情况就不能照搬。',
          placeholder: '前提条件是…；如果出现__，这条结论就不成立。',
          required: true,
        },
      ]
    } else if (effectiveWeekday === 3 || effectiveWeekday === 6) {
      const m1 = Math.max(15, Math.round(total * 0.45))
      const m2 = Math.max(10, Math.round(total * 0.3))
      const m3 = Math.max(10, total - m1 - m2)
      steps = [
        {
          step: 1,
          minutes: m1,
          title: effectiveWeekday === 3 ? '关键数字、口径与手算结果' : '用自己真实案例复算的结果',
          howTo: `围绕「${unit?.action || ''}」，列出核心输入、单位、币种/口径、公式和算出的结果，缺失项直接标「未知」。`,
          placeholder: '输入项与单位：…；计算过程：…；结果：…',
          required: true,
        },
        {
          step: 2,
          minutes: m2,
          title: '最脆弱的假设（调差 30% 会怎样）',
          howTo: '挑出最不确定的 1 个数字调差 30%，写下重新算出的结果，看结论会不会翻转。',
          placeholder: '如果把__下调/上调 30%，结果变为__，结论是否翻转：…',
          required: true,
        },
        {
          step: 3,
          minutes: m3,
          title: '最需要补齐的未知数与核实方式',
          howTo: '写清哪一个缺失数字最影响结论，以及你打算找谁、用什么方式核实它。',
          placeholder: '最缺的数字：…；打算找__核实…',
          required: true,
        },
      ]
    } else if (effectiveWeekday === 5) {
      const m1 = Math.max(15, Math.round(total * 0.4))
      const m2 = Math.max(15, Math.round(total * 0.35))
      const m3 = Math.max(10, total - m1 - m2)
      steps = [
        {
          step: 1,
          minutes: m1,
          title: '今天发出的低成本验证或协作请求',
          howTo: `围绕「${unit?.action || ''}」，记下你发出的 1 个具体核实动作或协作请求（找谁、要什么、截止日）。`,
          placeholder: '对象：…；具体请求/验证动作：…；预期回复日：…',
          required: true,
        },
        {
          step: 2,
          minutes: m2,
          title: '本周到期事项与验收核对',
          howTo: `对照本周验收「${unit?.acceptance || '核心产出'}」，写清哪些已完成、哪些延期，以及哪条证据改变了你的判断。`,
          placeholder: '已完成：…；未完成/延期原因：…；关键新证据：…',
          required: true,
        },
        {
          step: 3,
          minutes: m3,
          title: '下周第一步（具体到 1 个动作）',
          howTo: '写清下周一坐下来最先做的 1 个具体动作、预计耗时和完成标志。',
          placeholder: '下周一先做：…；预计__分钟；完成标志：…',
          required: true,
        },
      ]
    } else {
      const m1 = Math.max(20, Math.round(total * 0.5))
      const m2 = Math.max(15, Math.round(total * 0.3))
      const m3 = Math.max(10, total - m1 - m2)
      steps = [
        {
          step: 1,
          minutes: m1,
          title: '本周最终结论 / 短稿主体',
          howTo: `把本周零散记下的判断、数字和证据整合为一页清晰结论，对照验收：${unit?.acceptance || '本周产出'}。`,
          placeholder: '核心结论、关键依据与执行方案…',
          required: true,
        },
        {
          step: 2,
          minutes: m2,
          title: '最强反对意见与我的回应',
          howTo: '写下反对你这份结论的最强一条理由，以及你为什么保留或调整原方案。',
          placeholder: '最强反对理由：…；我的回应/修正：…',
          required: true,
        },
        {
          step: 3,
          minutes: m3,
          title: '一句可迁移的收获',
          howTo: '用一句话总结：下一次遇到哪类真实业务问题时，你会直接套用本周获得的认识？',
          placeholder: '下次遇到__时，我会先…',
          required: true,
        },
      ]
    }
  }

  const numberedSteps = steps.map((s, idx) => ({
    ...s,
    id: s.id || `${unit?.code || 'day'}-step-${idx + 1}`,
    placeholder: s.placeholder || '',
    required: s.required !== false,
  }))
  const normalizedAiGuide = aiGuide
    ? {
        ...aiGuide,
        steps: Array.isArray(aiGuide.steps)
          ? aiGuide.steps.map((s, idx) => ({
              ...s,
              step: Number(s.step) || idx + 1,
              id: s.id || `${unit?.code || 'day'}-ai-step-${idx + 1}`,
              placeholder: String(s.placeholder || '').trim(),
              required: s.required !== false,
            }))
          : [],
      }
    : null

  return {
    todayOutput,
    promptCard: unit?.promptCard || '',
    dayBreakdown: unit?.dayBreakdown || '',
    steps: numberedSteps,
    matchedTemplate,
    allTemplates: Array.isArray(plan.templates) ? plan.templates : [],
    selfChecks,
    aiGuide: normalizedAiGuide,
    aiReview,
  }
}

/** 根据计划结构、当前模式与指定日期，生成当天应该执行的打卡任务清单。 */
export function resolveDayPlan(plan, record, targetDateInput) {
  const todayIso = localDateIso()
  const targetDate = isValidIsoDate(targetDateInput) ? targetDateInput : todayIso
  const startDate = isValidIsoDate(record?.startDate) ? record.startDate : (isValidIsoDate(plan.startDate) ? plan.startDate : todayIso)
  const mode = String(record?.mode || plan.defaultMode || 'standard')
  const modes = plan.modes && typeof plan.modes === 'object' ? plan.modes : defaultModes()
  const modeInfo = modes[mode] || modes.standard || defaultModes().standard
  const weekday = getWeekday(targetDate)
  const diffDays = daysBetween(startDate, targetDate)
  const checkin = (record?.checkins && record.checkins[targetDate]) || null
  const completedUnits = new Set(Array.isArray(record?.completedUnits) ? record.completedUnits : [])

  if (plan.kind === 'habit') {
    const habits = Array.isArray(plan.dailyHabits) ? plan.dailyHabits : []
    const tasks = mode === 'pause'
      ? [{ id: 'pause-note', title: '今日休整/暂停', detail: modeInfo.summary || '保持节奏，不强行打卡', targetMinutes: 0 }]
      : habits.map((h) => ({
          id: h.id,
          title: h.title,
          detail: h.detail || '',
          targetMinutes: mode === 'busy'
            ? Math.max(5, Math.round((Number(h.targetMinutes) || 20) * 0.6))
            : mode === 'trip'
              ? Math.max(5, Math.round((Number(h.targetMinutes) || 20) * 0.4))
              : (Number(h.targetMinutes) || 20),
        }))
    const targetMinutes = tasks.reduce((s, t) => s + (Number(t.targetMinutes) || 0), 0)
    const playbook = buildPlaybook({ plan, record, unit: null, weekday, mode, modeInfo, dayRhythm: null, targetMinutes, targetDate, tasks })
    return {
      date: targetDate,
      todayIso,
      weekday,
      weekdayLabel: WEEKDAY_ZH[weekday],
      weekdayEn: WEEKDAY_EN[weekday],
      startDate,
      mode,
      modeInfo,
      scheduleState: diffDays < 0 ? 'upcoming' : 'active',
      daysUntilStart: diffDays < 0 ? -diffDays : 0,
      dayNumber: diffDays >= 0 ? diffDays + 1 : 1,
      unit: null,
      unitCompleted: false,
      tasks,
      targetMinutes,
      playbook,
      checkin,
    }
  }

  const units = Array.isArray(plan.units) ? plan.units : []

  if (plan.kind === 'daily') {
    let scheduleState = 'active'
    let unitIndex = diffDays
    if (diffDays < 0) {
      scheduleState = 'upcoming'
      unitIndex = 0
    } else if (diffDays >= units.length) {
      scheduleState = 'completed'
      unitIndex = Math.max(0, units.length - 1)
    }
    const unit = decorateUnitForDisplay(units[unitIndex] || null, plan.kind)
    const baseMinutes = Number(unit?.targetMinutes) || 30
    const tasks = []
    if (mode === 'pause') {
      tasks.push({ id: 'pause-note', title: '今日暂停休整', detail: modeInfo.summary || '恢复时先回顾上一天记录', targetMinutes: 0 })
    } else if (unit) {
      if (Array.isArray(unit.tasks) && unit.tasks.length > 0) {
        const per = Math.max(5, Math.round(baseMinutes / unit.tasks.length))
        unit.tasks.forEach((txt, idx) => {
          tasks.push({ id: `${unit.code}-t${idx + 1}`, title: txt, detail: '', targetMinutes: per })
        })
      } else {
        tasks.push({
          id: `${unit.code}-main`,
          title: unit.action,
          detail: unit.acceptance ? `验收标准：${unit.acceptance}` : '',
          targetMinutes: mode === 'busy' ? Math.max(10, Math.round(baseMinutes * 0.6)) : mode === 'trip' ? Math.max(10, Math.round(baseMinutes * 0.4)) : baseMinutes,
        })
        if (unit.acceptance) {
          tasks.push({
            id: `${unit.code}-review`,
            title: '核对当日验收并留下一句复盘',
            detail: unit.acceptance,
            targetMinutes: 10,
          })
        }
      }
    }
    const targetMinutes = tasks.reduce((s, t) => s + (Number(t.targetMinutes) || 0), 0)
    const playbook = buildPlaybook({ plan, record, unit, weekday, mode, modeInfo, dayRhythm: null, targetMinutes, targetDate, tasks })
    const syncedTasks = (playbook.aiGuide?.steps?.length ? playbook.aiGuide.steps : playbook.steps).map((s, idx) => ({
      id: s.id || `${unit?.code || 'day'}-step-${idx + 1}`,
      title: s.title,
      detail: s.howTo || '',
      targetMinutes: Number(s.minutes) || 0,
    }))
    return {
      date: targetDate,
      todayIso,
      weekday,
      weekdayLabel: WEEKDAY_ZH[weekday],
      weekdayEn: WEEKDAY_EN[weekday],
      startDate,
      mode,
      modeInfo,
      scheduleState,
      daysUntilStart: diffDays < 0 ? -diffDays : 0,
      dayNumber: diffDays >= 0 ? diffDays + 1 : 1,
      unit,
      unitCompleted: unit ? completedUnits.has(unit.code) : false,
      tasks: syncedTasks,
      targetMinutes,
      playbook,
      checkin,
    }
  }

  // kind === 'weekly'（如 52 周计划）
  let scheduleState = 'active'
  let unitIndex = Math.floor(diffDays / 7)
  if (diffDays < 0) {
    scheduleState = 'upcoming'
    unitIndex = 0
  } else if (unitIndex >= units.length) {
    scheduleState = 'completed'
    unitIndex = Math.max(0, units.length - 1)
  }
  const unit = decorateUnitForDisplay(units[unitIndex] || null, plan.kind)
  const rhythmMap = plan.weeklyRhythm && typeof plan.weeklyRhythm === 'object' ? plan.weeklyRhythm : defaultWeeklyRhythm()
  const rhythmWeekday = scheduleState === 'upcoming' ? 1 : weekday
  const dayRhythm = rhythmMap[rhythmWeekday] || rhythmMap[String(rhythmWeekday)] || defaultWeeklyRhythm()[rhythmWeekday]

  const targetMinutes = mode === 'pause'
    ? 0
    : mode === 'standard'
      ? (Number(dayRhythm.minutes) || 45)
      : (Number(modeInfo.dailyMinutes) || 30)

  const playbook = buildPlaybook({ plan, record, unit, weekday, scheduleState, mode, modeInfo, dayRhythm, targetMinutes, targetDate, tasks: [] })
  const tasks = (playbook.aiGuide?.steps?.length ? playbook.aiGuide.steps : playbook.steps).map((s, idx) => ({
    id: s.id || `${unit?.code || 'W'}-step-${idx + 1}`,
    title: s.title,
    detail: s.howTo || '',
    targetMinutes: Number(s.minutes) || 0,
  }))
  return {
    date: targetDate,
    todayIso,
    weekday,
    weekdayLabel: WEEKDAY_ZH[weekday],
    weekdayEn: WEEKDAY_EN[weekday],
    startDate,
    mode,
    modeInfo,
    scheduleState,
    daysUntilStart: diffDays < 0 ? -diffDays : 0,
    dayNumber: diffDays >= 0 ? diffDays + 1 : 1,
    unit,
    unitCompleted: unit ? completedUnits.has(unit.code) : false,
    tasks,
    targetMinutes,
    playbook,
    checkin,
  }
}

/** 计算热力图强度等级 0..4。 */
function computeHeatLevel(entry, targetMinutes) {
  if (!entry) return 0
  if (entry.status === 'rest') return 1
  const mins = Number(entry.minutes) || 0
  const checkedCount = Array.isArray(entry.completedTaskIds) ? entry.completedTaskIds.length : 0
  if (entry.status === 'done') {
    if (mins >= Math.max(60, targetMinutes * 1.2)) return 4
    if (mins >= Math.max(25, targetMinutes * 0.7) || checkedCount >= 2) return 3
    return 2
  }
  if (entry.status === 'partial') {
    return mins >= 30 ? 2 : 1
  }
  return 0
}

/**
 * 汇总统计数据、16 周热力图、近 14 天投入柱状图和全周期单元状态。
 */
export function computeStats(plan, record, todayIsoInput) {
  const todayIso = isValidIsoDate(todayIsoInput) ? todayIsoInput : localDateIso()
  const startDate = isValidIsoDate(record?.startDate) ? record.startDate : (isValidIsoDate(plan.startDate) ? plan.startDate : todayIso)
  const checkins = record?.checkins && typeof record.checkins === 'object' ? record.checkins : {}
  const completedUnits = new Set(Array.isArray(record?.completedUnits) ? record.completedUnits : [])

  const validDates = Object.keys(checkins).filter((d) => isValidIsoDate(d)).sort()
  let doneDays = 0
  let partialDays = 0
  let restDays = 0
  let totalMinutes = 0

  const activeSet = new Set()
  for (const d of validDates) {
    const c = checkins[d]
    if (!c) continue
    if (c.status === 'done') {
      totalMinutes += Number(c.minutes) || 0
      doneDays += 1
      activeSet.add(d)
    } else if (c.status === 'partial') {
      totalMinutes += Number(c.minutes) || 0
      partialDays += 1
      activeSet.add(d)
    } else if (c.status === 'rest') {
      restDays += 1
    }
  }

  // 计算最长连击与当前连击
  const sortedActive = Array.from(activeSet).sort()
  let bestStreak = 0
  let run = 0
  let prev = null
  for (const d of sortedActive) {
    if (prev && daysBetween(prev, d) === 1) {
      run += 1
    } else {
      run = 1
    }
    if (run > bestStreak) bestStreak = run
    prev = d
  }

  let currentStreak = 0
  let cursor = activeSet.has(todayIso) ? todayIso : addDays(todayIso, -1)
  while (activeSet.has(cursor)) {
    currentStreak += 1
    cursor = addDays(cursor, -1)
  }

  // 本周统计（周一到周日）
  const mon = weekMonday(todayIso)
  let thisWeekMinutes = 0
  let thisWeekDoneDays = 0
  for (let i = 0; i < 7; i += 1) {
    const d = addDays(mon, i)
    const c = checkins[d]
    if (!c) continue
    if (c.status === 'done' || c.status === 'partial') {
      thisWeekMinutes += Number(c.minutes) || 0
      thisWeekDoneDays += 1
    }
  }

  const mode = String(record?.mode || plan.defaultMode || 'standard')
  const modes = plan.modes && typeof plan.modes === 'object' ? plan.modes : defaultModes()
  const thisWeekTargetMinutes = Number((modes[mode] || modes.standard)?.weeklyMinutes) || 300

  const units = Array.isArray(plan.units) ? plan.units : []
  const unitByCode = new Map(units.map((u) => [u.code, decorateUnitForDisplay(u, plan.kind)]))

  // 16 周热力图（16 列 × 7 行，以今天所在周的周日结尾）
  const endSunday = addDays(mon, 6)
  const heatStart = addDays(endSunday, -(16 * 7 - 1))
  const heatmap = []
  for (let i = 0; i < 16 * 7; i += 1) {
    const d = addDays(heatStart, i)
    const c = checkins[d] || null
    const dayInfo = resolveDayPlan(plan, record, d)
    const heatCode = c?.unitCode || (dayInfo.scheduleState === 'active' ? (dayInfo.unit?.code || '') : '')
    const heatUnit = heatCode ? unitByCode.get(heatCode) : null
    heatmap.push({
      date: d,
      weekday: getWeekday(d),
      weekCol: Math.floor(i / 7),
      level: computeHeatLevel(c, dayInfo.targetMinutes || 30),
      status: c?.status || 'none',
      minutes: c?.status === 'rest' ? 0 : (Number(c?.minutes) || 0),
      unitCode: heatCode,
      unitLabel: heatUnit?.displayLabel || '',
      unitLabelEn: heatUnit?.displayLabelEn || '',
      note: c?.note || '',
      isFuture: daysBetween(todayIso, d) > 0,
      isToday: d === todayIso,
    })
  }

  // 近 14 天时长柱状图
  const recent14Days = []
  for (let i = 13; i >= 0; i -= 1) {
    const d = addDays(todayIso, -i)
    const c = checkins[d] || null
    const dayInfo = resolveDayPlan(plan, record, d)
    recent14Days.push({
      date: d,
      shortDate: d.slice(5),
      weekdayLabel: WEEKDAY_ZH[getWeekday(d)],
      minutes: Number(c?.minutes) || 0,
      targetMinutes: dayInfo.targetMinutes || 0,
      status: c?.status || 'none',
    })
  }

  // 全周期路线图统计
  const todayDiff = daysBetween(startDate, todayIso)
  const unitSummaries = units.map((u, idx) => {
    const clean = unitByCode.get(u.code) || decorateUnitForDisplay(u, plan.kind)
    const dateStart = plan.kind === 'weekly' ? addDays(startDate, idx * 7) : addDays(startDate, idx)
    const dateEnd = plan.kind === 'weekly' ? addDays(dateStart, 6) : dateStart
    let checkinDays = 0
    let minutes = 0
    const span = plan.kind === 'weekly' ? 7 : 1
    for (let k = 0; k < span; k += 1) {
      const d = addDays(dateStart, k)
      const c = checkins[d]
      if (c && (c.status === 'done' || c.status === 'partial')) {
        checkinDays += 1
        minutes += Number(c.minutes) || 0
      }
    }
    // 也计入手动关联到该 unitCode 的提前试打/补卡记录
    for (const [d, c] of Object.entries(checkins)) {
      if (c?.unitCode === u.code && (d < dateStart || d > dateEnd) && (c.status === 'done' || c.status === 'partial')) {
        checkinDays += 1
        minutes += Number(c.minutes) || 0
      }
    }

    const isCompleted = completedUnits.has(u.code)
    const isCurrent = plan.kind === 'weekly'
      ? (todayDiff >= idx * 7 && todayDiff < (idx + 1) * 7)
      : (todayDiff === idx)
    const isPast = daysBetween(dateEnd, todayIso) > 0
    const status = isCompleted
      ? 'done'
      : isCurrent
        ? 'active'
        : checkinDays > 0
          ? 'partial'
          : isPast
            ? 'missed'
            : 'upcoming'

    return {
      index: clean.index || idx + 1,
      code: clean.code,
      displayLabel: clean.displayLabel,
      displayLabelEn: clean.displayLabelEn,
      phase: clean.phase || '核心阶段',
      phaseDateRange: clean.phaseDateRange || '',
      title: clean.title || clean.displayLabel,
      action: clean.action || '',
      acceptance: clean.acceptance || '',
      dateStart,
      dateEnd,
      checkinDays,
      minutes,
      completed: isCompleted,
      isCurrent,
      status,
    }
  })

  const totalUnitCount = unitSummaries.length
  const completedUnitCount = unitSummaries.filter((u) => u.completed).length
  const completionRate = totalUnitCount > 0
    ? Math.round((completedUnitCount / totalUnitCount) * 100)
    : Math.min(100, Math.round((doneDays / Math.max(1, 30)) * 100))

  // 最近打卡动态（按日期倒序最多 20 条）
  const recentCheckins = validDates
    .slice()
    .reverse()
    .slice(0, 20)
    .map((d) => {
      const entry = checkins[d] || {}
      const matchedUnit = entry.unitCode ? unitByCode.get(entry.unitCode) : null
      return {
        date: d,
        ...entry,
        unitLabel: matchedUnit?.displayLabel || '',
        unitLabelEn: matchedUnit?.displayLabelEn || '',
      }
    })

  return {
    todayIso,
    startDate,
    totalCheckinDays: doneDays + partialDays,
    doneDays,
    partialDays,
    restDays,
    currentStreak,
    bestStreak,
    totalMinutes,
    thisWeekMinutes,
    thisWeekDoneDays,
    thisWeekTargetMinutes,
    totalUnitCount,
    completedUnitCount,
    completionRate,
    heatmap,
    recent14Days,
    unitSummaries,
    recentCheckins,
  }
}
