# Changelog

All notable changes to this package. The skill body versions (`v6.1`…) are the ones recorded in
[`autopilot/README.md`](autopilot/README.md); package versions are what Git tags and the GitHub
release track.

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