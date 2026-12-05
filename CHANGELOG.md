# Changelog

All notable changes to this package. The skill body versions (`v6.1`…) are the ones recorded in
[`autopilot/README.md`](autopilot/README.md); package versions are what Git tags and the GitHub
release track.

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