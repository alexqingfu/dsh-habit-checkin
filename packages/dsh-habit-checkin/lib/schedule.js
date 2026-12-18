/**
 * 打卡日程与可视化统计引擎（纯函数、无外部依赖、严格按日历日计算无时区偏移）。
 */

import { defaultModes, defaultWeeklyRhythm, localDateIso } from './parser.js'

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
    const unit = units[unitIndex] || null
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
  const unit = units[unitIndex] || null
  const rhythmMap = plan.weeklyRhythm && typeof plan.weeklyRhythm === 'object' ? plan.weeklyRhythm : defaultWeeklyRhythm()
  const dayRhythm = rhythmMap[weekday] || rhythmMap[String(weekday)] || defaultWeeklyRhythm()[weekday]

  const tasks = []
  if (mode === 'pause') {
    tasks.push({
      id: 'pause-note',
      title: '本周暂停休整',
      detail: modeInfo.summary || '恢复时先回顾最近一次有效结论',
      targetMinutes: 0,
    })
  } else if (mode === 'trip') {
    tasks.push({
      id: `${unit?.code || 'W'}-trip-1`,
      title: `出差轻量推进：${unit ? unit.action : '本周主题'}`,
      detail: modeInfo.summary || '记录 1 条真实一线观察或进展',
      targetMinutes: Number(modeInfo.dailyMinutes) || 20,
    })
  } else if (mode === 'busy') {
    tasks.push({
      id: `${unit?.code || 'W'}-busy-1`,
      title: `忙碌周精简动作（${WEEKDAY_ZH[weekday]}）：${dayRhythm.task}`,
      detail: unit ? `结合 ${unit.code}：${unit.action}` : '',
      targetMinutes: Number(modeInfo.dailyMinutes) || 30,
    })
    if (unit?.acceptance) {
      tasks.push({
        id: `${unit.code}-busy-2`,
        title: '保留本周最小交付',
        detail: modeInfo.summary || unit.acceptance,
        targetMinutes: 10,
      })
    }
  } else {
    // standard 模式：严格按照第 3.1 节当天节奏 + 当周 Pxx 行动
    tasks.push({
      id: `${unit?.code || 'W'}-rhythm`,
      title: dayRhythm.task,
      detail: dayRhythm.support ? `要点：${dayRhythm.support}` : '',
      targetMinutes: Number(dayRhythm.minutes) || 45,
    })
    if (unit) {
      tasks.push({
        id: `${unit.code}-weekly-focus`,
        title: `推进 ${unit.code} 本周行动`,
        detail: unit.action,
        targetMinutes: 0,
      })
      if (unit.acceptance && (weekday === 5 || weekday === 7)) {
        tasks.push({
          id: `${unit.code}-acceptance`,
          title: `对照 ${unit.code} 验收标准自检`,
          detail: unit.acceptance,
          targetMinutes: 0,
        })
      }
    }
  }

  const targetMinutes = mode === 'pause'
    ? 0
    : mode === 'standard'
      ? (Number(dayRhythm.minutes) || 45)
      : (Number(modeInfo.dailyMinutes) || 30)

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

  // 16 周热力图（16 列 × 7 行，以今天所在周的周日结尾）
  const endSunday = addDays(mon, 6)
  const heatStart = addDays(endSunday, -(16 * 7 - 1))
  const heatmap = []
  for (let i = 0; i < 16 * 7; i += 1) {
    const d = addDays(heatStart, i)
    const c = checkins[d] || null
    const dayInfo = resolveDayPlan(plan, record, d)
    heatmap.push({
      date: d,
      weekday: getWeekday(d),
      weekCol: Math.floor(i / 7),
      level: computeHeatLevel(c, dayInfo.targetMinutes || 30),
      status: c?.status || 'none',
      minutes: c?.status === 'rest' ? 0 : (Number(c?.minutes) || 0),
      unitCode: c?.unitCode || (dayInfo.scheduleState === 'active' ? (dayInfo.unit?.code || '') : ''),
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
  const units = Array.isArray(plan.units) ? plan.units : []
  const todayDiff = daysBetween(startDate, todayIso)
  const unitSummaries = units.map((u, idx) => {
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
      index: u.index || idx + 1,
      code: u.code,
      phase: u.phase || '核心阶段',
      phaseDateRange: u.phaseDateRange || '',
      title: u.title || u.code,
      action: u.action || '',
      acceptance: u.acceptance || '',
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
    .map((d) => ({
      date: d,
      ...checkins[d],
    }))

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
