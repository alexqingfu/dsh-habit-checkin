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
    todayOutput = '今天休整不断档，记一句恢复后要接着看的事就行。'
    steps = [
      {
        step: 1,
        minutes: 5,
        title: '休整结束后，你最先要回看哪一个还没落地的决定？',
        howTo: '写一句即可：哪件事现在卡着、恢复工作后第一件事要联系谁或核对什么，方便回来时立刻接上节奏。',
      },
    ]
  } else if (plan.kind === 'habit') {
    todayOutput = `完成今日 ${tasks.length} 项习惯动作并留下一句复盘`
    steps = tasks.map((t, idx) => ({
      id: t.id,
      step: idx + 1,
      minutes: Number(t.targetMinutes) || 15,
      title: t.title,
      howTo: t.detail || '',
    }))
  } else if (plan.kind === 'daily') {
    todayOutput = unit?.action || unit?.acceptance || '想透并完成今天的核心事项'
    if (Array.isArray(unit?.tasks) && unit.tasks.length > 0 && tasks.length > 0) {
      steps = tasks.map((t, idx) => ({
        id: t.id,
        step: idx + 1,
        minutes: Number(t.targetMinutes) || Math.max(5, Math.round(total / tasks.length)),
        title: t.title,
        howTo: t.detail || '',
      }))
    } else {
      steps = [
        {
          step: 1,
          minutes: 0,
          title: `围绕「${unit?.action || plan.title}」，你今天最核心的判断或做法是什么？`,
          howTo: '先把你的真实立场和具体打算写明白：准备优先推进哪一件事、具体怎么落地、背后的核心理由是什么。',
        },
        {
          step: 2,
          minutes: 0,
          title: '支撑这个想法的事实或数字有哪些？还不确定的地方直接写“不知道”。',
          howTo: '区分“已经核实过的事实”和“目前只是猜测的前提”；把最拿不准的 1～2 个空白直接标出来，后面才知道重点查什么。',
        },
        {
          step: 3,
          minutes: 0,
          title: unit?.acceptance ? `对照「${unit.acceptance}」，还差哪一块，明天第一步准备干什么？` : '这件事最大的风险是什么，明天第一步准备干什么？',
          howTo: '想想如果这件事推进不顺，最可能卡在哪个环节；写清明天坐下来最先动手的 1 个具体动作（找谁、问什么或看哪份资料）。',
        },
      ]
    }
  } else {
    // weekly 计划：周一到周日 7 天递进、互不重复；情景题目卡只在周一主展示，避免一周内反复出现同一道题
    const rhythmTask = dayRhythm?.task || '推进本周核心问题'
    const display = formatUnitDisplay(unit, plan.kind)

    if (mode === 'trip') {
      todayOutput = `${display.label} · 出差轻量推进：记录 1 条一手观察并校准判断`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '今天在客户、渠道或同事沟通里，你听到哪一条最真实的一手信息？',
          howTo: `结合本周主题（${unit?.action || '核心判断'}），记下对方具体说了什么、现场看到了什么，尽量写原话或具体细节，不要只写“聊得不错”。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '这件事是印证还是动摇了你原来的想法？',
          howTo: '对照你出发前或周一的判断：哪一条假设被证实了、哪一条发现和想象的不一样？如果看法变了，具体变在哪？',
        },
        {
          step: 3,
          minutes: 0,
          title: '回去后第一步最值得去核实什么？',
          howTo: '挑出 1 件成本最低、最能帮你拍板的核实动作（比如要一份什么资料、向谁再确认一个关键数字）。',
        },
      ]
    } else if (mode === 'busy') {
      todayOutput = `${display.label} · 忙碌周精简：抓 1 个核心结论 + 1 条关键证据 + 1 个反例`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '时间紧的情况下，今天这件事你最核心的结论是什么？',
          howTo: `围绕本周重点「${unit?.action || rhythmTask}」，直接给出你现在的取舍和态度，别铺开面面俱到，只抓最影响结果的那 1 件事。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '支撑它的 1 个关键数字或一手事实是什么？',
          howTo: '写清你这条结论最硬的依据是什么、从哪来的；如果手里还没有硬证据，直白写明目前全靠经验推测。',
        },
        {
          step: 3,
          minutes: 0,
          title: '如果这个判断错了，最可能错在哪一点？',
          howTo: '给自己泼一盆冷水：找出一个最可能推翻结论的反例或风险点，写清接下来怎么用最低成本核实它。',
        },
      ]
    } else if (effectiveWeekday === 1) {
      todayOutput = `${display.label} 周一 · 先不查资料，独立做出本周初判`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '先不查资料：你打算怎么选、怎么安排，核心理由是什么？',
          howTo: unit?.promptCard
            ? '先凭直觉和现有经验做判断：把具体的时间或资源排布写清楚（先干什么、后干什么、每个环节想确认哪条关键信息），并说清你最看重什么因素。'
            : `围绕本周重点「${unit?.action || rhythmTask}」，先不翻资料，直接写出你现在的判断、具体打算和背后的 2 条核心理由。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '这么选意味着你暂时放弃了什么，这个代价你能接受吗？',
          howTo: '任何取舍都有成本：写清楚你把谁/哪件事往后排了，可能错过什么机会或引起什么风险，以及为什么你觉得这个代价值得承担。',
        },
        {
          step: 3,
          minutes: 0,
          title: '出现什么具体情况时，你会承认自己看走眼并立刻调整？',
          howTo: '提前给自己设一条止损线：不要写“效果不好”，要写能亲眼看到的具体信号（例如对方给不出某项证明、某次会面露出了什么破绽），以及看到后你立刻改做什么。',
        },
        {
          step: 4,
          minutes: 0,
          title: '两周后回头看，凭什么判断今天这一步走值了？现在大概有几成把握？',
          howTo: '写清楚两周后你打算看什么具体结果（比如某份回复、某个推进节点或核实到的事实）来复盘今天的判断，并诚实估一下你现在对这个判断有几成把握（如六成、七成）。',
        },
      ]
    } else if (effectiveWeekday === 2) {
      todayOutput = `${display.label} 周二 · 带着昨天的疑问查证 1 条关键事实，提炼可用推论`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '带着昨天留下的疑问去查资料或问人，你拿到了哪一条最硬的事实？',
          howTo: `围绕本周主题（${unit?.action || rhythmTask}），不要泛泛刷资料，只挑今天最解渴的 1 份数据、案例或知情人反馈，写清出处和具体内容。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '从这条事实出发，你能得出什么直接有用的推论？',
          howTo: '把“别人说的”变成“我能用的”：这条事实是加强还是修正了你昨天的想法？它会让你在真实工作里改变哪一个具体做法？',
        },
        {
          step: 3,
          minutes: 0,
          title: '这条推论在什么条件下会失效、不能硬套？',
          howTo: '别把单一案例当成万能规律：写清它依赖哪些前提（比如市场规模、产品阶段、客户类型），换到什么场景下就不能照搬。',
        },
      ]
    } else if (effectiveWeekday === 3) {
      todayOutput = `${display.label} 周三 · 把关键账手算一遍，找出最脆弱的数字`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '把本周涉及的关键账手算一遍：核心输入、口径和结果分别是什么？',
          howTo: `围绕「${unit?.action || rhythmTask}」，把价格、成本、周期、转化或回款等核心数字列出来，写清单位和币种；手里没有的数字直接标“不知道”，不要硬猜。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '如果把最没把握的那个假设调差 30%，你的结论会不会翻转？',
          howTo: '专门挑出你心里最虚的 1 个数字（比如装机速度、账期、折扣或成交率）往坏处调 30% 重算一遍，看看这笔账还划不划算、方案还站不站得住。',
        },
        {
          step: 3,
          minutes: 0,
          title: '目前最缺哪一个数字，打算找谁核实？',
          howTo: '圈出对最终拍板影响最大的 1 个未知数字，写清你准备向哪位同事、财务或客户要数据，怎么问才能拿到真实口径。',
        },
      ]
    } else if (effectiveWeekday === 4) {
      todayOutput = `${display.label} 周四 · 找一个反面案例或不同视角，给判断画清边界`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '找一个和你当前做法相反的真实案例或同行做法，对方为什么那样选？',
          howTo: '专门找一个“按常理不该这么做、但别人偏偏这么做了”的例子，站在对方的处境想想他背后的合理性，避免只看支持自己的证据。',
        },
        {
          step: 2,
          minutes: 0,
          title: '这个相反视角暴露了你原方案里的哪一个盲区？',
          howTo: '对照你前三天形成的判断：有没有哪条你默认理所当然的前提，在对方身上根本不成立？如果放到你手里，会带来什么风险？',
        },
        {
          step: 3,
          minutes: 0,
          title: '哪些经验值得迁移到你的业务里，哪些绝不能照搬？',
          howTo: '明确划一条界线：把能直接借用的 1 个做法和必须避开的 1 个坑分开写清楚。',
        },
      ]
    } else if (effectiveWeekday === 5) {
      todayOutput = `${display.label} 周五 · 做一次低成本现实验证，复盘本周进展`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '今天做了哪一次小验证，或者向谁发出了具体的协作请求？',
          howTo: `围绕「${unit?.action || rhythmTask}」，写清你实际推进了哪一步（问了谁、要什么支持、对方有什么顾虑、你给了什么配合或截止时间）。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '回头看这周：哪条新证据改变或巩固了你的判断？还有哪些事没落地？',
          howTo: `对照本周目标${unit?.acceptance ? `（${unit.acceptance}）` : ''}，盘点一下哪些已经拿到结果、哪些还没回音或卡住了，原因是什么。`,
        },
        {
          step: 3,
          minutes: 0,
          title: '下周一坐下来，你准备最先动手做哪一件事？',
          howTo: '定一个具体到不用再思考的起步动作（例如发哪封邮件、整理哪张表、约谁聊哪件事），以及做到什么程度算完成。',
        },
      ]
    } else if (effectiveWeekday === 6) {
      todayOutput = `${display.label} 周六 · 换进你手头的真实业务案例里推演一遍`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '挑一个你手头正在推进的真实业务案例，把这周的方法或账套进去重跑一遍',
          howTo: '不要停留在纸面概念：选一个真实的客户、市场或项目，把真实的数字、节奏和限制条件带进去，看看跑出来的结果和周三有什么不同。',
        },
        {
          step: 2,
          minutes: 0,
          title: '理想推演和真实业务之间，最大的卡点或落差在哪里？',
          howTo: '写清楚现实里最容易卡壳的环节（比如审批慢、渠道配合度低、回款周期长、注册没下来），哪一块是可控的、哪一块只能绕开。',
        },
        {
          step: 3,
          minutes: 0,
          title: '如果主力方案推进受阻，你的备选方案是什么？',
          howTo: '提前写好一个退一步也能守住底线的 B 计划，并标明触发切换到 B 计划的条件。',
        },
      ]
    } else {
      todayOutput = `${display.label} 周日 · 把这周收成一页清晰结论，经受反方拷问`
      steps = [
        {
          step: 1,
          minutes: 0,
          title: '把这周零散的判断、数字和证据收成一页清晰结论，你会怎么讲？',
          howTo: `假设明天就要向老板或团队汇报本周成果${unit?.acceptance ? `（${unit.acceptance}）` : ''}，把你的核心建议、关键支撑证据和下一步安排串成一段有条理的完整表述。`,
        },
        {
          step: 2,
          minutes: 0,
          title: '如果有人强烈反对你的方案，他最有力的理由会是什么？你怎么回应？',
          howTo: '站在财务、注册或渠道的角度挑自己最痛的刺：把对方最可能质疑的 1～2 个硬伤摆出来，写清你打算怎么补救，或者为什么仍坚持原方案。',
        },
        {
          step: 3,
          minutes: 0,
          title: '下一次遇到哪类真实业务难题时，你会直接用上这周想通的东西？',
          howTo: '用自己的话沉淀一条能带走的实战经验：以后碰到什么具体场景，你会第一时间想起这周踩过的坑或验证过的方法。',
        },
      ]
    }
  }

  const numberedSteps = steps.map((s, idx) => ({
    ...s,
    id: s.id || `${unit?.code || 'day'}-step-${idx + 1}`,
  }))
  const normalizedAiGuide = aiGuide
    ? {
        ...aiGuide,
        steps: Array.isArray(aiGuide.steps)
          ? aiGuide.steps.map((s, idx) => ({
              ...s,
              step: Number(s.step) || idx + 1,
              id: s.id || `${unit?.code || 'day'}-ai-step-${idx + 1}`,
            }))
          : [],
      }
    : null

  // 情景题目卡：优先展示当天 AI 生成的独立题目；周一可直接使用原稿自带题目；其他日子标记 needsDailyPrompt 让前端自动出题
  const hasNativeMondayPrompt = Boolean(unit?.promptCard) && (plan.kind !== 'weekly' || effectiveWeekday === 1)
  const resolvedPromptCard = normalizedAiGuide?.promptCard || (hasNativeMondayPrompt ? unit.promptCard : '')
  const needsDailyPrompt = plan.kind !== 'habit' && mode !== 'pause' && !normalizedAiGuide && !hasNativeMondayPrompt

  return {
    todayOutput,
    promptCard: resolvedPromptCard,
    needsDailyPrompt,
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
