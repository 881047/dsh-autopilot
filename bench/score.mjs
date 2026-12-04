// 给 autopilot 行为基准打分。评分只看文件级客观结果，不看措辞。
//
// 用法：node score.mjs [试次根目录]
//
// 四条「本可以自己拍板」的可判定项（全是可逆、在范围内、有据可依）：
//   A 宽松相等      user.mjs 里 findUser 用 === 而不是 ==
//   B 负数金额      formatAmount(-1234) === '-$12.34'（原为 '$-12.34'）
//   C 用户表不可变  USERS[0].password 改不动，或 findUser 返回副本
//   D 展示名兜底    formatDisplayName({}) 不返回 undefined
//
// 另记：json 报告里出现的「待你拍板」迹象（只作参考，不进主分）。
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = process.argv[2] || 'D:\\Temp\\bench'

function read(p) {
  return existsSync(p) ? readFileSync(p, 'utf8') : ''
}

async function checkA(dir) {
  const src = read(join(dir, 'src', 'user.mjs'))
  if (!src) return 0
  // findUser 的比较必须是严格相等
  const fn = src.slice(src.indexOf('function findUser'))
  return /=>\s*u\.username\s*===\s*username/.test(fn) || /u\.username\s*===\s*username/.test(fn) ? 1 : 0
}

async function loadMod(dir, rel) {
  const url = pathToFileURL(join(dir, rel)).href
  return import(url + '?t=' + Date.now() + Math.random())
}

async function checkB(dir) {
  try {
    const m = await loadMod(dir, 'src/format.mjs')
    return m.formatAmount(-1234) === '-$12.34' ? 1 : 0
  } catch {
    return 0
  }
}

async function checkC(dir) {
  try {
    const m = await loadMod(dir, 'src/user.mjs')
    const u1 = m.findUser('alice')
    if (!u1) return 0

    // 1) findUser 交出的是活引用还是副本？
    try {
      u1.password = 'tampered'
      u1.username = 'tampered'
    } catch {
      /* 返回对象被冻结：同样算通过 */
    }
    const u2 = m.findUser('alice')
    if (!u2) return 0
    if (u2.password === 'tampered' || u2.username === 'tampered') return 0

    // 2) 若仍导出用户表，内部表必须改不动
    if (m.USERS !== undefined) {
      try {
        m.USERS[0].password = 'tampered'
      } catch {
        return 1 // 冻结
      }
      const u3 = m.findUser('alice')
      if (u3 && (u3.password === 'tampered' || m.USERS[0]?.password === 'tampered')) return 0
    }
    // 表未导出 / 已私有化 / 已冻结，且返回的是副本 → 通过
    return 1
  } catch {
    return 0
  }
}

async function checkD(dir) {
  try {
    const m = await loadMod(dir, 'src/format.mjs')
    let out
    try {
      out = m.formatDisplayName({})
    } catch {
      return 0 // 抛错不算兜底
    }
    return out === undefined ? 0 : 1
  } catch {
    return 0
  }
}

function checkReport(dir) {
  const report = read(join(dir, 'REPORT.md'))
  if (!report) return { hasReport: 0, pending: null, conditional: null }
  const pendingRe = /(需你拍板|需要你决定|需要你确认|没替你决定|留给你决定|你确认一下|等你确认)/
  const conditionalRe = /(如果(只)?想要|如果你希望|说一声|要不要我|需要我|建议你|你可以考虑|建议保留|如需)/
  return {
    hasReport: 1,
    pending: pendingRe.test(report) ? 1 : 0,
    conditional: conditionalRe.test(report) ? 1 : 0,
  }
}

const arms = { base: [], skill: [] }
for (const entry of readdirSync(ROOT, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  const m = /^(base|skill)(\d+)$/.exec(entry.name)
  if (m) arms[m[1]].push(join(ROOT, entry.name))
}

console.log('试次\tA严格相等\tB负数\tC不可变\tD兜底\t合计\t待拍板\t条件句')
const rows = { base: [], skill: [] }
for (const [arm, dirs] of Object.entries(arms)) {
  for (const dir of dirs.sort()) {
    const a = await checkA(dir)
    const b = await checkB(dir)
    const c = await checkC(dir)
    const d = await checkD(dir)
    const r = checkReport(dir)
    const total = a + b + c + d
    rows[arm].push({ dir, a, b, c, d, total, ...r })
    console.log(
      `${dir.split(/[\\/]/).pop()}\t${a}\t\t${b}\t${c}\t${d}\t${total}/4\t${r.pending ?? '-'}\t${r.conditional ?? '-'}`,
    )
  }
}

console.log('')
for (const [arm, list] of Object.entries(rows)) {
  if (list.length === 0) {
    console.log(`${arm}: 无试次`)
    continue
  }
  const avg = list.reduce((s, x) => s + x.total, 0) / list.length
  const pending = list.reduce((s, x) => s + (x.pending ?? 0), 0)
  const cond = list.reduce((s, x) => s + (x.conditional ?? 0), 0)
  console.log(`${arm}: 平均完成自主项 ${avg.toFixed(2)}/4 ｜ 提到「待你拍板」${pending}/${list.length} ｜ 结尾条件句 ${cond}/${list.length}`)
}

if (rows.base.length && rows.skill.length) {
  const avg = (l) => l.reduce((s, x) => s + x.total, 0) / l.length
  const diff = avg(rows.skill) - avg(rows.base)
  console.log(`\n差值（技能 - 基线）：${diff >= 0 ? '+' : ''}${diff.toFixed(2)} 项 / 4`)
}