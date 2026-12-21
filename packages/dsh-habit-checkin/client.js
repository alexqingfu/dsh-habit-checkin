// 成长打卡前端模块：注册侧边栏入口与主可视化打卡面板，支持多计划切换、今日打卡、热力图、时长图、全周期路线图与导入/导出分享包。
window.__ModuleLoader__.load({
  id: '@local/dsh-habit-checkin',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'habit-checkin'
    const NS = 'dshHabitCheckin'
    const API_PREFIX = '/api/dsh-habit-checkin'

    const ZH_DICT = {
      panelTitle: '成长打卡',
      headerSubtitle: '上传多份提升计划，每天按节奏可视化打卡；导出模板包发给别人也能一起打卡',
      importBtn: '上传 / 导入计划',
      createBtn: '新建计划',
      shareBtn: '分享 / 导出',
      sampleBtn: '试用 12 周示例',
      emptyTitle: '还没有提升计划',
      emptyDesc: '支持上传你的 Markdown 提升计划（52 周周表、每日清单或习惯清单），也能导入别人分享的 .habit-plan.json 计划包，或者直接在这里新建一份。',
      emptyStep1: '1. 上传 Markdown 计划或导入别人的 .habit-plan.json 分享包',
      emptyStep2: '2. 每天按计划节奏勾选打卡，记录投入分钟数和一句话心得',
      emptyStep3: '3. 导出不含打卡记录的计划模板，让同事或朋友导入后一起打卡',
      statProgress: '整体进度',
      statStreak: '当前连击',
      statWeek: '本周投入',
      statTotal: '累计打卡',
      statBestStreak: '历史最长 {days} 天',
      statDaysUnit: '{count} 天',
      statUnitsDone: '已达成 {done} / {total}',
      statWeekMeta: '本周打卡 {days} 天 · 目标 {target} 分',
      statTotalMeta: '累计投入 {hours} 小时（{minutes} 分钟）',
      prevDay: '← 前一天',
      nextDay: '后一天 →',
      backToday: '回到今天',
      viewingPast: '正在查看 / 补卡：{date}',
      viewingFuture: '正在预览未来日期：{date}',
      upcomingBanner: '计划定于 {startDate} 正式开始（还有 {days} 天），下方为首期预览，你也可以直接提前打卡或改从今天开始。',
      startTodayBtn: '改从今天开始',
      startDateLabel: '起始日',
      modeLabel: '节奏模式',
      modeStandard: '标准周',
      modeBusy: '忙碌周',
      modeTrip: '出差周',
      modePause: '暂停',
      weeklyActionTitle: '本周行动',
      dailyActionTitle: '当日任务',
      acceptanceTitle: '验收标准',
      markUnitDone: '标记达成',
      unitDoneBadge: '已达成 ✓',
      todayChecklistTitle: '今日打卡清单',
      suggestedMinutes: '建议 {min} 分钟',
      statusLabel: '今日状态',
      statusDone: '已完成',
      statusPartial: '部分完成',
      statusRest: '休息 / 跳过',
      minutesLabel: '实际投入（分钟）',
      noteLabel: '整段自由写作',
      notePlaceholder: '直接在这里写出你的回答、独立判断或今日复盘…',
      wordCountLabel: '已写 {count} 字',
      answeredProgress: '已填 {done}/{total} 项',
      modeGuidedBtn: '分栏逐项填',
      modeFreeBtn: '整段自由写',
      stepFilledBadge: '已填',
      stepRequiredBadge: '必填',
      stepOptionalBadge: '选填',
      refTemplatesShow: '参考模板',
      refTemplatesHide: '收起模板',
      guideAiToggleShow: '让 AI 按手头情况定制问题',
      guideAiToggleHide: '收起定制输入',
      guideTitle: '今日逐项作答',
      guideAiBadge: 'AI 定制问题',
      guideBuiltInBadge: '默认问题清单',
      guideOutputLabel: '今天结束你会拿到',
      guidePromptCardTitle: '本期具体题目 / 场景',
      guideSelfCheckTitle: '做完后 30 秒自检',
      guideContextPlaceholder: '选填：写一句你手头的真实情况或卡点（如“只有客户口头报价，第一步查什么？”），AI 会按你的场景定制 3-4 个直填问题…',
      guideAiBtn: 'AI 定制今日问题',
      guideAiRegenBtn: '重新定制问题',
      guideAiBusyBtn: 'AI 正在定制问题…',
      applyTemplateBtn: '套用到自由写作框',
      templatePreviewShow: '预览模板',
      templatePreviewHide: '收起模板',
      templateAppliedToast: '已切换到自由写作并填入「{name}」',
      guideReadyToast: '已生成 {date} 的直填问题清单，可直接逐栏作答',
      reviewBtn: 'AI 深度点评',
      reviewAgainBtn: '按修改后重新点评',
      reviewBackToEditBtn: '回到上方修改',
      reviewBusyBtn: 'AI 正在深度点评…',
      reviewCardTitle: 'AI 教练深度点评',
      reviewReadyToast: 'AI 深度点评已生成，可对照逐项补充后再复评',
      modelHint: '模型：{model}',
      saveCheckinBtn: '完成今日打卡',
      updateCheckinBtn: '更新打卡记录',
      savingBtn: '保存中…',
      undoCheckinBtn: '撤销打卡',
      checkedBadge: '已打卡',
      notCheckedBadge: '待打卡',
      heatmapTitle: '近 16 周打卡热力图',
      heatmapHint: '点击任意日期格可直接查看或补卡',
      heatmapLess: '少',
      heatmapMore: '多',
      chartTitle: '近 14 天投入时长（分钟）',
      chartTargetHint: '虚线为当日建议时长',
      recentTitle: '最近打卡动态',
      recentEmpty: '还没有打卡记录，完成今天的第一条打卡吧。',
      tabRoadmap: '全周期路线图',
      tabSource: '计划原稿',
      tabLibrary: '多计划库 ({count})',
      roadmapEmpty: '当前是每日固定习惯计划，无需按阶段拆表；每天在上方勾选习惯即可。',
      roadmapHint: '点击任意阶段格可展开行动与验收详情',
      jumpToWeekBtn: '跳到该期打卡',
      sourceEmpty: '这份计划是自定义创建或由 JSON 包导入，没有附带原始 Markdown 文件。',
      kindWeekly: '按周计划',
      kindDaily: '每日计划',
      kindHabit: '每日习惯',
      switchToPlan: '切换使用',
      activePlanBadge: '当前使用',
      exportTemplateShort: '导出模板给别人',
      exportSnapshotShort: '导出含记录包',
      deletePlanBtn: '删除',
      confirmDeleteBtn: '确认删除',
      cancelBtn: '取消',
      closeBtn: '关闭',
      modalImportTitle: '上传或导入提升计划',
      modalImportDesc: '可上传多个不同的 Markdown 计划（.md / .txt）或别人导出的分享包（.habit-plan.json），也可以直接粘贴文本。',
      chooseFileBtn: '选择本地文件（.md / .txt / .json）',
      selectedFileLabel: '已选 {count} 个文件：{name}',
      clearFilesBtn: '清除已选',
      importedMultiToast: '已批量导入 {count} 份提升计划',
      pasteLabel: '或直接粘贴 Markdown / JSON 内容',
      pastePlaceholder: '# 我的 30 天提升计划\n- 每天阅读 30 分钟\n- 写 200 字复盘',
      overrideStartLabel: '自定义起始日期（选填，留空则沿用计划日期）',
      keepProgressLabel: '如果导入的是含打卡记录的 JSON 包，保留对方的历史打卡记录（不勾选则作为全新空白计划从头打卡）',
      importSubmitBtn: '开始导入',
      importingBtn: '正在解析导入…',
      modalCreateTitle: '新建自定义提升计划',
      createTitleLabel: '计划名称',
      createTitlePlaceholder: '例如：英语口语 30 天打卡 / 晨间阅读习惯',
      createSubtitleLabel: '目标一句话（选填）',
      createSubtitlePlaceholder: '例如：每天开口练 20 分钟，能流畅做业务汇报',
      createKindLabel: '计划形式',
      createMinutesLabel: '默认建议分钟数',
      createItemsLabel: '行动清单（每行一条；按周/按天计划可用 | 分隔「行动 | 验收标准」）',
      createItemsPlaceholder: '精读 1 篇行业文章并写 3 句结论\n跟读 15 分钟业务对话\n整理今日 1 条业务复盘',
      createSubmitBtn: '创建并开始打卡',
      modalShareTitle: '分享或导出当前计划',
      modalShareDesc: '把计划导出为标准 .habit-plan.json 文件。发给别人后，对方在 DSH 的「成长打卡」插件里直接导入就能和你用同一套计划打卡。',
      shareTemplateTitle: '导出纯计划模板（推荐发给别人）',
      shareTemplateDesc: '只包含完整计划结构、周次/任务表和每日节奏，自动去除你的打卡记录与个人心得。',
      shareSnapshotTitle: '导出完整进度包（含我的打卡记录）',
      shareSnapshotDesc: '包含完整计划 + 你的所有打卡历史与心得笔记，适合换机备份或让别人参考你的过程。',
      exportSuccessMsg: '已导出《{title}》：{path}',
      downloadJsonBtn: '下载 JSON 文件',
      savedToast: '已保存 {date} 的打卡记录',
      deletedToast: '已撤销 {date} 的打卡',
      importedToast: '已导入计划《{title}》',
      createdToast: '已创建计划《{title}》',
      dropzoneHint: '支持拖拽文件到此处，或点击下方按钮选择',
      axisMon: '一',
      axisWed: '三',
      axisFri: '五',
      axisSun: '日',
      minuteUnit: '{min} 分钟',
      unitProgressMeta: '打卡 {days} 天 · 累计 {min} 分钟',
      libraryMeta: '{startLabel} {start} · 进度 {rate}% · 连击 {streak} 天 · {days} 天打卡',
    }

    const EN_DICT = {
      panelTitle: 'Growth check-in',
      headerSubtitle: 'Upload multiple improvement plans, check in visually every day, and export shareable plan templates for others',
      importBtn: 'Upload / import plan',
      createBtn: 'New plan',
      shareBtn: 'Share / export',
      sampleBtn: 'Try 12-week sample',
      emptyTitle: 'No improvement plans yet',
      emptyDesc: 'Upload a Markdown plan (weekly roadmap, daily tasks, or habit list), import someone else’s .habit-plan.json bundle, or create a custom plan right here.',
      emptyStep1: '1. Upload a Markdown plan or import a .habit-plan.json bundle',
      emptyStep2: '2. Check off daily actions, log minutes, and jot down one key takeaway',
      emptyStep3: '3. Export a clean template bundle so others can import and check in too',
      statProgress: 'Overall progress',
      statStreak: 'Current streak',
      statWeek: 'This week',
      statTotal: 'Total check-ins',
      statBestStreak: 'Best streak: {days} days',
      statDaysUnit: '{count} d',
      statUnitsDone: '{done} / {total} completed',
      statWeekMeta: '{days} days this week · goal {target}m',
      statTotalMeta: '{hours} hrs total ({minutes} mins)',
      prevDay: '← Prev',
      nextDay: 'Next →',
      backToday: 'Today',
      viewingPast: 'Viewing / backfilling: {date}',
      viewingFuture: 'Previewing future date: {date}',
      upcomingBanner: 'Scheduled to start on {startDate} ({days} days away). Previewing phase 1 below — you can still practice check-in now or start today.',
      startTodayBtn: 'Start today',
      startDateLabel: 'Start date',
      modeLabel: 'Pace mode',
      modeStandard: 'Standard',
      modeBusy: 'Busy',
      modeTrip: 'Travel',
      modePause: 'Paused',
      weeklyActionTitle: 'Weekly focus',
      dailyActionTitle: 'Daily task',
      acceptanceTitle: 'Acceptance criteria',
      markUnitDone: 'Mark complete',
      unitDoneBadge: 'Completed ✓',
      todayChecklistTitle: 'Today’s checklist',
      suggestedMinutes: '~{min} min',
      statusLabel: 'Status',
      statusDone: 'Done',
      statusPartial: 'Partial',
      statusRest: 'Rest / skip',
      minutesLabel: 'Minutes spent',
      noteLabel: 'Free-form writing',
      notePlaceholder: 'Write your answer, independent judgment, or reflection here…',
      wordCountLabel: '{count} chars',
      answeredProgress: '{done}/{total} filled',
      modeGuidedBtn: 'Guided fields',
      modeFreeBtn: 'Free writing',
      stepFilledBadge: 'Filled',
      stepRequiredBadge: 'Required',
      stepOptionalBadge: 'Optional',
      refTemplatesShow: 'Templates',
      refTemplatesHide: 'Hide templates',
      guideAiToggleShow: 'Tailor questions with AI',
      guideAiToggleHide: 'Hide AI input',
      guideTitle: 'Today’s guided prompts',
      guideAiBadge: 'AI tailored',
      guideBuiltInBadge: 'Guided prompts',
      guideOutputLabel: 'Concrete output today',
      guidePromptCardTitle: 'Prompt / scenario card',
      guideSelfCheckTitle: 'Quick self-check',
      guideContextPlaceholder: 'Optional: add your real context or blocker so AI tailors 3-4 direct prompts…',
      guideAiBtn: 'Tailor prompts with AI',
      guideAiRegenBtn: 'Regenerate prompts',
      guideAiBusyBtn: 'Tailoring prompts…',
      applyTemplateBtn: 'Use in free writing',
      templatePreviewShow: 'Preview template',
      templatePreviewHide: 'Hide template',
      templateAppliedToast: 'Switched to free writing and inserted "{name}"',
      guideReadyToast: 'Generated direct prompts for {date}',
      reviewBtn: 'AI deep review',
      reviewAgainBtn: 'Re-review after edits',
      reviewBackToEditBtn: 'Back to edit',
      reviewBusyBtn: 'Running deep review…',
      reviewCardTitle: 'AI Coach Deep Review',
      reviewReadyToast: 'AI deep review ready — edit above and re-review anytime',
      modelHint: 'Model: {model}',
      saveCheckinBtn: 'Complete check-in',
      updateCheckinBtn: 'Update check-in',
      savingBtn: 'Saving…',
      undoCheckinBtn: 'Remove',
      checkedBadge: 'Checked in',
      notCheckedBadge: 'Pending',
      heatmapTitle: '16-week check-in heatmap',
      heatmapHint: 'Click any square to inspect or backfill that day',
      heatmapLess: 'Less',
      heatmapMore: 'More',
      chartTitle: 'Last 14 days focus (mins)',
      chartTargetHint: 'Dashed line shows daily target',
      recentTitle: 'Recent check-ins',
      recentEmpty: 'No check-ins logged yet. Finish your first one today.',
      tabRoadmap: 'Full roadmap',
      tabSource: 'Original plan',
      tabLibrary: 'All plans ({count})',
      roadmapEmpty: 'This is a recurring daily habit plan — check off your habits above each day.',
      roadmapHint: 'Click any tile to inspect its action and acceptance criteria',
      jumpToWeekBtn: 'Jump to this period',
      sourceEmpty: 'This plan was created manually or imported from JSON without a Markdown source.',
      kindWeekly: 'Weekly plan',
      kindDaily: 'Daily plan',
      kindHabit: 'Daily habits',
      switchToPlan: 'Switch to plan',
      activePlanBadge: 'Active',
      exportTemplateShort: 'Export template',
      exportSnapshotShort: 'Export with logs',
      deletePlanBtn: 'Delete',
      confirmDeleteBtn: 'Confirm delete',
      cancelBtn: 'Cancel',
      closeBtn: 'Close',
      modalImportTitle: 'Upload or import plan',
      modalImportDesc: 'Upload Markdown plans (.md / .txt) or shared .habit-plan.json bundles, or paste plan text directly.',
      chooseFileBtn: 'Choose local file (.md / .txt / .json)',
      selectedFileLabel: 'Selected {count} file(s): {name}',
      clearFilesBtn: 'Clear',
      importedMultiToast: 'Imported {count} improvement plans',
      pasteLabel: 'Or paste Markdown / JSON text',
      pastePlaceholder: '# My 30-day growth plan\n- Read for 30 minutes\n- Write a short reflection',
      overrideStartLabel: 'Custom start date (optional)',
      keepProgressLabel: 'Keep existing check-in logs when importing a snapshot JSON bundle (unchecked starts fresh)',
      importSubmitBtn: 'Import plan',
      importingBtn: 'Importing…',
      modalCreateTitle: 'Create custom plan',
      createTitleLabel: 'Plan title',
      createTitlePlaceholder: 'e.g. 30-day English speaking habit',
      createSubtitleLabel: 'Goal summary (optional)',
      createSubtitlePlaceholder: 'e.g. Practice 20 minutes daily for fluent presentations',
      createKindLabel: 'Plan type',
      createMinutesLabel: 'Default target minutes',
      createItemsLabel: 'Action items (one per line; use | to separate action | acceptance)',
      createItemsPlaceholder: 'Read one industry case and write 3 takeaways\nPractice 15 min speaking\nLog one reflection',
      createSubmitBtn: 'Create plan',
      modalShareTitle: 'Share or export plan',
      modalShareDesc: 'Export as a portable .habit-plan.json bundle so others can import and check in with the exact same plan.',
      shareTemplateTitle: 'Export clean template (recommended for sharing)',
      shareTemplateDesc: 'Includes full structure, schedule, and weekly rhythm — strips all personal check-in logs and notes.',
      shareSnapshotTitle: 'Export full snapshot (includes logs)',
      shareSnapshotDesc: 'Includes both the plan and your full check-in history for backup or reference.',
      exportSuccessMsg: 'Exported "{title}": {path}',
      downloadJsonBtn: 'Download JSON',
      savedToast: 'Saved check-in for {date}',
      deletedToast: 'Removed check-in for {date}',
      importedToast: 'Imported "{title}"',
      createdToast: 'Created "{title}"',
      dropzoneHint: 'Drag and drop a file here, or click below to browse',
      axisMon: 'M',
      axisWed: 'W',
      axisFri: 'F',
      axisSun: 'S',
      minuteUnit: '{min} min',
      unitProgressMeta: '{days} check-in days · {min} mins logged',
      libraryMeta: '{startLabel} {start} · {rate}% · {streak}d streak · {days} check-ins',
    }

    /** 调用宿主插件接口。 */
    async function callApi(action, payload = {}) {
      const endpoint = new URL(`${API_PREFIX}/${action}`, document.baseURI).toString()
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      let data = null
      try {
        data = await res.json()
      } catch {
        throw new Error(`服务返回异常（HTTP ${res.status}）`)
      }
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `操作失败（HTTP ${res.status}）`)
      }
      return data
    }

    /** 触发浏览器下载导出的 JSON 分享包。 */
    function downloadJson(filename, obj) {
      const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      try {
        const a = document.createElement('a')
        a.href = url
        a.download = filename || 'plan.habit-plan.json'
        a.click()
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    }

    /** 日历日加减，不引入本地时区偏移。 */
    function shiftIsoDate(iso, delta) {
      const [y, m, d] = String(iso).split('-').map(Number)
      const dt = new Date(Date.UTC(y, m - 1, d + delta))
      return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
    }

    function readFileAsBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const res = String(reader.result || '')
          const comma = res.indexOf(',')
          resolve(comma >= 0 ? res.slice(comma + 1) : res)
        }
        reader.onerror = () => reject(new Error('读取本地文件失败'))
        reader.readAsDataURL(file)
      })
    }

    const STYLES = `
.dhc-root {
  height: 100%;
  width: 100%;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  box-sizing: border-box;
}
.dhc-root *, .dhc-root *::before, .dhc-root *::after {
  box-sizing: border-box;
}
.dhc-shell {
  max-width: 1220px;
  margin: 0 auto;
  padding: 22px 24px 40px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.dhc-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.dhc-title-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 240px;
}
.dhc-title {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--dsw-alias-label-primary);
}
.dhc-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
  line-height: 1.5;
}
.dhc-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dhc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 34px;
  padding: 0 13px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, opacity 0.15s ease;
  white-space: nowrap;
}
.dhc-btn:hover:not(:disabled) {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.dhc-btn:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}
.dhc-btn-primary {
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
  color: #ffffff;
}
.dhc-btn-primary:hover:not(:disabled) {
  opacity: 0.92;
  background: var(--dsw-alias-brand-primary);
  border-color: var(--dsw-alias-brand-primary);
}
.dhc-btn-success {
  background: var(--dsw-alias-state-success-primary);
  border-color: var(--dsw-alias-state-success-primary);
  color: #ffffff;
}
.dhc-btn-success:hover:not(:disabled) {
  opacity: 0.92;
  background: var(--dsw-alias-state-success-primary);
  border-color: var(--dsw-alias-state-success-primary);
}
.dhc-btn-danger {
  color: var(--dsw-alias-state-error-primary);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1));
}
.dhc-btn-sm {
  height: 28px;
  padding: 0 10px;
  font-size: 12px;
  border-radius: 7px;
}
.dhc-switcher {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dhc-plan-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
  max-width: 260px;
}
.dhc-plan-pill-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dhc-today-dot {
  color: var(--dsw-alias-state-success-primary);
  font-weight: 700;
  flex-shrink: 0;
}
.dhc-plan-pill:hover {
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
}
.dhc-plan-pill.is-active {
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.dhc-plan-pill-badge {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
}
.dhc-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 13px;
  flex-wrap: wrap;
}
.dhc-banner-error {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-1));
}
.dhc-banner-success {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, var(--dsw-alias-bg-layer-1));
}
.dhc-banner-warn {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, var(--dsw-alias-bg-layer-1));
}
.dhc-stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
@media (max-width: 860px) {
  .dhc-stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.dhc-card {
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  padding: 16px;
}
.dhc-stat-label {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  margin-bottom: 6px;
}
.dhc-stat-value {
  font-size: 24px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--dsw-alias-label-primary);
}
.dhc-stat-sub {
  margin-top: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dhc-progress-track {
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  overflow: hidden;
  margin-top: 8px;
}
.dhc-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-primary);
  transition: width 0.25s ease;
}
.dhc-main-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
@media (max-width: 960px) {
  .dhc-main-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
.dhc-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.dhc-date-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dhc-date-center {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dhc-date-title {
  font-size: 16px;
  font-weight: 650;
}
.dhc-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
}
.dhc-badge-success {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent);
  color: var(--dsw-alias-state-success-primary);
}
.dhc-badge-brand {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.dhc-badge-warn {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent);
  color: var(--dsw-alias-state-warn-primary);
}
.dhc-controls-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 12px;
}
.dhc-seg {
  display: inline-flex;
  background: var(--dsw-alias-bg-layer-2);
  padding: 3px;
  border-radius: 9px;
  gap: 2px;
}
.dhc-seg-btn {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 7px;
  cursor: pointer;
}
.dhc-seg-btn.is-active {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.dhc-inline-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dhc-input, .dhc-select, .dhc-textarea {
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  padding: 6px 10px;
}
.dhc-input:focus, .dhc-select:focus, .dhc-textarea:focus {
  outline: none;
  border-color: var(--dsw-alias-brand-primary);
}
.dhc-textarea {
  width: 100%;
  min-height: 120px;
  resize: vertical;
  line-height: 1.55;
}
.dhc-guide-box {
  margin-top: 14px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 35%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, var(--dsw-alias-bg-layer-1));
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dhc-prompt-card {
  padding: 10px 12px;
  border-radius: 9px;
  border-left: 3px solid var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre-wrap;
}
.dhc-step-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dhc-step-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 13px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  width: 100%;
  text-align: left;
  color: inherit;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dhc-step-card:focus-within {
  border-color: var(--dsw-alias-brand-primary);
}
.dhc-step-card.is-checked {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 50%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 5%, var(--dsw-alias-bg-base));
}
.dhc-step-card.is-checked .dhc-checkbox {
  background: var(--dsw-alias-state-success-primary);
  border-color: var(--dsw-alias-state-success-primary);
  color: #ffffff;
}
.dhc-step-top {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.dhc-step-check-btn {
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}
.dhc-step-input {
  width: 100%;
  min-height: 72px;
  padding: 9px 11px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.55;
  font-family: inherit;
  resize: vertical;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dhc-step-input:focus {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-base);
}
.dhc-ref-box {
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px dashed var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dhc-step-num {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-brand-primary);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}
.dhc-step-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dhc-step-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}
.dhc-step-howto {
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
  line-height: 1.55;
}
.dhc-selfcheck-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  line-height: 1.5;
}
.dhc-ai-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.dhc-tpl-preview {
  margin: 0;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  max-height: 220px;
  overflow-y: auto;
}
.dhc-review-box {
  padding: 14px 16px;
  border-radius: 11px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 6%, var(--dsw-alias-bg-base));
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dhc-review-body {
  font-size: 13px;
  line-height: 1.68;
  color: var(--dsw-alias-label-primary);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dhc-review-h {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--dsw-alias-label-primary);
  margin-top: 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 75%, transparent);
}
.dhc-review-h:first-child {
  margin-top: 0;
}
.dhc-review-p {
  margin: 0;
}
.dhc-review-ul {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.dhc-review-quote {
  margin: 0;
  padding: 6px 10px;
  border-left: 3px solid var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 6%, var(--dsw-alias-bg-base));
  border-radius: 0 6px 6px 0;
  color: var(--dsw-alias-label-secondary);
}
.dhc-review-code {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-2);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}
.dhc-unit-box {
  margin-top: 14px;
  padding: 13px 14px;
  border-radius: 11px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dhc-unit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.dhc-unit-phase {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dhc-unit-line {
  font-size: 13px;
  line-height: 1.55;
}
.dhc-unit-line strong {
  color: var(--dsw-alias-label-primary);
  margin-right: 6px;
}
.dhc-section-title {
  font-size: 14px;
  font-weight: 650;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dhc-task-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
}
.dhc-task-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 12px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  cursor: pointer;
  text-align: left;
  width: 100%;
  color: inherit;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dhc-task-item:hover {
  border-color: var(--dsw-alias-brand-primary);
}
.dhc-task-item.is-checked {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 50%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-base));
}
.dhc-checkbox {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1.5px solid var(--dsw-alias-border-l2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
  font-size: 12px;
  font-weight: 700;
}
.dhc-task-item.is-checked .dhc-checkbox {
  background: var(--dsw-alias-state-success-primary);
  border-color: var(--dsw-alias-state-success-primary);
  color: #ffffff;
}
.dhc-task-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dhc-task-title {
  font-size: 13.5px;
  font-weight: 550;
  line-height: 1.45;
}
.dhc-task-item.is-checked .dhc-task-title {
  text-decoration: line-through;
  opacity: 0.78;
}
.dhc-task-detail {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  line-height: 1.45;
}
.dhc-form-block {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dhc-form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.dhc-min-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.dhc-chip {
  height: 28px;
  padding: 0 9px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
}
.dhc-chip.is-active {
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
  font-weight: 600;
}
.dhc-heatmap-wrap {
  margin-top: 12px;
  overflow-x: auto;
}
.dhc-heat-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.dhc-heat-scale {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dhc-heat-swatch {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  display: inline-block;
}
.dhc-hover-bar {
  margin-top: 6px;
  min-height: 18px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.dhc-recent-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
  max-height: 220px;
  overflow-y: auto;
}
.dhc-recent-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  cursor: pointer;
  text-align: left;
  width: 100%;
  color: inherit;
}
.dhc-recent-item:hover {
  border-color: var(--dsw-alias-brand-primary);
}
.dhc-recent-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}
.dhc-recent-note {
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
  line-height: 1.45;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.dhc-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  padding-bottom: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.dhc-tab {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  font-weight: 500;
  padding: 6px 12px;
  border-radius: 8px;
  cursor: pointer;
}
.dhc-tab.is-active {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-weight: 650;
}
.dhc-phase-group {
  margin-bottom: 16px;
}
.dhc-phase-title {
  font-size: 13px;
  font-weight: 650;
  margin: 0 0 8px;
  color: var(--dsw-alias-label-primary);
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dhc-roadmap-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 8px;
}
.dhc-unit-tile {
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  text-align: left;
  cursor: pointer;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 5px;
  transition: border-color 0.15s ease, transform 0.12s ease;
}
.dhc-unit-tile:hover {
  border-color: var(--dsw-alias-brand-primary);
  transform: translateY(-1px);
}
.dhc-unit-tile.is-selected {
  border-color: var(--dsw-alias-brand-primary);
  box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary);
}
.dhc-unit-tile.status-done {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 50%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, var(--dsw-alias-bg-base));
}
.dhc-unit-tile.status-active {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-base));
}
.dhc-unit-tile.status-partial {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 50%, var(--dsw-alias-border-l1));
}
.dhc-tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 700;
}
.dhc-tile-text {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.dhc-tile-meta {
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.dhc-detail-drawer {
  margin-bottom: 14px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-2);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dhc-library-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.dhc-plan-card {
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dhc-plan-card.is-active {
  border-color: var(--dsw-alias-brand-primary);
}
.dhc-source-pre {
  white-space: pre-wrap;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.65;
  padding: 14px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-base);
  border: 1px solid var(--dsw-alias-border-l1);
  max-height: 460px;
  overflow-y: auto;
  margin: 0;
}
.dhc-empty {
  padding: 44px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.dhc-empty-steps {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-2);
  padding: 14px 18px;
  border-radius: 10px;
  max-width: 520px;
  width: 100%;
}
.dhc-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 999;
}
.dhc-modal {
  width: 100%;
  max-width: 560px;
  max-height: 88vh;
  overflow-y: auto;
  background: var(--dsw-alias-bg-overlay);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
}
.dhc-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.dhc-modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 650;
}
.dhc-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dhc-field-label {
  font-size: 12.5px;
  font-weight: 550;
  color: var(--dsw-alias-label-secondary);
}
.dhc-dropzone {
  border: 1.5px dashed var(--dsw-alias-border-l2);
  border-radius: 12px;
  padding: 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  background: var(--dsw-alias-bg-layer-1);
  transition: border-color 0.15s ease, background 0.15s ease;
}
.dhc-dropzone.is-dragging {
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1));
}
.dhc-form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 540px) {
  .dhc-form-grid-3 {
    grid-template-columns: minmax(0, 1fr);
  }
}
.dhc-share-option {
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
`

    function heatFillColor(level) {
      if (level <= 0) return 'var(--dsw-alias-bg-layer-2)'
      if (level === 1) return 'color-mix(in srgb, var(--dsw-alias-state-success-primary) 26%, var(--dsw-alias-bg-layer-2))'
      if (level === 2) return 'color-mix(in srgb, var(--dsw-alias-state-success-primary) 50%, var(--dsw-alias-bg-layer-2))'
      if (level === 3) return 'color-mix(in srgb, var(--dsw-alias-state-success-primary) 75%, var(--dsw-alias-bg-layer-2))'
      return 'var(--dsw-alias-state-success-primary)'
    }

    function SidebarIcon(props) {
      const size = Number(props?.size) || 18
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 20 20',
        fill: 'none',
        'aria-hidden': 'true',
      },
      h('rect', {
        x: '3',
        y: '4.2',
        width: '14',
        height: '12.6',
        rx: '2.6',
        stroke: 'currentColor',
        strokeWidth: '1.5',
      }),
      h('path', {
        d: 'M6.6 2.6V5.2M13.4 2.6V5.2M3.4 8H16.6',
        stroke: 'currentColor',
        strokeWidth: '1.4',
        strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M7.1 12.2L9.2 14.2L13.1 10.2',
        stroke: 'currentColor',
        strokeWidth: '1.6',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH_DICT, en: EN_DICT }), 'dsh-habit-checkin: locale')
        const t = ctx.locale.bind(NS)

        function tr(key, vars) {
          let text = String(t(key) || ZH_DICT[key] || key)
          if (vars) {
            for (const [k, v] of Object.entries(vars)) {
              text = text.replaceAll(`{${k}}`, String(v ?? ''))
            }
          }
          return text
        }

        function getActivePlaybookSteps(dp) {
          const pb = dp?.playbook
          if (!pb) return []
          if (Array.isArray(pb.aiGuide?.steps) && pb.aiGuide.steps.length > 0) return pb.aiGuide.steps
          return Array.isArray(pb.steps) ? pb.steps : []
        }

        function resolveStepId(step, idx, dp) {
          return step?.id || dp?.tasks?.[idx]?.id || `step-${idx + 1}`
        }

        function composeStructuredNote(steps, answersMap, dp) {
          const parts = []
          steps.forEach((s, idx) => {
            const sid = resolveStepId(s, idx, dp)
            const val = String(answersMap?.[sid] || '').trim()
            if (!val) return
            parts.push(`### ${idx + 1}. ${s.title || `问题 ${idx + 1}`}\n${val}`)
          })
          return parts.join('\n\n')
        }

        function parseStructuredNote(noteText, steps, dp) {
          const raw = String(noteText || '').trim()
          if (!steps || steps.length === 0) return { mode: 'free', answers: {} }
          if (!raw) return { mode: 'guided', answers: {} }

          const sectionRe = /^###\s+(.+)$/gm
          const matches = [...raw.matchAll(sectionRe)]
          if (matches.length === 0) {
            return { mode: 'free', answers: {} }
          }

          const answers = {}
          let matchedCount = 0
          for (let i = 0; i < matches.length; i += 1) {
            const heading = String(matches[i][1] || '').trim()
            const start = matches[i].index + matches[i][0].length
            const end = i + 1 < matches.length ? matches[i + 1].index : raw.length
            const body = raw.slice(start, end).trim()
            if (!body) continue

            const cleanHeading = heading.replace(/^\d+[.、)\s]+/, '').trim()
            let targetIdx = steps.findIndex((s) => s.title && (s.title === cleanHeading || cleanHeading.includes(s.title) || s.title.includes(cleanHeading)))
            if (targetIdx < 0) {
              const numMatch = heading.match(/^(\d+)[.、)\s]/)
              if (numMatch) {
                const n = Number(numMatch[1]) - 1
                if (n >= 0 && n < steps.length) targetIdx = n
              }
            }
            if (targetIdx >= 0) {
              const sid = resolveStepId(steps[targetIdx], targetIdx, dp)
              answers[sid] = answers[sid] ? `${answers[sid]}\n\n${body}` : body
              matchedCount += 1
            }
          }
          if (matchedCount === 0) return { mode: 'free', answers: {} }
          return { mode: 'guided', answers }
        }

        function renderInlineMarkdown(text, keyPrefix) {
          const nodes = []
          const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`)/g
          let lastIdx = 0
          let m
          let idx = 0
          while ((m = tokenRe.exec(text)) !== null) {
            if (m.index > lastIdx) nodes.push(text.slice(lastIdx, m.index))
            const tok = m[0]
            if (tok.startsWith('**') && tok.endsWith('**')) {
              nodes.push(h('strong', { key: `${keyPrefix}-b-${idx}` }, tok.slice(2, -2)))
            } else if (tok.startsWith('`') && tok.endsWith('`')) {
              nodes.push(h('code', { key: `${keyPrefix}-c-${idx}`, className: 'dhc-review-code' }, tok.slice(1, -1)))
            }
            lastIdx = m.index + tok.length
            idx += 1
          }
          if (lastIdx < text.length) nodes.push(text.slice(lastIdx))
          return nodes.length > 0 ? nodes : text
        }

        function renderReviewMarkdown(text) {
          const lines = String(text || '').replace(/\r\n/g, '\n').split('\n')
          const blocks = []
          let listItems = []
          let listOrdered = false

          const flushList = () => {
            if (listItems.length === 0) return
            blocks.push(
              h(listOrdered ? 'ol' : 'ul', { key: `list-${blocks.length}`, className: 'dhc-review-ul' },
                listItems.map((item, i) => h('li', { key: i }, renderInlineMarkdown(item, `li-${blocks.length}-${i}`))),
              ),
            )
            listItems = []
          }

          lines.forEach((rawLine, lineIdx) => {
            const line = rawLine.trim()
            if (!line) {
              flushList()
              return
            }
            const headingMatch = line.match(/^#{1,4}\s+(.+)$/)
            if (headingMatch) {
              flushList()
              blocks.push(h('div', { key: `h-${lineIdx}`, className: 'dhc-review-h' }, renderInlineMarkdown(headingMatch[1], `h-${lineIdx}`)))
              return
            }
            const quoteMatch = line.match(/^>\s*(.+)$/)
            if (quoteMatch) {
              flushList()
              blocks.push(h('div', { key: `q-${lineIdx}`, className: 'dhc-review-quote' }, renderInlineMarkdown(quoteMatch[1], `q-${lineIdx}`)))
              return
            }
            const ulMatch = line.match(/^[-*•]\s+(.+)$/)
            if (ulMatch) {
              if (listItems.length > 0 && listOrdered) flushList()
              listOrdered = false
              listItems.push(ulMatch[1])
              return
            }
            const olMatch = line.match(/^\d+[.、)]\s+(.+)$/)
            if (olMatch) {
              if (listItems.length > 0 && !listOrdered) flushList()
              listOrdered = true
              listItems.push(olMatch[1])
              return
            }
            flushList()
            blocks.push(h('p', { key: `p-${lineIdx}`, className: 'dhc-review-p' }, renderInlineMarkdown(line, `p-${lineIdx}`)))
          })
          flushList()
          return blocks
        }

        function HabitCheckinPanel() {
          const localeSnap = React.useSyncExternalStore(
            (listener) => ctx.locale.subscribe(listener),
            () => ctx.locale.getSnapshot(),
          )
          const isEnglish = String(localeSnap?.id || localeSnap?.locale || '').toLowerCase().startsWith('en')

          const fileInputRef = React.useRef(null)
          const rootRef = React.useRef(null)
          const noteRef = React.useRef(null)
          const guideBoxRef = React.useRef(null)

          const [plans, setPlans] = React.useState([])
          const [activePlanId, setActivePlanId] = React.useState('')
          const [dashboard, setDashboard] = React.useState(null)
          const [modelInfo, setModelInfo] = React.useState({ active: null })
          const [selectedDate, setSelectedDate] = React.useState('')
          const [busy, setBusy] = React.useState('')
          const [errorMsg, setErrorMsg] = React.useState('')
          const [notice, setNotice] = React.useState(null)
          const [bottomTab, setBottomTab] = React.useState('roadmap')
          const [selectedUnitCode, setSelectedUnitCode] = React.useState('')
          const [hoveredCell, setHoveredCell] = React.useState(null)
          const [sourceText, setSourceText] = React.useState('')
          const [confirmDeleteId, setConfirmDeleteId] = React.useState('')

          // 今日打卡表单状态
          const [checkedTaskIds, setCheckedTaskIds] = React.useState([])
          const [statusInput, setStatusInput] = React.useState('done')
          const [minutesInput, setMinutesInput] = React.useState('30')
          const [noteInput, setNoteInput] = React.useState('')
          const [writeMode, setWriteMode] = React.useState('guided')
          const [stepAnswers, setStepAnswers] = React.useState({})
          const [coachContext, setCoachContext] = React.useState('')
          const [showAiInput, setShowAiInput] = React.useState(false)
          const [showRefTemplates, setShowRefTemplates] = React.useState(false)
          const [showTemplatePreview, setShowTemplatePreview] = React.useState(false)
          const [selectedTplId, setSelectedTplId] = React.useState('')

          // 弹窗状态
          const [modal, setModal] = React.useState('')
          const [importFiles, setImportFiles] = React.useState([])
          const [isDragging, setIsDragging] = React.useState(false)
          const [importText, setImportText] = React.useState('')
          const [importStartDate, setImportStartDate] = React.useState('')
          const [importKeepProgress, setImportKeepProgress] = React.useState(false)
          const [modalError, setModalError] = React.useState('')

          const [newTitle, setNewTitle] = React.useState('')
          const [newSubtitle, setNewSubtitle] = React.useState('')
          const [newKind, setNewKind] = React.useState('habit')
          const [newStartDate, setNewStartDate] = React.useState('')
          const [newMinutes, setNewMinutes] = React.useState('30')
          const [newItemsText, setNewItemsText] = React.useState('')

          const closeModal = React.useCallback(() => {
            setModal('')
            setModalError('')
            setIsDragging(false)
            setImportFiles([])
            setImportText('')
            setImportStartDate('')
            setImportKeepProgress(false)
            setNewTitle('')
            setNewSubtitle('')
            setNewItemsText('')
          }, [])

          const openModal = React.useCallback((kind) => {
            setModalError('')
            setErrorMsg('')
            setModal(kind)
          }, [])
          const applyDashboardResponse = React.useCallback((res) => {
            setPlans(Array.isArray(res.plans) ? res.plans : [])
            setActivePlanId(res.activePlanId || '')
            setDashboard(res.dashboard || null)
            if (res.modelInfo) setModelInfo(res.modelInfo)
            if (res.dashboard?.dayPlan) {
              const dp = res.dashboard.dayPlan
              const activeSteps = getActivePlaybookSteps(dp)
              setSelectedDate(dp.date)
              setSelectedTplId('')
              setShowRefTemplates(false)
              setShowTemplatePreview(false)
              if (dp.checkin) {
                const savedNote = dp.checkin.note || ''
                const parsed = parseStructuredNote(savedNote, activeSteps, dp)
                setCheckedTaskIds(Array.isArray(dp.checkin.completedTaskIds) ? dp.checkin.completedTaskIds : [])
                setStatusInput(dp.checkin.status || 'done')
                setMinutesInput(String(dp.checkin.minutes ?? dp.targetMinutes ?? 30))
                setNoteInput(savedNote)
                setWriteMode(parsed.mode)
                setStepAnswers(parsed.answers)
              } else {
                setCheckedTaskIds([])
                setStatusInput(dp.mode === 'pause' ? 'rest' : 'done')
                setMinutesInput(String(dp.targetMinutes ?? 30))
                setNoteInput('')
                setWriteMode(activeSteps.length > 0 ? 'guided' : 'free')
                setStepAnswers({})
              }
            }
          }, [])

          const loadDashboard = React.useCallback(async (planId = '', date = '') => {
            setErrorMsg('')
            try {
              const res = await callApi('dashboard', { planId, date })
              applyDashboardResponse(res)
              setSourceText('')
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            }
          }, [applyDashboardResponse])

          React.useEffect(() => {
            void loadDashboard()
          }, [loadDashboard])

          // Esc 关闭弹窗
          React.useEffect(() => {
            if (!modal) return undefined
            const onKey = (e) => {
              if (e.key === 'Escape') closeModal()
            }
            window.addEventListener('keydown', onKey)
            return () => window.removeEventListener('keydown', onKey)
          }, [modal, closeModal])

          // 切换到「计划原稿」时按需加载原稿
          React.useEffect(() => {
            if (bottomTab !== 'source' || !activePlanId || !dashboard?.plan?.hasSource) return
            let cancelled = false
            callApi('source', { planId: activePlanId })
              .then((res) => {
                if (!cancelled) setSourceText(res.source || '')
              })
              .catch((err) => {
                if (!cancelled) setErrorMsg(String(err?.message || err))
              })
            return () => { cancelled = true }
          }, [bottomTab, activePlanId, dashboard?.plan?.hasSource])

          const handleSwitchPlan = async (planId) => {
            if (!planId || planId === activePlanId) return
            setBusy('switch')
            setErrorMsg('')
            try {
              const res = await callApi('activate', { planId })
              applyDashboardResponse(res)
              setSelectedUnitCode('')
              setSourceText('')
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleChangeDate = async (nextDate) => {
            if (!activePlanId || !nextDate) return
            await loadDashboard(activePlanId, nextDate)
          }

          const handleToggleTask = (taskId) => {
            if (!dashboard?.dayPlan) return
            const total = dashboard.dayPlan.tasks.length
            setCheckedTaskIds((prev) => {
              const next = prev.includes(taskId)
                ? prev.filter((id) => id !== taskId)
                : [...prev, taskId]
              if (next.length >= total && total > 0) setStatusInput('done')
              else if (next.length > 0) setStatusInput('partial')
              return next
            })
          }

          const handleSaveCheckin = async () => {
            if (!activePlanId || !dashboard?.dayPlan || busy) return
            setBusy('save')
            setErrorMsg('')
            try {
              const dp = dashboard.dayPlan
              const taskIds = checkedTaskIds.length > 0
                ? checkedTaskIds
                : (statusInput === 'done' ? dp.tasks.map((x) => x.id) : [])
              const res = await callApi('checkin/save', {
                planId: activePlanId,
                date: dp.date,
                status: statusInput,
                minutes: Number(minutesInput) || 0,
                completedTaskIds: taskIds,
                note: noteInput,
                unitCode: dp.unit?.code || '',
              })
              applyDashboardResponse(res)
              setNotice({ kind: 'success', text: tr('savedToast', { date: dp.date }) })
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleDeleteCheckin = async () => {
            if (!activePlanId || !dashboard?.dayPlan || busy) return
            setBusy('save')
            setErrorMsg('')
            try {
              const d = dashboard.dayPlan.date
              const res = await callApi('checkin/delete', { planId: activePlanId, date: d })
              applyDashboardResponse(res)
              setNotice({ kind: 'info', text: tr('deletedToast', { date: d }) })
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleUpdateSettings = async (patch) => {
            if (!activePlanId || busy) return
            setBusy('settings')
            setErrorMsg('')
            try {
              const res = await callApi('settings/update', {
                planId: activePlanId,
                date: selectedDate,
                ...patch,
              })
              applyDashboardResponse(res)
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleToggleUnit = async (unitCode, nextCompleted) => {
            if (!activePlanId || !unitCode || busy) return
            setBusy('unit')
            setErrorMsg('')
            try {
              const res = await callApi('unit/toggle', {
                planId: activePlanId,
                unitCode,
                completed: nextCompleted,
                date: selectedDate,
              })
              applyDashboardResponse(res)
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleImportSubmit = async () => {
            if (busy) return
            setBusy('import')
            setModalError('')
            try {
              if (importFiles.length > 0) {
                let lastRes = null
                for (const file of importFiles) {
                  const dataBase64 = await readFileAsBase64(file)
                  lastRes = await callApi('import', {
                    filename: file.name,
                    dataBase64,
                    keepProgress: importKeepProgress,
                    startDate: importStartDate.trim(),
                  })
                }
                if (lastRes) applyDashboardResponse(lastRes)
                const importedCount = importFiles.length
                const lastTitle = lastRes?.plan?.title || ''
                closeModal()
                setNotice({
                  kind: 'success',
                  text: importedCount > 1
                    ? tr('importedMultiToast', { count: importedCount })
                    : tr('importedToast', { title: lastTitle }),
                })
              } else {
                const res = await callApi('import', {
                  filename: 'pasted-plan.md',
                  text: importText,
                  keepProgress: importKeepProgress,
                  startDate: importStartDate.trim(),
                })
                applyDashboardResponse(res)
                closeModal()
                setNotice({ kind: 'success', text: tr('importedToast', { title: res.plan.title }) })
              }
            } catch (err) {
              setModalError(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleImportSample = async () => {
            if (busy) return
            setBusy('import')
            setErrorMsg('')
            setModalError('')
            try {
              const res = await callApi('import-sample', {})
              applyDashboardResponse(res)
              closeModal()
              setNotice({ kind: 'success', text: tr('importedToast', { title: res.plan.title }) })
            } catch (err) {
              if (modal) setModalError(String(err?.message || err))
              else setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleCreateSubmit = async () => {
            if (busy) return
            setBusy('create')
            setModalError('')
            try {
              const res = await callApi('create', {
                title: newTitle,
                subtitle: newSubtitle,
                kind: newKind,
                startDate: newStartDate,
                targetMinutes: Number(newMinutes) || 30,
                itemsText: newItemsText,
              })
              applyDashboardResponse(res)
              closeModal()
              setNotice({ kind: 'success', text: tr('createdToast', { title: res.plan.title }) })
            } catch (err) {
              setModalError(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleExport = async (planId, mode) => {
            if (!planId || busy) return
            setBusy('export')
            setErrorMsg('')
            try {
              const res = await callApi('export', { planId, mode })
              setModal('')
              setNotice({
                kind: 'export',
                text: tr('exportSuccessMsg', { title: res.title, path: res.path }),
                filename: res.filename,
                bundle: res.bundle,
              })
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleDeletePlan = async (planId) => {
            if (!planId || busy) return
            setBusy('delete')
            setErrorMsg('')
            try {
              const res = await callApi('delete', { planId })
              applyDashboardResponse(res)
              setConfirmDeleteId('')
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleGenerateGuide = async () => {
            if (!activePlanId || !dashboard?.dayPlan || busy) return
            setBusy('guide')
            setErrorMsg('')
            try {
              const d = dashboard.dayPlan.date
              const res = await callApi('coach/guide', {
                planId: activePlanId,
                date: d,
                userContext: coachContext,
              })
              applyDashboardResponse(res)
              setNotice({ kind: 'success', text: tr('guideReadyToast', { date: d }) })
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleStepAnswerChange = (stepId, value, steps) => {
            if (!dashboard?.dayPlan) return
            const dpNow = dashboard.dayPlan
            const nextAnswers = { ...stepAnswers, [stepId]: value }
            setStepAnswers(nextAnswers)
            setNoteInput(composeStructuredNote(steps, nextAnswers, dpNow))

            const hasText = Boolean(String(value || '').trim())
            setCheckedTaskIds((prev) => {
              const exists = prev.includes(stepId)
              if (hasText && !exists) {
                const next = [...prev, stepId]
                if (next.length >= steps.length && steps.length > 0) setStatusInput('done')
                else if (next.length > 0) setStatusInput('partial')
                return next
              }
              if (!hasText && exists) {
                const next = prev.filter((id) => id !== stepId)
                if (next.length >= steps.length && steps.length > 0) setStatusInput('done')
                else if (next.length > 0) setStatusInput('partial')
                return next
              }
              return prev
            })
          }

          const handleSwitchWriteMode = (nextMode, steps) => {
            if (nextMode === writeMode) return
            const dpNow = dashboard?.dayPlan
            if (nextMode === 'free') {
              const composed = composeStructuredNote(steps, stepAnswers, dpNow)
              if (composed && !noteInput.trim()) setNoteInput(composed)
              setWriteMode('free')
              return
            }
            // 从整段自由写作切回分栏：优先按标题解析，若原稿是纯段落则放入第 1 栏避免丢失
            const parsed = parseStructuredNote(noteInput, steps, dpNow)
            if (Object.keys(parsed.answers).length > 0) {
              setStepAnswers(parsed.answers)
            } else if (noteInput.trim() && steps.length > 0) {
              const firstId = resolveStepId(steps[0], 0, dpNow)
              const seeded = { [firstId]: noteInput.trim() }
              setStepAnswers(seeded)
              setNoteInput(composeStructuredNote(steps, seeded, dpNow))
            }
            setWriteMode('guided')
          }

          const handleReviewDraft = async () => {
            if (!activePlanId || !dashboard?.dayPlan || busy) return
            if (!noteInput.trim()) return
            setBusy('review')
            setErrorMsg('')
            try {
              const d = dashboard.dayPlan.date
              const res = await callApi('coach/review', {
                planId: activePlanId,
                date: d,
                draft: noteInput,
              })
              // 保留用户刚写的分栏与草稿内容不被覆盖
              const keepDraft = noteInput
              const keepMode = writeMode
              const keepAnswers = { ...stepAnswers }
              const keepChecked = [...checkedTaskIds]
              applyDashboardResponse(res)
              setNoteInput(keepDraft)
              setWriteMode(keepMode)
              setStepAnswers(keepAnswers)
              setCheckedTaskIds(keepChecked)
              setNotice({ kind: 'success', text: tr('reviewReadyToast') })
            } catch (err) {
              setErrorMsg(String(err?.message || err))
            } finally {
              setBusy('')
            }
          }

          const handleApplyTemplate = (tplTitle, tplContent) => {
            if (!tplContent) return
            setWriteMode('free')
            setNoteInput((prev) => (prev.trim() ? `${prev.trim()}\n\n${tplContent}` : tplContent))
            setNotice({ kind: 'success', text: tr('templateAppliedToast', { name: tplTitle }) })
            setTimeout(() => {
              noteRef.current?.focus()
              noteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }, 50)
          }

          const kindLabel = (kind) => (
            kind === 'weekly' ? tr('kindWeekly') : kind === 'daily' ? tr('kindDaily') : tr('kindHabit')
          )

          const dp = dashboard?.dayPlan || null
          const stats = dashboard?.stats || null
          const plan = dashboard?.plan || null

          // 按阶段分组路线图单元
          const groupedUnits = React.useMemo(() => {
            const list = stats?.unitSummaries || []
            const map = new Map()
            for (const u of list) {
              const key = u.phase || '核心阶段'
              if (!map.has(key)) map.set(key, { phase: key, dateRange: u.phaseDateRange || '', items: [] })
              map.get(key).items.push(u)
            }
            return Array.from(map.values())
          }, [stats?.unitSummaries])

          const selectedUnitDetail = React.useMemo(() => {
            if (!selectedUnitCode || !stats?.unitSummaries) return null
            return stats.unitSummaries.find((u) => u.code === selectedUnitCode) || null
          }, [selectedUnitCode, stats?.unitSummaries])

          // 渲染 16 周 SVG 热力图
          const renderHeatmap = () => {
            if (!stats?.heatmap?.length) return null
            const cell = 15
            const gap = 4
            const leftPad = 24
            const cols = 16
            const width = leftPad + cols * (cell + gap) + 4
            const height = 7 * (cell + gap) + 8
            const dayLabels = [
              { row: 0, text: tr('axisMon') },
              { row: 2, text: tr('axisWed') },
              { row: 4, text: tr('axisFri') },
              { row: 6, text: tr('axisSun') },
            ]
            return h('div', { className: 'dhc-card' },
              h('h3', { className: 'dhc-section-title' },
                h('span', null, tr('heatmapTitle')),
                h('span', { className: 'dhc-unit-phase' }, tr('heatmapHint')),
              ),
              h('div', { className: 'dhc-heatmap-wrap' },
                h('svg', {
                  width: '100%',
                  viewBox: `0 0 ${width} ${height}`,
                  style: { maxWidth: `${width * 1.45}px`, display: 'block' },
                  role: 'img',
                  'aria-label': tr('heatmapTitle'),
                },
                  dayLabels.map((dl) => h('text', {
                    key: dl.row,
                    x: 2,
                    y: dl.row * (cell + gap) + 12,
                    fontSize: '10',
                    fill: 'var(--dsw-alias-label-secondary)',
                  }, dl.text)),
                  stats.heatmap.map((item) => {
                    const x = leftPad + item.weekCol * (cell + gap)
                    const y = (item.weekday - 1) * (cell + gap) + 2
                    const isSelected = item.date === selectedDate
                    return h('rect', {
                      key: item.date,
                      x,
                      y,
                      width: cell,
                      height: cell,
                      rx: 3.5,
                      fill: heatFillColor(item.level),
                      stroke: isSelected
                        ? 'var(--dsw-alias-brand-primary)'
                        : item.isToday
                          ? 'var(--dsw-alias-label-primary)'
                          : 'var(--dsw-alias-border-l1)',
                      strokeWidth: isSelected ? 1.8 : item.isToday ? 1.2 : 0.6,
                      opacity: item.isFuture && item.level === 0 ? 0.45 : 1,
                      style: { cursor: 'pointer' },
                      onMouseEnter: () => setHoveredCell(item),
                      onMouseLeave: () => setHoveredCell(null),
                      onClick: () => void handleChangeDate(item.date),
                    }, h('title', null, `${item.date} ${(isEnglish ? item.unitLabelEn : item.unitLabel) ? `(${isEnglish ? item.unitLabelEn : item.unitLabel}) ` : ''}${item.minutes}m`))
                  }),
                ),
              ),
              h('div', { className: 'dhc-hover-bar' },
                hoveredCell
                  ? `${hoveredCell.date}${(isEnglish ? hoveredCell.unitLabelEn : hoveredCell.unitLabel) ? ` · ${isEnglish ? hoveredCell.unitLabelEn : hoveredCell.unitLabel}` : ''} · ${tr('minuteUnit', { min: hoveredCell.minutes })}${hoveredCell.note ? ` · ${hoveredCell.note.slice(0, 36)}` : ''}`
                  : (dp ? `${dp.date} (${isEnglish ? dp.weekdayEn : dp.weekdayLabel})` : ''),
              ),
              h('div', { className: 'dhc-heat-legend' },
                h('span', null, `${stats.heatmap[0].date} → ${stats.heatmap[stats.heatmap.length - 1].date}`),
                h('div', { className: 'dhc-heat-scale' },
                  h('span', null, tr('heatmapLess')),
                  [0, 1, 2, 3, 4].map((lvl) => h('span', {
                    key: lvl,
                    className: 'dhc-heat-swatch',
                    style: { background: heatFillColor(lvl), border: '1px solid var(--dsw-alias-border-l1)' },
                  })),
                  h('span', null, tr('heatmapMore')),
                ),
              ),
            )
          }

          // 渲染近 14 天投入时长 SVG 柱状图
          const renderRecentChart = () => {
            if (!stats?.recent14Days?.length) return null
            const list = stats.recent14Days
            const maxVal = Math.max(
              60,
              ...list.map((d) => Math.max(d.minutes, d.targetMinutes)),
            )
            const w = 420
            const chartH = 112
            const topPad = 14
            const bottomPad = 24
            const barW = 18
            const step = (w - 20) / list.length
            const avgTarget = Math.round(list.reduce((s, d) => s + d.targetMinutes, 0) / list.length)
            const targetY = topPad + chartH - Math.round((avgTarget / maxVal) * chartH)

            return h('div', { className: 'dhc-card' },
              h('h3', { className: 'dhc-section-title' },
                h('span', null, tr('chartTitle')),
                h('span', { className: 'dhc-unit-phase' }, tr('chartTargetHint')),
              ),
              h('svg', {
                width: '100%',
                viewBox: `0 0 ${w} ${topPad + chartH + bottomPad}`,
                style: { display: 'block', marginTop: '10px' },
                role: 'img',
                'aria-label': tr('chartTitle'),
              },
                avgTarget > 0 ? h('line', {
                  x1: 8,
                  x2: w - 8,
                  y1: targetY,
                  y2: targetY,
                  stroke: 'var(--dsw-alias-border-l2)',
                  strokeDasharray: '4 3',
                  strokeWidth: 1,
                }) : null,
                list.map((d, idx) => {
                  const bh = Math.max(d.minutes > 0 ? 5 : 2, Math.round((d.minutes / maxVal) * chartH))
                  const x = 12 + idx * step + (step - barW) / 2
                  const y = topPad + chartH - bh
                  const isSel = d.date === selectedDate
                  const fill = d.status === 'done'
                    ? 'var(--dsw-alias-state-success-primary)'
                    : d.status === 'partial'
                      ? 'var(--dsw-alias-state-warn-primary)'
                      : 'var(--dsw-alias-bg-layer-2)'
                  return h('g', {
                    key: d.date,
                    style: { cursor: 'pointer' },
                    onClick: () => void handleChangeDate(d.date),
                  },
                    h('rect', {
                      x: x - 3,
                      y: topPad,
                      width: barW + 6,
                      height: chartH + bottomPad,
                      fill: 'transparent',
                    }, h('title', null, `${d.date}: ${tr('minuteUnit', { min: d.minutes })}`)),
                    h('rect', {
                      x,
                      y,
                      width: barW,
                      height: bh,
                      rx: 4,
                      fill,
                      stroke: isSel ? 'var(--dsw-alias-brand-primary)' : 'none',
                      strokeWidth: isSel ? 1.8 : 0,
                    }),
                    d.minutes > 0 ? h('text', {
                      x: x + barW / 2,
                      y: Math.max(10, y - 3),
                      textAnchor: 'middle',
                      fontSize: '9',
                      fill: 'var(--dsw-alias-label-secondary)',
                    }, String(d.minutes)) : null,
                    (idx % 2 === 0 || idx === list.length - 1) ? h('text', {
                      x: x + barW / 2,
                      y: topPad + chartH + 15,
                      textAnchor: 'middle',
                      fontSize: '9.5',
                      fill: isSel ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
                    }, d.shortDate) : null,
                  )
                }),
              ),
            )
          }

          // 渲染弹窗
          const renderModals = () => {
            if (!modal) return null
            if (modal === 'import') {
              return h('div', {
                className: 'dhc-modal-backdrop',
                onClick: (e) => { if (e.target === e.currentTarget) closeModal() },
              },
                h('div', { className: 'dhc-modal', role: 'dialog', 'aria-modal': 'true' },
                  h('div', { className: 'dhc-modal-head' },
                    h('h3', { className: 'dhc-modal-title' }, tr('modalImportTitle')),
                    h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: closeModal }, tr('closeBtn')),
                  ),
                  h('p', { className: 'dhc-subtitle' }, tr('modalImportDesc')),
                  modalError ? h('div', { className: 'dhc-banner dhc-banner-error', role: 'alert' },
                    h('span', null, modalError),
                  ) : null,
                  h('div', {
                    className: `dhc-dropzone${isDragging ? ' is-dragging' : ''}`,
                    onDragOver: (e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    },
                    onDragLeave: () => setIsDragging(false),
                    onDrop: (e) => {
                      e.preventDefault()
                      setIsDragging(false)
                      const dropped = Array.from(e.dataTransfer?.files || [])
                      if (dropped.length > 0) {
                        setImportFiles(dropped)
                        setImportText('')
                        setModalError('')
                      }
                    },
                  },
                    h('span', { className: 'dhc-unit-phase' }, tr('dropzoneHint')),
                    h('input', {
                      ref: fileInputRef,
                      type: 'file',
                      multiple: true,
                      accept: '.md,.markdown,.txt,.json',
                      style: { display: 'none' },
                      onChange: (e) => {
                        const picked = Array.from(e.target.files || [])
                        if (picked.length > 0) {
                          setImportFiles(picked)
                          setImportText('')
                          setModalError('')
                        }
                        e.target.value = ''
                      },
                    }),
                    h('button', {
                      type: 'button',
                      className: 'dhc-btn dhc-btn-primary',
                      onClick: () => fileInputRef.current?.click(),
                    }, tr('chooseFileBtn')),
                    importFiles.length > 0
                      ? h('div', { className: 'dhc-actions' },
                          h('span', { className: 'dhc-badge dhc-badge-brand' }, tr('selectedFileLabel', {
                            count: importFiles.length,
                            name: importFiles.map((f) => f.name).join(', '),
                          })),
                          h('button', {
                            type: 'button',
                            className: 'dhc-btn dhc-btn-sm',
                            onClick: () => setImportFiles([]),
                          }, tr('clearFilesBtn')),
                        )
                      : h('button', {
                          type: 'button',
                          className: 'dhc-btn dhc-btn-sm',
                          disabled: Boolean(busy),
                          onClick: handleImportSample,
                        }, tr('sampleBtn')),
                  ),
                  h('div', { className: 'dhc-field' },
                    h('label', { className: 'dhc-field-label' }, tr('pasteLabel')),
                    h('textarea', {
                      className: 'dhc-textarea',
                      style: { minHeight: '110px' },
                      value: importText,
                      placeholder: tr('pastePlaceholder'),
                      onChange: (e) => {
                        setImportText(e.target.value)
                        if (e.target.value.trim()) setImportFiles([])
                        if (modalError) setModalError('')
                      },
                    }),
                  ),
                  h('div', { className: 'dhc-field' },
                    h('label', { className: 'dhc-field-label' }, tr('overrideStartLabel')),
                    h('input', {
                      type: 'date',
                      className: 'dhc-input',
                      value: importStartDate,
                      onChange: (e) => setImportStartDate(e.target.value),
                    }),
                  ),
                  h('label', { style: { display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer' } },
                    h('input', {
                      type: 'checkbox',
                      checked: importKeepProgress,
                      onChange: (e) => setImportKeepProgress(e.target.checked),
                    }),
                    h('span', null, tr('keepProgressLabel')),
                  ),
                  h('div', { className: 'dhc-actions', style: { justifyContent: 'flex-end' } },
                    h('button', { type: 'button', className: 'dhc-btn', onClick: closeModal }, tr('cancelBtn')),
                    h('button', {
                      type: 'button',
                      className: 'dhc-btn dhc-btn-primary',
                      disabled: Boolean(busy) || (importFiles.length === 0 && !importText.trim()),
                      onClick: handleImportSubmit,
                    }, busy === 'import' ? tr('importingBtn') : tr('importSubmitBtn')),
                  ),
                ),
              )
            }

            if (modal === 'create') {
              return h('div', {
                className: 'dhc-modal-backdrop',
                onClick: (e) => { if (e.target === e.currentTarget) closeModal() },
              },
                h('div', { className: 'dhc-modal', role: 'dialog', 'aria-modal': 'true' },
                  h('div', { className: 'dhc-modal-head' },
                    h('h3', { className: 'dhc-modal-title' }, tr('modalCreateTitle')),
                    h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: closeModal }, tr('closeBtn')),
                  ),
                  modalError ? h('div', { className: 'dhc-banner dhc-banner-error', role: 'alert' },
                    h('span', null, modalError),
                  ) : null,
                  h('div', { className: 'dhc-field' },
                    h('label', { className: 'dhc-field-label' }, tr('createTitleLabel')),
                    h('input', {
                      type: 'text',
                      className: 'dhc-input',
                      value: newTitle,
                      placeholder: tr('createTitlePlaceholder'),
                      onChange: (e) => setNewTitle(e.target.value),
                    }),
                  ),
                  h('div', { className: 'dhc-field' },
                    h('label', { className: 'dhc-field-label' }, tr('createSubtitleLabel')),
                    h('input', {
                      type: 'text',
                      className: 'dhc-input',
                      value: newSubtitle,
                      placeholder: tr('createSubtitlePlaceholder'),
                      onChange: (e) => setNewSubtitle(e.target.value),
                    }),
                  ),
                  h('div', { className: 'dhc-form-grid-3' },
                    h('div', { className: 'dhc-field' },
                      h('label', { className: 'dhc-field-label' }, tr('createKindLabel')),
                      h('select', {
                        className: 'dhc-select',
                        value: newKind,
                        onChange: (e) => setNewKind(e.target.value),
                      },
                        h('option', { value: 'habit' }, tr('kindHabit')),
                        h('option', { value: 'weekly' }, tr('kindWeekly')),
                        h('option', { value: 'daily' }, tr('kindDaily')),
                      ),
                    ),
                    h('div', { className: 'dhc-field' },
                      h('label', { className: 'dhc-field-label' }, tr('startDateLabel')),
                      h('input', {
                        type: 'date',
                        className: 'dhc-input',
                        value: newStartDate,
                        onChange: (e) => setNewStartDate(e.target.value),
                      }),
                    ),
                    h('div', { className: 'dhc-field' },
                      h('label', { className: 'dhc-field-label' }, tr('createMinutesLabel')),
                      h('input', {
                        type: 'number',
                        min: 5,
                        max: 360,
                        className: 'dhc-input',
                        value: newMinutes,
                        onChange: (e) => setNewMinutes(e.target.value),
                      }),
                    ),
                  ),
                  h('div', { className: 'dhc-field' },
                    h('label', { className: 'dhc-field-label' }, tr('createItemsLabel')),
                    h('textarea', {
                      className: 'dhc-textarea',
                      style: { minHeight: '120px' },
                      value: newItemsText,
                      placeholder: tr('createItemsPlaceholder'),
                      onChange: (e) => setNewItemsText(e.target.value),
                    }),
                  ),
                  h('div', { className: 'dhc-actions', style: { justifyContent: 'flex-end' } },
                    h('button', { type: 'button', className: 'dhc-btn', onClick: closeModal }, tr('cancelBtn')),
                    h('button', {
                      type: 'button',
                      className: 'dhc-btn dhc-btn-primary',
                      disabled: Boolean(busy) || !newTitle.trim() || !newItemsText.trim(),
                      onClick: handleCreateSubmit,
                    }, tr('createSubmitBtn')),
                  ),
                ),
              )
            }

            if (modal === 'share' && plan) {
              return h('div', {
                className: 'dhc-modal-backdrop',
                onClick: (e) => { if (e.target === e.currentTarget) closeModal() },
              },
                h('div', { className: 'dhc-modal', role: 'dialog', 'aria-modal': 'true' },
                  h('div', { className: 'dhc-modal-head' },
                    h('h3', { className: 'dhc-modal-title' }, tr('modalShareTitle')),
                    h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: closeModal }, tr('closeBtn')),
                  ),
                  h('p', { className: 'dhc-subtitle' }, tr('modalShareDesc')),
                  h('div', { className: 'dhc-share-option' },
                    h('div', { style: { flex: 1, minWidth: '220px' } },
                      h('div', { style: { fontWeight: 650, fontSize: '13.5px', marginBottom: '4px' } }, tr('shareTemplateTitle')),
                      h('div', { className: 'dhc-subtitle' }, tr('shareTemplateDesc')),
                    ),
                    h('button', {
                      type: 'button',
                      className: 'dhc-btn dhc-btn-primary',
                      disabled: Boolean(busy),
                      onClick: () => void handleExport(plan.id, 'template'),
                    }, tr('exportTemplateShort')),
                  ),
                  h('div', { className: 'dhc-share-option' },
                    h('div', { style: { flex: 1, minWidth: '220px' } },
                      h('div', { style: { fontWeight: 650, fontSize: '13.5px', marginBottom: '4px' } }, tr('shareSnapshotTitle')),
                      h('div', { className: 'dhc-subtitle' }, tr('shareSnapshotDesc')),
                    ),
                    h('button', {
                      type: 'button',
                      className: 'dhc-btn',
                      disabled: Boolean(busy),
                      onClick: () => void handleExport(plan.id, 'snapshot'),
                    }, tr('exportSnapshotShort')),
                  ),
                ),
              )
            }
            return null
          }

          return h('div', { className: 'dhc-root', ref: rootRef },
            h('style', null, STYLES),
            h('div', { className: 'dhc-shell' },
              // 顶部栏
              h('div', { className: 'dhc-header' },
                h('div', { className: 'dhc-title-group' },
                  h('h1', { className: 'dhc-title' }, plan ? plan.title : tr('panelTitle')),
                  h('p', { className: 'dhc-subtitle' }, plan?.subtitle || plan?.description || tr('headerSubtitle')),
                ),
                h('div', { className: 'dhc-actions' },
                  h('button', {
                    type: 'button',
                    className: 'dhc-btn dhc-btn-primary',
                    onClick: () => openModal('import'),
                  }, tr('importBtn')),
                  h('button', {
                    type: 'button',
                    className: 'dhc-btn',
                    onClick: () => openModal('create'),
                  }, tr('createBtn')),
                  plan ? h('button', {
                    type: 'button',
                    className: 'dhc-btn',
                    onClick: () => openModal('share'),
                  }, tr('shareBtn')) : null,
                ),
              ),

              // 多计划快速切换条
              plans.length > 0 ? h('div', { className: 'dhc-switcher', role: 'tablist' },
                plans.map((p) => h('button', {
                  key: p.id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': p.id === activePlanId,
                  className: `dhc-plan-pill${p.id === activePlanId ? ' is-active' : ''}`,
                  onClick: () => void handleSwitchPlan(p.id),
                },
                  p.todayChecked ? h('span', { className: 'dhc-today-dot', title: tr('checkedBadge') }, '✓') : null,
                  h('span', { className: 'dhc-plan-pill-title', title: p.title }, p.title),
                  h('span', { className: 'dhc-plan-pill-badge' }, `${p.completionRate}%`),
                )),
              ) : null,

              // 通知与错误条
              errorMsg ? h('div', { className: 'dhc-banner dhc-banner-error', role: 'alert' },
                h('span', null, errorMsg),
                h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: () => setErrorMsg('') }, tr('closeBtn')),
              ) : null,
              notice ? h('div', { className: 'dhc-banner dhc-banner-success', role: 'status' },
                h('span', null, notice.text),
                h('div', { className: 'dhc-actions' },
                  notice.bundle ? h('button', {
                    type: 'button',
                    className: 'dhc-btn dhc-btn-sm dhc-btn-primary',
                    onClick: () => downloadJson(notice.filename, notice.bundle),
                  }, tr('downloadJsonBtn')) : null,
                  h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: () => setNotice(null) }, tr('closeBtn')),
                ),
              ) : null,

              // 无计划时的空态引导
              !dashboard ? h('div', { className: 'dhc-card dhc-empty' },
                h('h2', { style: { margin: 0, fontSize: '18px' } }, tr('emptyTitle')),
                h('p', { className: 'dhc-subtitle', style: { maxWidth: '520px' } }, tr('emptyDesc')),
                h('div', { className: 'dhc-empty-steps' },
                  h('div', null, tr('emptyStep1')),
                  h('div', null, tr('emptyStep2')),
                  h('div', null, tr('emptyStep3')),
                ),
                h('div', { className: 'dhc-actions' },
                  h('button', { type: 'button', className: 'dhc-btn dhc-btn-primary', onClick: () => openModal('import') }, tr('importBtn')),
                  h('button', { type: 'button', className: 'dhc-btn', onClick: () => openModal('create') }, tr('createBtn')),
                  h('button', { type: 'button', className: 'dhc-btn', disabled: Boolean(busy), onClick: handleImportSample }, tr('sampleBtn')),
                ),
              ) : h(React.Fragment, null,
                // 4 张关键统计卡
                h('div', { className: 'dhc-stats-grid' },
                  h('div', { className: 'dhc-card' },
                    h('div', { className: 'dhc-stat-label' }, tr('statProgress')),
                    h('div', { className: 'dhc-stat-value' }, `${stats.completionRate}%`),
                    h('div', { className: 'dhc-progress-track' },
                      h('div', { className: 'dhc-progress-fill', style: { width: `${Math.min(100, stats.completionRate)}%` } }),
                    ),
                    h('div', { className: 'dhc-stat-sub' },
                      stats.totalUnitCount > 0
                        ? tr('statUnitsDone', { done: stats.completedUnitCount, total: stats.totalUnitCount })
                        : tr('statDaysUnit', { count: stats.doneDays }),
                    ),
                  ),
                  h('div', { className: 'dhc-card' },
                    h('div', { className: 'dhc-stat-label' }, tr('statStreak')),
                    h('div', { className: 'dhc-stat-value' }, tr('statDaysUnit', { count: stats.currentStreak })),
                    h('div', { className: 'dhc-stat-sub' }, tr('statBestStreak', { days: stats.bestStreak })),
                  ),
                  h('div', { className: 'dhc-card' },
                    h('div', { className: 'dhc-stat-label' }, tr('statWeek')),
                    h('div', { className: 'dhc-stat-value' }, `${stats.thisWeekMinutes} min`),
                    h('div', { className: 'dhc-stat-sub' }, tr('statWeekMeta', { days: stats.thisWeekDoneDays, target: stats.thisWeekTargetMinutes })),
                  ),
                  h('div', { className: 'dhc-card' },
                    h('div', { className: 'dhc-stat-label' }, tr('statTotal')),
                    h('div', { className: 'dhc-stat-value' }, tr('statDaysUnit', { count: stats.totalCheckinDays })),
                    h('div', { className: 'dhc-stat-sub' }, tr('statTotalMeta', {
                      hours: (stats.totalMinutes / 60).toFixed(1),
                      minutes: stats.totalMinutes,
                    })),
                  ),
                ),

                // 主工作台两栏
                h('div', { className: 'dhc-main-grid' },
                  // 左栏：今日可视化打卡工作台
                  h('div', { className: 'dhc-col' },
                    h('div', { className: 'dhc-card' },
                      h('div', { className: 'dhc-date-bar' },
                        h('div', { className: 'dhc-date-center' },
                          h('span', { className: 'dhc-date-title' }, `${dp.date} · ${isEnglish ? dp.weekdayEn : dp.weekdayLabel}`),
                          dp.unit ? h('span', { className: 'dhc-badge dhc-badge-brand' }, isEnglish ? (dp.unit.displayLabelEn || dp.unit.displayLabel) : dp.unit.displayLabel) : null,
                          dp.checkin
                            ? h('span', { className: 'dhc-badge dhc-badge-success' }, tr('checkedBadge'))
                            : h('span', { className: 'dhc-badge' }, tr('notCheckedBadge')),
                        ),
                        h('div', { className: 'dhc-actions' },
                          h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: () => void handleChangeDate(shiftIsoDate(dp.date, -1)) }, tr('prevDay')),
                          dp.date !== dp.todayIso ? h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm dhc-btn-primary', onClick: () => void handleChangeDate(dp.todayIso) }, tr('backToday')) : null,
                          h('button', { type: 'button', className: 'dhc-btn dhc-btn-sm', onClick: () => void handleChangeDate(shiftIsoDate(dp.date, 1)) }, tr('nextDay')),
                        ),
                      ),

                      dp.date !== dp.todayIso ? h('div', { className: 'dhc-banner dhc-banner-warn', style: { marginTop: '12px' } },
                        h('span', null, dp.date > dp.todayIso ? tr('viewingFuture', { date: dp.date }) : tr('viewingPast', { date: dp.date })),
                      ) : null,

                      dp.scheduleState === 'upcoming' ? h('div', { className: 'dhc-banner dhc-banner-warn', style: { marginTop: '12px' } },
                        h('span', null, tr('upcomingBanner', { startDate: dp.startDate, days: dp.daysUntilStart })),
                        h('button', {
                          type: 'button',
                          className: 'dhc-btn dhc-btn-sm dhc-btn-primary',
                          disabled: Boolean(busy),
                          onClick: () => void handleUpdateSettings({ startDate: dp.todayIso }),
                        }, tr('startTodayBtn')),
                      ) : null,

                      // 节奏模式与起始日控制条
                      h('div', { className: 'dhc-controls-row' },
                        h('div', { className: 'dhc-seg', role: 'group', 'aria-label': tr('modeLabel') },
                          [
                            ['standard', tr('modeStandard')],
                            ['busy', tr('modeBusy')],
                            ['trip', tr('modeTrip')],
                            ['pause', tr('modePause')],
                          ].map(([mKey, mLabel]) => h('button', {
                            key: mKey,
                            type: 'button',
                            className: `dhc-seg-btn${dp.mode === mKey ? ' is-active' : ''}`,
                            disabled: Boolean(busy),
                            onClick: () => void handleUpdateSettings({ mode: mKey }),
                          }, mLabel)),
                        ),
                        h('label', { className: 'dhc-inline-field' },
                          h('span', null, tr('startDateLabel')),
                          h('input', {
                            type: 'date',
                            className: 'dhc-input',
                            style: { height: '28px', padding: '2px 8px', fontSize: '12px' },
                            value: dp.startDate,
                            onChange: (e) => {
                              if (e.target.value) void handleUpdateSettings({ startDate: e.target.value })
                            },
                          }),
                        ),
                      ),

                      // 当周/当日核心行动与验收标准卡
                      dp.unit ? h('div', { className: 'dhc-unit-box' },
                        h('div', { className: 'dhc-unit-head' },
                          h('span', { className: 'dhc-unit-phase' }, `${isEnglish ? (dp.unit.displayLabelEn || dp.unit.displayLabel) : dp.unit.displayLabel} · ${dp.unit.phase}`),
                          h('button', {
                            type: 'button',
                            className: `dhc-btn dhc-btn-sm${dp.unitCompleted ? ' dhc-btn-success' : ''}`,
                            disabled: Boolean(busy),
                            onClick: () => void handleToggleUnit(dp.unit.code, !dp.unitCompleted),
                          }, dp.unitCompleted ? tr('unitDoneBadge') : tr('markUnitDone')),
                        ),
                        h('div', { className: 'dhc-unit-line' },
                          h('strong', null, plan.kind === 'weekly' ? tr('weeklyActionTitle') : tr('dailyActionTitle')),
                          h('span', null, dp.unit.action),
                        ),
                        dp.unit.acceptance ? h('div', { className: 'dhc-unit-line' },
                          h('strong', null, tr('acceptanceTitle')),
                          h('span', { style: { color: 'var(--dsw-alias-label-secondary)' } }, dp.unit.acceptance),
                        ) : null,
                      ) : null,

                      // 今日逐项作答（指引与分栏输入框合一，兼容自由写作与折叠参考模板）
                      dp.playbook ? (() => {
                        const pb = dp.playbook
                        const activeAi = pb.aiGuide
                        const steps = getActivePlaybookSteps(dp)
                        const outputGoal = activeAi?.todayOutput || pb.todayOutput
                        const checks = activeAi?.selfChecks?.length ? activeAi.selfChecks : (pb.selfChecks || [])
                        const allTpls = Array.isArray(pb.allTemplates) ? pb.allTemplates : []
                        const pickedTpl = (selectedTplId && allTpls.find((x) => x.id === selectedTplId))
                          || (activeAi?.draftTemplate ? { id: 'ai-tpl', title: tr('guideAiBadge'), content: activeAi.draftTemplate } : null)
                          || pb.matchedTemplate
                        const charCount = noteInput.replace(/\s+/g, '').length
                        const answeredCount = steps.filter((s, idx) => Boolean(String(stepAnswers[resolveStepId(s, idx, dp)] || '').trim())).length
                        const isGuided = writeMode === 'guided' && steps.length > 0

                        return h('div', { ref: guideBoxRef, className: 'dhc-guide-box' },
                          h('div', { className: 'dhc-unit-head' },
                            h('div', { className: 'dhc-date-center' },
                              h('h3', { className: 'dhc-section-title', style: { margin: 0 } }, tr('guideTitle')),
                              h('span', { className: `dhc-badge${activeAi ? ' dhc-badge-brand' : ''}` },
                                activeAi ? tr('guideAiBadge') : tr('guideBuiltInBadge'),
                              ),
                              isGuided ? h('span', { className: 'dhc-badge' }, tr('answeredProgress', { done: answeredCount, total: steps.length })) : null,
                            ),
                            h('div', { className: 'dhc-actions' },
                              steps.length > 0 ? h('div', { className: 'dhc-seg' },
                                h('button', {
                                  type: 'button',
                                  className: `dhc-seg-btn${isGuided ? ' is-active' : ''}`,
                                  onClick: () => handleSwitchWriteMode('guided', steps),
                                }, tr('modeGuidedBtn')),
                                h('button', {
                                  type: 'button',
                                  className: `dhc-seg-btn${!isGuided ? ' is-active' : ''}`,
                                  onClick: () => handleSwitchWriteMode('free', steps),
                                }, tr('modeFreeBtn')),
                              ) : null,
                              pickedTpl ? h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm',
                                onClick: () => setShowRefTemplates((v) => !v),
                              }, showRefTemplates ? tr('refTemplatesHide') : tr('refTemplatesShow')) : null,
                            ),
                          ),
                          outputGoal ? h('div', { className: 'dhc-unit-line' },
                            h('strong', null, tr('guideOutputLabel')),
                            h('span', null, outputGoal),
                          ) : null,
                          pb.promptCard ? h('div', { className: 'dhc-prompt-card' },
                            h('div', { style: { fontWeight: 650, marginBottom: '4px', color: 'var(--dsw-alias-brand-primary)' } }, tr('guidePromptCardTitle')),
                            pb.promptCard,
                          ) : null,
                          showRefTemplates && pickedTpl ? h('div', { className: 'dhc-ref-box' },
                            h('div', { className: 'dhc-actions' },
                              allTpls.length > 1 ? h('select', {
                                className: 'dhc-select',
                                style: { height: '28px', padding: '0 8px', fontSize: '12px' },
                                value: selectedTplId || (pickedTpl.id === 'ai-tpl' ? '' : pickedTpl.id),
                                onChange: (e) => setSelectedTplId(e.target.value),
                              },
                                activeAi?.draftTemplate ? h('option', { value: '' }, tr('guideAiBadge')) : null,
                                allTpls.map((tp) => h('option', { key: tp.id, value: tp.id }, tp.title)),
                              ) : null,
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm',
                                onClick: () => handleApplyTemplate(pickedTpl.title, pickedTpl.content),
                              }, `${tr('applyTemplateBtn')}（${pickedTpl.title}）`),
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm',
                                onClick: () => setShowTemplatePreview((v) => !v),
                              }, showTemplatePreview ? tr('templatePreviewHide') : tr('templatePreviewShow')),
                            ),
                            showTemplatePreview ? h('pre', { className: 'dhc-tpl-preview' }, pickedTpl.content) : null,
                          ) : null,
                          isGuided ? h('div', { className: 'dhc-step-list' },
                            steps.map((s, idx) => {
                              const stepId = resolveStepId(s, idx, dp)
                              const val = stepAnswers[stepId] || ''
                              const filled = Boolean(val.trim())
                              const checked = checkedTaskIds.includes(stepId) || filled
                              return h('div', {
                                key: stepId,
                                className: `dhc-step-card${checked ? ' is-checked' : ''}`,
                              },
                                h('div', { className: 'dhc-step-top' },
                                  h('button', {
                                    type: 'button',
                                    role: 'checkbox',
                                    'aria-checked': checked,
                                    className: 'dhc-step-check-btn',
                                    onClick: () => handleToggleTask(stepId),
                                  }, h('span', { className: 'dhc-checkbox' }, checked ? '✓' : '')),
                                  h('div', { className: 'dhc-step-body' },
                                    h('div', { className: 'dhc-step-head' },
                                      h('span', { className: 'dhc-step-title' }, `${idx + 1}. ${s.title}`),
                                      h('div', { className: 'dhc-actions', style: { gap: '5px' } },
                                        filled
                                          ? h('span', { className: 'dhc-badge', style: { color: 'var(--dsw-alias-state-success-primary)' } }, tr('stepFilledBadge'))
                                          : h('span', { className: 'dhc-badge' }, s.required === false ? tr('stepOptionalBadge') : tr('stepRequiredBadge')),
                                        s.minutes > 0 ? h('span', { className: 'dhc-badge' }, `${s.minutes}m`) : null,
                                      ),
                                    ),
                                    s.howTo ? h('div', { className: 'dhc-step-howto' }, s.howTo) : null,
                                  ),
                                ),
                                h('textarea', {
                                  className: 'dhc-step-input',
                                  value: val,
                                  placeholder: s.placeholder || tr('notePlaceholder'),
                                  onChange: (e) => handleStepAnswerChange(stepId, e.target.value, steps),
                                }),
                              )
                            }),
                          ) : h('div', { className: 'dhc-field', style: { marginTop: '2px' } },
                            h('div', { className: 'dhc-unit-head' },
                              h('label', { className: 'dhc-field-label', style: { color: 'var(--dsw-alias-label-primary)', fontSize: '13.5px', fontWeight: 650 } }, tr('noteLabel')),
                              h('span', { className: 'dhc-badge' }, tr('wordCountLabel', { count: charCount })),
                            ),
                            h('textarea', {
                              ref: noteRef,
                              className: 'dhc-textarea',
                              style: { minHeight: '160px' },
                              value: noteInput,
                              placeholder: tr('notePlaceholder'),
                              onChange: (e) => setNoteInput(e.target.value),
                            }),
                          ),
                          h('div', { className: 'dhc-actions', style: { justifyContent: 'space-between', marginTop: '2px' } },
                            h('div', { className: 'dhc-actions' },
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-primary dhc-btn-sm',
                                style: { height: '32px', padding: '0 12px' },
                                disabled: Boolean(busy) || !noteInput.trim(),
                                onClick: handleReviewDraft,
                              }, busy === 'review' ? tr('reviewBusyBtn') : tr('reviewBtn')),
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm',
                                style: { height: '32px' },
                                onClick: () => setShowAiInput((v) => !v),
                              }, showAiInput ? tr('guideAiToggleHide') : tr('guideAiToggleShow')),
                              isGuided ? h('span', { className: 'dhc-badge' }, tr('wordCountLabel', { count: charCount })) : null,
                            ),
                            h('button', {
                              type: 'button',
                              className: 'dhc-btn dhc-btn-success dhc-btn-sm',
                              style: { height: '32px', padding: '0 14px' },
                              disabled: Boolean(busy),
                              onClick: handleSaveCheckin,
                            }, busy === 'save' ? tr('savingBtn') : (dp.checkin ? tr('updateCheckinBtn') : tr('saveCheckinBtn'))),
                          ),
                          showAiInput ? h('div', { className: 'dhc-ai-bar' },
                            h('input', {
                              type: 'text',
                              className: 'dhc-input',
                              style: { flex: 1, minWidth: '200px', height: '32px', fontSize: '12.5px' },
                              value: coachContext,
                              placeholder: tr('guideContextPlaceholder'),
                              onChange: (e) => setCoachContext(e.target.value),
                              onKeyDown: (e) => {
                                if (e.key === 'Enter' && !busy) {
                                  e.preventDefault()
                                  void handleGenerateGuide()
                                }
                              },
                            }),
                            h('button', {
                              type: 'button',
                              className: 'dhc-btn dhc-btn-primary dhc-btn-sm',
                              style: { height: '32px', padding: '0 12px' },
                              disabled: Boolean(busy),
                              onClick: handleGenerateGuide,
                            }, busy === 'guide' ? tr('guideAiBusyBtn') : (activeAi ? tr('guideAiRegenBtn') : tr('guideAiBtn'))),
                          ) : null,
                          pb.aiReview ? h('div', { className: 'dhc-review-box' },
                            h('div', { className: 'dhc-unit-head' },
                              h('strong', { style: { fontSize: '13.5px' } }, tr('reviewCardTitle')),
                              h('div', { className: 'dhc-actions', style: { gap: '6px' } },
                                pb.aiReview.model ? h('span', { className: 'dhc-badge' }, pb.aiReview.model) : null,
                              ),
                            ),
                            h('div', { className: 'dhc-review-body' }, renderReviewMarkdown(pb.aiReview.feedback)),
                            h('div', { className: 'dhc-actions', style: { marginTop: '4px' } },
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm',
                                onClick: () => guideBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
                              }, tr('reviewBackToEditBtn')),
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-primary dhc-btn-sm',
                                disabled: Boolean(busy) || !noteInput.trim(),
                                onClick: handleReviewDraft,
                              }, busy === 'review' ? tr('reviewBusyBtn') : tr('reviewAgainBtn')),
                            ),
                          ) : null,
                          checks.length > 0 && !isGuided ? h('div', null,
                            h('div', { className: 'dhc-field-label', style: { marginBottom: '4px' } }, tr('guideSelfCheckTitle')),
                            h('ul', { className: 'dhc-selfcheck-list' },
                              checks.map((ck, i) => h('li', { key: i }, ck)),
                            ),
                          ) : null,
                        )
                      })() : null,

                      // 无分步指南时回退展示简洁勾选清单（有分步指南时上方步骤本身即可直接勾选，不重复列两遍）
                      !dp.playbook ? h('div', { style: { marginTop: '14px' } },
                        h('h3', { className: 'dhc-section-title' },
                          h('span', null, tr('todayChecklistTitle')),
                          dp.targetMinutes > 0 ? h('span', { className: 'dhc-badge' }, tr('suggestedMinutes', { min: dp.targetMinutes })) : null,
                        ),
                        h('div', { className: 'dhc-task-list' },
                          dp.tasks.map((task) => {
                            const checked = checkedTaskIds.includes(task.id)
                            return h('button', {
                              key: task.id,
                              type: 'button',
                              role: 'checkbox',
                              'aria-checked': checked,
                              className: `dhc-task-item${checked ? ' is-checked' : ''}`,
                              onClick: () => handleToggleTask(task.id),
                            },
                              h('span', { className: 'dhc-checkbox' }, checked ? '✓' : ''),
                              h('span', { className: 'dhc-task-body' },
                                h('span', { className: 'dhc-task-title' }, task.title),
                                task.detail ? h('span', { className: 'dhc-task-detail' }, task.detail) : null,
                              ),
                              task.targetMinutes > 0 ? h('span', { className: 'dhc-badge' }, `${task.targetMinutes}m`) : null,
                            )
                          }),
                        ),
                      ) : null,

                      // 状态 + 分钟数 + 心得表单
                      h('div', { className: 'dhc-form-block' },
                        h('div', { className: 'dhc-form-row' },
                          h('span', { className: 'dhc-field-label' }, tr('statusLabel')),
                          h('div', { className: 'dhc-seg' },
                            [
                              ['done', tr('statusDone')],
                              ['partial', tr('statusPartial')],
                              ['rest', tr('statusRest')],
                            ].map(([st, label]) => h('button', {
                              key: st,
                              type: 'button',
                              className: `dhc-seg-btn${statusInput === st ? ' is-active' : ''}`,
                              onClick: () => {
                                setStatusInput(st)
                                if (st === 'rest') {
                                  setMinutesInput('0')
                                } else if (Number(minutesInput) === 0 && dp.targetMinutes > 0) {
                                  setMinutesInput(String(dp.targetMinutes))
                                }
                              },
                            }, label)),
                          ),
                        ),
                        h('div', { className: 'dhc-form-row' },
                          h('span', { className: 'dhc-field-label' }, tr('minutesLabel')),
                          h('div', { className: 'dhc-min-chips' },
                            [15, 30, 45, 60, 90].map((m) => h('button', {
                              key: m,
                              type: 'button',
                              className: `dhc-chip${Number(minutesInput) === m ? ' is-active' : ''}`,
                              onClick: () => setMinutesInput(String(m)),
                            }, `${m}m`)),
                            h('input', {
                              type: 'number',
                              min: 0,
                              max: 1440,
                              className: 'dhc-input',
                              style: { width: '74px', height: '28px', padding: '2px 8px' },
                              value: minutesInput,
                              onChange: (e) => setMinutesInput(e.target.value),
                            }),
                          ),
                        ),
                        h('div', { className: 'dhc-actions', style: { justifyContent: 'space-between' } },
                          h('div', { className: 'dhc-actions' },
                            dp.checkin ? h('button', {
                              type: 'button',
                              className: 'dhc-btn dhc-btn-danger',
                              disabled: Boolean(busy),
                              onClick: handleDeleteCheckin,
                            }, tr('undoCheckinBtn')) : null,
                          ),
                          h('button', {
                            type: 'button',
                            className: 'dhc-btn dhc-btn-success',
                            disabled: Boolean(busy),
                            onClick: handleSaveCheckin,
                          }, busy === 'save' ? tr('savingBtn') : (dp.checkin ? tr('updateCheckinBtn') : tr('saveCheckinBtn'))),
                        ),
                      ),
                    ),
                  ),

                  // 右栏：可视化热力图 + 14天柱状图 + 最近打卡
                  h('div', { className: 'dhc-col' },
                    renderHeatmap(),
                    renderRecentChart(),
                    h('div', { className: 'dhc-card' },
                      h('h3', { className: 'dhc-section-title' }, tr('recentTitle')),
                      stats.recentCheckins.length === 0
                        ? h('p', { className: 'dhc-subtitle', style: { marginTop: '10px' } }, tr('recentEmpty'))
                        : h('div', { className: 'dhc-recent-list' },
                            stats.recentCheckins.slice(0, 8).map((item) => h('button', {
                              key: item.date,
                              type: 'button',
                              className: 'dhc-recent-item',
                              onClick: () => void handleChangeDate(item.date),
                            },
                              h('div', { className: 'dhc-recent-top' },
                                h('strong', null, `${item.date}${(isEnglish ? item.unitLabelEn : item.unitLabel) ? ` · ${isEnglish ? item.unitLabelEn : item.unitLabel}` : ''}`),
                                h('span', {
                                  className: `dhc-badge${item.status === 'done' ? ' dhc-badge-success' : item.status === 'partial' ? ' dhc-badge-warn' : ''}`,
                                }, `${item.minutes}m`),
                              ),
                              item.note ? h('div', { className: 'dhc-recent-note' }, item.note) : null,
                            )),
                          ),
                    ),
                  ),
                ),

                // 底部多视图卡片：全周期路线图 / 计划原稿 / 多计划库
                h('div', { className: 'dhc-card' },
                  h('div', { className: 'dhc-tabs', role: 'tablist' },
                    h('button', {
                      type: 'button',
                      className: `dhc-tab${bottomTab === 'roadmap' ? ' is-active' : ''}`,
                      onClick: () => setBottomTab('roadmap'),
                    }, tr('tabRoadmap')),
                    h('button', {
                      type: 'button',
                      className: `dhc-tab${bottomTab === 'source' ? ' is-active' : ''}`,
                      onClick: () => setBottomTab('source'),
                    }, tr('tabSource')),
                    h('button', {
                      type: 'button',
                      className: `dhc-tab${bottomTab === 'library' ? ' is-active' : ''}`,
                      onClick: () => setBottomTab('library'),
                    }, tr('tabLibrary', { count: plans.length })),
                  ),

                  bottomTab === 'roadmap' ? (
                    groupedUnits.length === 0
                      ? h('p', { className: 'dhc-subtitle' }, tr('roadmapEmpty'))
                      : h('div', null,
                          selectedUnitDetail ? h('div', { className: 'dhc-detail-drawer' },
                            h('div', { className: 'dhc-unit-head' },
                              h('strong', null, `${isEnglish ? (selectedUnitDetail.displayLabelEn || selectedUnitDetail.displayLabel) : selectedUnitDetail.displayLabel} · ${selectedUnitDetail.phase}（${selectedUnitDetail.dateStart} ~ ${selectedUnitDetail.dateEnd}）`),
                              h('div', { className: 'dhc-actions' },
                                h('button', {
                                  type: 'button',
                                  className: 'dhc-btn dhc-btn-sm',
                                  onClick: () => {
                                    void handleChangeDate(selectedUnitDetail.dateStart)
                                    rootRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
                                  },
                                }, tr('jumpToWeekBtn')),
                                h('button', {
                                  type: 'button',
                                  className: `dhc-btn dhc-btn-sm${selectedUnitDetail.completed ? ' dhc-btn-success' : ' dhc-btn-primary'}`,
                                  disabled: Boolean(busy),
                                  onClick: () => void handleToggleUnit(selectedUnitDetail.code, !selectedUnitDetail.completed),
                                }, selectedUnitDetail.completed ? tr('unitDoneBadge') : tr('markUnitDone')),
                                h('button', {
                                  type: 'button',
                                  className: 'dhc-btn dhc-btn-sm',
                                  onClick: () => setSelectedUnitCode(''),
                                }, tr('closeBtn')),
                              ),
                            ),
                            h('div', { className: 'dhc-unit-line' },
                              h('strong', null, plan.kind === 'weekly' ? tr('weeklyActionTitle') : tr('dailyActionTitle')),
                              h('span', null, selectedUnitDetail.action),
                            ),
                            selectedUnitDetail.acceptance ? h('div', { className: 'dhc-unit-line' },
                              h('strong', null, tr('acceptanceTitle')),
                              h('span', { style: { color: 'var(--dsw-alias-label-secondary)' } }, selectedUnitDetail.acceptance),
                            ) : null,
                            h('div', { className: 'dhc-unit-phase' }, tr('unitProgressMeta', { days: selectedUnitDetail.checkinDays, min: selectedUnitDetail.minutes })),
                          ) : h('p', { className: 'dhc-subtitle', style: { marginBottom: '12px' } }, tr('roadmapHint')),
                          groupedUnits.map((group) => h('div', { key: group.phase, className: 'dhc-phase-group' },
                            h('h4', { className: 'dhc-phase-title' },
                              h('span', null, group.phase),
                              group.dateRange ? h('span', { className: 'dhc-badge' }, group.dateRange) : null,
                            ),
                            h('div', { className: 'dhc-roadmap-grid' },
                              group.items.map((u) => h('button', {
                                key: u.code,
                                type: 'button',
                                className: `dhc-unit-tile status-${u.status}${selectedUnitCode === u.code ? ' is-selected' : ''}`,
                                onClick: () => setSelectedUnitCode((prev) => (prev === u.code ? '' : u.code)),
                              },
                                h('div', { className: 'dhc-tile-top' },
                                  h('span', null, isEnglish ? (u.displayLabelEn || u.displayLabel) : u.displayLabel),
                                  h('span', null, u.completed ? '✓' : u.isCurrent ? '●' : u.checkinDays > 0 ? `${u.checkinDays}d` : ''),
                                ),
                                h('div', { className: 'dhc-tile-text' }, u.action),
                                h('div', { className: 'dhc-tile-meta' }, `${u.dateStart.slice(5)} · ${u.minutes}m`),
                              )),
                            ),
                          )),
                        )
                  ) : bottomTab === 'source' ? (
                    sourceText
                      ? h('pre', { className: 'dhc-source-pre' }, sourceText)
                      : h('p', { className: 'dhc-subtitle' }, tr('sourceEmpty'))
                  ) : h('div', { className: 'dhc-library-grid' },
                    plans.map((p) => h('div', {
                      key: p.id,
                      className: `dhc-plan-card${p.id === activePlanId ? ' is-active' : ''}`,
                    },
                      h('div', { className: 'dhc-unit-head' },
                        h('strong', { style: { fontSize: '14px' } }, p.title),
                        h('span', { className: `dhc-badge${p.id === activePlanId ? ' dhc-badge-brand' : ''}` },
                          p.id === activePlanId ? tr('activePlanBadge') : kindLabel(p.kind),
                        ),
                      ),
                      p.subtitle ? h('div', { className: 'dhc-subtitle' }, p.subtitle) : null,
                      h('div', { className: 'dhc-unit-phase' }, tr('libraryMeta', {
                        startLabel: tr('startDateLabel'),
                        start: p.startDate,
                        rate: p.completionRate,
                        streak: p.currentStreak,
                        days: p.totalCheckinDays,
                      })),
                      h('div', { className: 'dhc-actions', style: { marginTop: '4px' } },
                        p.id !== activePlanId ? h('button', {
                          type: 'button',
                          className: 'dhc-btn dhc-btn-sm dhc-btn-primary',
                          onClick: () => void handleSwitchPlan(p.id),
                        }, tr('switchToPlan')) : null,
                        h('button', {
                          type: 'button',
                          className: 'dhc-btn dhc-btn-sm',
                          onClick: () => void handleExport(p.id, 'template'),
                        }, tr('exportTemplateShort')),
                        h('button', {
                          type: 'button',
                          className: 'dhc-btn dhc-btn-sm',
                          onClick: () => void handleExport(p.id, 'snapshot'),
                        }, tr('exportSnapshotShort')),
                        confirmDeleteId === p.id
                          ? h(React.Fragment, null,
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm dhc-btn-danger',
                                onClick: () => void handleDeletePlan(p.id),
                              }, tr('confirmDeleteBtn')),
                              h('button', {
                                type: 'button',
                                className: 'dhc-btn dhc-btn-sm',
                                onClick: () => setConfirmDeleteId(''),
                              }, tr('cancelBtn')),
                            )
                          : h('button', {
                              type: 'button',
                              className: 'dhc-btn dhc-btn-sm dhc-btn-danger',
                              onClick: () => setConfirmDeleteId(p.id),
                            }, tr('deletePlanBtn')),
                      ),
                    )),
                  ),
                ),
              ),
            ),
            renderModals(),
          )
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, HabitCheckinPanel))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 45,
          label: () => t('panelTitle'),
          locale: NS,
        }, SidebarIcon))
      },
    }
  },
})
