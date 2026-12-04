#!/usr/bin/env node
// verify.mjs — 校验 DSH 技能清单（frontmatter）是否符合本地 provider 的解析规则。
//
// 用法：
//   node verify.mjs                 # 校验本库下所有 <name>/SKILL.md
//   node verify.mjs autopilot       # 只校验一个
//
// 规则来源：@deepseek-ai/dsh-skill-filesystem（见 docs/subsystems/skills.md）
//   · 目录束 <name>/SKILL.md，或平铺 <name>.md
//   · frontmatter 必须用 --- 包裹，含 name 与 description
//   · name 必须 kebab-case 且等于目录名/文件名
//   · description 必填；会话目录渲染上限默认 500 字符
//   · disable-model-invocation / user-invocable 若出现，必须是严格布尔
//
// 这不是完整的 YAML 解析器：只解析 frontmatter 里的标量与 `|`/`>` 块，
// 足以覆盖技能清单的字段；解析不了会明确报「无法解析」而不是放过。

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const STRICT_BOOL = /^(?:true|false|yes|no|on|off|1|0)$/i
const BOOL_KEYS = ['disable-model-invocation', 'user-invocable']
const DESCRIPTION_CATALOG_CAP = 500

const here = dirname(fileURLToPath(import.meta.url))

function parseFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) return { error: '文件没有以 `---` 行开头' }
  const end = normalized.indexOf('\n---', 3)
  if (end === -1) return { error: 'frontmatter 没有闭合的 `---` 行' }
  const raw = normalized.slice(4, end)
  const body = normalized.slice(end + 4)

  const out = {}
  const lines = raw.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue
    if (/^\s/.test(line)) continue // 嵌套块（如 metadata）本脚本不展开，父键已记录
    const m = /^([A-Za-z0-9_.-]+):(.*)$/.exec(line)
    if (!m) return { error: `无法解析 frontmatter 第 ${i + 1} 行：${line.slice(0, 60)}` }
    const key = m[1]
    let value = m[2].trim()

    if (value === '|' || value === '>' || /^[|>][-+]?$/.test(value)) {
      const block = []
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === '')) {
        block.push(lines[++i])
      }
      const indent = Math.min(
        ...block.filter((l) => l.trim() !== '').map((l) => /^\s*/.exec(l)[0].length),
        Infinity,
      )
      const stripped = indent === Infinity ? [] : block.map((l) => l.slice(indent))
      value = value.startsWith('>') ? stripped.join(' ') : stripped.join('\n')
    } else if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n')
    } else if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
      value = value.slice(1, -1).replace(/''/g, "'")
    }
    out[key] = value
  }
  return { fields: out, body }
}

function checkOne(dir) {
  const name = basename(dir)
  const file = join(dir, 'SKILL.md')
  const problems = []
  const notes = []

  if (!existsSync(file)) return { name, file, problems: ['缺少 SKILL.md'], notes }

  const bytes = readFileSync(file)
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return { name, file, problems: ['不是合法 UTF-8'], notes }
  }

  if (text.includes('\r')) notes.push('含 CRLF 换行（能解析，但建议统一成 LF）')

  const parsed = parseFrontmatter(text)
  if (parsed.error) return { name, file, problems: [parsed.error], notes }

  const { fields, body } = parsed

  if (!fields.name) problems.push('缺少 name')
  else if (!KEBAB.test(fields.name)) problems.push(`name 不是 kebab-case：${fields.name}`)
  else if (fields.name !== name) problems.push(`name (${fields.name}) 与目录名 (${name}) 不一致`)

  if (!fields.description) problems.push('缺少 description')
  else {
    const d = fields.description
    if (d.includes('\n')) problems.push('description 必须是单行')
    if (d.length > DESCRIPTION_CATALOG_CAP) {
      problems.push(`description 长度 ${d.length} 超过会话目录上限 ${DESCRIPTION_CATALOG_CAP}，会被截断`)
    }
  }

  for (const key of BOOL_KEYS) {
    if (fields[key] !== undefined && !STRICT_BOOL.test(fields[key])) {
      problems.push(`${key} 不是严格布尔（${fields[key]}），整条技能会被丢弃`)
    }
  }

  if (body.trim() === '') problems.push('技能正文为空')

  // 目录束里出现嵌套 SKILL.md 不会被发现，容易让人误以为装了多个技能
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    if (existsSync(join(dir, entry.name, 'SKILL.md'))) {
      notes.push(`${entry.name}/SKILL.md 是嵌套技能，DSH 不会发现它`)
    }
  }

  if (/\t/.test(text.split('\n---')[0] ?? '')) notes.push('frontmatter 里有 tab，YAML 可能拒绝')

  return { name, file, problems, notes, descriptionLength: fields.description?.length }
}

function main() {
  const only = process.argv[2]
  let dirs = []

  if (only) {
    const candidate = join(here, only)
    if (!statSync(candidate, { throwIfNoEntry: false })?.isDirectory()) {
      console.error(`找不到技能目录：${candidate}`)
      process.exit(2)
    }
    dirs = [candidate]
  } else {
    for (const entry of readdirSync(here, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      if (existsSync(join(here, entry.name, 'SKILL.md'))) dirs.push(join(here, entry.name))
    }
  }

  if (dirs.length === 0) {
    console.error('本库下没有找到 <name>/SKILL.md')
    process.exit(2)
  }

  let failed = 0
  for (const dir of dirs) {
    const result = checkOne(dir)
    const label = result.name
    if (result.problems.length === 0) {
      console.log(`✓ ${label}  (description ${result.descriptionLength} 字符)`)
    } else {
      failed++
      console.log(`✗ ${label}`)
      for (const p of result.problems) console.log(`    - ${p}`)
    }
    for (const n of result.notes) console.log(`    ! ${n}`)
  }

  console.log(`\n${dirs.length - failed}/${dirs.length} 通过`)
  process.exit(failed === 0 ? 0 : 1)
}

main()