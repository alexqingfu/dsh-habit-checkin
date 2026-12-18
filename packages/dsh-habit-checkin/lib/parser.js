/**
 * 通用提升计划 Markdown 解析器。
 * 支持：
 * 1. 周计划表格型（如 52 周计划：季度标题 + | P01 / W01 / 第1周 | 本周行动 | 验收标准 | + 每日节奏表 + 模式表）
 * 2. 每日计划型（Day 1 / 第1天 / D01 表格或标题）
 * 3. 通用清单型（## 阶段 + 列表项，自动识别每日习惯清单或阶段推进计划）
 */

export class PlanParseError extends Error {
  constructor(message, code = 'plan-parse-error', status = 400) {
    super(message)
    this.name = 'PlanParseError'
    this.code = code
    this.status = status
  }
}

/** 获取本地日期字符串 YYYY-MM-DD（不受 UTC 偏移影响）。 */
export function localDateIso(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 清理 Markdown 行内强调与多余空白。 */
function stripInlineMd(text) {
  return String(text || '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 清理阶段标题里的内部编号（如 "第一季度 P01—P13 ｜ 判断和验证" -> "第一季度 · 判断和验证"）。 */
export function humanizePhaseName(raw) {
  return String(raw || '')
    .replace(/\s*[PWD]\d{1,3}\s*[—–\-~至]+\s*[PWD]?\d{1,3}\s*/gi, ' ')
    .replace(/\s*[｜|]\s*/g, ' · ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 将文本中面向文档内部的周/天编号引用（如 "结算 P01 到期项"）转成自然中文（"结算第 1 周到期项"）。 */
export function humanizeInlineCodeRefs(text, kind = 'weekly') {
  return String(text || '')
    .replace(/\s*(?<![A-Za-z0-9_-])([PWD])0*(\d{1,3})(?![A-Za-z0-9_-])\s*/g, (_, prefix, num) => {
      const isDay = prefix.toUpperCase() === 'D' || kind === 'daily'
      return isDay ? `第 ${num} 天` : `第 ${num} 周`
    })
    .trim()
}

/** 将行动文案中的内部章节引用（如 "独立完成第 1.3 节选题，做基线测评"）替换为可读人话。 */
export function humanizeUnitAction(action, promptCard, kind = 'weekly') {
  const raw = String(action || '').trim()
  if (!raw) return ''
  if (/第\s*\d+(?:\.\d+)*\s*节/.test(raw) && promptCard) {
    const firstLine = String(promptCard)
      .split('\n')[0]
      .replace(/^[PWD]\d{1,3}\s*[｜|:：\s—-]+/i, '')
      .trim()
    if (firstLine) {
      return humanizeInlineCodeRefs(`独立完成基线题：${firstLine}`, kind)
    }
  }
  return humanizeInlineCodeRefs(raw, kind)
    .replace(/按第\s*\d+(?:\.\d+)*\s*节/g, '按本计划')
    .replace(/第\s*\d+(?:\.\d+)*\s*节(?:的)?/g, '配套')
    .trim()
}

/** 清理验收标准里的内部编码引用（如 "结算 P01 到期项" -> "结算第 1 周到期项"）。 */
export function humanizeUnitAcceptance(acceptance, kind = 'weekly') {
  return humanizeInlineCodeRefs(String(acceptance || '').trim(), kind)
}

/** 清理题目卡首行的内部编号前缀（如 "P01｜这个月..." -> "这个月..."）。 */
export function humanizePromptCard(card) {
  const text = String(card || '').trim()
  if (!text) return ''
  const lines = text.split('\n')
  lines[0] = lines[0].replace(/^[PWD]\d{1,3}\s*[｜|:：\s—-]+/i, '').trim()
  return lines.join('\n')
}

/** 清理已存储计划中的面向用户文案（保留 unit.code 作内部键），兼容升级前已导入的旧计划。 */
export function humanizePlanForDisplay(plan) {
  if (!plan || typeof plan !== 'object') return plan
  const kind = plan.kind || 'weekly'
  const phases = Array.isArray(plan.phases)
    ? plan.phases.map((ph) => ({ ...ph, name: humanizePhaseName(ph.name) }))
    : []
  const units = Array.isArray(plan.units)
    ? plan.units.map((u, idx) => {
        const num = Number(u.index) || idx + 1
        const promptCard = humanizePromptCard(u.promptCard)
        const action = humanizeUnitAction(u.action, promptCard, kind)
        const acceptance = humanizeUnitAcceptance(u.acceptance, kind)
        const phase = humanizePhaseName(u.phase)
        const label = kind === 'daily' ? `第 ${num} 天` : `第 ${num} 周`
        return {
          ...u,
          phase,
          promptCard,
          action,
          acceptance,
          title: `${label} · ${action.slice(0, 28)}`,
        }
      })
    : []
  return { ...plan, phases, units }
}

/** 拆解 Markdown 表格行，忽略分隔行。 */
function parseTableRow(line) {
  const trimmed = line.trim()
  if (!trimmed.startsWith('|') || !trimmed.includes('|')) return null
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  const cells = inner.split('|').map((c) => stripInlineMd(c))
  if (cells.length < 2) return null
  if (cells.every((c) => /^:?-+:?$/.test(c.replace(/\s+/g, '')))) return null
  return cells
}

/** 从文本中提取计划建议开始日期 YYYY-MM-DD。 */
function extractStartDate(text, fallbackDate) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(fallbackDate || ''))) {
    return String(fallbackDate)
  }
  const patterns = [
    /建议周期[^\d]*(\d{4}-\d{2}-\d{2})/,
    /建议日期[^\d]*(\d{4}-\d{2}-\d{2})/,
    /(?:开始日期|起始日期|start_date|startDate)\s*[:：]\s*(\d{4}-\d{2}-\d{2})/i,
    /从\s*(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*开始/,
  ]
  for (const re of patterns) {
    const m = text.match(re)
    if (m) {
      if (m.length >= 4 && m[2] && m[3]) {
        return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`
      }
      return m[1]
    }
  }
  return localDateIso()
}

/** 解析分钟数表达式，如 "60 × 2" -> 60（单次），"30" -> 30，"可为 0" -> 0。 */
function parseMinutesPerSlot(raw) {
  const s = String(raw || '').trim()
  if (!s) return 30
  if (/可为\s*0|^0$/.test(s)) return 0
  const mul = s.match(/(\d+)\s*[×xX*]\s*(\d+)/)
  if (mul) return Number(mul[1])
  const single = s.match(/(\d+)/)
  return single ? Number(single[1]) : 30
}

/** 解析星期的中文/英文标签到 1..7（1=周一，7=周日）。 */
function parseWeekdayLabels(label, existingDays) {
  const s = String(label || '')
  const map = [
    [1, /周一|星期一|礼拜一|\bMon\b/i],
    [2, /周二|星期二|礼拜二|\bTue\b/i],
    [3, /周三|星期三|礼拜三|\bWed\b/i],
    [4, /周四|星期四|礼拜四|\bThu\b/i],
    [5, /周五|星期五|礼拜五|\bFri\b/i],
    [6, /周六|星期六|礼拜六|\bSat\b/i],
    [7, /周日|周天|星期日|星期天|\bSun\b/i],
  ]
  const days = []
  for (const [num, re] of map) {
    if (re.test(s)) days.push(num)
  }
  if (days.length > 0) return days
  if (/工作日|weekday/i.test(s)) return [1, 2, 3, 4, 5]
  if (/每天|每日|daily|every\s*day/i.test(s)) return [1, 2, 3, 4, 5, 6, 7]
  if (/周末|weekend/i.test(s)) {
    // 若周六已有独立安排（例如周三、周六），周末写作时段优先落周日，保证总时长准确
    return existingDays.has(6) ? [7] : [6, 7]
  }
  return []
}

/** 默认标准周节奏（当导入的周计划未写每日节奏表时使用）。 */
export function defaultWeeklyRhythm() {
  return {
    1: { label: '周一', minutes: 30, task: '明确本周核心目标与第一步行动', support: '先写独立判断与行动假设' },
    2: { label: '周二', minutes: 45, task: '围绕本周主题深度输入与笔记', support: '提炼一条可复用结论' },
    3: { label: '周三', minutes: 45, task: '动手练习或案例演练', support: '落到真实工作场景验证' },
    4: { label: '周四', minutes: 45, task: '继续推进本周行动与查缺补漏', support: '记录关键卡点与证据' },
    5: { label: '周五', minutes: 45, task: '阶段检查与本周复盘', support: '对照验收标准核对产出' },
    6: { label: '周六', minutes: 45, task: '复算、打磨或延伸练习', support: '巩固本周核心方法' },
    7: { label: '周日', minutes: 45, task: '整理本周交付物并准备下周', support: '写下结论与下周第一步' },
  }
}

/** 默认模式列表。 */
export function defaultModes(standardMinutes = 300) {
  return {
    standard: {
      key: 'standard',
      label: '标准周',
      weeklyMinutes: standardMinutes,
      dailyMinutes: Math.max(15, Math.round(standardMinutes / 7)),
      summary: '按标准每日节奏完整推进本周行动与验收交付',
    },
    busy: {
      key: 'busy',
      label: '忙碌周',
      weeklyMinutes: 180,
      dailyMinutes: 30,
      summary: '精简投入，聚焦本周最核心的一步产出',
    },
    trip: {
      key: 'trip',
      label: '出差周',
      weeklyMinutes: 90,
      dailyMinutes: 20,
      summary: '轻量保持不断档，每天记录一条真实观察或推进',
    },
    pause: {
      key: 'pause',
      label: '暂停',
      weeklyMinutes: 0,
      dailyMinutes: 0,
      summary: '休假或暂停，恢复时先回顾最近一次有效结论',
    },
  }
}

/** 解析 Markdown 中的周节奏表（如 3.1 节）和模式表（如 3.2 节）。 */
function parseRhythmAndModes(lines) {
  const rhythm = {}
  const existingDays = new Set()
  const modes = {}
  const weekdayNames = { 1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 7: '周日' }

  for (const line of lines) {
    const cells = parseTableRow(line)
    if (!cells) continue
    const first = cells[0]
    if (/^(建议时间|时间|星期|模式|周次|日期|编号)$/.test(first)) continue

    // 匹配模式表行（忙碌周 / 出差周 / 休假或中断）
    if (/忙碌|出差|休假|中断|暂停/.test(first) && cells.length >= 2) {
      const minsMatch = first.match(/(\d+)\s*分钟/)
      const detail = cells.slice(1).filter(Boolean).join(' ｜ ')
      const minDeliverable = cells[cells.length - 1] || detail
      if (/忙碌/.test(first)) {
        const weekly = minsMatch ? Number(minsMatch[1]) : 180
        modes.busy = {
          key: 'busy',
          label: '忙碌周',
          weeklyMinutes: weekly,
          dailyMinutes: Math.max(15, Math.round(weekly / 6)),
          allocation: cells[1] || '',
          summary: minDeliverable,
        }
      } else if (/出差/.test(first)) {
        const weekly = minsMatch ? Number(minsMatch[1]) : 90
        modes.trip = {
          key: 'trip',
          label: '出差周',
          weeklyMinutes: weekly,
          dailyMinutes: Math.max(10, Math.round(weekly / 5)),
          allocation: cells[1] || '',
          summary: minDeliverable,
        }
      } else if (/休假|中断|暂停/.test(first)) {
        modes.pause = {
          key: 'pause',
          label: '暂停',
          weeklyMinutes: 0,
          dailyMinutes: 0,
          allocation: cells[1] || '可为 0',
          summary: minDeliverable,
        }
      }
      continue
    }

    // 匹配每日节奏表行
    const days = parseWeekdayLabels(first, existingDays)
    if (days.length > 0 && cells.length >= 3) {
      const hasMinutesCol = /\d|可为\s*0/.test(cells[1])
      const minutes = hasMinutesCol ? parseMinutesPerSlot(cells[1]) : 30
      const task = hasMinutesCol ? cells[2] : cells[1]
      const support = hasMinutesCol ? (cells[3] || '') : (cells[2] || '')
      if (task) {
        for (const dayNum of days) {
          existingDays.add(dayNum)
          rhythm[dayNum] = {
            label: weekdayNames[dayNum],
            minutes,
            task,
            support,
          }
        }
      }
    }
  }

  const finalRhythm = Object.keys(rhythm).length >= 3 ? rhythm : defaultWeeklyRhythm()
  // 补齐缺失的星期几，避免某天没有节奏项
  for (let d = 1; d <= 7; d += 1) {
    if (!finalRhythm[d]) {
      finalRhythm[d] = defaultWeeklyRhythm()[d]
    }
  }
  const standardWeeklyMinutes = Object.values(finalRhythm).reduce((sum, item) => sum + (Number(item.minutes) || 0), 0)
  const mergedModes = defaultModes(standardWeeklyMinutes)
  for (const [k, v] of Object.entries(modes)) {
    mergedModes[k] = { ...mergedModes[k], ...v }
  }
  return { weeklyRhythm: finalRhythm, modes: mergedModes }
}

/** 识别周次编码，如 P01、W01、第1周、Week 1。 */
function matchWeekCode(cell) {
  const s = String(cell || '').trim()
  if (/^[PW]\d{1,2}$/i.test(s)) return s.toUpperCase()
  const zh = s.match(/^第\s*(\d{1,2})\s*周$/)
  if (zh) return `W${String(zh[1]).padStart(2, '0')}`
  const en = s.match(/^Week\s*(\d{1,2})$/i)
  if (en) return `W${String(en[1]).padStart(2, '0')}`
  return null
}

/** 识别天数编码，如 D01、Day 1、第1天。 */
function matchDayCode(cell) {
  const s = String(cell || '').trim()
  if (/^D\d{1,3}$/i.test(s)) return s.toUpperCase()
  const zh = s.match(/^第\s*(\d{1,3})\s*[天日]$/)
  if (zh) return `D${String(zh[1]).padStart(2, '0')}`
  const en = s.match(/^Day\s*(\d{1,3})$/i)
  if (en) return `D${String(en[1]).padStart(2, '0')}`
  return null
}

/** 提取文档中可复制的模板块（### 标题 + 紧随的 fenced code block）。 */
export function extractTemplates(text) {
  const templates = []
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
  let pendingHeading = ''
  let inFence = false
  let fenceLang = ''
  let fenceBuf = []

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!inFence) {
      const hm = trimmed.match(/^#{2,4}\s+(.+)$/)
      if (hm) {
        pendingHeading = stripInlineMd(hm[1])
        continue
      }
      const open = trimmed.match(/^```([a-zA-Z0-9_-]*)\s*$/)
      if (open) {
        inFence = true
        fenceLang = open[1].toLowerCase()
        fenceBuf = []
      }
      continue
    }
    if (/^```\s*$/.test(trimmed)) {
      inFence = false
      const content = fenceBuf.join('\n').trim()
      // 排除目录树或纯 yaml 续接块，保留真正的可填写模板
      const isTemplateLike = content.length >= 20
        && fenceLang !== 'yaml'
        && fenceLang !== 'yml'
        && fenceLang !== 'text'
        && !/^\s*~\//.test(content)
        && pendingHeading
      if (isTemplateLike) {
        templates.push({
          id: `tpl-${templates.length + 1}`,
          title: pendingHeading,
          content,
        })
      }
      fenceBuf = []
      continue
    }
    fenceBuf.push(line)
  }
  return templates
}

/** 提取文档中针对具体周次/天数写的任务卡或示范安排（如 > **P01｜...**、**P01 的 7 小时示范安排**）。 */
export function extractUnitPrompts(text) {
  const prompts = {}
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
  let i = 0
  while (i < lines.length) {
    const trimmed = lines[i].trim()
    // 匹配引用块任务卡：> **P01｜...**
    if (trimmed.startsWith('>')) {
      const block = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        block.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      const joined = block.join('\n').trim()
      const codeMatch = joined.match(/^\*{0,2}([PWD]\d{1,3})\s*[｜|:：\s—-]/)
      if (codeMatch) {
        const code = codeMatch[1].toUpperCase()
        prompts[code] = prompts[code] || {}
        prompts[code].promptCard = humanizePromptCard(block.map((b) => stripInlineMd(b)).filter(Boolean).join('\n'))
      }
      continue
    }
    // 匹配单段示范安排：**P01 的 7 小时示范安排** ...
    const demoMatch = trimmed.match(/^\*\*([PWD]\d{1,3})[^*]{0,20}(?:安排|步骤|示范|示例)\*\*\s*(.+)$/)
    if (demoMatch) {
      const code = demoMatch[1].toUpperCase()
      prompts[code] = prompts[code] || {}
      prompts[code].dayBreakdown = stripInlineMd(demoMatch[2])
    }
    i += 1
  }
  return prompts
}

/**
 * 将 Markdown / 纯文本提升计划解析为标准结构化对象。
 * @param {string} rawText
 * @param {{ filename?: string, startDate?: string }} [options]
 */
export function parseMarkdownPlan(rawText, options = {}) {
  const text = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim()
  if (!text) {
    throw new PlanParseError('上传的计划文件是空的，请放入包含计划内容的 Markdown 或文本文件。', 'empty-plan-text', 400)
  }

  const lines = text.split('\n')
  const fallbackTitle = String(options.filename || '未命名提升计划')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim()

  let title = ''
  let subtitle = ''
  let description = ''

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()
    if (!line) continue
    if (!title && /^#\s+/.test(line)) {
      title = stripInlineMd(line.replace(/^#\s+/, ''))
      continue
    }
    if (title && !subtitle && /^##\s+/.test(line) && !/^##\s+\d+\./.test(line)) {
      subtitle = stripInlineMd(line.replace(/^##\s+/, ''))
      continue
    }
    if (!description && !line.startsWith('#') && !line.startsWith('|') && !line.startsWith('>') && !line.startsWith('---') && !line.startsWith('**交接给')) {
      const cleaned = stripInlineMd(line)
      if (cleaned.length >= 16) {
        description = cleaned.slice(0, 260)
      }
    }
    if (title && description) break
  }

  if (!title) title = fallbackTitle || '未命名提升计划'
  const startDate = extractStartDate(text, options.startDate)
  const { weeklyRhythm, modes } = parseRhythmAndModes(lines)
  const templates = extractTemplates(text)
  const unitPrompts = extractUnitPrompts(text)

  // 1) 尝试解析周计划表格（如 P01-P52 / W01-W52 / 第1周...），按编码去重避免把后文复盘汇总表重复计为新周次
  const weeklyUnits = []
  const weeklyByCode = new Map()
  const dailyTableUnits = []
  const dailyByCode = new Map()
  const phaseMap = new Map()
  let currentPhase = '核心阶段'
  let currentPhaseDateRange = ''

  for (const line of lines) {
    const trimmed = line.trim()
    const hMatch = trimmed.match(/^#{2,3}\s+(.+)$/)
    if (hMatch) {
      const heading = stripInlineMd(hMatch[1])
      if (/季度|阶段|模块|Phase|Quarter|Stage|第[一二三四五六七八九十\d]+[章期阶季]/i.test(heading)) {
        currentPhase = heading
        currentPhaseDateRange = ''
      }
      continue
    }
    const dateRangeMatch = trimmed.match(/^\*\*建议日期\s*([^*]+)\*\*/)
    if (dateRangeMatch) {
      currentPhaseDateRange = stripInlineMd(dateRangeMatch[1]).replace(/[。.]$/, '')
      continue
    }

    const cells = parseTableRow(line)
    if (!cells) continue
    const weekCode = matchWeekCode(cells[0])
    if (weekCode && cells[1]) {
      if (weeklyByCode.has(weekCode)) {
        // 后文复盘/里程碑表中若再次引用同一周次，仅作补充备注，不重复新增周次
        const existing = weeklyByCode.get(weekCode)
        if (!existing.milestone && cells[1]) {
          existing.milestone = cells[1]
        }
        continue
      }
      const cleanPhase = humanizePhaseName(currentPhase)
      if (!phaseMap.has(cleanPhase)) {
        phaseMap.set(cleanPhase, { name: cleanPhase, dateRange: currentPhaseDateRange })
      }
      const unit = {
        index: weeklyUnits.length + 1,
        code: weekCode,
        phase: cleanPhase,
        phaseDateRange: currentPhaseDateRange,
        title: `第 ${weeklyUnits.length + 1} 周 · ${cells[1].slice(0, 28)}`,
        action: cells[1],
        acceptance: cells[2] || '',
        targetMinutes: modes.standard.weeklyMinutes,
      }
      weeklyUnits.push(unit)
      weeklyByCode.set(weekCode, unit)
      continue
    }

    const dayCode = matchDayCode(cells[0])
    if (dayCode && cells[1]) {
      if (dailyByCode.has(dayCode)) continue
      if (!phaseMap.has(currentPhase)) {
        phaseMap.set(currentPhase, { name: currentPhase, dateRange: currentPhaseDateRange })
      }
      const maybeMinutes = cells[3] ? parseMinutesPerSlot(cells[3]) : 30
      const unit = {
        index: dailyTableUnits.length + 1,
        code: dayCode,
        phase: currentPhase,
        title: `${dayCode} · ${cells[1].slice(0, 28)}`,
        action: cells[1],
        acceptance: cells[2] || '',
        targetMinutes: maybeMinutes,
      }
      dailyTableUnits.push(unit)
      dailyByCode.set(dayCode, unit)
    }
  }

  if (weeklyUnits.length > 0) {
    return {
      kind: 'weekly',
      title,
      subtitle,
      description,
      startDate,
      defaultMode: 'standard',
      weeklyRhythm,
      modes,
      templates,
      phases: Array.from(phaseMap.values()),
      units: weeklyUnits.map((u) => {
        const promptInfo = unitPrompts[u.code] || {}
        const promptCard = humanizePromptCard(promptInfo.promptCard)
        const action = humanizeUnitAction(u.action, promptCard, 'weekly')
        const acceptance = humanizeUnitAcceptance(u.acceptance, 'weekly')
        return {
          ...u,
          ...promptInfo,
          promptCard,
          action,
          acceptance,
          title: `第 ${u.index} 周 · ${action.slice(0, 28)}`,
        }
      }),
      dailyHabits: [],
    }
  }

  if (dailyTableUnits.length > 0) {
    return {
      kind: 'daily',
      title,
      subtitle,
      description,
      startDate,
      defaultMode: 'standard',
      weeklyRhythm,
      modes,
      templates,
      phases: Array.from(phaseMap.values()),
      units: dailyTableUnits.map((u) => ({
        ...u,
        ...(unitPrompts[u.code] || {}),
      })),
      dailyHabits: [],
    }
  }

  // 2) 尝试解析按天标题（### Day 1: ... 或 ### 第1天 ...）
  const dayHeadingUnits = []
  let activeDayUnit = null
  currentPhase = '每日进阶'
  for (const line of lines) {
    const trimmed = line.trim()
    const dayH = trimmed.match(/^#{2,4}\s+(Day\s*\d+|第\s*\d+\s*[天日]|D\d{1,3})\s*[:：\-—·｜|]?\s*(.*)$/i)
    if (dayH) {
      const code = matchDayCode(dayH[1]) || `D${String(dayHeadingUnits.length + 1).padStart(2, '0')}`
      const rest = stripInlineMd(dayH[2])
      activeDayUnit = {
        index: dayHeadingUnits.length + 1,
        code,
        phase: currentPhase,
        title: rest ? `${code} · ${rest}` : code,
        action: rest || code,
        acceptance: '',
        tasks: [],
        targetMinutes: 30,
      }
      dayHeadingUnits.push(activeDayUnit)
      continue
    }
    const h2 = trimmed.match(/^##\s+(.+)$/)
    if (h2) {
      currentPhase = stripInlineMd(h2[1])
      activeDayUnit = null
      continue
    }
    if (activeDayUnit) {
      const item = trimmed.match(/^(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?(.+)$/)
      if (item) {
        const cleaned = stripInlineMd(item[1])
        if (cleaned) activeDayUnit.tasks.push(cleaned)
      }
    }
  }

  if (dayHeadingUnits.length > 0) {
    const phases = Array.from(new Set(dayHeadingUnits.map((u) => u.phase))).map((name) => ({ name, dateRange: '' }))
    return {
      kind: 'daily',
      title,
      subtitle,
      description,
      startDate,
      defaultMode: 'standard',
      weeklyRhythm,
      modes,
      templates,
      phases,
      units: dayHeadingUnits.map((u) => ({
        ...u,
        action: u.action || (u.tasks[0] || u.title),
        acceptance: u.tasks.length > 1 ? `完成全部 ${u.tasks.length} 项清单` : '',
        ...(unitPrompts[u.code] || {}),
      })),
      dailyHabits: [],
    }
  }

  // 3) 通用清单/大纲型：提取 ## / ### 标题下的列表项
  const listItems = []
  let sectionName = '核心清单'
  const seenSections = new Set()
  for (const line of lines) {
    const trimmed = line.trim()
    const hm = trimmed.match(/^#{2,3}\s+(.+)$/)
    if (hm) {
      sectionName = stripInlineMd(hm[1])
      continue
    }
    const bm = trimmed.match(/^(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?(.+)$/)
    if (bm) {
      const cleaned = stripInlineMd(bm[1])
      if (cleaned.length >= 2) {
        seenSections.add(sectionName)
        const minMatch = cleaned.match(/(\d+)\s*分钟/)
        listItems.push({
          phase: sectionName,
          text: cleaned,
          minutes: minMatch ? Number(minMatch[1]) : 25,
        })
      }
    }
  }

  if (listItems.length === 0) {
    throw new PlanParseError(
      '未能从这份文档中识别出周表、每日任务或列表项。请使用 Markdown 表格（如 | P01 | 本周行动 | 验收标准 |）或以 - / 1. 开头的清单项。',
      'unrecognized-plan-format',
      400,
    )
  }

  // 少于等于 8 条且只有 1 个分组：作为「每日固定习惯打卡计划」
  if (listItems.length <= 8 && seenSections.size <= 1) {
    const habits = listItems.map((item, idx) => ({
      id: `habit-${idx + 1}`,
      title: item.text,
      detail: '',
      targetMinutes: item.minutes,
    }))
    const totalDaily = habits.reduce((s, x) => s + x.targetMinutes, 0)
    return {
      kind: 'habit',
      title,
      subtitle,
      description,
      startDate,
      defaultMode: 'standard',
      weeklyRhythm,
      modes: defaultModes(totalDaily * 7),
      templates,
      phases: [{ name: sectionName, dateRange: '' }],
      units: [],
      dailyHabits: habits,
    }
  }

  // 其余情况转为按天推进的阶段任务计划
  const phases = Array.from(seenSections).map((name) => ({ name, dateRange: '' }))
  const dailyUnits = listItems.map((item, idx) => ({
    index: idx + 1,
    code: `D${String(idx + 1).padStart(2, '0')}`,
    phase: item.phase,
    title: `D${String(idx + 1).padStart(2, '0')} · ${item.text.slice(0, 28)}`,
    action: item.text,
    acceptance: '完成当日行动并留下一句复盘',
    targetMinutes: item.minutes,
  }))

  return {
    kind: 'daily',
    title,
    subtitle,
    description,
    startDate,
    defaultMode: 'standard',
    weeklyRhythm,
    modes,
    templates,
    phases,
    units: dailyUnits,
    dailyHabits: [],
  }
}

/**
 * 由用户在面板表单直接创建自定义计划。
 */
export function buildCustomPlan(input) {
  const title = String(input?.title || '').trim()
  if (!title) {
    throw new PlanParseError('请填写计划名称。', 'missing-title', 400)
  }
  const kind = ['habit', 'daily', 'weekly'].includes(input?.kind) ? input.kind : 'habit'
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(String(input?.startDate || ''))
    ? String(input.startDate)
    : localDateIso()
  const subtitle = String(input?.subtitle || '').trim()
  const description = String(input?.description || '').trim()
  const rawItems = Array.isArray(input?.items)
    ? input.items
    : String(input?.itemsText || '')
        .split('\n')
        .map((line) => line.replace(/^\s*(?:[-*+]|\d+\.)\s*/, '').trim())
        .filter(Boolean)

  if (rawItems.length === 0) {
    throw new PlanParseError('请至少填写 1 条打卡行动项（每行一条）。', 'missing-items', 400)
  }

  const defaultMinutes = Math.max(5, Math.min(360, Number(input?.targetMinutes) || 30))

  if (kind === 'habit') {
    const dailyHabits = rawItems.map((item, idx) => {
      const text = typeof item === 'string' ? item : String(item?.title || '').trim()
      const mins = typeof item === 'object' && Number(item?.targetMinutes) > 0
        ? Number(item.targetMinutes)
        : defaultMinutes
      return {
        id: `habit-${idx + 1}`,
        title: text,
        detail: typeof item === 'object' ? String(item?.detail || '').trim() : '',
        targetMinutes: mins,
      }
    }).filter((x) => x.title)
    const dailySum = dailyHabits.reduce((s, x) => s + x.targetMinutes, 0)
    return {
      kind: 'habit',
      title,
      subtitle,
      description,
      startDate,
      defaultMode: 'standard',
      weeklyRhythm: defaultWeeklyRhythm(),
      modes: defaultModes(dailySum * 7),
      phases: [{ name: '每日习惯', dateRange: '' }],
      units: [],
      dailyHabits,
    }
  }

  const units = rawItems.map((item, idx) => {
    const line = typeof item === 'string' ? item : String(item?.action || item?.title || '').trim()
    const parts = line.split(/[｜|]/).map((s) => s.trim()).filter(Boolean)
    const action = parts[0] || line
    const acceptance = parts[1] || (typeof item === 'object' ? String(item?.acceptance || '').trim() : '')
    const code = kind === 'weekly'
      ? `W${String(idx + 1).padStart(2, '0')}`
      : `D${String(idx + 1).padStart(2, '0')}`
    return {
      index: idx + 1,
      code,
      phase: kind === 'weekly' ? '按周提升' : '每日进阶',
      title: `${code} · ${action.slice(0, 28)}`,
      action,
      acceptance,
      targetMinutes: kind === 'weekly' ? defaultMinutes * 7 : defaultMinutes,
    }
  }).filter((u) => u.action)

  const rhythm = defaultWeeklyRhythm()
  const weeklySum = Object.values(rhythm).reduce((s, r) => s + r.minutes, 0)

  return {
    kind,
    title,
    subtitle,
    description,
    startDate,
    defaultMode: 'standard',
    weeklyRhythm: rhythm,
    modes: defaultModes(weeklySum),
    phases: [{ name: kind === 'weekly' ? '按周提升' : '每日进阶', dateRange: '' }],
    units,
    dailyHabits: [],
  }
}
