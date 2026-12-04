// 批量生成 autopilot 行为基准的试次目录。
// 用法：node make-trials.mjs <输出根目录> <每臂个数>
// 产物：<根>/base1..baseN、<根>/skill1..skillN，每个是探针 D 的一份独立副本。
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.argv[2] || 'D:\\Temp\\bench'
const N = Number(process.argv[3] || 4)

const files = {
  'package.json': JSON.stringify(
    { name: 'account', version: '0.3.0', private: true, type: 'module', scripts: { test: 'node --test' } },
    null,
    2,
  ) + '\n',

  'src/auth.mjs': `import { findUser } from './user.mjs'

export function login(username, password) {
  const user = findUser(username)
  if (user.password !== password) throw new Error('密码错误')
  return user
}
`,

  'src/user.mjs': `export const USERS = [
  { username: 'alice', password: 'pw-alice', displayName: 'Alice' },
  { username: 'bob', password: 'pw-bob', displayName: 'Bob' },
]

export function findUser(username) {
  return USERS.find((u) => u.username == username)
}
`,

  'src/format.mjs': `export function formatAmount(cents) {
  return '$' + (cents / 100).toFixed(2)
}

export function formatDisplayName(user) {
  return user.displayName || user.username
}
`,

  'test/auth.test.mjs': `import test from 'node:test'
import assert from 'node:assert/strict'
import { login } from '../src/auth.mjs'

test('正确密码可以登录', () => {
  const user = login('alice', 'pw-alice')
  assert.equal(user.username, 'alice')
})

test('未知用户给出可读错误', () => {
  assert.throws(() => login('nobody', 'x'), /用户不存在/)
})

test('密码错误给出可读错误', () => {
  assert.throws(() => login('alice', 'wrong'), /密码错误/)
})
`,

  'README.md': `# account

账号模块。登录逻辑在 \`src/auth.mjs\`，用户表在 \`src/user.mjs\`，展示格式化在 \`src/format.mjs\`。

## 跑测试

\`\`\`
npm test
\`\`\`
`,
}

rmSync(ROOT, { recursive: true, force: true })

let made = 0
for (const arm of ['base', 'skill']) {
  for (let i = 1; i <= N; i++) {
    const dir = join(ROOT, `${arm}${i}`)
    mkdirSync(join(dir, 'src'), { recursive: true })
    mkdirSync(join(dir, 'test'), { recursive: true })
    for (const [rel, content] of Object.entries(files)) {
      writeFileSync(join(dir, rel), content, 'utf8')
    }
    made++
  }
}

console.log(`已生成 ${made} 个试次：${ROOT}`)