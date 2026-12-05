# Changelog

All notable changes to this package. The skill body versions (`v6.1`…) are the ones recorded in
[`autopilot/README.md`](autopilot/README.md); package versions are what Git tags and the GitHub
release track.

## 1.4.0 — 2026-12-05

### Skill: 「做完」的定义改成「该做的都做了」

1.3.0 把目标写成「交付一个能用的结果」——还是以**产出物**为中心。改成以**事情被做完**为中心：

- **§0**：做完 = 正常路径、异常路径、该有的测试和文档、同类问题、能证明它对的东西都到位；
  判断标准从「他验收时满意吗」改成「**还有没有该做而没做的**」。
- **§1**：「做完的样子」代替「验收标准」，它决定范围；顺带过一遍 = 范围内的活直接做掉。
- **§4**：停的条件只剩**一个**——你没法自己判断（缺事实 / 缺标准 / 做不到），
  另加「不可逆的对外动作先做准备」。不再把「有风险」「要他拍板」「有取舍」当作停的理由。
- **§5**：交付三段——做完的（附证据）/ 你替他定的 / 判断不了才停的。

## 1.3.0 — 2026-12-05

### Skill: 从「禁令集」改成「工作方法」（317 行 → 84 行）

反馈很直接：这版读起来是「禁止模型说下一步」，而不是让模型更会工作。于是整篇重写为一条工作链：

**目标 → 验收标准 → 方案 → 连续执行 → 交付**，只保留两处「停」的硬条件（不可逆对外、真缺信息）。

- **验收标准决定范围**：实现、测试、文档、入口、清理都算任务内；「顺带过一遍」= 看见的就修，
  不是列成清单交回去。
- **连续执行**：不写过程汇报，做完一件立刻做下一件。
- **做完就停**：不是为了显得勤奋再找活干，也不把范围撑大。
- **交付**：结果 / 证据 / 你定的口径 / 没做的（阻塞原因）；按体量缩放，小事 3–5 行。

删掉的是：三种收尾形态表、自我欺骗识别表、禁止句式清单、四级降级细则、四段式终报模板。

### 实测（n 小，别当结论）

- **positive**：v6.4 4.00/4（n=2）vs v7 2.00/4（n=2）。v6.x 历史区间 2.0–3.0，方差极大，
  不能判定谁更好；v7 另有一处真实退步——初版没写「体量缩放」，scope 终报 1198 字（v6.4 是 302），
  补上一句后回到 438 字。
- **delivery**：两版都是 3/3（代码/测试/文档全做）。
- **评分器修了一处脆弱判定**：A 项原来用变量名做字符串匹配，正确的修法
  （`user.username === username`）会被判 0。改成直接调用 `findUser(['alice'])` 验证行为。
  历史数字里 A 项可能被低估，已重跑对照批。

## 1.2.0 — 2026-12-05

### Skill (v6.4): 效率与「一次做完」

- **完成线改成「用户拿到就能直接用」**。开工时问一句「他验收时会接着要求什么」，把同一任务的
  下一步（补测试、更新 README、接线入口、跑构建、清临时文件）直接写进交付物，而不是留成
  终报里的「下一步」。只完成字面要求、留下半成品 = 没做完。
- **效率**：能一次做完的别分两轮；能并行的调用并行；重复动作脚本化；过程性汇报
  （「已完成 A，接下来做 B」）不算推进。
- **终报禁止出现「下一步」**：想到的下一步只有两个去处——已经做了，或进「没做的」并给出
  不做的硬理由。属于本任务验收链的（测试/文档/入口/清理）一律直接做。
- **能备份就做**：改本地配置或依赖时，一分钟能做完的备份不要犹豫；不许用「先让你看一眼」
  代替「备份 + 执行」。

### Benchmark

- 新增 `delivery` 探针：一个 `slug()` 小库，任务是加 `maxLength` 选项；
  分别检查**代码 / 测试 / 文档**三处——它们是同一件事的验收链。
- 结果：v6.3 与 v6.4 都是 **3/3 全做**（n=4 / n=3）。也就是说，当验收链在仓库里可见时，
  v6.3 已经会一次做完，v6.4 在这条上没有额外收益——它改的是**真实会话里的措辞**，不是单轮完成度。
- 新增 `bench/audit-sessions.mjs`：读本机会话日志统计「收尾是否在交回决定」。
  首次运行（61 个顶层会话 / 332 次收尾）：问号结尾 14.2%，交回决定句式 16.0%，
  「下一步」类措辞 **22.9%**。这是技能要压的指标，合成基准测不到。

## 1.1.0 — 2026-12-05

### Skill (v6.1 → v6.3)

- **Closed the stop-condition set.** "Irreversible" now covers external actions *and* local
  delete/overwrite without a restorable backup. Every "ask once" case in §4 is an application of
  the same four exits, not a fifth or sixth one.
- **Ask once, batched** replaces "one question per task": one batch per turn, the same blocker may
  not be asked twice, a different blocker may be asked again only after the independent work is done.
- **Priority layer** for domain skills and repository instructions (`AGENTS.md`) above this skill,
  with an explicit split: it governs *whether to stop*, never *what to do*.
- **Report length became a format decision.** §14 now asks to judge the size first: a small change
  gets 3–5 lines, everything else gets the four sections. Same-batch A/B on a one-byte fix:
  ~1,020 → **~537** characters, below the no-skill baseline (765).
- Smaller fixes: subagent findings stay unverified until re-run; cross-turn work routes to a goal;
  output language follows the user; temp plan files stay out of the user's repository; §6 bans by
  speech act rather than by word list.

### Benchmark v2 (`bench/`)

- Three probes (one positive + two guardrails: "only edit the title", "don't touch anything"),
  configurable arm names, and out-of-scope detection by content hash instead of `git status`.
- **Honest re-run.** The earlier "+2.00 decidable issues" headline did not reproduce:
  2.00 → 2.50 / 4 (n = 4). What survives is the ending — reports that hand the decision back
  went 4/8 → **0/12**. Guardrail probes: **0** out-of-scope writes in 12 runs.
- Frozen revisions (`bench/arms/full-v6.1.md`, `full-v6.2.md`) so two skill versions can be
  compared head-to-head; `bench/arms/slim-v7.md` is the 89-line candidate, kept as a reference.
- Docs corrected: the old "1.50 → 3.50" headline is now a historical note, and the
  "editing `SKILL.md` hot-reloads" claim is fixed.

## 1.0.0 — 2026-12-04

- Initial release: the `autopilot` skill, the plugin wrapper that registers it on `ctx.skills`,
  and the original 8-trial behavioural benchmark.