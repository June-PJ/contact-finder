# contact-finder

一个**通用 Agent Skill**（标准 `SKILL.md` 格式：YAML frontmatter 定义 `name` / `description`，配合渐进式说明），可在任何支持该 Skill 规范的 AI 代理中使用（如 Anthropic / Claude Skills、Kiro CLI 等）。

功能：在指定地区/行业搜索**任意目标实体**（经销商、客户、供应商、合作伙伴、某职位人员、机构、媒体等）的联系人信息，定位关键决策人（姓名、职位、电话、邮箱），并生成结构化的**中文 Excel** 报告（表头可自定义）。

## 功能
- 多渠道搜索候选实体（本地黄页、B2B 目录、商业登记、官网、社交媒体等）。
- 目标对象可泛化：不局限于经销商，按任务指定 target 类型。
- 两个用户确认节点（候选清单 → 联系人完整度复核）后再深挖联系人。
- 末尾通过 `generate-excel.js` 输出 Excel，支持默认列或自定义表头。
- 全程中文交流（含过程说明），专有名词（公司名/人名/地址/品牌/域名/邮箱）保留原文。

## 作为 Skill 使用（主要方式）
1. 把本目录放进代理的 skills 目录（Kiro CLI 为 `~/.kiro/skills/contact-finder`）。
2. 在本目录运行 `npm install`，装好生成 Excel 所需依赖。
3. 用自然语言提出需求，例如「帮我找瑞士畜牧设备经销商的关键联系人，整理成 Excel」。代理会读取 `SKILL.md`，自动完成 **搜索 → 确认 → 深挖 → 生成 Excel** 流程，并在两个节点暂停让你确认。

## 单独运行 Excel 脚本（可选）
通常由代理在流程末尾自动调用；也可手动生成：

```bash
node generate-excel.js --data-file <data>.json --output <out>.xlsx
# 或用 --data "<JSON 字符串>"；可加 --sheet <名称> 指定工作表名
```

数据 JSON 支持两种格式：
- **默认列**：数组，字段 `country / company / website / address / contactName / contactTitle / contactPhone / contactEmail / background`。
- **自定义表头**：对象 `{ "columns": [{ "header", "field", "width" }], "rows": [...] }`，行内按 `field` 取值，缺失自动填「待补充」。

## 依赖
- Node.js + [exceljs](https://www.npmjs.com/package/exceljs)（`npm install` 安装）

## 目录结构
- `SKILL.md` — Skill 定义、搜索流程与字段规范（代理实际读取的文件）。
- `generate-excel.js` — Excel 生成脚本（支持自定义表头）。
- `package.json` / `package-lock.json` — 依赖清单。

## 说明
- 通用 Skill、**平台无关**，不假设内置检索一定可用：`SKILL.md` 内置「检索能力与网络降级」——当 `web_search`/`web_fetch` 缺失或受限（超时、地域重定向、沙箱网络隔离、JS 渲染）时，自动降级到**浏览器自动化 MCP**（如 Playwright MCP）走真实浏览器检索。具体配置按所用 AI 代理而定。
- 生成的数据 JSON 与 Excel 通常放在各自的工作区目录，不随本仓库提交（`.gitignore` 已忽略 `*.xlsx` 与 `node_modules/`）。
