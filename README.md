# contact-finder

一个**通用 Agent Skill**（标准 `SKILL.md` 格式：YAML frontmatter 定义 `name` / `description`，配合渐进式说明），可在任何支持该 Skill 规范的 AI 代理中使用（如 Anthropic / Claude Skills、Kiro CLI 等）。

功能：在指定地区/行业搜索**任意目标实体**（经销商、客户、供应商、合作伙伴、某职位人员、机构、媒体等）的联系人信息，定位关键决策人（姓名、职位、电话、邮箱），并生成结构化的**中文 Excel** 报告（表头可自定义）。

## 功能
- 多渠道搜索候选实体（本地黄页、B2B 目录、商业登记、官网、社交媒体等）。
- 目标对象可泛化：不局限于经销商，按任务指定 target 类型。
- 两个用户确认节点（候选清单 → 联系人完整度复核）后再深挖联系人。
- 通过 `generate-excel.js` 输出 Excel，支持默认列或自定义表头。
- 全程中文交流（含过程说明），专有名词（公司名/人名/地址/品牌/域名/邮箱）保留原文。

## 依赖
- Node.js
- [exceljs](https://www.npmjs.com/package/exceljs)

```bash
npm install
```

## 使用
1. 安装依赖：`npm install`
2. 准备数据 JSON（字段/表头定义见 `SKILL.md` 的「Excel Generation」一节）。
3. 生成 Excel：
   ```bash
   node generate-excel.js --data-file <data>.json --output <out>.xlsx
   ```
   也可直接用 `--data "<JSON 字符串>"`，并可用 `--sheet <名称>` 指定工作表名。

### 数据格式
- **默认列**：JSON 为数组，字段 `country / company / website / address / contactName / contactTitle / contactPhone / contactEmail / background`。
- **自定义表头**：JSON 为对象 `{ "columns": [{ "header", "field", "width" }], "rows": [...] }`，行内按 `field` 取值，缺失自动填「待补充」。

## 目录结构
- `SKILL.md` — Skill 定义、搜索流程与字段规范。
- `generate-excel.js` — Excel 生成脚本（基于 exceljs，支持自定义表头）。
- `package.json` / `package-lock.json` — 依赖清单。

## 说明
- 这是通用 Skill；`SKILL.md` 中涉及的 Playwright / MCP 配置片段以 Kiro CLI 为例，其他代理运行时请按各自方式配置浏览器工具。
- `SKILL.md` 中出现的绝对路径（如 `C:\Users\...`）为作者本机示例，clone 后请按自身环境调整。
- 生成的数据 JSON 与 Excel 通常放在各自的工作区目录，不随本仓库提交。
