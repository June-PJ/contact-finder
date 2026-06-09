---
name: contact-finder
description: Use when user needs to find contact information (names, titles, phones, emails) for any type of target entity in a given region/industry — dealers, customers, suppliers, partners, people in a specific role, organizations, media, investors, etc. — especially to reach decision-makers, then output a structured Chinese Excel with configurable columns.
---

# Contact Finder（通用联系人 / 联系方式检索）

## Overview

Multi-channel search skill for finding contact information of **any target entity** in a specified region/industry. The target can be dealers, customers, suppliers, partners, people in a specific job role, organizations, media, investors, etc. Core goal: locate key decision-makers (names, titles, phones, emails) for outreach, then generate a structured Chinese Excel report with **configurable columns**.

> 平台无关原则：本 skill 不绑定任何特定运行环境（不假设某个检索工具一定可用、不写死某平台的扩展/注册表/启动方式）。它先**检测当前环境的检索能力与网络连通性**，再按可达性选择手段、逐级降级——见下文「Search Capability & Network Fallback」。

## 语言要求（必须遵守 / Language — mandatory）

- **全程使用中文**：包括思考（reasoning）、工具之间的过程说明/进度旁白、阶段汇报和最终结论，一律用中文表达。不要用英文写过程说明。
- **专有名词保留原文**：公司名、人名、地址、品牌、域名、邮箱、注册号等保持当地语言/英语原文，不翻译；其余叙述用中文。
- 搜索关键词可用当地语言/英语（为命中本地结果），但向用户解释时用中文转述。
- 最终 Excel 默认中文表头（见下文列定义），表头可由用户自定义。

## When to Use

- User asks to find any kind of entity (dealers, customers, suppliers, partners, a specific role, organizations, etc.) in a specific country or region
- User needs contact person information for outreach (sales, sourcing, partnership, recruiting, PR…)
- User wants a structured Excel of entity + contact data for a target market
- User provides a region (and optionally target type / industry / entity list) and expects a contact list output

## Core Pattern

```
Input → Capability Check → Search → Confirm → Deep Dive → Confirm → Excel
```

## Search Capability & Network Fallback（检索能力与网络降级 · 平台无关）

不要假设 `web_search` / `web_fetch` 一定存在、一定能访问目标地区。**开跑前先做能力与连通性检测**，再按下面的优先级选用手段；受限就逐级降级。整个判断只看「有什么类型的能力、出现什么受限信号」，**不依赖任何特定平台**。

**Step 0 — 能力与连通性检测**
1. 工具可用性：本环境是否提供 `web_search` / `web_fetch`？是否提供**浏览器自动化 MCP**（如 Playwright MCP，或环境自带的任意 browser MCP）？
2. 网络可达性：能否正常访问**目标地区**的搜索引擎与目录站？留意这些受限信号——
   - 没有 `web_search` / `web_fetch` 工具
   - 请求超时 / 被防火墙拦截
   - 被**地域重定向**到本地化或审查版（结果与目标地区不符）
   - 目标目录站是 JS 渲染，静态抓取拿不到内容
3. 若运行在隔离沙箱中：沙箱常有**独立网络栈**，宿主机的 VPN/代理不一定作用于沙箱内请求 → 内置检索可能拿不到目标地区结果。此时应改用能走正常网络的真实浏览器。

**检索手段优先级（选当前「可用且可达」者）**
1. **内置 `web_search` + `web_fetch`** —— 可用且能正常访问目标地区时首选。
2. **浏览器自动化 MCP（如 Playwright MCP）** —— 受限时的主力：用真实浏览器打开搜索引擎/目录站并提取结果，借用运行环境的正常网络（含 VPN/代理），可绕过沙箱网络隔离、地域重定向、JS 渲染等问题。**具体怎么调起浏览器由各运行环境提供，本 skill 不规定实现细节。**
3. **直接 HTTP（curl / Node `fetch`）访问已知目录站** —— 适合静态页面（见下方 Country Data Source Reference / Fallback）。
4. **直接猜官网 URL + 抓联系页** —— 前几种都不行时的兜底（`www.{company}.{tld}`、`/kontakt`、`/contact` 等）。

> 经验：内置搜索拿不到目标地区结果时，**优先升级到浏览器自动化 MCP**，而不是反复重试内置搜索或填猜测数据。

**当以上手段都不可用时（既无内置搜索、也无浏览器 MCP）**

不要擅自静默安装，也不要编造数据。先告知用户当前环境缺少可用检索能力，给出**可选**的安装/配置引导，经用户确认后再执行：

- 安装 Playwright（Node 环境）：`npm i -D playwright`，再 `npx playwright install chromium`
- 或在所用 agent 的 MCP 配置中登记浏览器 MCP（如 Playwright MCP）；登记后通常需重启 host 才生效（具体方式按各 agent 文档）。

> 安装浏览器属重操作（下载数百 MB、改动环境、可能需要权限），必须用户知情同意。仍无法联网检索时，退而求其次：请用户手动提供目录页 URL 或导出的页面内容交由 skill 解析，或仅整理用户已有线索。

### Step-by-step Flow

```
1. RECEIVE INPUT
   ├── Region (required) — user provides country/area
   ├── Target type (required) — 要找的对象类型：经销商/客户/供应商/合作伙伴/某职位/机构…（未提供则询问）
   ├── Industry keyword (ask if not provided)
   └── Initial entity list (optional)

2. SEARCH CANDIDATE ENTITIES（先按 Step 0 选定检索手段）
   ├── 关键词组合（内置搜索或浏览器 MCP 均适用）:
   │   - "{region} {industry} {target}"  (target = 经销商/供应商/客户/合作伙伴…)
   │   - "{region} {industry} directory"
   │   - Industry associations, yellow pages, trade show exhibitors
   │   - Use both English + local language keywords
   ├── 抓取目录页（web_fetch / 浏览器 MCP / curl，视手段而定）
   └── Deduplicate and present candidate list

3. USER CONFIRMS ENTITY LIST
   ├── Show candidates with brief source info
   ├── User adds/removes/adjusts
   └── Lock final target list

4. DEEP INFORMATION GATHERING (per entity)
   ├── 抓官网 → address, phone, email, About/Team page
   ├── Cross-channel contact person search:
   │   - LinkedIn: "{entity} manager/director/owner site:linkedin.com"
   │   - Facebook: "{entity} site:facebook.com" → business page contacts
   │   - Instagram: "{entity} site:instagram.com" → bio contact info
   │   - Twitter/X: "{entity} site:x.com" → profile contacts
   │   - YouTube: "{entity} site:youtube.com" → channel about/email
   │   - WhatsApp Business: numbers exposed on website
   │   - Regional platforms (VK for Russia, Line for SEA, etc.)
   │   - Google Maps/Business → phone, owner replies
   │   - B2B / trade databases (Alibaba, Global Sources)
   │   - Industry forums
   ├── Priority: LinkedIn > Official website > Facebook > Instagram > Others
   ├── Found specific contact → fill name, title, phone, email
   └── No specific person → fill general contact, mark "通用联系方式"

5. USER REVIEWS & SUPPLEMENTS
   ├── Show completeness per entity
   ├── Highlight missing fields
   ├── User can provide additional URLs or info
   └── User can skip — fields marked "待补充"

6. GENERATE EXCEL
   └── Run generate-excel.js with collected data (默认列或自定义表头)
```

## Quick Reference

默认列（适用于大多数 B2B 联系人检索；如任务字段不同，见下文「自定义表头」）：

| Excel Column | Source Priority |
|---|---|
| 国家 | User input |
| 名称（公司/机构/个人） | Search results / user input |
| 网站 | Official website (https://www. format) |
| 地址 | Website > Google Maps > Directory |
| 关键联系人名字 | LinkedIn > Website Team page > Facebook |
| 关键联系人职位 | LinkedIn > Website > Social bio |
| 关键联系人电话 | Website > WhatsApp > Google Business |
| 关键联系人邮箱 | Website > LinkedIn > Social bio |
| 背景情况 | About page summary (main business, scale, brands) |

## Implementation

### Search Keyword Templates

```
# {target} = 目标对象类型，按需替换：dealer / distributor / agent / supplier /
#            customer / partner / 某职位（sales manager…）/ association member …

"{region} {industry} {target}"
"{region} {industry} supplier directory"
"{region} {industry} company"
"{industry} association {region} members"
"{industry} trade show {region} exhibitors"

# Contact person search
"{entity name} manager site:linkedin.com"
"{entity name} director site:linkedin.com"
"{entity name} owner site:linkedin.com"
"{entity name} sales manager"
"{entity name} contact person"
"{entity name} site:facebook.com"
"{entity name} site:instagram.com"
```

### Excel Generation

Use the `generate-excel.js` script in this skill directory. `<skill-dir>` = the directory that contains this `SKILL.md`:

```bash
# 推荐：从 JSON 文件读取（避免 shell 引号问题）
node <skill-dir>/generate-excel.js --data-file <data>.json --output <out>.xlsx [--sheet <名称>]

# 或直接传 JSON 字符串
node <skill-dir>/generate-excel.js --data "<JSON>" --output <out>.xlsx
```

输入支持两种格式：

**A. 数组 → 使用默认列**（字段：country / company / website / address / contactName / contactTitle / contactPhone / contactEmail / background）
```json
[
  {
    "country": "巴西",
    "company": "ABC Equipment",
    "website": "https://www.abcequip.com",
    "address": "Sao Paulo, SP, Brazil",
    "contactName": "John Silva",
    "contactTitle": "Sales Director",
    "contactPhone": "+55 11 9999-0000",
    "contactEmail": "john@abcequip.com",
    "background": "主营畜牧设备，代理XX品牌，年营收约500万美元"
  }
]
```

**B. `{ columns, rows }` → 自定义表头**（columns 每项 `{ header, field, width? }`，rows 用 field 取值，缺失填「待补充」）
```json
{
  "columns": [
    { "header": "公司", "field": "company", "width": 25 },
    { "header": "采购负责人", "field": "buyer", "width": 18 },
    { "header": "微信/WhatsApp", "field": "im", "width": 22 },
    { "header": "邮箱", "field": "email", "width": 28 }
  ],
  "rows": [
    { "company": "XX 商贸", "buyer": "张伟", "im": "+86 138...", "email": "z@xx.com" }
  ]
}
```

## Tool Chain Requirements

按「可用 + 可达」选择，能力不足就按上文降级：

- **内置检索**：`web_search` + `web_fetch`（搜索 + 静态页抓取）—— 首选，但**不保证存在或可达**。
- **浏览器自动化 MCP**（如 Playwright MCP）：受限网络 / JS 渲染页 / 内置检索缺失时的**主力手段**，借真实浏览器走正常网络。具体配置按所用 AI 代理而定。
- **HTTP 直连 / curl / Node `fetch`**：抓静态目录站、官网联系页。
- **`generate-excel.js`**：输出 Excel（需 Node.js + exceljs，`npm install`）。

## Fallback Data Sources（当内置检索受限或 web_fetch 抓不到 JS 站点）

General approach for **any** country:

1. **Local yellow pages** — search the local term（"{country} yellow pages / Branchenbuch / pages jaunes / pagine gialle / 黄页"）。Phone + address usually render statically.
2. **B2B directories** — Kompass, Europages, plus regional ones (wlw, ThomasNet for US, IndiaMART for IN, etc.).
3. **Commercial registry** — find owners/directors（JS 页可用浏览器 MCP）。
4. **Maps** — Google/Apple/local maps for phone + owner replies.

> JS 渲染或被地域限制时，按上文优先级切到浏览器自动化 MCP；静态页可直接 HTTP 抓取。

### Country Data Source Reference (extend as needed)

> **This table is how the skill stays general — add a new row whenever you research a new country.**

| Country | Yellow pages | B2B directory | Commercial registry |
|---------|--------------|---------------|---------------------|
| Switzerland (CH) | search.ch, local.ch | kompass.com | Zefix.ch, Monetas.ch |
| Austria (AT) | herold.at, cylex.at | wlw.at, firmenabc.at | northdata.com, firmenabc.at |
| Germany (DE) | gelbeseiten.de, dasoertliche.de | wlw.de | northdata.com, unternehmensregister.de |
| Generic / global | — | kompass.com, europages.com, dnb.com | opencorporates.com, northdata.com |

### Search Language by Region

Always search in the target region's **official language(s)** — a region may have several. Search each language separately for multilingual areas (e.g. Swiss cantons, Belgium).

| Language | "Agricultural equipment" | "Livestock / Barn" |
|----------|--------------------------|--------------------|
| English | agricultural / farm equipment | livestock, barn equipment |
| German | Landmaschinen, Landtechnik, Stalltechnik | Viehzucht, Stalleinrichtung, Stallbau |
| French | machines agricoles, matériel agricole | élevage, étable, bétail |
| Italian | macchine agricole, attrezzature | allevamento, stalla, bestiame |
| Spanish | maquinaria agrícola, equipo ganadero | ganadería, establo |

> 上表为农牧设备示例；其他行业请按 {industry} 自行替换关键词，思路一致：先确定目标地区的官方语言，再用对应语言检索本地结果。

## Common Mistakes

| Mistake | Fix |
|---|---|
| 假设 `web_search` 一定可用 | 先做 Step 0 能力检测，缺失则降级到浏览器 MCP / HTTP |
| 不检测网络可达性，硬用内置搜索 | 出现超时/地域重定向/结果不符时，切换到浏览器自动化 MCP |
| 沙箱里直连国际搜索引擎拿不到结果还反复重试 | 沙箱网络隔离，改用走正常网络的真实浏览器（MCP） |
| Only searching in English | Always include local language keywords |
| Stopping at entity-level info | Must attempt contact person search across all channels |
| Filling fake/guessed data | Mark unknown fields as "待补充", never fabricate |
| Skipping user confirmation steps | Always pause for user review at Step 3 and Step 5 |
| Using http:// in website field | Always use https://www. format |
| Not trying regional platforms | Check VK (Russia), Line (SEA), local directories per region |
| Relying only on web_search for small markets | Use the country's local yellow pages as the primary source |
| Not adapting search language to the region | Search in the local language(s) |
| Skipping commercial registries | Use the country's registry (e.g. Zefix/Monetas for CH, northdata for AT/DE) |
| Hardcoding "dealer" as the target | Replace {target} with the actual entity type the user asked for |
| 把某平台专属操作（扩展/注册表/特定启动命令）写进流程 | 只描述"用什么类型的能力、在什么信号下降级"，实现交给运行环境 |
