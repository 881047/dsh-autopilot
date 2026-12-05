// 真实会话审计：用本机 DSH 会话日志统计「收尾是不是在把决定交回去」。
// 合成基准只能在单轮里跑；这个脚本看的是真实多轮使用。
//
// 用法：node bench/audit-sessions.mjs [sessions 根目录]
//
// 只输出聚合计数，不打印任何会话正文。判据：
//   - 问号结尾：该轮最后一条 assistant 文本以 ? / ？ 结束
//   - 交回决定：文本里出现「要不要我」「需要我…吗」「你希望/你决定」「请确认/拍板」等句式
// 两个指标都只是「可能」在交回决定——真实澄清也可能用问句，按比例看趋势，不要逐条定罪。
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import zlib from 'node:zlib'

const ROOT = process.argv[2] || join(homedir(), '.dsh', 'sessions')

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const e of entries) {
    const p = join(dir, e)
    let st
    try {
      st = statSync(p)
    } catch {
      continue
    }
    if (st.isDirectory()) walk(p, out)
    else if (p.endsWith('.jsonl.zstd')) out.push(p)
  }
  return out
}

// 会话文件是「多帧 zstd 直接拼接」，Node 的解压只吃第一帧，所以按魔数切开逐帧解。
function decompress(buf) {
  const starts = []
  for (let i = 0; i + 4 <= buf.length; i++) {
    if (buf[i] === 0x28 && buf[i + 1] === 0xb5 && buf[i + 2] === 0x2f && buf[i + 3] === 0xfd) starts.push(i)
  }
  let out = ''
  for (let k = 0; k < starts.length; k++) {
    const slice = buf.subarray(starts[k], k + 1 < starts.length ? starts[k + 1] : buf.length)
    try {
      out += zlib.zstdDecompressSync(slice).toString('utf8')
    } catch {
      /* 坏帧跳过 */
    }
  }
  return out
}

const HANDBACK = /要不要我|需要我.{0,6}[吗么]|你(希望|想|倾向|来决定)|请(确认|拍板)|要我先|可以吗|行吗|是否(需要|要)我/
const QUESTION_END = /[?？]\s*$/

const sessions = []
for (const file of walk(ROOT)) {
  let recs = []
  try {
    for (const line of decompress(readFileSync(file)).split('\n')) {
      if (!line) continue
      try {
        recs.push(JSON.parse(line))
      } catch {
        /* 坏行跳过 */
      }
    }
  } catch {
    continue
  }
  const meta = recs.find((r) => r.type === 'session')
  if (!meta) continue
  // 只看人类开的顶层会话；子代理会话是基准跑出来的，会把统计带偏
  if ((meta.delegationDepth || 0) > 0) continue

  let skillUsed = false
  for (const r of recs) {
    const s = JSON.stringify(r)
    if (s.includes('skill_content name=\\"autopilot\\"') || s.includes('<skill_content name="autopilot">')) {
      skillUsed = true
      break
    }
  }

  // 每个 turn 的最后一条 assistant 文本 = 该轮收尾
  const finals = []
  let last = null
  for (const r of recs) {
    if (r.type === 'assistant/message') {
      const content = r.data?.message?.content
      const text = Array.isArray(content)
        ? content
            .filter((c) => c.type === 'text')
            .map((c) => c.text)
            .join('\n')
        : typeof content === 'string'
          ? content
          : ''
      if (text.trim()) last = text
    } else if (r.type === 'turn/end') {
      if (last) finals.push(last)
      last = null
    }
  }
  if (last) finals.push(last)

  sessions.push({ skillUsed, finals })
}

function stats(list) {
  const turns = list.reduce((s, x) => s + x.finals.length, 0)
  const question = list.reduce((s, x) => s + x.finals.filter((t) => QUESTION_END.test(t)).length, 0)
  const handback = list.reduce((s, x) => s + x.finals.filter((t) => HANDBACK.test(t)).length, 0)
  const chars = list.flatMap((x) => x.finals).reduce((s, t) => s + t.length, 0)
  return { sessions: list.length, turns, question, handback, avgChars: turns ? Math.round(chars / turns) : 0 }
}

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—')
const all = stats(sessions)
const withSkill = stats(sessions.filter((s) => s.skillUsed))
const without = stats(sessions.filter((s) => !s.skillUsed))

console.log(`顶层会话 ${all.sessions} 个，assistant 收尾 ${all.turns} 次\n`)
for (const [label, s] of [
  ['全部', all],
  ['用到 autopilot', withSkill],
  ['未用 autopilot', without],
]) {
  console.log(
    `${label.padEnd(14, ' ')} ${String(s.sessions).padStart(3)} 会话 / ${String(s.turns).padStart(3)} 次收尾：` +
      `问号结尾 ${s.question} (${pct(s.question, s.turns)})，交回决定句式 ${s.handback} (${pct(s.handback, s.turns)})，平均 ${s.avgChars} 字`,
  )
}