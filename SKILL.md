---
name: contact-finder
description: Use when user needs to find contact information (names, titles, phones, emails) for any type of target entity in a given region/industry — dealers, customers, suppliers, partners, people in a specific role, organizations, media, investors, etc. — especially to reach decision-makers, then output a structured Chinese Excel with configurable columns.
---

# Contact Finder（通用联系人 / 联系方式检索）

## Overview

Multi-channel search skill for finding contact information of **any target entity** in a specified region/industry. The target can be dealers, customers, suppliers, partners, people in a specific job role, organizations, media, investors, etc. Core goal: locate key decision-makers (names, titles, phones, emails) for outreach, then generate a structured Chinese Excel report with **configurable columns**.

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
Input → Search → Confirm → Deep Dive → Confirm → Excel
```

### Step-by-step Flow

```
1. RECEIVE INPUT
   ├── Region (required) — user provides country/area
   ├── Target type (required) — 要找的对象类型：经销商/客户/供应商/合作伙伴/某职位/机构…（未提供则询问）
   ├── Industry keyword (ask if not provided)
   └── Initial entity list (optional)

2. SEARCH CANDIDATE ENTITIES
   ├── web_search with multiple keyword combinations:
   │   - "{region} {industry} {target}"  (target = 经销商/供应商/客户/合作伙伴…)
   │   - "{region} {industry} directory"
   │   - Industry associations, yellow pages, trade show exhibitors
   │   - Use both English + local language keywords
   ├── web_fetch industry directory pages
   └── Deduplicate and present candidate list

3. USER CONFIRMS ENTITY LIST
   ├── Show candidates with brief source info
   ├── User adds/removes/adjusts
   └── Lock final target list

4. DEEP INFORMATION GATHERING (per entity)
   ├── web_fetch official website → address, phone, email, About/Team page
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

- **最小可用**：`web_search` + `web_fetch`（搜索 + 静态页抓取），`generate-excel.js`（输出 Excel）。
- **可选增强**：浏览器自动化工具（如 Playwright MCP）处理 JS 渲染页面，可启用 LinkedIn 搜索、各类 Finder 工具、商业登记、Google Maps 等；具体安装/配置方式按所用 AI 代理而定。

## Fallback Data Sources (No Browser Required)

When `web_fetch` fails on JS-rendered sites, fall back to static-friendly directories. General approach for **any** country:

1. **Local yellow pages** — search the local term ("{country} yellow pages / Branchenbuch / pages jaunes / pagine gialle / 黄页"). Phone + address usually render statically.
2. **B2B directories** — Kompass, Europages, plus regional ones (wlw, ThomasNet for US, IndiaMART for IN, etc.).
3. **Commercial registry** — find owners/directors (often needs Playwright for JS pages).
4. **Maps** — Google/Apple/local maps for phone + owner replies.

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
| Only searching in English | Always include local language keywords |
| Stopping at entity-level info | Must attempt contact person search across all channels |
| Filling fake/guessed data | Mark unknown fields as "待补充", never fabricate |
| Skipping user confirmation steps | Always pause for user review at Step 3 and Step 5 |
| Using http:// in website field | Always use https://www. format |
| Not trying regional platforms | Check VK (Russia), Line (SEA), local directories per region |
| Relying only on web_search for small markets | Use the country's local yellow pages as the primary source for small/regional businesses |
| Not adapting search language to the region | A region may have several official languages — always search in the local language(s) |
| Skipping commercial registries | Use the country's registry (e.g. Zefix/Monetas for CH, northdata for AT/DE) to find owners/directors |
| Hardcoding "dealer" as the target | Replace {target} with the actual entity type the user asked for |
