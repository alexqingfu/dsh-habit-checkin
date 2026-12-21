# ARCHITECTURE

## 模块职责

| 路径 | 职责 |
|---|---|
| `packages/dsh-habit-checkin/index.js` | Host 插件入口：定义配置 Schema，挂载 `/api/dsh-habit-checkin/*` HTTP 接口，注册 `habit_checkin` Agent 工具 |
| `packages/dsh-habit-checkin/client.js` | Client 前端模块：注入 `sidebar.panellist` 图标与 `main` 主面板，实现多计划切换、今日打卡、SVG 热力图/柱状图、路线图与导入导出弹窗 |
| `packages/dsh-habit-checkin/lib/parser.js` | 通用计划解析器：将 Markdown（周表 / 每日表 / Day 标题 / 清单）与自定义表单转为统一结构化计划 |
| `packages/dsh-habit-checkin/lib/schedule.js` | 纯函数日程与统计引擎：按日历日计算当日任务、分步实操指南（playbook）、连击天数、16 周热力图矩阵、14 天投入柱状图和全周期单元进度 |
| `packages/dsh-habit-checkin/lib/coach.js` | AI 实操拆解与反方点评模块：复用 DSH 当前默认模型，将抽象目标拆成可执行步骤与填空模板，并审阅用户草稿 |
| `packages/dsh-habit-checkin/lib/protocol.js` | `.habit-plan.json` v1 分享协议：打包纯模板或完整进度快照，导入时做严格字段校验 |
| `packages/dsh-habit-checkin/lib/store.js` | 本地 JSON 原子存储层：管理多计划索引、单计划结构与打卡记录、导入导出和原稿读取 |
| `packages/dsh-habit-checkin/samples/sample-52w-general.md` | 不含个人隐私的公开 12 周示例计划模板，供新用户一键试用 |
| `tests/habit-checkin.test.mjs` | 覆盖解析、计算、存储、分享包去除打卡记录、HTTP 路由与 Agent 工具一致性的端到端自动化测试 |

## 调用关系

```text
DSH Web UI (client.js) ──POST /api/dsh-habit-checkin/*──┐
                                                         ├──▶ CheckinRouter (index.js)
DSH 会话 Agent (habit_checkin 工具) ─────────────────────┘            │
                                                                      ▼
                                                              lib/store.js
                                                    ┌───────────┬─────┴──────┐
                                                    ▼           ▼            ▼
                                             lib/parser.js lib/schedule.js lib/protocol.js
                                                    │
                                                    ▼
                                     ~/.dsh/dsh-habit-checkin/*.json
```

## 关键设计决定

1. **零外部依赖与 JSON 原子写入**：不引入 SQLite 或外部数据库，计划与打卡记录写盘均走临时文件 + `rename`，避免跨平台原生编译问题和文件写坏风险。
2. **一处逻辑、两个入口**：UI 面板和 `habit_checkin` 工具共用 `CheckinRouter.dispatch`，确保在页面打卡和让 AI 帮打卡的数据完全一致。
3. **模板分享去除打卡记录**：导出 `template` 时剥离 `checkins`、`completedUnits` 与本地文件路径，但原计划文字本身仍保留，分享前需检查；同时保留 `snapshot` 模式满足换机备份与借鉴需求。
4. **纯日历日计算**：所有日期差和周次推进均基于 `Date.UTC(y, m - 1, d)` 计算，杜绝时区或夏令时导致的错位一天问题。
5. **公开仓库与私人计划隔离**：仓库中仅保留公开通用的示例模板，用户私人的 52 周计划直接导入其本机 `$DSH_HOME/dsh-habit-checkin/`，不进入 Git 历史。
